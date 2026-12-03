import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const SHELL_ENV_MARKER = "__tf_desktop_env__";
const DEFAULT_PROBE_TIMEOUT_MS = 10_000;

export type ShellExecRunner = (
	file: string,
	args: readonly string[],
	timeoutMs: number,
) => Promise<string>;

async function defaultShellExecRunner(
	file: string,
	args: readonly string[],
	timeoutMs: number,
): Promise<string> {
	try {
		const { stdout } = await execFileAsync(file, [...args], {
			timeout: timeoutMs,
			maxBuffer: 1024 * 1024,
			encoding: "utf8",
		});
		return stdout;
	} catch (error) {
		const stdout =
			typeof error === "object" &&
			error !== null &&
			"stdout" in error &&
			typeof (error as { stdout?: unknown }).stdout === "string"
				? (error as { stdout: string }).stdout
				: "";
		if (stdout.includes(SHELL_ENV_MARKER)) {
			return stdout;
		}
		throw error;
	}
}

/**
 * Extracts marked `KEY=VALUE` entries printed by a login shell, ignoring any
 * noisy startup banners, MOTD, or prompt output from shell rc files.
 */
export function parseMarkedShellEnvOutput(
	stdout: string,
	allowedKeys: readonly string[],
): Record<string, string> {
	const allowed = new Set(allowedKeys);
	const prefix = `${SHELL_ENV_MARKER} `;
	const parsed: Record<string, string> = {};

	for (const rawLine of stdout.split(/\r?\n/u)) {
		const markerIndex = rawLine.indexOf(prefix);
		if (markerIndex === -1) continue;
		const rest = rawLine.slice(markerIndex + prefix.length);
		const eqIndex = rest.indexOf("=");
		if (eqIndex <= 0) continue;
		const key = rest.slice(0, eqIndex);
		if (!allowed.has(key)) continue;
		const value = rest.slice(eqIndex + 1).trim();
		if (value !== "") {
			parsed[key] = value;
		}
	}

	return parsed;
}

function candidatePosixShells(processEnv: NodeJS.ProcessEnv): string[] {
	const candidates = [
		processEnv.SHELL?.trim(),
		"/bin/zsh",
		"/bin/bash",
		"/usr/bin/zsh",
		"/usr/bin/bash",
	].filter((candidate): candidate is string => Boolean(candidate));

	const seen = new Set<string>();
	return candidates.filter((candidate) => {
		if (seen.has(candidate)) return false;
		seen.add(candidate);
		return existsSync(candidate);
	});
}

function buildPosixProbeScript(keys: readonly string[]): string {
	// Validates keys are safe shell identifiers before interpolation.
	const safeKeys = keys.filter((key) => /^[A-Z0-9_]+$/u.test(key));
	const list = safeKeys.join(" ");
	return [
		`for name in ${list}; do`,
		`  val="$(printenv "$name" 2>/dev/null || true)"`,
		`  if [ -n "$val" ]; then`,
		`    printf '%s %s=%s\\n' '${SHELL_ENV_MARKER}' "$name" "$val"`,
		`  fi`,
		`done`,
	].join("\n");
}

/**
 * Reads selected environment variables from the user's login shell on macOS/Linux
 * (so GUI launches from Finder/DMG inherit exports from ~/.zshrc or ~/.bashrc).
 * Returns only variables not already set in `processEnv`. Never logs values.
 */
export async function readLoginShellEnv(options: {
	readonly keys: readonly string[];
	readonly processEnv?: NodeJS.ProcessEnv;
	readonly platform?: NodeJS.Platform;
	readonly timeoutMs?: number;
	readonly execRunner?: ShellExecRunner;
}): Promise<Record<string, string>> {
	const platform = options.platform ?? process.platform;
	if (platform === "win32") {
		// Windows GUI apps already inherit user environment variables in process.env.
		return {};
	}

	const processEnv = options.processEnv ?? process.env;
	const missingKeys = options.keys.filter((key) => {
		const existing = processEnv[key];
		return existing === undefined || existing.trim() === "";
	});
	if (missingKeys.length === 0) {
		return {};
	}

	const shells = options.execRunner
		? [processEnv.SHELL?.trim() || "/bin/zsh"]
		: candidatePosixShells(processEnv);
	const script = buildPosixProbeScript(missingKeys);
	const runner = options.execRunner ?? defaultShellExecRunner;
	const timeoutMs = options.timeoutMs ?? DEFAULT_PROBE_TIMEOUT_MS;

	for (const shellPath of shells) {
		try {
			const stdout = await runner(shellPath, ["-lic", script], timeoutMs);
			const found = parseMarkedShellEnvOutput(stdout, missingKeys);
			if (Object.keys(found).length > 0) {
				return found;
			}
		} catch {
			// Try next shell candidate; fall back cleanly if none succeed.
		}
	}

	return {};
}
