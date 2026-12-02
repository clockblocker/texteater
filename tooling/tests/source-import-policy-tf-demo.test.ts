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

async function tfDemoFixture() {
	const root = await temporaryRepository();
	const app = await addWorkspace(root, {
		kind: "app",
		name: "@texteater/tf-demo",
	});
	await writeSource(
		app,
		"tsconfig.json",
		'{\n\t// tf-demo maps `@/` to its src folder\n\t"compilerOptions": { "paths": { "@/*": ["./src/*"] } }\n}\n',
	);
	await writeSource(
		app,
		"src/notes/index.ts",
		"export const renderNote = 1;\n",
	);
	await writeSource(
		app,
		"src/notes/universal/note/render.tsx",
		"export const renderUniversalNote = 1;\n",
	);
	await writeSource(
		app,
		"convex/dumdictStorage/queries.ts",
		"export type Slice = { revision: string };\n",
	);
	await writeSource(
		app,
		"convex/model/validators.ts",
		"export const storedUnitValidator = {};\n",
	);
	return { root, app };
}

test("tf-demo's boundary rules see alias, type-only and tooling imports", async () => {
	const { root, app } = await tfDemoFixture();
	await writeSource(
		app,
		"src/views/root-only.tsx",
		'import { renderNote } from "@/notes";\n',
	);
	await writeSource(
		app,
		"src/views/deep.tsx",
		'import { renderUniversalNote } from "@/notes/universal/note/render";\n',
	);
	await writeSource(
		app,
		"tests/storage.test.ts",
		'import type { Slice } from "../convex/dumdictStorage/queries";\n',
	);
	await writeSource(
		app,
		"tooling/snapshot.ts",
		'import { renderUniversalNote } from "../src/notes/universal/note/render";\n',
	);

	const issues = await issuesFor(root);

	expect(
		issues
			.map(({ file, message }) => [file, message.split(":")[0]])
			.sort(([left = ""], [right = ""]) => left.localeCompare(right)),
	).toEqual([
		[
			"app/tf-demo/src/views/deep.tsx",
			"tf-demo-notes-hide-their-internals",
		],
		[
			"app/tf-demo/tests/storage.test.ts",
			"tf-demo-dumdict-storage-implementation-is-private",
		],
		[
			"app/tf-demo/tooling/snapshot.ts",
			"tf-demo-notes-hide-their-internals",
		],
	]);
});

test("tf-demo's server may name a Convex type but not load a Convex module, and generated code is exempt", async () => {
	const { root, app } = await tfDemoFixture();
	await writeSource(
		app,
		"server/type-only.ts",
		'import type { storedUnitValidator } from "../convex/model/validators";\n',
	);
	await writeSource(
		app,
		"server/value.ts",
		'import { storedUnitValidator } from "../convex/model/validators";\n',
	);
	await writeSource(
		app,
		"server/inline-type.ts",
		'import { type storedUnitValidator } from "../convex/model/validators";\n',
	);
	await writeSource(
		app,
		"convex/_generated/api.d.ts",
		'import type * as queries from "../dumdictStorage/queries.js";\n',
	);

	const issues = await issuesFor(root);

	expect(issues.map(({ file }) => file).sort()).toEqual([
		"app/tf-demo/server/inline-type.ts",
		"app/tf-demo/server/value.ts",
	]);
	for (const issue of issues)
		expect(issue.message).toStartWith(
			"tf-demo-server-does-not-import-convex",
		);
});

test("tf-demo's UI reaches the backend only through convex/_generated and shared/", async () => {
	const { root, app } = await tfDemoFixture();
	await writeSource(
		app,
		"convex/_generated/api.ts",
		"export const api = {};\n",
	);
	await writeSource(app, "server/rules.ts", "export const rule = 1;\n");
	await writeSource(app, "shared/contract.ts", "export const limit = 1;\n");
	await writeSource(
		app,
		"src/views/api.tsx",
		'import { api } from "../../convex/_generated/api";\nimport { limit } from "../../shared/contract";\n',
	);
	await writeSource(
		app,
		"src/views/model-type.tsx",
		'import type { storedUnitValidator } from "../../convex/model/validators";\n',
	);
	await writeSource(
		app,
		"src/views/server.tsx",
		'import { rule } from "../../server/rules";\n',
	);

	const issues = await issuesFor(root);

	expect(
		issues.map(({ file, message }) => [file, message.split(":")[0]]).sort(),
	).toEqual([
		["app/tf-demo/src/views/model-type.tsx", "tf-demo-ui-reads-the-api"],
		["app/tf-demo/src/views/server.tsx", "tf-demo-ui-reads-the-api"],
	]);
});

test("tf-demo's UI names tooling/ and tests/ types but loads none of their code", async () => {
	const { root, app } = await tfDemoFixture();
	await writeSource(
		app,
		"tooling/snapshot.ts",
		"export type Snapshot = string;\nexport const snapshot = 1;\n",
	);
	await writeSource(app, "tests/support.ts", "export const support = 1;\n");
	await writeSource(
		app,
		"src/views/snapshot-type.tsx",
		'import type { Snapshot } from "../../tooling/snapshot";\n',
	);
	await writeSource(
		app,
		"src/views/snapshot-value.tsx",
		'import { snapshot } from "../../tooling/snapshot";\n',
	);
	await writeSource(
		app,
		"src/views/test-support.tsx",
		'import { support } from "../../tests/support";\n',
	);

	const issues = await issuesFor(root);

	expect(
		issues.map(({ file, message }) => [file, message.split(":")[0]]).sort(),
	).toEqual([
		[
			"app/tf-demo/src/views/snapshot-value.tsx",
			"tf-demo-ui-names-tooling-types-only",
		],
		[
			"app/tf-demo/src/views/test-support.tsx",
			"tf-demo-ui-names-tooling-types-only",
		],
	]);
});

test("tf-demo's shared/ imports no other tier and only names generated Convex types", async () => {
	const { root, app } = await tfDemoFixture();
	await writeSource(
		app,
		"convex/_generated/dataModel.ts",
		"export type Id = string;\nexport const tableNames = [];\n",
	);
	await writeSource(app, "server/rules.ts", "export const rule = 1;\n");
	await writeSource(app, "tooling/fixture.ts", "export const fixture = 1;\n");
	await writeSource(app, "shared/limits.ts", "export const limit = 1;\n");
	await writeSource(
		app,
		"shared/id.ts",
		'import type { Id } from "../convex/_generated/dataModel";\nimport { limit } from "./limits";\n',
	);
	await writeSource(
		app,
		"shared/generated-value.ts",
		'import { tableNames } from "../convex/_generated/dataModel";\n',
	);
	await writeSource(
		app,
		"shared/server.ts",
		'import type { rule } from "../server/rules";\n',
	);
	await writeSource(
		app,
		"shared/ui.ts",
		'import { renderNote } from "@/notes";\n',
	);
	await writeSource(
		app,
		"shared/tooling.ts",
		'import { fixture } from "../tooling/fixture";\n',
	);
	await writeSource(
		app,
		"shared/model.ts",
		'import type { storedUnitValidator } from "../convex/model/validators";\n',
	);

	const issues = await issuesFor(root);

	expect(
		issues.map(({ file, message }) => [file, message.split(":")[0]]).sort(),
	).toEqual([
		[
			"app/tf-demo/shared/generated-value.ts",
			"tf-demo-shared-names-generated-types-only",
		],
		["app/tf-demo/shared/model.ts", "tf-demo-shared-imports-no-tier"],
		["app/tf-demo/shared/server.ts", "tf-demo-shared-imports-no-tier"],
		["app/tf-demo/shared/tooling.ts", "tf-demo-shared-imports-no-tier"],
		["app/tf-demo/shared/ui.ts", "tf-demo-shared-imports-no-tier"],
	]);
});

test("tf-demo's universal notes and language renderer overrides isolate every language", async () => {
	const { root, app } = await tfDemoFixture();
	await writeSource(
		app,
		"src/notes/nl/registry.ts",
		'import { override } from "./block-renderer-overrides/word";\nexport const nlRegistry = override;\n',
	);
	await writeSource(
		app,
		"src/notes/nl/block-renderer-overrides/word.tsx",
		"export const override = 1;\n",
	);
	await writeSource(
		app,
		"src/notes/universal/leak.tsx",
		'import { nlRegistry } from "../nl/registry";\nexport const x = nlRegistry;\n',
	);
	await writeSource(
		app,
		"src/notes/de/other.ts",
		'import { override } from "../nl/block-renderer-overrides/word";\nexport const y = override;\n',
	);
	await writeSource(
		app,
		"src/notes/de/registry.ts",
		'import { override } from "../nl/block-renderer-overrides/word";\nexport const z = override;\n',
	);

	const issues = await issuesFor(root);

	expect(
		issues.map(({ file, message }) => [file, message.split(":")[0]]).sort(),
	).toEqual([
		[
			"app/tf-demo/src/notes/de/other.ts",
			"tf-demo-language-renderer-overrides-are-private",
		],
		[
			"app/tf-demo/src/notes/de/registry.ts",
			"tf-demo-language-renderer-overrides-are-private",
		],
		[
			"app/tf-demo/src/notes/universal/leak.tsx",
			"tf-demo-notes-universal-does-not-import-languages",
		],
	]);
});
