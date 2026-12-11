import { expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

/**
 * `convex/_generated/api.d.ts` lists every Convex module that exports public or
 * internal functions (under static codegen), and only `bunx convex codegen`
 * (or a running `convex dev`) rewrites it. Nothing else notices when it drifts:
 * a module added without regenerating is missing from `api`/`internal`, and a
 * moved or deleted one leaves a stale entry. This test compares the two lists
 * without a deployment.
 */
const convexRoot = join(import.meta.dir, "..", "convex");
const generatedApiPath = join(convexRoot, "_generated", "api.d.ts");
const REGENERATE_HINT =
	"convex/_generated/api.d.ts is out of step with convex/: run `bunx convex codegen` inside app/web (check `lsof -i :3210` first; a running `convex dev` regenerates it)";

/** The extensions Convex's bundler takes as entry points. */
const ENTRY_EXTENSIONS = [".js", ".mjs", ".cjs", ".ts", ".tsx", ".mts", ".cts"];

const SERVER_VALUE_IMPORT_PATTERN =
	/import\s*\{([^}]*)\}\s*from\s*["'][^"']*_generated\/server["']/g;
const ENDPOINT_BUILDER_NAME =
	/^(?:query|mutation|action|internalQuery|internalMutation|internalAction)$/;

function walk(directory: string): string[] {
	return readdirSync(directory).flatMap((name) => {
		if (name === "_generated" || name === "node_modules") return [];
		const path = join(directory, name);
		return statSync(path).isDirectory() ? walk(path) : [path];
	});
}

/**
 * The codegen key of one file under `convex/`, or null for a file Convex
 * skips: non-JS files, dotfiles, `schema.ts`, and names with more than one
 * dot (which covers `convex.config.ts` and `*.d.ts`).
 */
function convexModuleKey(relativePath: string): string | null {
	const base = relativePath.split("/").at(-1) ?? relativePath;
	const extension = ENTRY_EXTENSIONS.find((candidate) =>
		base.endsWith(candidate),
	);
	if (!extension) return null;
	if (base.startsWith(".") || base.startsWith("#")) return null;
	if (base === "schema.ts" || base === "schema.js") return null;
	if ((base.match(/\./g) ?? []).length > 1) return null;
	return relativePath.slice(0, -extension.length);
}

/** Whether a Convex module imports a Convex function builder (not just types) from `_generated/server`. */
function definesConvexFunctions(source: string): boolean {
	for (const match of source.matchAll(SERVER_VALUE_IMPORT_PATTERN)) {
		const specifiers = (match[1] ?? "").split(",");
		for (const raw of specifiers) {
			const trimmed = raw.trim();
			if (trimmed === "" || trimmed.startsWith("type ")) continue;
			const imported = trimmed.split(/\s+as\s+/)[0]?.trim() ?? "";
			if (ENDPOINT_BUILDER_NAME.test(imported)) return true;
		}
	}
	return false;
}

/** Module keys emitted in a static `export declare const api/internal` block. */
function staticApiSectionKeys(
	source: string,
	section: "api" | "internal",
): string[] {
	const header = `export declare const ${section}: {`;
	const start = source.indexOf(header);
	if (start === -1) return [];
	const rest = source.slice(start + header.length);
	const nextExport = rest.indexOf("\nexport declare const ");
	const block = nextExport === -1 ? rest : rest.slice(0, nextExport);
	const keys = new Set<string>();
	const stack: string[] = [];
	for (const line of block.split("\n")) {
		const fnMatch = line.match(
			/^(\s+)(?:"([^"]+)"|([\w$]+)):\s*FunctionReference</,
		);
		if (fnMatch) {
			const depth = (fnMatch[1]?.length ?? 0) / 2 - 1;
			if (depth >= 1) keys.add(stack.slice(0, depth).join("/"));
			continue;
		}
		const objMatch = line.match(/^(\s+)(?:"([^"]+)"|([\w$]+)):\s*\{$/);
		if (objMatch) {
			const depth = (objMatch[1]?.length ?? 0) / 2 - 1;
			stack.length = depth;
			stack.push(objMatch[2] ?? objMatch[3] ?? "");
		}
	}
	return [...keys];
}

/** The module keys declared in `api.d.ts` (static `api`/`internal` or dynamic `ApiFromModules`). */
function generatedApiKeys(source: string): string[] {
	const block = source.match(/ApiFromModules<\{([^}]*)\}>/)?.[1];
	if (block !== undefined) {
		return [...block.matchAll(/^\s*"?([\w/.-]+)"?\s*:\s*typeof\b/gm)].map(
			([, key]) => key as string,
		);
	}
	const staticKeys = [
		...new Set([
			...staticApiSectionKeys(source, "api"),
			...staticApiSectionKeys(source, "internal"),
		]),
	].sort();
	if (staticKeys.length === 0) {
		throw new Error("No generated api or ApiFromModules block found.");
	}
	return staticKeys;
}

function generatedApiDrift(
	moduleKeys: readonly string[],
	apiKeys: readonly string[],
) {
	const generated = new Set(apiKeys);
	const modules = new Set(moduleKeys);
	return {
		missing: [...modules].filter((key) => !generated.has(key)).sort(),
		stale: [...generated].filter((key) => !modules.has(key)).sort(),
	};
}

function convexModuleKeys(): string[] {
	return walk(convexRoot).flatMap((path) => {
		const key = convexModuleKey(
			relative(convexRoot, path).split(sep).join("/"),
		);
		if (key === null) return [];
		return definesConvexFunctions(readFileSync(path, "utf8")) ? [key] : [];
	});
}

test("convex/_generated/api.d.ts lists exactly the Convex endpoint modules under convex/", () => {
	const drift = generatedApiDrift(
		convexModuleKeys(),
		generatedApiKeys(readFileSync(generatedApiPath, "utf8")),
	);
	expect(drift, REGENERATE_HINT).toEqual({ missing: [], stale: [] });
});

test("the drift check maps paths to codegen keys and catches both directions", () => {
	expect(convexModuleKey("modules/notes/relationNeighborhood.ts")).toBe(
		"modules/notes/relationNeighborhood",
	);
	expect(convexModuleKey("schema.ts")).toBeNull();
	expect(convexModuleKey("convex.config.ts")).toBeNull();
	expect(convexModuleKey("tsconfig.json")).toBeNull();

	const apiKeys = generatedApiKeys(`export declare const api: {
  scrolls: {
    list: FunctionReference<"query", "public", {}, null>;
  };
};
export declare const internal: {
  dumdictStorage: {
    queries: {
      load: FunctionReference<"query", "internal", {}, null>;
    };
  };
};`);
	expect(apiKeys).toEqual(["dumdictStorage/queries", "scrolls"]);
	expect(
		generatedApiDrift(
			[...apiKeys, "model/x"],
			apiKeys.filter((key) => key !== "scrolls"),
		),
	).toEqual({ missing: ["model/x", "scrolls"], stale: [] });
	expect(generatedApiDrift(["scrolls"], ["scrolls", "model/gone"])).toEqual({
		missing: [],
		stale: ["model/gone"],
	});
});
