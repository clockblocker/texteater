import { spawn, spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildConvexBundle } from "./build-convex-bundle.ts";
import { buildElectron } from "./build-electron.ts";
import {
	detectHostArch,
	detectHostPlatform,
	ensureConvexBackendBinary,
} from "./convex-binary.ts";
import { ensureElectronRuntime } from "./ensure-electron-runtime.ts";

const DESKTOP_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const REPO_ROOT = dirname(dirname(DESKTOP_ROOT));
const TF_DEMO_DIR = join(REPO_ROOT, "app", "tf-demo");

const electronExe = ensureElectronRuntime();
const convexBinary = await ensureConvexBackendBinary({
	platform: detectHostPlatform(),
	arch: detectHostArch(),
});

if (!process.env.TF_DESKTOP_DEV_SERVER_URL) {
	process.stdout.write(
		"[tf-desktop] Building @texteater/tf-demo renderer...\n",
	);
	const demoBuild = spawnSync(process.execPath, ["run", "build:package"], {
		cwd: TF_DEMO_DIR,
		stdio: "inherit",
	});
	if (demoBuild.status !== 0) {
		throw new Error("@texteater/tf-demo build failed.");
	}
}

buildConvexBundle();
await buildElectron();

const devEnv: NodeJS.ProcessEnv = {
	...process.env,
	TF_DESKTOP_RENDERER_DIR: join(TF_DEMO_DIR, "dist"),
	TF_DESKTOP_CONVEX_BINARY: convexBinary,
	TF_DESKTOP_CONVEX_BUNDLE_DIR: join(DESKTOP_ROOT, "dist", "convex"),
};
delete devEnv.ELECTRON_RUN_AS_NODE;

process.stdout.write("[tf-desktop] Launching Electron...\n");
const child = spawn(electronExe, [join(DESKTOP_ROOT, "dist", "main.cjs")], {
	stdio: "inherit",
	env: devEnv,
});

const exitCode = await new Promise<number>((resolveExit) => {
	child.once("exit", (code) => resolveExit(code ?? 0));
});
process.exit(exitCode);
