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

async function webAppFixture() {
	const root = await temporaryRepository();
	const app = await addWorkspace(root, {
		kind: "app",
		name: "@texteater/web",
	});
	await writeSource(
		app,
		"tsconfig.json",
		'{\n\t// app/web maps `@/` to its src folder\n\t"compilerOptions": { "paths": { "@/*": ["./src/*"] } }\n}\n',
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

test("app/web's boundary rules see alias, type-only and tooling imports", async () => {
	const { root, app } = await webAppFixture();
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
		["app/web/src/views/deep.tsx", "web-notes-hide-their-internals"],
		[
			"app/web/tests/storage.test.ts",
			"web-dumdict-storage-implementation-is-private",
		],
		["app/web/tooling/snapshot.ts", "web-notes-hide-their-internals"],
	]);
});

test("app/web's server may name a Convex type but not load a Convex module, and generated code is exempt", async () => {
	const { root, app } = await webAppFixture();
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
		"app/web/server/inline-type.ts",
		"app/web/server/value.ts",
	]);
	for (const issue of issues)
		expect(issue.message).toStartWith("web-server-does-not-import-convex");
});

test("app/web's UI reaches the backend only through convex/_generated and shared/", async () => {
	const { root, app } = await webAppFixture();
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
		["app/web/src/views/model-type.tsx", "web-ui-reads-the-api"],
		["app/web/src/views/server.tsx", "web-ui-reads-the-api"],
	]);
});

test("app/web's UI names tooling/ and tests/ types but loads none of their code", async () => {
	const { root, app } = await webAppFixture();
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
			"app/web/src/views/snapshot-value.tsx",
			"web-ui-names-tooling-types-only",
		],
		[
			"app/web/src/views/test-support.tsx",
			"web-ui-names-tooling-types-only",
		],
	]);
});

test("app/web's shared/ imports no other tier and only names generated Convex types", async () => {
	const { root, app } = await webAppFixture();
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
			"app/web/shared/generated-value.ts",
			"web-shared-names-generated-types-only",
		],
		["app/web/shared/model.ts", "web-shared-imports-no-tier"],
		["app/web/shared/server.ts", "web-shared-imports-no-tier"],
		["app/web/shared/tooling.ts", "web-shared-imports-no-tier"],
		["app/web/shared/ui.ts", "web-shared-imports-no-tier"],
	]);
});

test("app/web's universal notes and language renderer overrides isolate every language", async () => {
	const { root, app } = await webAppFixture();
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
			"app/web/src/notes/de/other.ts",
			"web-language-renderer-overrides-are-private",
		],
		[
			"app/web/src/notes/de/registry.ts",
			"web-language-renderer-overrides-are-private",
		],
		[
			"app/web/src/notes/universal/leak.tsx",
			"web-notes-universal-does-not-import-languages",
		],
	]);
});
