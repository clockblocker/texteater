import { spawnSync } from "node:child_process";
import {
	chmodSync,
	existsSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);

function platformElectronRelPath(): string {
	switch (process.platform) {
		case "darwin":
			return "Electron.app/Contents/MacOS/Electron";
		case "win32":
			return "electron.exe";
		case "linux":
			return "electron";
		default:
			throw new Error(`Unsupported host platform: ${process.platform}`);
	}
}

export function ensureElectronRuntime(): string {
	const electronPkgPath = require.resolve("electron/package.json");
	const electronDir = dirname(electronPkgPath);
	const relPath = platformElectronRelPath();
	const binaryPath = join(electronDir, "dist", relPath);

	if (!existsSync(binaryPath)) {
		rmSync(join(electronDir, "dist"), { recursive: true, force: true });
		const nodeExecutable =
			process.env.npm_node_execpath ??
			(process.platform === "win32" ? "node.exe" : "node");
		const installResult = spawnSync(
			nodeExecutable,
			[join(electronDir, "install.js")],
			{ stdio: "inherit" },
		);
		if (installResult.status !== 0 || !existsSync(binaryPath)) {
			throw new Error(
				`Failed to install Electron runtime via electron/install.js (exit ${installResult.status ?? "unknown"}).`,
			);
		}
	}

	if (process.platform !== "win32") {
		chmodSync(binaryPath, 0o755);
	}

	const pathTxt = join(electronDir, "path.txt");
	const current = existsSync(pathTxt) ? readFileSync(pathTxt, "utf8") : "";
	if (current !== relPath) {
		writeFileSync(pathTxt, relPath, "utf8");
	}

	return binaryPath;
}

if (
	process.argv[1] &&
	pathToFileURL(process.argv[1]).href === import.meta.url
) {
	const resolved = ensureElectronRuntime();
	process.stdout.write(`${resolved}\n`);
}
