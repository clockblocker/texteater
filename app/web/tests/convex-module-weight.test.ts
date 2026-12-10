import { expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { build } from "esbuild";

/**
 * Every Convex query or mutation module is evaluated in a fresh V8 context per
 * call, so a request costs roughly hops × module weight. Two budgets keep that
 * weight structural rather than accidental:
 *
 * - No isolate module may reach the generation runtime (Effect, promptsmith or
 *   Dumgen's segmenter) or the authored inventory catalog (`dumcorpus/inventories`).
 *   Only "use node" actions load those; isolates read authored catalog data
 *   from indexed Convex tables via `AuthoredCatalogPort` (#1385).
 * - Bytes from the Dum packages are budgeted separately from the rest and stay
 *   O(1) with respect to authored inventories.
 */
// Budgeted for 4 language packs (de, en, he, nl) in Dum validation + pure runtime helpers
// (no inventories; ADR 0059 added converse/causativeOf/passiveOf, mixed targets, pragmatics,
// composite government projection, split reading removal, and script-aware shadow matching).
const MAX_DUM_PACKAGE_BYTES = 880 * 1024;
const MAX_OTHER_BYTES = 680 * 1024;
const FORBIDDEN_INPUTS = [
	/node_modules\/effect\//,
	/node_modules\/promptsmith\//,
	/battery\/promptsmith\//,
	/\/dumgen\/(?:dist|src)\//,
	/\/dumcorpus\/(?:dist|src)\/inventories\b/,
	/\/dumcorpus\/(?:dist|src)\/guides\b/,
	/\/zod\//,
	/node_modules\/better-auth\//,
	/node_modules\/@convex-dev\/better-auth\//,
];
const DUM_PACKAGE_INPUT =
	/\/(?:common-utils|dumcorpus|dumdict|dumling|dumrel)\/(?:dist|src)\//;
/**
 * Convex bundles workspace packages from their source ("convex" export
 * condition). A built copy beside it would load the same package twice.
 */
const BUILT_WORKSPACE_INPUT = /\/battery\/[^/]+\/dist\//;

/**
 * Better Auth's HTTP endpoints (`auth.ts`, `http.ts`) bundle `better-auth` and
 * its internal Zod dependency (~3.9 MB source). They are only loaded for
 * `/api/auth/*` HTTP requests and are forbidden from every hot query/mutation
 * isolate via `FORBIDDEN_INPUTS`.
 */
const BETTER_AUTH_HTTP_MODULES = new Set([
	"auth.ts",
	"http.ts",
	"auth.config.ts",
	"convex.config.ts",
]);
const BETTER_AUTH_ALLOWED_PATTERNS = new Set([
	"\\/zod\\/",
	"node_modules\\/better-auth\\/",
	"node_modules\\/@convex-dev\\/better-auth\\/",
]);
const MAX_AUTH_HTTP_BYTES = 4500 * 1024;

const convexRoot = join(import.meta.dir, "..", "convex");

function walk(directory: string): string[] {
	return readdirSync(directory).flatMap((name) => {
		if (name === "_generated" || name === "node_modules") return [];
		const path = join(directory, name);
		if (statSync(path).isDirectory()) return walk(path);
		return name.endsWith(".ts") ? [path] : [];
	});
}

const isolateModules = walk(convexRoot).filter(
	(path) => !readFileSync(path, "utf8").startsWith('"use node"'),
);

test("isolate-side Convex modules stay light and never load the generation runtime", async () => {
	const overweight: string[] = [];
	const leaking: string[] = [];
	const built: string[] = [];
	for (const path of isolateModules) {
		const result = await build({
			entryPoints: [path],
			bundle: true,
			platform: "browser",
			format: "esm",
			conditions: ["convex", "module"],
			write: false,
			metafile: true,
			logLevel: "silent",
			target: "esnext",
		});
		const name = relative(convexRoot, path);
		const isAuthHttpModule = BETTER_AUTH_HTTP_MODULES.has(name);
		const inputs = Object.entries(result.metafile.inputs);
		const leaks = FORBIDDEN_INPUTS.flatMap((pattern) =>
			(!isAuthHttpModule ||
				!BETTER_AUTH_ALLOWED_PATTERNS.has(pattern.source)) &&
			inputs.some(([input]) => pattern.test(input))
				? [String(pattern)]
				: [],
		);
		if (leaks.length) leaking.push(`${name}: ${leaks.join(", ")}`);
		const builtInputs = inputs.filter(([input]) =>
			BUILT_WORKSPACE_INPUT.test(input),
		);
		if (builtInputs.length) built.push(`${name}: ${builtInputs[0]?.[0]}`);
		let dumBytes = 0;
		let otherBytes = 0;
		for (const [input, { bytes }] of inputs) {
			if (DUM_PACKAGE_INPUT.test(input)) dumBytes += bytes;
			else otherBytes += bytes;
		}
		const maxOtherBytes = isAuthHttpModule
			? MAX_AUTH_HTTP_BYTES
			: MAX_OTHER_BYTES;
		if (dumBytes > MAX_DUM_PACKAGE_BYTES || otherBytes > maxOtherBytes)
			overweight.push(
				`${name}: dum ${Math.round(dumBytes / 1024)} KB, other ${Math.round(otherBytes / 1024)} KB`,
			);
	}
	expect(leaking).toEqual([]);
	expect(built).toEqual([]);
	expect(overweight).toEqual([]);
}, 120_000);
