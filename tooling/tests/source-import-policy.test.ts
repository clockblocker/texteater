import { expect, test } from "bun:test";
import { validateSourceImports } from "../lib/source-import-policy";
import { discoverWorkspaces } from "../lib/workspaces";
import { addWorkspace, temporaryRepository, writeSource } from "./helpers";

async function issuesFor(root: string) {
	return await validateSourceImports({
		repositoryRoot: root,
		workspaces: await discoverWorkspaces(root),
	});
}

test("declared package root and export subpath imports are accepted", async () => {
	const root = await temporaryRepository();
	await addWorkspace(root, {
		exports: {
			".": "./dist/index.js",
			"./reading": "./dist/reading.js",
		},
		kind: "battery",
		name: "dumling",
	});
	const consumer = await addWorkspace(root, {
		dependencies: { dumling: "workspace:^" },
		kind: "app",
		name: "docs",
	});
	await writeSource(
		consumer,
		"src/index.ts",
		'import { x } from "dumling";\n' +
			'import { y } from "dumling/reading";\n' +
			"const example = 'import { hidden } from \"dumling/internal\"';\n",
	);

	expect(await issuesFor(root)).toEqual([]);
});

test("undeclared subpaths and cross-workspace filesystem imports are rejected", async () => {
	const root = await temporaryRepository();
	const library = await addWorkspace(root, {
		kind: "battery",
		name: "dumling",
	});
	const consumer = await addWorkspace(root, {
		dependencies: { dumling: "workspace:^" },
		kind: "app",
		name: "docs",
	});
	await writeSource(library, "src/internal.ts", "export const x = 1;\n");
	await writeSource(
		consumer,
		"src/index.ts",
		'import { x } from "dumling/src/internal";\n' +
			'import { y } from "../../../battery/dumling/src/internal";\n',
	);

	const issues = await issuesFor(root);

	expect(issues.some((issue) => issue.message.includes("#exports"))).toBe(
		true,
	);
	expect(
		issues.some((issue) =>
			issue.message.includes("relative/filesystem import"),
		),
	).toBe(true);
});

test("battery to app imports and cross-workspace cycles are rejected", async () => {
	const root = await temporaryRepository();
	const app = await addWorkspace(root, {
		dependencies: { core: "workspace:^" },
		kind: "app",
		name: "product",
	});
	const battery = await addWorkspace(root, {
		dependencies: { product: "workspace:^" },
		kind: "battery",
		name: "core",
	});
	await writeSource(app, "src/index.ts", 'import "core";\n');
	await writeSource(battery, "src/index.ts", 'import "product";\n');

	const issues = await issuesFor(root);

	expect(
		issues.some((issue) =>
			issue.message.includes("batteries cannot import apps"),
		),
	).toBe(true);
	expect(
		issues.some((issue) => issue.message.includes("cross-workspace cycle")),
	).toBe(true);
});

test("operational source cannot import Dum schema-authoring surfaces through any TypeScript import form", async () => {
	const root = await temporaryRepository();
	const dumgen = await addWorkspace(root, {
		exports: {
			".": "./dist/index.js",
			"./dangerously-heavy-schema-tree": "./dist/danger.js",
			"./model-authoring": "./dist/model-authoring.js",
			"./schema": "./dist/schema.js",
		},
		kind: "battery",
		name: "dumgen",
	});
	const consumer = await addWorkspace(root, {
		dependencies: { dumgen: "workspace:^" },
		kind: "app",
		name: "product",
	});
	await writeSource(
		consumer,
		"src/index.ts",
		'import "dumgen/schema";\n' +
			'import "dumgen/dangerously-heavy-schema-tree";\n' +
			'import "dumgen/model-authoring";\n' +
			'import type { Model } from "dumgen/schema";\n' +
			'export { schema } from "dumgen/schema";\n' +
			'export type { Model } from "dumgen/model-authoring";\n' +
			'type Schema = import("dumgen/dangerously-heavy-schema-tree").Schema;\n' +
			'void import("dumgen/schema");\n' +
			'require("dumgen/model-authoring");\n' +
			'import heavy = require("dumgen/dangerously-heavy-schema-tree");\n' +
			'export import authoring = require("dumgen/model-authoring");\n',
	);
	await writeSource(
		dumgen,
		"src/runtime.ts",
		'import type { Model } from "dumgen/schema";\n',
	);

	const issues = await issuesFor(root);

	expect(issues).toHaveLength(12);
	for (const issue of issues) {
		expect(issue.message).toContain(
			"operational source cannot import schema-authoring surfaces",
		);
	}
});

test("ordinary app tests and nested runtime docs cannot hide schema imports", async () => {
	const root = await temporaryRepository();
	await addWorkspace(root, {
		exports: {
			".": "./dist/index.js",
			"./dangerously-heavy-schema-tree": "./dist/danger.js",
			"./schema": "./dist/schema.js",
		},
		kind: "battery",
		name: "dumrel",
	});
	const consumer = await addWorkspace(root, {
		dependencies: { dumrel: "workspace:^" },
		kind: "app",
		name: "product",
	});
	await writeSource(
		consumer,
		"tests/runtime.test.ts",
		'import "dumrel/schema";\n',
	);
	await writeSource(
		consumer,
		"src/docs/runtime.ts",
		'import "dumrel/dangerously-heavy-schema-tree";\n',
	);

	const issues = await issuesFor(root);

	expect(issues).toHaveLength(2);
	expect(
		issues.every((issue) => issue.message.includes("operational source")),
	).toBe(true);
});

test("tests and package code generators may import explicit schema-authoring surfaces", async () => {
	const root = await temporaryRepository();
	await addWorkspace(root, {
		exports: {
			".": "./dist/index.js",
			"./dangerously-heavy-schema-tree": "./dist/danger.js",
			"./schema": "./dist/schema.js",
		},
		kind: "battery",
		name: "dumling",
	});
	const app = await addWorkspace(root, {
		dependencies: { dumling: "workspace:^" },
		kind: "app",
		name: "docs",
	});
	const battery = await addWorkspace(root, {
		dependencies: { dumling: "workspace:^" },
		kind: "battery",
		name: "consumer",
	});
	await writeSource(
		app,
		"tests/schema.test.ts",
		'import "dumling/dangerously-heavy-schema-tree";\n',
	);
	await writeSource(
		battery,
		"codegen/artifacts.ts",
		'import "dumling/schema";\n',
	);

	expect(await issuesFor(root)).toEqual([]);
});

test("only generators, scripts and tests may load dumling/codegen", async () => {
	const root = await temporaryRepository();
	const dumling = await addWorkspace(root, {
		exports: {
			".": "./dist/index.js",
			"./codegen": "./codegen/index.ts",
		},
		kind: "battery",
		name: "dumling",
	});
	const consumer = await addWorkspace(root, {
		dependencies: { dumling: "workspace:^" },
		kind: "battery",
		name: "dumrel",
	});
	await writeSource(
		dumling,
		"codegen/index.ts",
		"export const routes = [];\n",
	);
	for (const path of [
		"codegen/generate.ts",
		"scripts/report.ts",
		"tests/routes.test.ts",
	])
		await writeSource(consumer, path, 'import "dumling/codegen";\n');
	await writeSource(
		consumer,
		"src/types.ts",
		'import type { DumlingRoute } from "dumling/codegen";\n',
	);
	await writeSource(consumer, "src/index.ts", 'import "dumling/codegen";\n');
	await writeSource(
		dumling,
		"src/index.ts",
		'import { routes } from "../codegen/index";\n',
	);

	const issues = await issuesFor(root);

	expect(
		issues.map(({ file, message }) => [file, message.split(":")[0]]),
	).toEqual([
		[
			"battery/dumling/src/index.ts",
			"dumling-runtime-does-not-import-codegen",
		],
		[
			"battery/dumrel/src/index.ts",
			"only code generators, scripts and tests may load a codegen-only entry",
		],
	]);
});

test("runtime code may load only dumcorpus/inventories, dumcorpus/inflection or dumcorpus/adposition-cases, and name any corpus type", async () => {
	const root = await temporaryRepository();
	await addWorkspace(root, {
		exports: {
			".": "./dist/index.js",
			"./adposition-cases": "./dist/adposition-cases.js",
			"./inflection": "./dist/inflection.js",
			"./inventories": "./dist/inventories.js",
			"./runtime": "./dist/runtime.js",
			"./types": "./dist/types.js",
		},
		kind: "battery",
		name: "dumcorpus",
	});
	const dependencies = { dumcorpus: "workspace:^" };
	const dumdict = await addWorkspace(root, {
		dependencies,
		kind: "battery",
		name: "dumdict",
	});
	const dumgen = await addWorkspace(root, {
		dependencies,
		kind: "battery",
		name: "dumgen",
	});
	const webApp = await addWorkspace(root, {
		dependencies,
		kind: "app",
		name: "@texteater/web",
	});
	const inventories =
		'import { authoredFor } from "dumcorpus/inventories";\n';
	const inflection =
		'import { inflectionPackFor } from "dumcorpus/inflection";\n';
	const adpositionCases =
		'import { frameAdpositionCaseIssues } from "dumcorpus/adposition-cases";\n';
	const runtime = 'import { checkIfGrundform } from "dumcorpus/runtime";\n';
	const types = 'import type { CitingPrompt } from "dumcorpus/types";\n';
	const gold = 'import { loadSpecRecords } from "dumcorpus";\n';
	for (const [workspace, path] of [
		[dumdict, "src/validation-semantics.ts"],
		[dumgen, "src/resolve/grammar.ts"],
		[webApp, "convex/persistence.ts"],
	] as const)
		await writeSource(
			workspace,
			path,
			inventories + inflection + adpositionCases + runtime + types,
		);
	// Development and evaluation code may read the gold.
	for (const [workspace, path] of [
		[dumgen, "lab/evaluation/spec-corpus/gold.ts"],
		[dumgen, "lab/segmentation/harness/round.ts"],
		[dumgen, "cli/evaluate.ts"],
		[dumgen, "tests/resolve/prompts.test.ts"],
		[webApp, "src/notes/render.test.ts"],
	] as const)
		await writeSource(workspace, path, gold);
	for (const [workspace, path] of [
		[dumdict, "src/index.ts"],
		[dumgen, "src/knowledge/produce.ts"],
		[webApp, "convex/schema.ts"],
		[webApp, "server/session.ts"],
		[webApp, "src/notes/render.ts"],
	] as const)
		await writeSource(workspace, path, gold);
	await writeSource(
		dumgen,
		"src/index.ts",
		'export { rules } from "dumcorpus";\nimport "dumcorpus/types";\n',
	);

	const issues = await issuesFor(root);

	expect(
		issues.map(({ file, specifier }) => `${file} ${specifier}`).toSorted(),
	).toEqual([
		"app/web/convex/schema.ts dumcorpus",
		"app/web/server/session.ts dumcorpus",
		"app/web/src/notes/render.ts dumcorpus",
		"battery/dumdict/src/index.ts dumcorpus",
		"battery/dumgen/src/index.ts dumcorpus",
		"battery/dumgen/src/index.ts dumcorpus/types",
		"battery/dumgen/src/knowledge/produce.ts dumcorpus",
	]);
	for (const issue of issues)
		expect(issue.message).toStartWith(
			"runtime code may load only dumcorpus/inventories or dumcorpus/inflection",
		);
});

test("tooling imports a package through its exports and reaches into one only from the allowlist", async () => {
	const root = await temporaryRepository();
	const dumling = await addWorkspace(root, {
		exports: {
			".": "./dist/index.js",
			"./validation": "./dist/validation.js",
		},
		kind: "battery",
		name: "dumling",
	});
	const dumdict = await addWorkspace(root, {
		kind: "battery",
		name: "dumdict",
	});
	await writeSource(dumling, "src/internal.ts", "export const x = 1;\n");
	await writeSource(
		dumdict,
		"src/parsing/validation-operations.ts",
		"export const y = 1;\n",
	);
	// Undeclared in the root manifest, which tooling needn't declare.
	await writeSource(
		root,
		"tooling/check.ts",
		'import { a } from "dumling";\n' +
			'import { b } from "dumling/validation";\n' +
			'import { c } from "dumling/src/internal";\n' +
			'import { d } from "../battery/dumling/src/internal";\n',
	);
	// A reach toolingReaches lists.
	await writeSource(
		root,
		"tooling/tests/linked-validation.test.ts",
		'import { y } from "../../battery/dumdict/src/parsing/validation-operations";\n',
	);

	expect(
		(await issuesFor(root)).map(
			({ file, message, specifier }) =>
				`${file} ${specifier}: ${message}`,
		),
	).toEqual([
		"tooling/check.ts dumling/src/internal: ./src/internal is not declared by dumling#exports",
		"tooling/check.ts ../battery/dumling/src/internal: tooling reaches into battery/dumling by path; import a declared export or list the reach in toolingReaches with a reason",
	]);
});

test("a wildcard export's source target must exist", async () => {
	const root = await temporaryRepository();
	const dumling = await addWorkspace(root, {
		exports: {
			"./schema/*": {
				bun: "./src/generated/schemas/*.ts",
				types: "./dist/generated/schemas/*.d.ts",
				import: "./dist/generated/schemas/*.js",
			},
		},
		kind: "battery",
		name: "dumling",
	});
	const dumcorpus = await addWorkspace(root, {
		exports: { "./schema/*": "./schema/*" },
		kind: "battery",
		name: "dumcorpus",
	});
	const consumer = await addWorkspace(root, {
		dependencies: { dumcorpus: "workspace:^", dumling: "workspace:^" },
		kind: "battery",
		name: "dumdict",
	});
	await writeSource(
		dumling,
		"src/generated/schemas/de/lexeme/noun.ts",
		"export const lemmaSchema = 1;\n",
	);
	await writeSource(dumcorpus, "schema/spec-record.de.json", "{}\n");
	await writeSource(
		consumer,
		"codegen/generate.ts",
		'import "dumling/schema/de/lexeme/noun";\n' +
			'import "dumling/schema/de/lexeme/does-not-exist";\n' +
			'import "dumcorpus/schema/spec-record.de.json";\n' +
			'import "dumcorpus/schema/missing.json";\n',
	);

	expect((await issuesFor(root)).map(({ message }) => message)).toEqual([
		'./schema/de/lexeme/does-not-exist matches dumling#exports "./schema/*", but its target battery/dumling/src/generated/schemas/de/lexeme/does-not-exist.ts does not exist',
		'./schema/missing.json matches dumcorpus#exports "./schema/*", but its target battery/dumcorpus/schema/missing.json does not exist',
	]);
});

test("a scoped run reports only issues touching that workspace", async () => {
	const root = await temporaryRepository();
	const library = await addWorkspace(root, {
		kind: "battery",
		name: "library",
	});
	const consumer = await addWorkspace(root, {
		dependencies: { library: "workspace:^" },
		kind: "app",
		name: "consumer",
	});
	const loner = await addWorkspace(root, { kind: "app", name: "loner" });
	// An edge into library, from consumer.
	await writeSource(
		consumer,
		"src/index.ts",
		'import { x } from "library/src/internal";\n',
	);
	// An edge out of library, and a cycle through it.
	await writeSource(library, "src/index.ts", 'import "consumer";\n');
	// An edge between two other workspaces.
	await writeSource(loner, "src/other.ts", 'import "consumer";\n');
	const workspaces = await discoverWorkspaces(root);
	const scoped = async (scope?: string) =>
		(
			await validateSourceImports({
				repositoryRoot: root,
				scope,
				workspaces,
			})
		)
			.map((issue) => `${issue.file}: ${issue.message}`)
			.sort();

	const libraryReport = await scoped("battery/library");
	const lonerReport = await scoped("app/loner");
	const all = await scoped();

	expect(libraryReport.some((line) => line.startsWith("app/consumer/"))).toBe(
		true,
	);
	expect(
		libraryReport.some((line) =>
			line.startsWith("battery/library/src/index.ts: batteries cannot"),
		),
	).toBe(true);
	expect(
		libraryReport.some((line) => line.includes("cross-workspace cycle")),
	).toBe(true);
	expect(libraryReport.some((line) => line.startsWith("app/loner/"))).toBe(
		false,
	);
	expect(lonerReport).toEqual([
		"app/loner/src/other.ts: consumer is not declared in this package manifest",
	]);
	expect(all).toEqual(
		[...new Set([...libraryReport, ...lonerReport])].sort(),
	);
});
