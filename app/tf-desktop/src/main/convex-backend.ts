import { type ChildProcess, execFile, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
	chmodSync,
	createWriteStream,
	existsSync,
	mkdirSync,
	readFileSync,
	writeFileSync,
} from "node:fs";
import { createServer } from "node:net";
import { delimiter, dirname, join } from "node:path";
import { promisify } from "node:util";
import {
	type LocalDeploymentState,
	LocalDeploymentStateSchema,
} from "../shared/config-schema.ts";
import {
	pushCompiledBundle,
	syncConvexEnvironmentVariables,
} from "./convex-deployer.ts";
import type { DesktopSecretStore } from "./secret-store.ts";

const execFileAsync = promisify(execFile);

const ISOLATE_MAX_USER_HEAP_SIZE = "134217728";
const DEFAULT_INSTANCE_NAME = "textfresser-local";
const HEALTHCHECK_TIMEOUT_MS = 30_000;
const HEALTHCHECK_INTERVAL_MS = 150;

export interface LocalConvexPaths {
	readonly binaryPath: string;
	readonly bundlePath: string;
	readonly manifestPath: string;
	readonly userDataDir: string;
	readonly electronExecutablePath: string;
	readonly bundledNodeDir?: string;
}

export interface RunningLocalConvex {
	readonly cloudUrl: string;
	readonly siteUrl: string;
	readonly adminKey: string;
	readonly stop: () => Promise<void>;
	readonly syncEnv: () => Promise<void>;
}

async function allocateFreeLoopbackPort(): Promise<number> {
	return new Promise((resolvePort, rejectPort) => {
		const server = createServer();
		server.unref();
		server.once("error", rejectPort);
		server.listen(0, "127.0.0.1", () => {
			const address = server.address();
			if (!address || typeof address === "string") {
				server.close(() =>
					rejectPort(new Error("Could not allocate port.")),
				);
				return;
			}
			const { port } = address;
			server.close((closeErr) => {
				if (closeErr) rejectPort(closeErr);
				else resolvePort(port);
			});
		});
	});
}

function deploymentStatePath(userDataDir: string): string {
	return join(userDataDir, "convex", "deployment.json");
}

function readDeploymentState(userDataDir: string): LocalDeploymentState | null {
	const statePath = deploymentStatePath(userDataDir);
	if (!existsSync(statePath)) return null;
	try {
		const raw = JSON.parse(readFileSync(statePath, "utf8")) as unknown;
		const parsed = LocalDeploymentStateSchema.safeParse(raw);
		return parsed.success ? parsed.data : null;
	} catch {
		return null;
	}
}

function writeDeploymentState(
	userDataDir: string,
	state: LocalDeploymentState,
): void {
	const statePath = deploymentStatePath(userDataDir);
	mkdirSync(dirname(statePath), { recursive: true });
	writeFileSync(statePath, `${JSON.stringify(state, null, 2)}\n`, {
		mode: 0o600,
	});
}

async function ensureDeploymentState(
	binaryPath: string,
	userDataDir: string,
): Promise<LocalDeploymentState> {
	const existing = readDeploymentState(userDataDir);
	if (existing) return existing;

	const instanceName = DEFAULT_INSTANCE_NAME;
	const instanceSecret = randomBytes(32).toString("hex");
	const { stdout } = await execFileAsync(binaryPath, [
		"keygen",
		"admin-key",
		"--instance-name",
		instanceName,
		"--instance-secret",
		instanceSecret,
	]);
	const adminKey = stdout.trim();
	if (adminKey === "") {
		throw new Error(
			"convex-local-backend keygen returned an empty admin key.",
		);
	}

	const created: LocalDeploymentState = {
		instanceName,
		instanceSecret,
		adminKey,
	};
	writeDeploymentState(userDataDir, created);
	return created;
}

/**
 * Provides a `node` shim backed by Electron's embedded Node runtime
 * (`ELECTRON_RUN_AS_NODE=1`) so Convex `"use node"` actions execute on
 * machines without a global Node.js installation.
 */
function prepareNodeShimDir(
	userDataDir: string,
	electronExecutablePath: string,
): string {
	const shimDir = join(userDataDir, "runtime-bin");
	mkdirSync(shimDir, { recursive: true });

	if (process.platform === "win32") {
		const cmdPath = join(shimDir, "node.cmd");
		const escapedExe = electronExecutablePath.replaceAll('"', '""');
		const script = `@echo off\r\nset ELECTRON_RUN_AS_NODE=1\r\n"${escapedExe}" %*\r\n`;
		writeFileSync(cmdPath, script, "utf8");
	} else {
		const shPath = join(shimDir, "node");
		const escapedExe = electronExecutablePath.replaceAll("'", "'\\''");
		const script = `#!/bin/sh\nexport ELECTRON_RUN_AS_NODE=1\nexec '${escapedExe}' "$@"\n`;
		writeFileSync(shPath, script, { mode: 0o755 });
		chmodSync(shPath, 0o755);
	}
	return shimDir;
}

async function waitForBackendReady(
	cloudUrl: string,
	child: ChildProcess,
	timeoutMs: number,
): Promise<void> {
	const deadline = Date.now() + timeoutMs;
	const exitState: { reason: string | null } = { reason: null };

	const onExit = (code: number | null, signal: NodeJS.Signals | null) => {
		exitState.reason =
			code !== null
				? `exit code ${code}`
				: `signal ${signal ?? "unknown"}`;
	};
	child.once("exit", onExit);

	try {
		while (Date.now() < deadline) {
			if (exitState.reason !== null) {
				throw new Error(
					`convex-local-backend terminated before becoming ready (${exitState.reason}).`,
				);
			}
			try {
				const response = await fetch(`${cloudUrl}/version`);
				if (response.ok) return;
			} catch {
				// Backend not listening yet.
			}
			await new Promise((resolveDelay) =>
				setTimeout(resolveDelay, HEALTHCHECK_INTERVAL_MS),
			);
		}
		throw new Error(
			`Timed out waiting ${timeoutMs}ms for local Convex backend at ${cloudUrl}.`,
		);
	} finally {
		child.off("exit", onExit);
	}
}

export async function startLocalConvexBackend(options: {
	readonly paths: LocalConvexPaths;
	readonly secretStore: DesktopSecretStore;
	readonly onProgress?: (message: string) => void;
}): Promise<RunningLocalConvex> {
	const { paths, secretStore, onProgress } = options;
	if (!existsSync(paths.binaryPath)) {
		throw new Error(
			`Missing convex-local-backend binary at ${paths.binaryPath}`,
		);
	}

	onProgress?.("Preparing local Convex credentials...");
	const state = await ensureDeploymentState(
		paths.binaryPath,
		paths.userDataDir,
	);

	const cloudPort = await allocateFreeLoopbackPort();
	const sitePort = await allocateFreeLoopbackPort();
	const cloudUrl = `http://127.0.0.1:${cloudPort}`;
	const siteUrl = `http://127.0.0.1:${sitePort}`;

	const convexDir = join(paths.userDataDir, "convex");
	const storageDir = join(convexDir, "storage");
	const sqlitePath = join(convexDir, "convex_local_backend.sqlite3");
	const logsDir = join(paths.userDataDir, "logs");
	mkdirSync(storageDir, { recursive: true });
	mkdirSync(logsDir, { recursive: true });

	const shimDir = prepareNodeShimDir(
		paths.userDataDir,
		paths.electronExecutablePath,
	);
	const pathEntries = [
		...(paths.bundledNodeDir ? [paths.bundledNodeDir] : []),
		shimDir,
		process.env.PATH ?? "",
	].filter((entry) => entry !== "");

	const logStream = createWriteStream(join(logsDir, "convex-backend.log"), {
		flags: "a",
	});
	logStream.write(
		`\n[${new Date().toISOString()}] Starting convex-local-backend on ${cloudUrl} (site ${siteUrl})\n`,
	);

	onProgress?.("Starting local Convex backend...");
	const child = spawn(
		paths.binaryPath,
		[
			"--port",
			String(cloudPort),
			"--site-proxy-port",
			String(sitePort),
			"--instance-name",
			state.instanceName,
			"--instance-secret",
			state.instanceSecret,
			"--local-storage",
			storageDir,
			"--disable-beacon",
			sqlitePath,
		],
		{
			cwd: convexDir,
			stdio: ["ignore", "pipe", "pipe"],
			env: {
				...process.env,
				PATH: pathEntries.join(delimiter),
				ISOLATE_MAX_USER_HEAP_SIZE,
			},
		},
	);

	child.stdout?.pipe(logStream);
	child.stderr?.pipe(logStream);

	let stopped = false;
	const stop = async (): Promise<void> => {
		if (stopped) return;
		stopped = true;
		if (child.exitCode === null && !child.killed) {
			child.kill("SIGTERM");
			await new Promise<void>((resolveStop) => {
				const timer = setTimeout(() => {
					if (child.exitCode === null) {
						child.kill("SIGKILL");
					}
					resolveStop();
				}, 4_000);
				child.once("exit", () => {
					clearTimeout(timer);
					resolveStop();
				});
			});
		}
		logStream.end();
	};

	try {
		await waitForBackendReady(cloudUrl, child, HEALTHCHECK_TIMEOUT_MS);

		const pushResult = await pushCompiledBundle({
			deploymentUrl: cloudUrl,
			adminKey: state.adminKey,
			bundlePath: paths.bundlePath,
			manifestPath: paths.manifestPath,
			lastPushedSha256: state.pushedBundleSha256,
			onProgress,
		});
		if (pushResult.pushed) {
			writeDeploymentState(paths.userDataDir, {
				...state,
				pushedBundleSha256: pushResult.sha256,
			});
		}

		const syncEnv = async (): Promise<void> => {
			await syncConvexEnvironmentVariables({
				deploymentUrl: cloudUrl,
				adminKey: state.adminKey,
				changes: secretStore.buildConvexEnvChanges(),
			});
		};

		onProgress?.("Syncing API keys and flags...");
		await syncEnv();

		return {
			cloudUrl,
			siteUrl,
			adminKey: state.adminKey,
			stop,
			syncEnv,
		};
	} catch (error) {
		await stop();
		throw error;
	}
}
