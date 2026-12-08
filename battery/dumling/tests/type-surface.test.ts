import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const packageRoot = resolve(import.meta.dir, "..");

describe("generated type-surface quality", () => {
	test("units.ts uses pre-indexed maps without Pick, Exclude, template-literal Extract scans, or object intersections", async () => {
		const unitsSource = await readFile(
			join(packageRoot, "src/generated/units.ts"),
			"utf8",
		);
		expect(unitsSource).not.toMatch(/\bPick</);
		expect(unitsSource).not.toMatch(/\bExclude</);
		expect(unitsSource).not.toMatch(/\bExtract<`/);
		expect(unitsSource).not.toMatch(/& \{/);
		expect(unitsSource).not.toMatch(/from ["']zod/);
		expect(unitsSource).toContain("interface FamilyMap");
		expect(unitsSource).toContain("interface KindMap");
		expect(unitsSource).toContain("interface RouteKeyGrid");
		expect(unitsSource).toContain("interface SyncretismGrid");
		expect(unitsSource).toContain("interface SyncretismViewGrid");
	});

	test("unit-parts.ts deduplicates shared unit structures without Zod imports", async () => {
		const partsSource = await readFile(
			join(packageRoot, "src/generated/unit-parts.ts"),
			"utf8",
		);
		expect(partsSource).not.toMatch(/from ["']zod/);
		expect(partsSource).toContain("export type UnitKind =");
		expect(partsSource).toContain("export type VariantTag =");
		expect(partsSource).toContain("export type SurfaceSpelling =");
		expect(partsSource).toContain("export type SurfaceFeatures =");
		expect(partsSource).toContain("export type AttestationMember =");
		expect(partsSource).toContain("export type ArticleEvidence =");
	});

	test("per-language generated units reuse unit-parts and emit flat syncretism types", async () => {
		for (const language of ["de", "en", "he", "nl"] as const) {
			const source = await readFile(
				join(
					packageRoot,
					`src/generated/languages/${language}/units.ts`,
				),
				"utf8",
			);
			expect(source).not.toMatch(/from ["']zod/);
			expect(source).not.toMatch(/\bPick</);
			expect(source).not.toMatch(/\bExclude</);
			expect(source).not.toMatch(/& \{/);
			expect(source).toContain('from "../../unit-parts.js"');
			expect(source).toContain("AttestationMember");
			expect(source).toContain("export interface UnitMap");
			expect(source).toContain("export interface RouteKeyGrid");
		}
	});

	test("hand-written public helper signatures avoid unresolved Pick leaks", async () => {
		const tableSchemaSource = await readFile(
			join(packageRoot, "src/table-schema.ts"),
			"utf8",
		);
		const routeOfSource = await readFile(
			join(packageRoot, "src/route-of.ts"),
			"utf8",
		);
		expect(tableSchemaSource).not.toMatch(/\bPick</);
		expect(routeOfSource).not.toMatch(/\bPick</);
	});
});
