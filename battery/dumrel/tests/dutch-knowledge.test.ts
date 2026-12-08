import { describe, expect, test } from "bun:test";
import type * as Dumling from "dumling/types";
import {
	applyParadigmChanges,
	paradigmDimensions,
	parseReadingKnowledge,
	propagateMorphemes,
	selectKnowledge,
} from "../src/index.js";
import type { MorphemePolicy, MorphemeSources } from "../src/types.js";
import { aufLemma, opLemma } from "./fixtures.js";

const wachtenReading = {
	unitKind: "Reading",
	lemma: {
		unitKind: "Lemma",
		language: "nl",
		family: "Lexeme",
		kind: "VERB",
		canonicalForm: "wachten",
		coreFeatures: { hasSepPrefix: null },
	},
	emojiDescription: "⏳",
} as const satisfies Dumling.Reading<"nl", "Lexeme", "VERB">;

const opbellenLemma = {
	unitKind: "Lemma",
	language: "nl",
	family: "Lexeme",
	kind: "VERB",
	canonicalForm: "opbellen",
	coreFeatures: { hasSepPrefix: "op" },
} as const satisfies Dumling.Lemma<"nl", "Lexeme", "VERB">;

const huisLemma = {
	unitKind: "Lemma",
	language: "nl",
	family: "Lexeme",
	kind: "NOUN",
	canonicalForm: "huis",
	coreFeatures: { gender: "Neut" },
} as const satisfies Dumling.Lemma<"nl", "Lexeme", "NOUN">;

describe("Dutch valency, knowledge selection, paradigm, and morpheme propagation", () => {
	test("validates Dutch caseless valency and rejects German-only payloads", () => {
		const valid = parseReadingKnowledge({
			source: wachtenReading,
			knowledge: {
				valency: [
					[
						{ kind: "Subject" },
						{ kind: "Preposition", preposition: opLemma },
					],
					[
						{ kind: "Subject" },
						{
							kind: "Clause",
							form: "TeInfinitive",
							preposition: opLemma,
						},
					],
					[
						{ kind: "Subject" },
						{ kind: "Predicative", marker: "Voor" },
					],
					[
						{ kind: "Subject" },
						{ kind: "Adverbial", standIn: "Place" },
					],
					[{ kind: "Subject" }, { kind: "Reflexive" }],
				],
			},
		});
		expect(valid.success).toBe(true);

		// Reject legacy German stand-in, German predicative marker, clause form, governedCase, and German ADP.
		for (const bad of [
			[[{ kind: "Adverbial", standIn: "Irgendwo" }]],
			[[{ kind: "Predicative", marker: "Für" }]],
			[[{ kind: "Clause", form: "Dass" }]],
			[
				[
					{
						kind: "Preposition",
						preposition: opLemma,
						governedCase: "Acc",
					},
				],
			],
			[[{ kind: "Preposition", preposition: aufLemma }]],
			[[{ kind: "Reflexive", governedCase: "Acc" }]],
			[[{ kind: "Case", governedCase: "Acc" }]],
		]) {
			expect(
				parseReadingKnowledge({
					source: wachtenReading,
					knowledge: { valency: bad },
				}).success,
			).toBe(false);
		}
	});

	test("selects Dutch Knowledge aspects per route", () => {
		const verb = selectKnowledge({
			route: { language: "nl", family: "Lexeme", kind: "VERB" },
		});
		expect(verb.success).toBe(true);
		if (verb.success) {
			expect(verb.value.valency).toBeNull();
			expect(verb.value.source).toBeNull();
		}

		const foreign = selectKnowledge({
			route: { language: "nl", family: "Foreign", kind: "Foreign" },
		});
		expect(foreign.success).toBe(true);
		if (foreign.success) {
			expect(foreign.value).toEqual({
				translations: { en: null, ru: null },
			});
		}
	});

	test("validates Dutch noun and verb paradigm dimensions (nl/ADR-0004)", () => {
		expect(paradigmDimensions(huisLemma)).toEqual(["plural"]);
		expect(paradigmDimensions(opbellenLemma)).toEqual([
			"preterite",
			"preteritePlur",
			"pastParticiple",
		]);

		const nounResult = applyParadigmChanges({
			lemma: huisLemma,
			readings: [],
			paradigm: { dimensions: {} },
			changes: [
				{
					kind: "Contribute",
					dimension: "plural",
					value: "huizen",
					provenance: "Produced",
				},
			],
		});
		expect(nounResult.success).toBe(true);

		const verbResult = applyParadigmChanges({
			lemma: opbellenLemma,
			readings: [],
			paradigm: { dimensions: {} },
			changes: [
				{
					kind: "Contribute",
					dimension: "preterite",
					value: "belde op",
					provenance: "Produced",
				},
				{
					kind: "Contribute",
					dimension: "preteritePlur",
					value: "belden op",
					provenance: "Produced",
				},
				{
					kind: "Contribute",
					dimension: "pastParticiple",
					value: "opgebeld",
					provenance: "Produced",
				},
			],
		});
		expect(verbResult.success).toBe(true);

		// Reject past participle not ending in -d/-t/-n or missing separable particle.
		expect(
			applyParadigmChanges({
				lemma: opbellenLemma,
				readings: [],
				paradigm: { dimensions: {} },
				changes: [
					{
						kind: "Contribute",
						dimension: "pastParticiple",
						value: "gebeld",
						provenance: "Produced",
					},
				],
			}).success,
		).toBe(false);
		expect(
			applyParadigmChanges({
				lemma: wachtenReading.lemma,
				readings: [],
				paradigm: { dimensions: {} },
				changes: [
					{
						kind: "Contribute",
						dimension: "pastParticiple",
						value: "gewachte",
						provenance: "Produced",
					},
				],
			}).success,
		).toBe(false);
	});

	test("propagates Dutch roots across ij digraph, f/v, s/z, and geminate consonants", () => {
		const policy: MorphemePolicy = {
			zeroEndingKinds: new Set(["NOUN", "ADJ"]),
			endings: new Map([
				["en", "-en"],
				["n", "-en"],
			]),
		};
		const cases = [
			{
				verb: "schrijven",
				root: "schrijv",
				participle: "geschreven",
				matched: "schrev",
			},
			{
				verb: "leven",
				root: "lev",
				participle: "geleefd",
				matched: "leef",
			},
			{
				verb: "pakken",
				root: "pakk",
				participle: "gepakt",
				matched: "pak",
			},
			{
				verb: "reizen",
				root: "reiz",
				participle: "gereisd",
				matched: "reis",
			},
			// Onset consonants must not geminate or mix f/v across prefixes.
			{
				verb: "rijzen",
				root: "rijz",
				participle: "verrezen",
				matched: "rez",
			},
			{
				verb: "trekken",
				root: "trekk",
				participle: "onttrokken",
				matched: "trokk",
			},
			{
				verb: "vallen",
				root: "vall",
				participle: "afval",
				matched: "val",
			},
			// Dutch Ĳ/ĳ ligatures map folded offsets back to original slices.
			{
				verb: "blijven",
				root: "blijv",
				participle: "gebl\u0133fd",
				matched: "bl\u0133f",
			},
			{
				verb: "blijven",
				root: "blijv",
				participle: "b\u0133gebleven",
				matched: "blev",
			},
		] as const;

		for (const item of cases) {
			const verbLemma = {
				unitKind: "Lemma",
				language: "nl",
				family: "Lexeme",
				kind: "VERB",
				canonicalForm: item.verb,
				coreFeatures: { hasSepPrefix: null },
			} as const satisfies Dumling.Lemma<"nl", "Lexeme", "VERB">;
			const rootTarget = {
				language: "nl",
				family: "Morpheme",
				kind: "Root",
				canonicalForm: item.root,
			} as const;
			const adjReading = {
				unitKind: "Reading",
				lemma: {
					unitKind: "Lemma",
					language: "nl",
					family: "Lexeme",
					kind: "ADJ",
					canonicalForm: item.participle,
					coreFeatures: { comparable: null },
				},
				emojiDescription: "📝",
			} as const satisfies Dumling.Reading<"nl", "Lexeme", "ADJ">;
			const sources: readonly MorphemeSources[] = [
				{
					breakdown: {
						morphemes: [
							{ letters: item.root, target: rootTarget },
							{
								letters: "en",
								target: {
									language: "nl",
									family: "Morpheme",
									kind: "Ending",
									canonicalForm: "-en",
								},
							},
						],
					},
				},
			];
			const shown = propagateMorphemes(
				{
					reading: adjReading,
					knowledge: {
						source: { target: verbLemma, meaning: "Verbal" },
					},
				},
				(target) => (target.canonicalForm === item.verb ? sources : []),
				policy,
			);
			expect(
				shown?.some(
					(piece) =>
						piece.kind === "Morpheme" &&
						piece.letters === item.matched &&
						piece.target.canonicalForm === item.root,
				),
				`${item.verb} -> ${item.participle}`,
			).toBe(true);
		}

		// alignFromStart maps Dutch Ĳ/ĳ ligature spans cleanly across constituents.
		const ijsLemma = {
			unitKind: "Lemma",
			language: "nl",
			family: "Lexeme",
			kind: "NOUN",
			canonicalForm: "ijs",
			coreFeatures: { gender: "Neut" },
		} as const satisfies Dumling.Lemma<"nl", "Lexeme", "NOUN">;
		const bergLemma = {
			unitKind: "Lemma",
			language: "nl",
			family: "Lexeme",
			kind: "NOUN",
			canonicalForm: "berg",
			coreFeatures: { gender: "Com" },
		} as const satisfies Dumling.Lemma<"nl", "Lexeme", "NOUN">;
		const ijsbergReading = {
			unitKind: "Reading",
			lemma: {
				unitKind: "Lemma",
				language: "nl",
				family: "Lexeme",
				kind: "NOUN",
				canonicalForm: "\u0132sberg",
				coreFeatures: { gender: "Com" },
			},
			emojiDescription: "🧊",
		} as const satisfies Dumling.Reading<"nl", "Lexeme", "NOUN">;
		const compound = propagateMorphemes(
			{
				reading: ijsbergReading,
				knowledge: {
					breakdown: {
						constituents: [
							{ letters: "\u0132s", target: ijsLemma },
							{ letters: "berg", target: bergLemma },
						],
					},
				},
			},
			(target) =>
				target.canonicalForm === "ijs"
					? [
							{
								breakdown: {
									morphemes: [
										{
											letters: "ijs",
											target: {
												language: "nl",
												family: "Morpheme",
												kind: "Root",
												canonicalForm: "ijs",
											},
										},
									],
								},
							},
						]
					: target.canonicalForm === "berg"
						? [
								{
									breakdown: {
										morphemes: [
											{
												letters: "berg",
												target: {
													language: "nl",
													family: "Morpheme",
													kind: "Root",
													canonicalForm: "berg",
												},
											},
										],
									},
								},
							]
						: [],
			policy,
		);
		expect(compound?.map((piece) => piece.letters)).toEqual([
			"\u0132s",
			"berg",
			"",
		]);
	});
});
