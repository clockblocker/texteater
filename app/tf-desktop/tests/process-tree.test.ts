import { describe, expect, test } from "bun:test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import {
	isProcessGroupAlive,
	killProcessTreeSync,
	processTreeSpawnOptions,
	stopProcessTree,
} from "../src/main/process-tree.ts";

function isPidAlive(pid: number): boolean {
	try {
		process.kill(pid, 0);
		return true;
	} catch {
		return false;
	}
}

async function readFirstLine(child: ReturnType<typeof spawn>): Promise<string> {
	return new Promise<string>((resolveLine, rejectLine) => {
		let buffer = "";
		const onData = (chunk: Buffer) => {
			buffer += chunk.toString("utf8");
			const newline = buffer.indexOf("\n");
			if (newline !== -1) {
				child.stdout?.off("data", onData);
				child.off("exit", onExit);
				resolveLine(buffer.slice(0, newline).trim());
			}
		};
		const onExit = (code: number | null) => {
			child.stdout?.off("data", onData);
			rejectLine(
				new Error(
					`Child exited (${code}) before emitting stdout line: ${buffer}`,
				),
			);
		};
		child.stdout?.on("data", onData);
		child.once("exit", onExit);
	});
}

describe("process-tree lifecycle teardown", () => {
	test("selects detached process group on POSIX and hidden non-detached on Windows", () => {
		expect(processTreeSpawnOptions("darwin")).toEqual({ detached: true });
		expect(processTreeSpawnOptions("linux")).toEqual({ detached: true });
		expect(processTreeSpawnOptions("win32")).toEqual({
			detached: false,
			windowsHide: true,
		});
	});

	test("stops both parent and grandchild subprocesses on POSIX", async () => {
		if (process.platform === "win32") return;

		// Parent spawns a long-lived grandchild and prints its PID, then sleeps.
		const child = spawn("/bin/sh", ["-c", "sleep 60 & echo $!; wait"], {
			stdio: ["ignore", "pipe", "ignore"],
			...processTreeSpawnOptions(),
		});
		const grandchildPid = Number(await readFirstLine(child));
		expect(grandchildPid).toBeGreaterThan(0);
		expect(isPidAlive(grandchildPid)).toBe(true);
		expect(isProcessGroupAlive(child.pid ?? 0)).toBe(true);

		await stopProcessTree(child, { graceTimeoutMs: 1_500 });

		expect(isProcessGroupAlive(child.pid ?? 0)).toBe(false);
		expect(isPidAlive(grandchildPid)).toBe(false);
	});

	test("escalates to SIGKILL when a grandchild ignores SIGTERM", async () => {
		if (process.platform === "win32") return;

		const child = spawn(
			"/bin/sh",
			["-c", "(trap '' TERM; sleep 60) & echo $!; wait"],
			{
				stdio: ["ignore", "pipe", "ignore"],
				...processTreeSpawnOptions(),
			},
		);
		const grandchildPid = Number(await readFirstLine(child));
		expect(grandchildPid).toBeGreaterThan(0);
		expect(isPidAlive(grandchildPid)).toBe(true);

		await stopProcessTree(child, {
			graceTimeoutMs: 250,
			pollIntervalMs: 25,
		});

		expect(isProcessGroupAlive(child.pid ?? 0)).toBe(false);
		expect(isPidAlive(grandchildPid)).toBe(false);
	});

	test("killProcessTreeSync immediately tears down parent and grandchild", async () => {
		if (process.platform === "win32") return;

		const child = spawn("/bin/sh", ["-c", "sleep 60 & echo $!; wait"], {
			stdio: ["ignore", "pipe", "ignore"],
			...processTreeSpawnOptions(),
		});
		const grandchildPid = Number(await readFirstLine(child));
		expect(isPidAlive(grandchildPid)).toBe(true);

		// Wait on both child exit and the shared stdout pipe closing (which only
		// happens once every descendant holding stdout has terminated).
		const closePromise = once(child, "close");
		killProcessTreeSync(child);
		await closePromise;
		// Closing inherited stdout proves descriptors closed, not that init has
		// reaped the orphan. SIGKILL is synchronous to send but exit/reaping is
		// scheduled by the OS; retain the liveness assertions with a bound.
		const deadline = Date.now() + 1_000;
		while (
			(isPidAlive(grandchildPid) ||
				isProcessGroupAlive(child.pid ?? 0)) &&
			Date.now() < deadline
		) {
			await new Promise((resolve) => setTimeout(resolve, 10));
		}

		expect(isPidAlive(grandchildPid)).toBe(false);
		expect(isProcessGroupAlive(child.pid ?? 0)).toBe(false);
	});
});
