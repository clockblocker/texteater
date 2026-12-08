import { describe, expect, test } from "bun:test";
import { dumrelLanguages } from "../src/generated/dumling-schemas.js";
import {
	dimensionIdValues,
	dumrelLanguagePacks,
} from "../src/languages/registry.js";
import { valencyComplementSchemasByLanguage } from "../src/languages/schema-registry.js";
import * as vocabulary from "../src/vocabulary.js";

describe("DumrelLanguagePack seam", () => {
	test("registers a runtime pack and authoring complement schema for every Dumling language", () => {
		const expectedLanguages = [...dumrelLanguages].sort();
		expect(Object.keys(dumrelLanguagePacks).sort()).toEqual(
			expectedLanguages,
		);
		expect(Object.keys(valencyComplementSchemasByLanguage).sort()).toEqual(
			expectedLanguages,
		);
		for (const language of dumrelLanguages) {
			expect(dumrelLanguagePacks[language].language).toBe(language);
		}
	});

	test("derives dimensionIdValues strictly from registered language packs", () => {
		const fromPacks = new Set<string>();
		for (const pack of Object.values(dumrelLanguagePacks)) {
			if ("paradigm" in pack && pack.paradigm) {
				for (const dim of pack.paradigm.dimensions) {
					fromPacks.add(dim);
				}
			}
		}
		expect(new Set<string>(dimensionIdValues)).toEqual(fromPacks);
	});

	test("keeps vocabulary.ts free of language-specific literal lists", () => {
		const exportedNames = Object.keys(vocabulary);
		expect(
			exportedNames.some((name) =>
				/german|dutch|english|hebrew/i.test(name),
			),
		).toBe(false);
		expect(vocabulary.adverbialRoleValues).toEqual([
			"Place",
			"Direction",
			"Manner",
			"Duration",
			"Measure",
		]);
	});
});
