import { type ChildProcess, execFile, execFileSync } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const DEFAULT_GRACE_TIMEOUT_MS = 3_000;
const DEFAULT_FORCE_WAIT_MS = 1_000;
const DEFAULT_POLL_INTERVAL_MS = 40;

function hasErrnoCode(error: unknown, code: string): boolean {
	return (
		typeof error === "object" &&
		error !== null &&
		"code" in error &&
		(error as { code?: unknown }).code === code
	);
}

function isChildExited(child: ChildProcess): boolean {
	return child.exitCode !== null || child.signalCode !== null;
}

export function processTreeSpawnOptions(
	platform: NodeJS.Platform = process.platform,
): { readonly detached: boolean; readonly windowsHide?: boolean } {
	if (platform === "win32") {
		return { detached: false, windowsHide: true };
	}
	return { detached: true };
}

export function isProcessGroupAlive(pgid: number): boolean {
	if (pgid <= 0) return false;
	try {
		process.kill(-pgid, 0);
		return true;
	} catch (error) {
		return hasErrnoCode(error, "EPERM");
	}
}

function signalProcessGroup(pgid: number, signal: NodeJS.Signals): boolean {
	if (pgid <= 0) return false;
	try {
		process.kill(-pgid, signal);
		return true;
	} catch (error) {
		if (hasErrnoCode(error, "ESRCH")) return false;
		throw error;
	}
}

function waitForChildExit(
	child: ChildProcess,
	timeoutMs: number,
): Promise<boolean> {
	if (isChildExited(child)) return Promise.resolve(true);
	return new Promise<boolean>((resolveExit) => {
		const timer = setTimeout(() => {
			child.off("exit", onExit);
			resolveExit(isChildExited(child));
		}, timeoutMs);
		const onExit = () => {
			clearTimeout(timer);
			resolveExit(true);
		};
		child.once("exit", onExit);
	});
}

async function waitForPosixGroupDrain(
	child: ChildProcess,
	pgid: number,
	timeoutMs: number,
	pollIntervalMs: number,
): Promise<boolean> {
	const deadline = Date.now() + timeoutMs;
	while (true) {
		if (isChildExited(child) && !isProcessGroupAlive(pgid)) {
			return true;
		}
		const remaining = deadline - Date.now();
		if (remaining <= 0) {
			return isChildExited(child) && !isProcessGroupAlive(pgid);
		}
		await new Promise<void>((resolveDelay) => {
			setTimeout(resolveDelay, Math.min(pollIntervalMs, remaining));
		});
	}
}

async function runWindowsTaskkill(pid: number, force: boolean): Promise<void> {
	const args = ["/PID", String(pid), "/T", ...(force ? ["/F"] : [])];
	try {
		await execFileAsync("taskkill", args, { windowsHide: true });
	} catch {
		// Process tree may already have exited (exit code 128).
	}
}

/**
 * Stops a spawned child and every descendant it created (e.g. Convex's
 * `local.cjs` Node action executor subprocesses).
 *
 * Requires the child to be spawned with `processTreeSpawnOptions()` so POSIX
 * runs it in its own process group (`PGID === child.pid`).
 */
export async function stopProcessTree(
	child: ChildProcess,
	options?: {
		readonly graceTimeoutMs?: number;
		readonly pollIntervalMs?: number;
		readonly platform?: NodeJS.Platform;
	},
): Promise<void> {
	const pid = child.pid;
	if (typeof pid !== "number" || pid <= 0) return;

	const platform = options?.platform ?? process.platform;
	const graceTimeoutMs = options?.graceTimeoutMs ?? DEFAULT_GRACE_TIMEOUT_MS;
	const pollIntervalMs = options?.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS;

	if (platform === "win32") {
		if (!isChildExited(child)) {
			await runWindowsTaskkill(pid, false);
			const exitedGracefully = await waitForChildExit(
				child,
				graceTimeoutMs,
			);
			if (!exitedGracefully) {
				await runWindowsTaskkill(pid, true);
				await waitForChildExit(child, DEFAULT_FORCE_WAIT_MS);
			}
		}
		return;
	}

	const signalled = signalProcessGroup(pid, "SIGTERM");
	if (!signalled && isChildExited(child)) {
		return;
	}

	const drainedGracefully = await waitForPosixGroupDrain(
		child,
		pid,
		graceTimeoutMs,
		pollIntervalMs,
	);
	if (drainedGracefully) return;

	signalProcessGroup(pid, "SIGKILL");
	await waitForPosixGroupDrain(
		child,
		pid,
		DEFAULT_FORCE_WAIT_MS,
		pollIntervalMs,
	);
}

/**
 * Synchronous last-resort kill for `process.on("exit")` handlers where async
 * teardown can no longer run.
 */
export function killProcessTreeSync(
	child: ChildProcess,
	platform: NodeJS.Platform = process.platform,
): void {
	const pid = child.pid;
	if (typeof pid !== "number" || pid <= 0) return;

	if (platform === "win32") {
		try {
			execFileSync("taskkill", ["/PID", String(pid), "/T", "/F"], {
				stdio: "ignore",
				windowsHide: true,
			});
		} catch {
			// Ignore if already exited.
		}
		return;
	}

	try {
		signalProcessGroup(pid, "SIGKILL");
	} catch {
		// Best-effort cleanup during process exit.
	}
}
