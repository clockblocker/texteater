import { spawnSync } from "node:child_process";
import {
	chmodSync,
	copyFileSync,
	cpSync,
	existsSync,
	mkdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildConvexBundle } from "./build-convex-bundle.ts";
import { buildElectron } from "./build-electron.ts";
import { buildIcons } from "./build-icons.ts";
import {
	convexBackendExecutableName,
	detectHostArch,
	detectHostPlatform,
	ensureConvexBackendBinary,
	ensureWindowsNodeBinary,
	type TargetArch,
	type TargetPlatform,
} from "./convex-binary.ts";
import { ensureElectronRuntime } from "./ensure-electron-runtime.ts";

const DESKTOP_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const REPO_ROOT = dirname(dirname(DESKTOP_ROOT));
const TF_DEMO_DIR = join(REPO_ROOT, "app", "tf-demo");

interface PackageArgs {
	readonly platform: TargetPlatform;
	readonly arch: TargetArch;
	readonly dirOnly: boolean;
	readonly signed: boolean;
}

function parseArgs(argv: readonly string[]): PackageArgs {
	let platform: TargetPlatform | undefined;
	let arch: TargetArch | undefined;
	let dirOnly = false;
	let signed = false;

	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i];
		if (arg === "--platform") {
			const val = argv[++i];
			if (val !== "mac" && val !== "win" && val !== "linux") {
				throw new Error(
					`Invalid --platform "${val ?? ""}". Expected mac, win, or linux.`,
				);
			}
			platform = val;
		} else if (arg === "--arch") {
			const val = argv[++i];
			if (val !== "arm64" && val !== "x64") {
				throw new Error(
					`Invalid --arch "${val ?? ""}". Expected arm64 or x64.`,
				);
			}
			arch = val;
		} else if (arg === "--dir") {
			dirOnly = true;
		} else if (arg === "--signed") {
			signed = true;
		} else {
			throw new Error(`Unknown argument: ${arg}`);
		}
	}

	const resolvedPlatform = platform ?? detectHostPlatform();
	const resolvedArch =
		arch ?? (resolvedPlatform === "win" ? "x64" : detectHostArch());

	return {
		platform: resolvedPlatform,
		arch: resolvedArch,
		dirOnly,
		signed,
	};
}

function readDesktopVersion(): string {
	const pkg = JSON.parse(
		readFileSync(join(DESKTOP_ROOT, "package.json"), "utf8"),
	) as { version?: string };
	return pkg.version ?? "0.1.0";
}

function buildElectronBuilderConfig(options: {
	readonly platform: TargetPlatform;
	readonly version: string;
	readonly stageDir: string;
	readonly resourcesDir: string;
	readonly outputDir: string;
	readonly signed: boolean;
}): Record<string, unknown> {
	const config: Record<string, unknown> = {
		appId: "com.texteater.textfresser",
		productName: "Textfresser",
		// biome-ignore lint/suspicious/noTemplateCurlyInString: electron-builder artifact template placeholder
		artifactName: "Textfresser-${version}-${arch}.${ext}",
		asar: true,
		publish: null,
		npmRebuild: false,
		directories: {
			app: options.stageDir,
			buildResources: options.resourcesDir,
			output: options.outputDir,
		},
		files: ["package.json", "dist/**/*", "renderer/**/*"],
		extraResources: [
			{
				from: join(options.stageDir, "extra-resources", "bin"),
				to: "bin",
			},
			{
				from: join(options.stageDir, "extra-resources", "convex"),
				to: "convex",
			},
			...(options.platform === "win"
				? [
						{
							from: join(
								options.stageDir,
								"extra-resources",
								"node-bin",
							),
							to: "node-bin",
						},
					]
				: []),
		],
	};

	if (options.platform === "mac") {
		config.mac = {
			target: ["dmg", "zip"],
			icon: "icon.icns",
			category: "public.app-category.education",
			hardenedRuntime: options.signed,
			gatekeeperAssess: false,
			...(options.signed ? {} : { identity: null }),
		};
		config.dmg = {
			title: `Textfresser ${options.version}`,
			contents: [
				{ x: 160, y: 180, type: "file" },
				{ x: 440, y: 180, type: "link", path: "/Applications" },
			],
			window: { width: 600, height: 360 },
		};
	}

	if (options.platform === "win") {
		config.win = {
			target: ["nsis"],
			icon: "icon.ico",
			signAndEditExecutable: options.signed,
		};
		config.nsis = {
			oneClick: false,
			allowToChangeInstallationDirectory: true,
			perMachine: false,
			createDesktopShortcut: true,
			createStartMenuShortcut: true,
			// biome-ignore lint/suspicious/noTemplateCurlyInString: electron-builder artifact template placeholder
			artifactName: "Textfresser-${version}-${arch}-Setup.${ext}",
		};
	}

	return config;
}

const args = parseArgs(process.argv.slice(2));
const version = readDesktopVersion();

process.stdout.write(
	`[tf-desktop] Packaging Textfresser v${version} for ${args.platform}-${args.arch}${args.dirOnly ? " (--dir)" : ""}...\n`,
);

if (args.platform === detectHostPlatform()) {
	ensureElectronRuntime();
}

// 1. Build Vite renderer from app/tf-demo
process.stdout.write("[tf-desktop] Building @texteater/tf-demo renderer...\n");
const demoBuild = spawnSync(process.execPath, ["run", "build:package"], {
	cwd: TF_DEMO_DIR,
	stdio: "inherit",
});
if (demoBuild.status !== 0) {
	throw new Error("@texteater/tf-demo build failed.");
}

// 2. Build pre-compiled Convex push bundle
const convexBundle = buildConvexBundle();

// 3. Build Electron main/preload/settings bundles
await buildElectron();

// 4. Fetch target platform/arch convex-local-backend binary
const convexBinaryPath = await ensureConvexBackendBinary({
	platform: args.platform,
	arch: args.arch,
});

// 5. Build platform icons
const buildResourcesDir = join(DESKTOP_ROOT, "build-resources");
buildIcons(buildResourcesDir);

// 6. Stage a clean dependency-free Electron app directory (main + preload are self-contained bundles)
const stageDir = join(DESKTOP_ROOT, ".stage", `${args.platform}-${args.arch}`);
rmSync(stageDir, { recursive: true, force: true });
mkdirSync(stageDir, { recursive: true });

writeFileSync(
	join(stageDir, "package.json"),
	`${JSON.stringify(
		{
			name: "textfresser-desktop",
			productName: "Textfresser",
			version,
			description: "Local-first Textfresser desktop app",
			author: "Texteater",
			main: "dist/main.cjs",
			private: true,
		},
		null,
		2,
	)}\n`,
);

cpSync(join(DESKTOP_ROOT, "dist"), join(stageDir, "dist"), {
	recursive: true,
	filter: (src) => !src.endsWith(`${join("dist", "convex")}`),
});
cpSync(join(TF_DEMO_DIR, "dist"), join(stageDir, "renderer"), {
	recursive: true,
});

const stagedBinDir = join(stageDir, "extra-resources", "bin");
const stagedConvexDir = join(stageDir, "extra-resources", "convex");
mkdirSync(stagedBinDir, { recursive: true });
mkdirSync(stagedConvexDir, { recursive: true });

const stagedBinaryPath = join(
	stagedBinDir,
	convexBackendExecutableName(args.platform),
);
copyFileSync(convexBinaryPath, stagedBinaryPath);
if (args.platform !== "win" && process.platform !== "win32") {
	chmodSync(stagedBinaryPath, 0o755);
}

copyFileSync(
	convexBundle.bundlePath,
	join(stagedConvexDir, "push-request.json.br"),
);
copyFileSync(convexBundle.manifestPath, join(stagedConvexDir, "manifest.json"));

if (args.platform === "win") {
	const winNodeExe = await ensureWindowsNodeBinary(args.arch);
	const stagedNodeDir = join(stageDir, "extra-resources", "node-bin");
	mkdirSync(stagedNodeDir, { recursive: true });
	copyFileSync(winNodeExe, join(stagedNodeDir, "node.exe"));
}

// 7. Write electron-builder config and invoke electron-builder
const outputDir = join(DESKTOP_ROOT, "out", `${args.platform}-${args.arch}`);
rmSync(outputDir, { recursive: true, force: true });
mkdirSync(outputDir, { recursive: true });

const builderConfig = buildElectronBuilderConfig({
	platform: args.platform,
	version,
	stageDir,
	resourcesDir: buildResourcesDir,
	outputDir,
	signed: args.signed,
});
const configPath = join(stageDir, "electron-builder.json");
writeFileSync(configPath, `${JSON.stringify(builderConfig, null, 2)}\n`);

const platformFlag =
	args.platform === "mac"
		? "--mac"
		: args.platform === "win"
			? "--win"
			: "--linux";
const archFlag = args.arch === "arm64" ? "--arm64" : "--x64";

const electronBuilderBin = join(
	REPO_ROOT,
	"node_modules",
	".bin",
	process.platform === "win32" ? "electron-builder.cmd" : "electron-builder",
);
if (!existsSync(electronBuilderBin)) {
	throw new Error(`Missing electron-builder binary at ${electronBuilderBin}`);
}

const builderArgs = [
	"--config",
	configPath,
	platformFlag,
	archFlag,
	...(args.dirOnly ? ["--dir"] : []),
	"--publish",
	"never",
];

process.stdout.write(
	`[tf-desktop] Running electron-builder ${builderArgs.join(" ")}\n`,
);
const builderEnv: NodeJS.ProcessEnv = {
	...process.env,
	...(args.signed ? {} : { CSC_IDENTITY_AUTO_DISCOVERY: "false" }),
};

// Run electron-builder under Node 24 (electron-builder expects Node runtime APIs).
const nodeBinDir = join(REPO_ROOT, "node_modules", "node", "bin");
if (existsSync(nodeBinDir)) {
	builderEnv.PATH = `${nodeBinDir}${process.platform === "win32" ? ";" : ":"}${builderEnv.PATH ?? ""}`;
}

const builderResult = spawnSync(electronBuilderBin, builderArgs, {
	cwd: DESKTOP_ROOT,
	stdio: "inherit",
	env: builderEnv,
});
if (builderResult.status !== 0) {
	throw new Error(
		`electron-builder failed with exit code ${builderResult.status ?? "unknown"}.`,
	);
}

process.stdout.write(
	`[tf-desktop] Package complete! Artifacts in ${outputDir}\n`,
);
