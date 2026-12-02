import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildSettingsHtml } from "../src/main/settings-window.ts";

const DESKTOP_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

async function runBunBuild(
	options: Parameters<typeof Bun.build>[0],
	label: string,
): Promise<void> {
	const result = await Bun.build(options);
	if (!result.success) {
		const logs = result.logs.map((log) => log.message).join("\n");
		throw new Error(`Bun.build failed for ${label}:\n${logs}`);
	}
}

export async function buildElectron(
	outDir = join(DESKTOP_ROOT, "dist"),
): Promise<void> {
	mkdirSync(outDir, { recursive: true });

	await Promise.all([
		runBunBuild(
			{
				entrypoints: [join(DESKTOP_ROOT, "src/main/main.ts")],
				outdir: outDir,
				naming: "main.cjs",
				target: "node",
				format: "cjs",
				external: ["electron"],
				sourcemap: "linked",
			},
			"main",
		),
		runBunBuild(
			{
				entrypoints: [join(DESKTOP_ROOT, "src/main/preload.ts")],
				outdir: outDir,
				naming: "preload.cjs",
				target: "node",
				format: "cjs",
				external: ["electron"],
				sourcemap: "linked",
			},
			"preload",
		),
		runBunBuild(
			{
				entrypoints: [
					join(DESKTOP_ROOT, "src/main/settings-preload.ts"),
				],
				outdir: outDir,
				naming: "settings-preload.cjs",
				target: "node",
				format: "cjs",
				external: ["electron"],
				sourcemap: "linked",
			},
			"settings-preload",
		),
		runBunBuild(
			{
				entrypoints: [
					join(DESKTOP_ROOT, "src/main/settings-renderer.ts"),
				],
				outdir: outDir,
				naming: "settings-renderer.js",
				target: "browser",
				format: "iife",
				sourcemap: "linked",
			},
			"settings-renderer",
		),
	]);

	writeFileSync(join(outDir, "settings.html"), buildSettingsHtml(), "utf8");
	process.stdout.write(
		`[tf-desktop] Built Electron bundles into ${outDir}\n`,
	);
}

if (
	process.argv[1] &&
	pathToFileURL(process.argv[1]).href === import.meta.url
) {
	await buildElectron();
}
