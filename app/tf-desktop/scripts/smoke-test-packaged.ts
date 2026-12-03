import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DESKTOP_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

function defaultPackagedExecutable(): string {
	if (process.platform === "darwin") {
		const arch = process.arch === "arm64" ? "arm64" : "x64";
		return join(
			DESKTOP_ROOT,
			"out",
			`mac-${arch}`,
			`mac-${arch}`,
			"Textfresser.app",
			"Contents",
			"MacOS",
			"Textfresser",
		);
	}
	if (process.platform === "win32") {
		return join(
			DESKTOP_ROOT,
			"out",
			"win-x64",
			"win-unpacked",
			"Textfresser.exe",
		);
	}
	throw new Error(`Unsupported smoke test platform: ${process.platform}`);
}

async function callConvex(
	baseUrl: string,
	endpoint: "/api/query" | "/api/mutation" | "/api/action",
	path: string,
	args: Record<string, unknown>,
): Promise<unknown> {
	const response = await fetch(`${baseUrl}${endpoint}`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ path, args, format: "json" }),
	});
	const body = (await response.json()) as {
		status?: string;
		value?: unknown;
		errorMessage?: string;
	};
	if (!response.ok || body.status !== "success") {
		throw new Error(
			`Convex ${endpoint} ${path} failed: ${body.errorMessage ?? JSON.stringify(body)}`,
		);
	}
	return body.value;
}

const executable = process.argv[2] ?? defaultPackagedExecutable();
if (!existsSync(executable)) {
	throw new Error(
		`Packaged executable not found at ${executable}. Build it first with \`bun run desktop:dmg\`.`,
	);
}

const userDataDir = mkdtempSync(join(tmpdir(), "tf-desktop-smoke-"));
// Deliberately omit global Node from PATH to verify our ELECTRON_RUN_AS_NODE shim.
const minimalPath =
	process.platform === "win32"
		? process.env.SystemRoot
			? `${process.env.SystemRoot}\\System32`
			: "C:\\Windows\\System32"
		: "/usr/bin:/bin";

process.stdout.write(
	`[smoke] Launching ${executable}\n[smoke] Isolated userData: ${userDataDir}\n[smoke] PATH=${minimalPath}\n`,
);

const childEnv: NodeJS.ProcessEnv = {
	...process.env,
	PATH: minimalPath,
	TF_DESKTOP_SMOKE_TEST: "1",
	TYPESAFE_API_KEY: "smoke-test-dummy-typesafe-key",
};
delete childEnv.ELECTRON_RUN_AS_NODE;

const child = spawn(executable, [`--user-data-dir=${userDataDir}`], {
	stdio: ["ignore", "pipe", "pipe"],
	env: childEnv,
});

let stdoutBuffer = "";
let stderrBuffer = "";

try {
	const ready = await new Promise<{
		readonly convexUrl: string;
		readonly bridgeUrl: string;
		readonly settingsUrl: string;
	}>((resolveReady, rejectReady) => {
		const timer = setTimeout(() => {
			rejectReady(
				new Error(
					`Timed out waiting for [tf-desktop] READY.\nstdout:\n${stdoutBuffer}\nstderr:\n${stderrBuffer}`,
				),
			);
		}, 45_000);

		child.stdout.on("data", (chunk: Buffer) => {
			const text = chunk.toString("utf8");
			stdoutBuffer += text;
			const match =
				/\[tf-desktop\] READY convexUrl=(http:\/\/127\.0\.0\.1:\d+) bridgeUrl=(\S*) settingsUrl=(\S*)/u.exec(
					stdoutBuffer,
				);
			if (match?.[1]) {
				clearTimeout(timer);
				resolveReady({
					convexUrl: match[1],
					bridgeUrl: match[2] ?? "",
					settingsUrl: match[3] ?? "",
				});
			}
		});

		child.stderr.on("data", (chunk: Buffer) => {
			stderrBuffer += chunk.toString("utf8");
		});

		child.once("exit", (code, signal) => {
			clearTimeout(timer);
			rejectReady(
				new Error(
					`App exited before READY (code=${code}, signal=${signal}).\nstdout:\n${stdoutBuffer}\nstderr:\n${stderrBuffer}`,
				),
			);
		});
	});

	const { convexUrl, bridgeUrl, settingsUrl } = ready;
	if (bridgeUrl !== convexUrl) {
		throw new Error(
			`Main preload bridge mismatch: expected ${convexUrl}, got "${bridgeUrl}"`,
		);
	}
	if (settingsUrl !== convexUrl) {
		throw new Error(
			`Settings window IPC mismatch: expected ${convexUrl}, got "${settingsUrl}"`,
		);
	}
	process.stdout.write(
		`[smoke] App ready! Local Convex URL: ${convexUrl} (preload bridge & Settings IPC verified)\n`,
	);

	// 1. Verify Convex V8 query + env var sync
	const flags = (await callConvex(
		convexUrl,
		"/api/query",
		"deploymentFlags:get",
		{},
	)) as { admin: boolean; inspection: boolean };
	if (flags.admin !== true) {
		throw new Error(`Expected admin=true, got ${JSON.stringify(flags)}`);
	}
	process.stdout.write(
		`[smoke] Query deploymentFlags:get OK: ${JSON.stringify(flags)}\n`,
	);

	// 2. Verify local storage upload + "use node" action (runs under ELECTRON_RUN_AS_NODE shim)
	const uploadUrl = (await callConvex(
		convexUrl,
		"/api/mutation",
		"textFiles:generateUploadUrl",
		{ visitorId: "smoke-test-visitor" },
	)) as string;
	const sampleText =
		"Die Sonne scheint heute hell. Ein kleiner Hund rennt durch den Park.\n";
	const uploadResp = await fetch(uploadUrl, {
		method: "POST",
		headers: { "Content-Type": "text/plain" },
		body: sampleText,
	});
	if (!uploadResp.ok) {
		throw new Error(`Upload failed with HTTP ${uploadResp.status}`);
	}
	const { storageId } = (await uploadResp.json()) as { storageId: string };

	const intakeResult = (await callConvex(
		convexUrl,
		"/api/action",
		"textFileIntake:submitTextFile",
		{
			visitorId: "smoke-test-visitor",
			storageId,
			fileName: "smoke-test.txt",
			language: "de",
		},
	)) as { status: string; title?: string; message?: string };

	if (intakeResult.status !== "Accepted") {
		throw new Error(
			`Expected Accepted from "use node" action, got ${JSON.stringify(intakeResult)}`,
		);
	}
	process.stdout.write(
		`[smoke] "use node" action textFileIntake:submitTextFile OK: ${JSON.stringify(intakeResult)}\n`,
	);

	// 3. Verify "use node" action sees TYPESAFE_API_KEY synced before start_push
	// (must NOT report "TYPESAFE_API_KEY is missing").
	const submitResult = (await callConvex(
		convexUrl,
		"/api/action",
		"orchestration:submitText",
		{
			submissionKey: "smoke-env-check",
			sourceText: "Hallo Welt.",
			visitorId: "smoke-test-visitor",
			language: "de",
		},
	)) as { status: string; message?: string };
	if (submitResult.message?.includes("TYPESAFE_API_KEY is missing")) {
		throw new Error(
			`Node action did not see synced TYPESAFE_API_KEY: ${JSON.stringify(submitResult)}`,
		);
	}
	process.stdout.write(
		`[smoke] "use node" env propagation verified (saw TYPESAFE_API_KEY, status=${submitResult.status})\n`,
	);

	// 4. Verify graceful shutdown tears down both convex-local-backend and any
	// local.cjs Node action executor subprocesses without needing SIGKILL.
	const exitOutcome = await new Promise<{
		readonly exitedCleanly: boolean;
		readonly code: number | null;
		readonly signal: NodeJS.Signals | null;
	}>((resolveExit) => {
		if (child.exitCode !== null || child.signalCode !== null) {
			resolveExit({
				exitedCleanly: true,
				code: child.exitCode,
				signal: child.signalCode,
			});
			return;
		}
		const killTimer = setTimeout(() => {
			if (child.exitCode === null) child.kill("SIGKILL");
			resolveExit({
				exitedCleanly: false,
				code: null,
				signal: "SIGKILL",
			});
		}, 5_000);
		child.once("exit", (code, signal) => {
			clearTimeout(killTimer);
			resolveExit({ exitedCleanly: true, code, signal });
		});
		child.kill("SIGTERM");
	});
	if (!exitOutcome.exitedCleanly) {
		throw new Error(
			"Packaged app failed to exit gracefully within 5s after SIGTERM.",
		);
	}
	if (process.platform !== "win32") {
		// Brief settle so the OS finishes reaping exited children.
		await new Promise((r) => setTimeout(r, 150));
		const psOutput = execFileSync("ps", ["-eo", "pid=,command="], {
			encoding: "utf8",
		});
		const leaked = psOutput
			.split("\n")
			.map((line) => line.trim())
			.filter(
				(line) =>
					line.includes(userDataDir) ||
					(line.includes(executable) && line.includes("local.cjs")),
			);
		if (leaked.length > 0) {
			throw new Error(
				`Orphaned background processes remained after app shutdown:\n${leaked.join("\n")}`,
			);
		}
	}
	process.stdout.write(
		`[smoke] Clean shutdown verified (code=${exitOutcome.code}, signal=${exitOutcome.signal}, 0 leaked background processes)\n`,
	);
} catch (error) {
	const logPath = join(userDataDir, "logs", "convex-backend.log");
	if (existsSync(logPath)) {
		process.stderr.write(
			`\n--- convex-backend.log ---\n${readFileSync(logPath, "utf8")}\n`,
		);
	}
	throw error;
} finally {
	if (child.exitCode === null) {
		child.kill("SIGTERM");
		await new Promise<void>((resolveExit) => {
			const killTimer = setTimeout(() => {
				if (child.exitCode === null) child.kill("SIGKILL");
				resolveExit();
			}, 5_000);
			child.once("exit", () => {
				clearTimeout(killTimer);
				resolveExit();
			});
		});
	}
	rmSync(userDataDir, { recursive: true, force: true });
}

process.stdout.write("[smoke] All packaged desktop checks passed!\n");
