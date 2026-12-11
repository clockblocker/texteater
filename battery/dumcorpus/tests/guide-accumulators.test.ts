import { describe, expect, test } from "bun:test";
import { compileAuthoredGuide } from "../src/guides/compile.js";
import type { AuthoredGuide } from "../src/guides/types.js";
import { validateGuideCatalog } from "../src/guides/validate.js";
import { validateMorphemeFormalCues } from "../src/guides/validate-accumulators.js";
import {
	type MorphemeCatalogEntry,
	singleSenseMorpheme,
} from "../src/inventories/morpheme-catalog-types.js";

function sampleGuide(
	overrides: Partial<AuthoredGuide<"de">> = {},
): AuthoredGuide<"de"> {
	return {
		id: "de/test-gender",
		language: "de",
		scope: "Grammar",
		level: "A1",
		anchors: [],
		accumulatorBands: [
			{
				id: "neut",
				order: 1,
				source: "morpheme",
				visibility: "skeleton",
				tone: "neuter",
				label: { en: "das (Neut)", ru: "das (Ср)" },
				shortLabel: { en: "das (Neut)", ru: "das (Ср)" },
				expectedMatch: { feature: "gender", value: "Neut" },
			},
			{
				id: "masc",
				order: 2,
				source: "morpheme",
				visibility: "skeleton",
				tone: "masculine",
				label: { en: "der (Masc)", ru: "der (М)" },
				shortLabel: { en: "der (Masc)", ru: "der (М)" },
				expectedMatch: { feature: "gender", value: "Masc" },
			},
			{
				id: "compounds",
				order: 3,
				source: "facet",
				facetKey: "de:noun:gender",
				visibility: "earned",
				label: { en: "Compounds", ru: "Композиты" },
				shortLabel: { en: "Compounds", ru: "Композиты" },
			},
		],
		copy: {
			en: {
				title: "Test Gender",
				oneLiner: "Test guide one-liner.",
				beats: [{ heading: "Rule", body: "Rule body." }],
				examples: [],
			},
			ru: {
				title: "Тест рода",
				oneLiner: "Краткое правило.",
				beats: [{ heading: "Правило", body: "Текст." }],
				examples: [],
			},
		},
		...overrides,
	};
}

describe("GuideAccumulatorBand & MorphemeFormalCue CI gates (ADR 0061)", () => {
	test("accepts valid morpheme and facet bands and valid per-sense formalCues", () => {
		const guide = compileAuthoredGuide(sampleGuide());
		const entry: MorphemeCatalogEntry = singleSenseMorpheme({
			language: "de",
			canonicalForm: "-chen",
			kind: "Suffix",
			derivedPos: "NOUN",
			derivedGender: "Neut",
			gloss: { en: "diminutive", ru: "уменьшительный" },
			coreFunction: {
				en: "Forms neuter diminutives.",
				ru: "Образует уменьшительные среднего рода.",
			},
			formalCues: [
				{
					guideId: "de/test-gender",
					bandId: "neut",
					certainty: "always",
				},
			],
			examples: ["Häuschen"],
		});

		expect(validateGuideCatalog([guide], [], [entry])).toEqual([]);
	});

	test("rejects invalid accumulatorBand declarations (duplicate IDs, missing/forbidden facetKey, missing copy)", () => {
		const badGuide = compileAuthoredGuide(
			sampleGuide({
				accumulatorBands: [
					{
						id: "dup",
						order: 1,
						source: "morpheme",
						facetKey: "de:noun:gender",
						visibility: "skeleton",
						label: { en: "Neut", ru: "" },
						shortLabel: { en: "Neut", ru: "Ср" },
					},
					{
						id: "dup",
						order: 2,
						source: "facet",
						visibility: "earned",
						label: { en: "Facet", ru: "Фасет" },
						shortLabel: { en: "Facet", ru: "Фасет" },
					},
				],
			}),
		);
		const issues = validateGuideCatalog([badGuide]);
		expect(
			issues.some((i) => i.includes("duplicate accumulatorBand")),
		).toBe(true);
		expect(issues.some((i) => i.includes("must not set facetKey"))).toBe(
			true,
		);
		expect(
			issues.some((i) => i.includes("requires non-empty facetKey")),
		).toBe(true);
		expect(issues.some((i) => i.includes("label.ru"))).toBe(true);
	});

	test("rejects dangling targets, facet-sourced cue targets, > 2 cues per sense, and derivedGender contradictions", () => {
		const guide = compileAuthoredGuide(sampleGuide());
		const badEntries: readonly MorphemeCatalogEntry[] = [
			singleSenseMorpheme({
				language: "de",
				canonicalForm: "-bad1",
				kind: "Suffix",
				derivedPos: "NOUN",
				derivedGender: "Fem",
				gloss: { en: "bad", ru: "плохо" },
				coreFunction: { en: "bad", ru: "плохо" },
				formalCues: [
					{
						guideId: "de/test-gender",
						bandId: "neut",
						certainty: "always",
					},
					{
						guideId: "de/test-gender",
						bandId: "compounds",
						certainty: "always",
					},
					{
						guideId: "de/missing",
						bandId: "x",
						certainty: "usually",
					},
				],
				examples: ["x"],
			}),
		];

		const issues = validateMorphemeFormalCues([guide], badEntries);
		expect(issues.some((i) => i.includes("exceeds cap 2"))).toBe(true);
		expect(
			issues.some((i) => i.includes("contradicts sense.derivedGender")),
		).toBe(true);
		expect(
			issues.some((i) =>
				i.includes("must target a morpheme-sourced band"),
			),
		).toBe(true);
		expect(
			issues.some((i) => i.includes('unknown guide "de/missing"')),
		).toBe(true);
	});
});
