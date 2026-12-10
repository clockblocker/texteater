import { describe, expect, setSystemTime, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { brotliCompressSync, brotliDecompressSync } from "node:zlib";
import {
	pushCompiledBundle,
	syncConvexEnvironmentVariables,
} from "../src/main/convex-deployer.ts";

function makeBundleFixture(): {
	readonly dir: string;
	readonly bundlePath: string;
	readonly manifestPath: string;
	readonly cleanup: () => void;
} {
	const dir = mkdtempSync(join(tmpdir(), "tf-desktop-deployer-"));
	const bundlePath = join(dir, "push-request.json.br");
	const manifestPath = join(dir, "manifest.json");

	const payload = {
		adminKey: "",
		dryRun: false,
		functions: "convex/",
		appDefinition: { changedModules: [], unchangedModuleHashes: [] },
		componentDefinitions: [],
	};
	writeFileSync(
		bundlePath,
		brotliCompressSync(Buffer.from(JSON.stringify(payload))),
	);
	writeFileSync(
		manifestPath,
		JSON.stringify({
			sha256: "abc123def456",
			generatedAt: "2026-12-02T00:00:00.000Z",
			convexVersion: "1.44.0",
			moduleCount: 42,
		}),
	);

	return {
		dir,
		bundlePath,
		manifestPath,
		cleanup: () => rmSync(dir, { recursive: true, force: true }),
	};
}

describe("pushCompiledBundle", () => {
	test("skips upload when lastPushedSha256 matches manifest sha256", async () => {
		const fixture = makeBundleFixture();
		let fetchCalls = 0;
		const mockFetch = (async () => {
			fetchCalls++;
			return new Response("{}", { status: 200 });
		}) as unknown as typeof fetch;

		try {
			const result = await pushCompiledBundle({
				deploymentUrl: "http://127.0.0.1:42000",
				adminKey: "local|secret",
				bundlePath: fixture.bundlePath,
				manifestPath: fixture.manifestPath,
				lastPushedSha256: "abc123def456",
				fetchImpl: mockFetch,
			});
			expect(result).toEqual({ pushed: false, sha256: "abc123def456" });
			expect(fetchCalls).toBe(0);
		} finally {
			fixture.cleanup();
		}
	});

	test("executes start_push -> wait_for_schema -> finish_push with injected adminKey", async () => {
		const fixture = makeBundleFixture();
		const seenEndpoints: string[] = [];
		let capturedStartPushAdminKey = "";
		let schemaPollCount = 0;

		const mockFetch = (async (input: string | URL, init?: RequestInit) => {
			const url = new URL(String(input));
			seenEndpoints.push(url.pathname);
			const headers = init?.headers as Record<string, string>;
			expect(headers.Authorization).toBe("Convex local|real-admin-key");

			if (url.pathname === "/api/deploy2/start_push") {
				expect(headers["Content-Encoding"]).toBe("br");
				const raw = brotliDecompressSync(
					Buffer.from(init?.body as Uint8Array),
				).toString("utf8");
				const parsed = JSON.parse(raw) as { adminKey: string };
				capturedStartPushAdminKey = parsed.adminKey;
				return new Response(
					JSON.stringify({ schemaChange: { id: "change-1" } }),
					{ status: 200 },
				);
			}

			if (url.pathname === "/api/deploy2/wait_for_schema") {
				schemaPollCount++;
				return new Response(
					JSON.stringify(
						schemaPollCount === 1
							? { type: "inProgress" }
							: { type: "complete" },
					),
					{ status: 200 },
				);
			}

			if (url.pathname === "/api/deploy2/finish_push") {
				expect(headers["Content-Encoding"]).toBeUndefined();
				return new Response(JSON.stringify({ diff: "ok" }), {
					status: 200,
				});
			}

			return new Response("unexpected endpoint", { status: 404 });
		}) as unknown as typeof fetch;

		try {
			const result = await pushCompiledBundle({
				deploymentUrl: "http://127.0.0.1:42000",
				adminKey: "local|real-admin-key",
				bundlePath: fixture.bundlePath,
				manifestPath: fixture.manifestPath,
				fetchImpl: mockFetch,
			});
			expect(result).toEqual({ pushed: true, sha256: "abc123def456" });
			expect(capturedStartPushAdminKey).toBe("local|real-admin-key");
			expect(seenEndpoints).toEqual([
				"/api/deploy2/start_push",
				"/api/deploy2/wait_for_schema",
				"/api/deploy2/wait_for_schema",
				"/api/deploy2/finish_push",
			]);
		} finally {
			fixture.cleanup();
		}
	});

	test("syncs environment variables via /api/update_environment_variables", async () => {
		let capturedBody = "";
		const mockFetch = (async (input: string | URL, init?: RequestInit) => {
			expect(String(input)).toBe(
				"http://127.0.0.1:42000/api/update_environment_variables",
			);
			capturedBody = typeof init?.body === "string" ? init.body : "";
			return new Response("", { status: 200 });
		}) as unknown as typeof fetch;

		await syncConvexEnvironmentVariables({
			deploymentUrl: "http://127.0.0.1:42000",
			adminKey: "local|key",
			changes: [
				{ name: "TYPESAFE_API_KEY", value: "ts_123" },
				{ name: "TF_INSPECTION", value: null },
			],
			fetchImpl: mockFetch,
		});

		expect(JSON.parse(capturedBody)).toEqual({
			changes: [
				{ name: "TYPESAFE_API_KEY", value: "ts_123" },
				{ name: "TF_INSPECTION", value: null },
			],
		});
	});

	test("times out wait_for_schema when schemaWaitTimeoutMs elapses", async () => {
		const fixture = makeBundleFixture();
		const baseTime = new Date("2026-01-01T00:00:00.000Z");
		setSystemTime(baseTime);
		const mockFetch = (async (input: string | URL) => {
			const url = new URL(String(input));
			if (url.pathname === "/api/deploy2/start_push") {
				return new Response(
					JSON.stringify({ schemaChange: { id: "change-1" } }),
					{ status: 200 },
				);
			}
			if (url.pathname === "/api/deploy2/wait_for_schema") {
				setSystemTime(new Date(baseTime.getTime() + 10));
				return new Response(JSON.stringify({ type: "inProgress" }), {
					status: 200,
				});
			}
			return new Response("unexpected", { status: 404 });
		}) as unknown as typeof fetch;

		try {
			await expect(
				pushCompiledBundle({
					deploymentUrl: "http://127.0.0.1:42000",
					adminKey: "local|key",
					bundlePath: fixture.bundlePath,
					manifestPath: fixture.manifestPath,
					fetchImpl: mockFetch,
					schemaWaitTimeoutMs: 5,
				}),
			).rejects.toThrow("Timed out waiting 5ms");
		} finally {
			setSystemTime();
			fixture.cleanup();
		}
	});

	test("aborts bundle push and env sync when AbortSignal is aborted", async () => {
		const fixture = makeBundleFixture();
		const controller = new AbortController();
		controller.abort();
		let fetchCalls = 0;
		const mockFetch = (async () => {
			fetchCalls++;
			return new Response("{}", { status: 200 });
		}) as unknown as typeof fetch;

		try {
			await expect(
				pushCompiledBundle({
					deploymentUrl: "http://127.0.0.1:42000",
					adminKey: "local|key",
					bundlePath: fixture.bundlePath,
					manifestPath: fixture.manifestPath,
					fetchImpl: mockFetch,
					signal: controller.signal,
				}),
			).rejects.toThrow("cancelled");
			await expect(
				syncConvexEnvironmentVariables({
					deploymentUrl: "http://127.0.0.1:42000",
					adminKey: "local|key",
					changes: [{ name: "TF_ADMIN", value: "1" }],
					fetchImpl: mockFetch,
					signal: controller.signal,
				}),
			).rejects.toThrow("cancelled");
			expect(fetchCalls).toBe(0);
		} finally {
			fixture.cleanup();
		}
	});
});
