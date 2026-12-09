import { type ChildProcess, execFile, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
	chmodSync,
	copyFileSync,
	cpSync,
	createWriteStream,
	existsSync,
	mkdirSync,
	readFileSync,
	writeFileSync,
} from "node:fs";
import { createServer } from "node:net";
import { delimiter, dirname, join, resolve } from "node:path";
import { promisify } from "node:util";
import {
	ConvexBundleManifestSchema,
	type LocalDeploymentState,
	LocalDeploymentStateSchema,
} from "../shared/config-schema.ts";
import {
	pushCompiledBundle,
	syncConvexEnvironmentVariables,
} from "./convex-deployer.ts";
import { snapshotStoppedDeployment } from "./deployment-snapshot.ts";
import {
	killProcessTreeSync,
	processTreeSpawnOptions,
	stopProcessTree,
} from "./process-tree.ts";
import type { DesktopSecretStore } from "./secret-store.ts";

const execFileAsync = promisify(execFile);

interface ActiveBackendHandle {
	readonly stop: () => Promise<void>;
	readonly forceKillSync: () => void;
}

const activeBackends = new Set<ActiveBackendHandle>();

export async function stopAllLocalConvexBackends(): Promise<void> {
	const handles = [...activeBackends];
	await Promise.allSettled(handles.map((handle) => handle.stop()));
}

export function killAllLocalConvexBackendsSync(): void {
	for (const handle of activeBackends) {
		handle.forceKillSync();
	}
	activeBackends.clear();
}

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
	readonly seedDir?: string;
}

const SQLITE_FILENAME = "convex_local_backend.sqlite3";
const DEPLOYMENT_FILENAME = "deployment.json";
const STORAGE_DIRNAME = "storage";

/**
 * Copies a packaged seed Convex database into `convexDir` on first launch
 * only (when no local SQLite database exists yet). Existing user data is
 * never overwritten.
 */
export function hydrateSeedConvexDir(
	seedDir: string,
	convexDir: string,
): boolean {
	const seedSqlite = join(seedDir, SQLITE_FILENAME);
	const targetSqlite = join(convexDir, SQLITE_FILENAME);
	if (!existsSync(seedSqlite) || existsSync(targetSqlite)) {
		return false;
	}

	if (
		existsSync(join(convexDir, DEPLOYMENT_FILENAME)) ||
		existsSync(join(convexDir, STORAGE_DIRNAME)) ||
		existsSync(`${targetSqlite}-wal`) ||
		existsSync(`${targetSqlite}-shm`)
	) {
		throw new Error(
			"Cannot initialize a packaged seed beside existing deployment data. Restore the matching stopped-app backup instead.",
		);
	}

	mkdirSync(convexDir, { recursive: true });
	copyFileSync(seedSqlite, targetSqlite);

	const seedDeployment = join(seedDir, DEPLOYMENT_FILENAME);
	const targetDeployment = join(convexDir, DEPLOYMENT_FILENAME);
	if (existsSync(seedDeployment) && !existsSync(targetDeployment)) {
		copyFileSync(seedDeployment, targetDeployment);
		if (process.platform !== "win32") {
			chmodSync(targetDeployment, 0o600);
		}
	}

	const seedStorage = join(seedDir, STORAGE_DIRNAME);
	const targetStorage = join(convexDir, STORAGE_DIRNAME);
	if (existsSync(seedStorage)) {
		cpSync(seedStorage, targetStorage, { recursive: true });
	}

	return true;
}

export interface RunningLocalConvex {
	readonly cloudUrl: string;
	readonly siteUrl: string;
	readonly adminKey: string;
	readonly stop: () => Promise<void>;
	readonly syncEnv: (syncSignal?: AbortSignal) => Promise<void>;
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

export async function ensureDeploymentState(
	binaryPath: string,
	userDataDir: string,
): Promise<LocalDeploymentState> {
	const existing = readDeploymentState(userDataDir);
	if (existing) return existing;
	if (
		existsSync(
			join(userDataDir, "convex", "convex_local_backend.sqlite3"),
		) ||
		existsSync(deploymentStatePath(userDataDir))
	) {
		throw new Error(
			"Missing or corrupt deployment identity. Startup stopped to preserve local data; restore the matching convex directory from a stopped-app backup.",
		);
	}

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
	signal?: AbortSignal,
): Promise<void> {
	const deadline = Date.now() + timeoutMs;
	const exitState: { reason: string | null } = { reason: null };

	const onExit = (code: number | null, exitSignal: NodeJS.Signals | null) => {
		exitState.reason =
			code !== null
				? `exit code ${code}`
				: `signal ${exitSignal ?? "unknown"}`;
	};
	child.once("exit", onExit);

	try {
		while (Date.now() < deadline) {
			if (signal?.aborted) {
				throw new Error("Local Convex backend startup cancelled.");
			}
			if (exitState.reason !== null) {
				throw new Error(
					`convex-local-backend terminated before becoming ready (${exitState.reason}).`,
				);
			}
			try {
				const response = await fetch(`${cloudUrl}/version`, {
					signal,
				});
				if (response.ok) return;
			} catch {
				// Backend not listening yet (or aborted).
			}
			if (signal?.aborted) {
				throw new Error("Local Convex backend startup cancelled.");
			}
			await new Promise<void>((resolveDelay) => {
				const onAbort = () => {
					clearTimeout(timer);
					resolveDelay();
				};
				const timer = setTimeout(() => {
					signal?.removeEventListener("abort", onAbort);
					resolveDelay();
				}, HEALTHCHECK_INTERVAL_MS);
				signal?.addEventListener("abort", onAbort, { once: true });
			});
		}
		throw new Error(
			`Timed out waiting ${timeoutMs}ms for local Convex backend at ${cloudUrl}.`,
		);
	} finally {
		child.off("exit", onExit);
	}
}

export function buildBackendArgs(options: {
	readonly cloudPort: number;
	readonly sitePort: number;
	readonly state: LocalDeploymentState;
	readonly storageDir: string;
	readonly sqlitePath: string;
}): string[] {
	const { cloudPort, sitePort, state, storageDir, sqlitePath } = options;
	return [
		"--interface",
		"127.0.0.1",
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
	];
}

interface StartBackendOptions {
	readonly paths: LocalConvexPaths;
	readonly secretStore: DesktopSecretStore;
	readonly onProgress?: (message: string) => void;
	readonly signal?: AbortSignal;
}

const ownedDataDirectories = new Set<string>();

export async function startLocalConvexBackend(
	options: StartBackendOptions,
): Promise<RunningLocalConvex> {
	const directory = resolve(options.paths.userDataDir);
	if (ownedDataDirectories.has(directory))
		throw new Error(
			"Local backend is already starting or running for this data directory.",
		);
	ownedDataDirectories.add(directory);
	try {
		const backend = await startOwnedLocalConvexBackend(options);
		return {
			...backend,
			stop: async () => {
				await backend.stop();
				ownedDataDirectories.delete(directory);
			},
		};
	} catch (error) {
		ownedDataDirectories.delete(directory);
		throw error;
	}
}

async function startOwnedLocalConvexBackend(options: {
	readonly paths: LocalConvexPaths;
	readonly secretStore: DesktopSecretStore;
	readonly onProgress?: (message: string) => void;
	readonly signal?: AbortSignal;
}): Promise<RunningLocalConvex> {
	const { paths, secretStore, onProgress, signal } = options;
	if (signal?.aborted) {
		throw new Error("Local Convex backend startup cancelled.");
	}
	if (!existsSync(paths.binaryPath)) {
		throw new Error(
			`Missing convex-local-backend binary at ${paths.binaryPath}`,
		);
	}

	const convexDir = join(paths.userDataDir, "convex");
	if (paths.seedDir && hydrateSeedConvexDir(paths.seedDir, convexDir)) {
		onProgress?.("Initializing pre-loaded library...");
	}

	onProgress?.("Preparing local Convex credentials...");
	const state = await ensureDeploymentState(
		paths.binaryPath,
		paths.userDataDir,
	);
	if (signal?.aborted) {
		throw new Error("Local Convex backend startup cancelled.");
	}

	const manifest = ConvexBundleManifestSchema.parse(
		JSON.parse(readFileSync(paths.manifestPath, "utf8")),
	);
	onProgress?.("Checking pre-upgrade data snapshot...");
	const snapshotPath = await snapshotStoppedDeployment({
		userDataDir: paths.userDataDir,
		previousSha256: state.pushedBundleSha256,
		nextSha256: manifest.sha256,
	});
	if (snapshotPath)
		onProgress?.(`Verified pre-upgrade snapshot: ${snapshotPath}`);
	if (signal?.aborted)
		throw new Error("Local Convex backend startup cancelled.");

	const cloudPort = await allocateFreeLoopbackPort();
	const sitePort = await allocateFreeLoopbackPort();
	const cloudUrl = `http://127.0.0.1:${cloudPort}`;
	const siteUrl = `http://127.0.0.1:${sitePort}`;

	const storageDir = join(convexDir, STORAGE_DIRNAME);
	const sqlitePath = join(convexDir, SQLITE_FILENAME);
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
	const writeLog = (line: string): void => {
		if (!logStream.writableEnded && !logStream.destroyed) {
			logStream.write(line);
		}
	};
	writeLog(
		`\n[${new Date().toISOString()}] Starting convex-local-backend on ${cloudUrl} (site ${siteUrl})\n`,
	);

	onProgress?.("Starting local Convex backend...");
	const child = spawn(
		paths.binaryPath,
		buildBackendArgs({
			cloudPort,
			sitePort,
			state,
			storageDir,
			sqlitePath,
		}),
		{
			cwd: convexDir,
			stdio: ["ignore", "pipe", "pipe"],
			...processTreeSpawnOptions(),
			env: {
				...process.env,
				PATH: pathEntries.join(delimiter),
				ISOLATE_MAX_USER_HEAP_SIZE,
			},
		},
	);

	child.stdout?.pipe(logStream);
	child.stderr?.pipe(logStream);

	let stopPromise: Promise<void> | null = null;
	const stop = (): Promise<void> => {
		if (stopPromise) return stopPromise;
		stopPromise = (async () => {
			signal?.removeEventListener("abort", onAbort);
			writeLog(
				`[${new Date().toISOString()}] Stopping convex-local-backend (pid=${child.pid ?? "unknown"})\n`,
			);
			try {
				await stopProcessTree(child);
			} finally {
				activeBackends.delete(handle);
				writeLog(
					`[${new Date().toISOString()}] Stopped convex-local-backend\n`,
				);
				logStream.end();
			}
		})();
		return stopPromise;
	};

	const handle: ActiveBackendHandle = {
		stop,
		forceKillSync: () => {
			killProcessTreeSync(child);
		},
	};
	activeBackends.add(handle);

	const onAbort = () => {
		void stop();
	};
	signal?.addEventListener("abort", onAbort, { once: true });

	if (signal?.aborted) {
		await stop();
		throw new Error("Local Convex backend startup cancelled.");
	}

	try {
		await waitForBackendReady(
			cloudUrl,
			child,
			HEALTHCHECK_TIMEOUT_MS,
			signal,
		);

		const syncEnv = async (syncSignal?: AbortSignal): Promise<void> => {
			const changes = secretStore.buildConvexEnvChanges();
			const summary = changes
				.map((c) => `${c.name}=${c.value === null ? "unset" : "set"}`)
				.join(", ");
			writeLog(
				`[${new Date().toISOString()}] Syncing Convex env vars: ${summary}\n`,
			);
			await syncConvexEnvironmentVariables({
				deploymentUrl: cloudUrl,
				adminKey: state.adminKey,
				changes,
				signal: syncSignal,
			});
		};

		// Sync env vars BEFORE pushing modules: start_push initializes the local
		// Node action executor, which snapshots deployment env vars on first boot.
		onProgress?.("Syncing API keys and flags...");
		await syncEnv(signal);
		if (signal?.aborted) {
			throw new Error("Local Convex backend startup cancelled.");
		}

		const pushResult = await pushCompiledBundle({
			deploymentUrl: cloudUrl,
			adminKey: state.adminKey,
			bundlePath: paths.bundlePath,
			manifestPath: paths.manifestPath,
			lastPushedSha256: state.pushedBundleSha256,
			onProgress,
			signal,
		});
		if (signal?.aborted) {
			throw new Error("Local Convex backend startup cancelled.");
		}
		if (pushResult.pushed) {
			writeDeploymentState(paths.userDataDir, {
				...state,
				pushedBundleSha256: pushResult.sha256,
			});
		}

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
