import { spawnSync } from "node:child_process";
import {
	chmodSync,
	existsSync,
	mkdirSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_CONVEX_BACKEND_VERSION =
	process.env.TF_DESKTOP_CONVEX_BACKEND_VERSION ??
	"precompiled-2026-11-21-cf39368";

export type TargetPlatform = "mac" | "win" | "linux";
export type TargetArch = "arm64" | "x64";

const DESKTOP_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

function convexBackendArchiveName(
	platform: TargetPlatform,
	arch: TargetArch,
): string {
	switch (platform) {
		case "mac":
			return arch === "arm64"
				? "convex-local-backend-aarch64-apple-darwin.zip"
				: "convex-local-backend-x86_64-apple-darwin.zip";
		case "linux":
			return arch === "arm64"
				? "convex-local-backend-aarch64-unknown-linux-gnu.zip"
				: "convex-local-backend-x86_64-unknown-linux-gnu.zip";
		case "win":
			// Convex currently publishes x86_64 Windows binaries (runs natively on x64 and under emulation on ARM64).
			return "convex-local-backend-x86_64-pc-windows-msvc.zip";
	}
}

export function convexBackendExecutableName(platform: TargetPlatform): string {
	return platform === "win"
		? "convex-local-backend.exe"
		: "convex-local-backend";
}

function extractZip(zipPath: string, destinationDir: string): void {
	mkdirSync(destinationDir, { recursive: true });
	if (process.platform === "darwin") {
		const res = spawnSync("ditto", ["-x", "-k", zipPath, destinationDir], {
			stdio: "inherit",
		});
		if (res.status !== 0) {
			throw new Error(`ditto failed to extract ${zipPath}`);
		}
		return;
	}
	if (process.platform === "win32") {
		const res = spawnSync(
			"powershell",
			[
				"-NoProfile",
				"-Command",
				`Expand-Archive -LiteralPath '${zipPath.replaceAll("'", "''")}' -DestinationPath '${destinationDir.replaceAll("'", "''")}' -Force`,
			],
			{ stdio: "inherit" },
		);
		if (res.status !== 0) {
			throw new Error(`Expand-Archive failed to extract ${zipPath}`);
		}
		return;
	}
	const res = spawnSync("unzip", ["-o", zipPath, "-d", destinationDir], {
		stdio: "inherit",
	});
	if (res.status !== 0) {
		throw new Error(`unzip failed to extract ${zipPath}`);
	}
}

export async function ensureConvexBackendBinary(options: {
	readonly platform: TargetPlatform;
	readonly arch: TargetArch;
	readonly version?: string;
}): Promise<string> {
	const version = options.version ?? DEFAULT_CONVEX_BACKEND_VERSION;
	const archiveName = convexBackendArchiveName(
		options.platform,
		options.arch,
	);
	const exeName = convexBackendExecutableName(options.platform);
	const targetDir = join(
		DESKTOP_ROOT,
		".cache",
		"convex-backend",
		version,
		`${options.platform}-${options.arch}`,
	);
	const binaryPath = join(targetDir, exeName);

	if (existsSync(binaryPath)) {
		return binaryPath;
	}

	const downloadUrl = `https://github.com/get-convex/convex-backend/releases/download/${version}/${archiveName}`;
	process.stdout.write(
		`[tf-desktop] Downloading ${archiveName} (${version})...\n`,
	);

	const response = await fetch(downloadUrl);
	if (!response.ok) {
		throw new Error(
			`Failed to download Convex backend from ${downloadUrl} (HTTP ${response.status}).`,
		);
	}

	mkdirSync(targetDir, { recursive: true });
	const zipPath = join(targetDir, archiveName);
	const bytes = new Uint8Array(await response.arrayBuffer());
	writeFileSync(zipPath, bytes);

	try {
		extractZip(zipPath, targetDir);
	} finally {
		rmSync(zipPath, { force: true });
	}

	if (!existsSync(binaryPath)) {
		throw new Error(
			`Archive ${archiveName} did not contain expected binary ${exeName}.`,
		);
	}

	if (options.platform !== "win" && process.platform !== "win32") {
		chmodSync(binaryPath, 0o755);
	}

	process.stdout.write(
		`[tf-desktop] Cached Convex backend at ${binaryPath}\n`,
	);
	return binaryPath;
}

export function detectHostPlatform(): TargetPlatform {
	if (process.platform === "darwin") return "mac";
	if (process.platform === "win32") return "win";
	return "linux";
}

export function detectHostArch(): TargetArch {
	return process.arch === "arm64" ? "arm64" : "x64";
}

const DEFAULT_WINDOWS_NODE_VERSION =
	process.env.TF_DESKTOP_WIN_NODE_VERSION ?? "24.19.0";

/**
 * Downloads the standalone Node.js `node.exe` binary for Windows packaging.
 * Rust's `Command::new("node")` on Windows resolves `.exe` directly rather than `.cmd`
 * shims, so bundling `node.exe` guarantees Convex `"use node"` actions run on machines
 * without a global Node.js installation.
 */
export async function ensureWindowsNodeBinary(
	arch: TargetArch,
	version = DEFAULT_WINDOWS_NODE_VERSION,
): Promise<string> {
	const nodeArch = arch === "arm64" ? "win-arm64" : "win-x64";
	const targetDir = join(
		DESKTOP_ROOT,
		".cache",
		"node-runtime",
		`v${version}`,
		nodeArch,
	);
	const exePath = join(targetDir, "node.exe");
	if (existsSync(exePath)) {
		return exePath;
	}

	const url = `https://nodejs.org/dist/v${version}/${nodeArch}/node.exe`;
	process.stdout.write(
		`[tf-desktop] Downloading Windows Node.js runtime (${url})...\n`,
	);
	const response = await fetch(url);
	if (!response.ok) {
		throw new Error(
			`Failed to download Windows node.exe from ${url} (HTTP ${response.status}).`,
		);
	}
	mkdirSync(targetDir, { recursive: true });
	writeFileSync(exePath, new Uint8Array(await response.arrayBuffer()));
	process.stdout.write(
		`[tf-desktop] Cached Windows node.exe at ${exePath}\n`,
	);
	return exePath;
}
