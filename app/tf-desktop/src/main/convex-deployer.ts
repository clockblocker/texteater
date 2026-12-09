import { readFile } from "node:fs/promises";
import { promisify } from "node:util";
import {
	brotliCompress,
	brotliDecompress,
	constants as zlibConstants,
} from "node:zlib";
import { ConvexBundleManifestSchema } from "../shared/config-schema.ts";
import type { ConvexEnvChange } from "./secret-store.ts";

const brotliCompressAsync = promisify(brotliCompress);
const brotliDecompressAsync = promisify(brotliDecompress);

const SCHEMA_POLL_TIMEOUT_MS = 10_000;
const DEFAULT_SCHEMA_WAIT_DEADLINE_MS = 120_000;

interface StartPushResponse {
	readonly schemaChange: unknown;
	readonly [key: string]: unknown;
}

type SchemaStatusResponse =
	| { readonly type: "inProgress" }
	| { readonly type: "complete" }
	| {
			readonly type: "failed";
			readonly error?: string;
			readonly componentPath?: string;
	  }
	| { readonly type: "raceDetected" };

export interface PushCompiledBundleOptions {
	readonly deploymentUrl: string;
	readonly adminKey: string;
	readonly bundlePath: string;
	readonly manifestPath: string;
	readonly lastPushedSha256?: string;
	readonly fetchImpl?: typeof fetch;
	readonly onProgress?: (message: string) => void;
	readonly signal?: AbortSignal;
	readonly schemaWaitTimeoutMs?: number;
}

export interface PushCompiledBundleResult {
	readonly pushed: boolean;
	readonly sha256: string;
}

async function compressJson(payload: unknown): Promise<Buffer> {
	const json = JSON.stringify(payload);
	return brotliCompressAsync(Buffer.from(json, "utf8"), {
		params: {
			[zlibConstants.BROTLI_PARAM_MODE]: zlibConstants.BROTLI_MODE_TEXT,
			[zlibConstants.BROTLI_PARAM_QUALITY]: 4,
		},
	});
}

async function postConvexJson<T>(input: {
	readonly fetchImpl: typeof fetch;
	readonly deploymentUrl: string;
	readonly adminKey: string;
	readonly endpoint: string;
	readonly body: unknown;
	readonly brotli: boolean;
	readonly signal?: AbortSignal;
}): Promise<T> {
	if (input.signal?.aborted) {
		throw new Error(`Convex ${input.endpoint} cancelled.`);
	}
	const url = `${input.deploymentUrl.replace(/\/+$/u, "")}${input.endpoint}`;
	const headers: Record<string, string> = {
		Authorization: `Convex ${input.adminKey}`,
		"Content-Type": "application/json",
	};
	let body: BodyInit;
	if (input.brotli) {
		headers["Content-Encoding"] = "br";
		const compressed = await compressJson(input.body);
		body = new Uint8Array(compressed);
	} else {
		body = JSON.stringify(input.body);
	}

	const response = await input.fetchImpl(url, {
		method: "POST",
		headers,
		body,
		...(input.signal ? { signal: input.signal } : {}),
	});
	if (!response.ok) {
		const errorBody = await response.text().catch(() => "");
		throw new Error(
			`Convex ${input.endpoint} failed (${response.status}): ${errorBody}`,
		);
	}
	const text = await response.text();
	if (text === "") return undefined as T;
	return JSON.parse(text) as T;
}

export async function pushCompiledBundle(
	options: PushCompiledBundleOptions,
): Promise<PushCompiledBundleResult> {
	const fetchImpl = options.fetchImpl ?? fetch;
	const manifestRaw = JSON.parse(
		await readFile(options.manifestPath, "utf8"),
	) as unknown;
	const manifest = ConvexBundleManifestSchema.parse(manifestRaw);

	if (options.lastPushedSha256 === manifest.sha256) {
		options.onProgress?.("Convex functions already up to date.");
		return { pushed: false, sha256: manifest.sha256 };
	}

	options.onProgress?.("Loading pre-compiled Convex bundle...");
	const compressedBundle = await readFile(options.bundlePath);
	const rawBundleJson = (
		await brotliDecompressAsync(compressedBundle)
	).toString("utf8");
	const startPushPayload = JSON.parse(rawBundleJson) as Record<
		string,
		unknown
	>;
	startPushPayload.adminKey = options.adminKey;
	startPushPayload.dryRun = false;

	if (options.signal?.aborted) {
		throw new Error("Convex bundle push cancelled.");
	}

	options.onProgress?.("Uploading Convex functions to local backend...");
	const startPushResponse = await postConvexJson<StartPushResponse>({
		fetchImpl,
		deploymentUrl: options.deploymentUrl,
		adminKey: options.adminKey,
		endpoint: "/api/deploy2/start_push",
		body: startPushPayload,
		brotli: true,
		signal: options.signal,
	});

	options.onProgress?.("Waiting for local Convex schema validation...");
	const schemaWaitTimeoutMs =
		options.schemaWaitTimeoutMs ?? DEFAULT_SCHEMA_WAIT_DEADLINE_MS;
	const schemaDeadline = Date.now() + schemaWaitTimeoutMs;
	while (true) {
		if (options.signal?.aborted) {
			throw new Error("Convex schema push cancelled.");
		}
		const remainingMs = schemaDeadline - Date.now();
		if (remainingMs <= 0) {
			throw new Error(
				`Timed out waiting ${schemaWaitTimeoutMs}ms for local Convex schema validation.`,
			);
		}
		const pollTimeoutMs = Math.min(SCHEMA_POLL_TIMEOUT_MS, remainingMs);
		const requestTimeout = AbortSignal.timeout(pollTimeoutMs + 5_000);
		const requestSignal = options.signal
			? AbortSignal.any([options.signal, requestTimeout])
			: requestTimeout;
		const status = await postConvexJson<SchemaStatusResponse>({
			fetchImpl,
			deploymentUrl: options.deploymentUrl,
			adminKey: options.adminKey,
			endpoint: "/api/deploy2/wait_for_schema",
			body: {
				adminKey: options.adminKey,
				schemaChange: startPushResponse.schemaChange,
				timeoutMs: pollTimeoutMs,
				dryRun: false,
			},
			brotli: false,
			signal: requestSignal,
		});

		if (status.type === "complete") {
			break;
		}
		if (status.type === "failed") {
			throw new Error(
				`Convex schema validation failed${status.componentPath ? ` in ${status.componentPath}` : ""}: ${status.error ?? "unknown error"}`,
			);
		}
		if (status.type === "raceDetected") {
			throw new Error(
				"Convex schema push failed due to concurrent push race.",
			);
		}
	}

	options.onProgress?.("Finalizing local Convex deployment...");
	await postConvexJson<unknown>({
		fetchImpl,
		deploymentUrl: options.deploymentUrl,
		adminKey: options.adminKey,
		endpoint: "/api/deploy2/finish_push",
		body: {
			adminKey: options.adminKey,
			startPush: startPushResponse,
			dryRun: false,
			message: null,
		},
		brotli: false,
		signal: options.signal,
	});

	options.onProgress?.("Local Convex backend ready.");
	return { pushed: true, sha256: manifest.sha256 };
}

export async function syncConvexEnvironmentVariables(options: {
	readonly deploymentUrl: string;
	readonly adminKey: string;
	readonly changes: readonly ConvexEnvChange[];
	readonly fetchImpl?: typeof fetch;
	readonly signal?: AbortSignal;
}): Promise<void> {
	if (options.changes.length === 0) return;
	if (options.signal?.aborted) {
		throw new Error("Convex env sync cancelled.");
	}
	await postConvexJson<void>({
		fetchImpl: options.fetchImpl ?? fetch,
		deploymentUrl: options.deploymentUrl,
		adminKey: options.adminKey,
		endpoint: "/api/update_environment_variables",
		body: { changes: options.changes },
		brotli: false,
		signal: options.signal,
	});
}
