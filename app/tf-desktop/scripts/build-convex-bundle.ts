import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { brotliCompressSync, constants as zlibConstants } from "node:zlib";
import type { ConvexBundleManifest } from "../src/shared/config-schema.ts";

const DESKTOP_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const REPO_ROOT = dirname(dirname(DESKTOP_ROOT));
const TF_DEMO_DIR = join(REPO_ROOT, "app", "tf-demo");

export interface BuiltConvexBundle {
	readonly bundlePath: string;
	readonly manifestPath: string;
	readonly manifest: ConvexBundleManifest;
}

export function buildConvexBundle(
	outputDir = join(DESKTOP_ROOT, "dist", "convex"),
): BuiltConvexBundle {
	mkdirSync(outputDir, { recursive: true });
	const tmpBase = join(
		tmpdir(),
		`tf-desktop-convex-push-${process.pid}-${Date.now()}`,
	);
	const tmpJsonPath = `${tmpBase}.json`;

	try {
		process.stdout.write(
			"[tf-desktop] Compiling Convex functions from app/tf-demo...\n",
		);
		const result = spawnSync(
			process.execPath,
			[
				"x",
				"convex",
				"deploy",
				"--url",
				"http://127.0.0.1:1",
				"--admin-key",
				"placeholder|00",
				"--yes",
				"--typecheck=disable",
				"--codegen=disable",
				"--push-all-modules",
				"--write-push-request",
				tmpBase,
			],
			{
				cwd: TF_DEMO_DIR,
				stdio: "inherit",
				env: {
					...process.env,
					CONVEX_AGENT_MODE: "anonymous",
				},
			},
		);

		if (result.status !== 0) {
			throw new Error(
				`convex deploy --write-push-request failed (exit ${result.status ?? "unknown"}).`,
			);
		}

		const payload = JSON.parse(readFileSync(tmpJsonPath, "utf8")) as Record<
			string,
			unknown
		>;
		// Never bake any placeholder admin key into the distributed bundle.
		payload.adminKey = "";
		payload.dryRun = false;

		const appDefinition = payload.appDefinition as
			| {
					readonly changedModules?: readonly unknown[];
					readonly udfServerVersion?: string;
			  }
			| undefined;

		const canonicalJson = JSON.stringify(payload);
		const sha256 = createHash("sha256").update(canonicalJson).digest("hex");
		const compressed = brotliCompressSync(
			Buffer.from(canonicalJson, "utf8"),
			{
				params: {
					[zlibConstants.BROTLI_PARAM_MODE]:
						zlibConstants.BROTLI_MODE_TEXT,
					[zlibConstants.BROTLI_PARAM_QUALITY]: 9,
				},
			},
		);

		const bundlePath = join(outputDir, "push-request.json.br");
		const manifestPath = join(outputDir, "manifest.json");
		const manifest: ConvexBundleManifest = {
			sha256,
			generatedAt: new Date().toISOString(),
			convexVersion: appDefinition?.udfServerVersion ?? "unknown",
			moduleCount: appDefinition?.changedModules?.length ?? 0,
		};

		writeFileSync(bundlePath, compressed);
		writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

		const rawKb = (Buffer.byteLength(canonicalJson) / 1024).toFixed(0);
		const brKb = (compressed.byteLength / 1024).toFixed(0);
		process.stdout.write(
			`[tf-desktop] Wrote Convex bundle (${manifest.moduleCount} modules, ${rawKb} KiB -> ${brKb} KiB br, sha256=${sha256.slice(0, 12)})\n`,
		);

		return { bundlePath, manifestPath, manifest };
	} finally {
		rmSync(tmpJsonPath, { force: true });
	}
}

if (
	process.argv[1] &&
	pathToFileURL(process.argv[1]).href === import.meta.url
) {
	buildConvexBundle();
}
