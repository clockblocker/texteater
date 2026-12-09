import { describe, expect, test } from "bun:test";
import type * as Dumcorpus from "dumcorpus/types";
import type * as Dumling from "dumling/types";
import * as Effect from "effect/Effect";
import {
	constituentsCases,
	morphemesCases,
} from "../../lab/evaluation/breakdown/cases.js";
import { breakdownExperimentsFor } from "../../lab/evaluation/breakdown/experiment.js";
import { evaluateConstituents } from "../../lab/evaluation/breakdown/scoring.js";
import {
	isBreakdownExperiment,
	spendsJev,
} from "../../lab/evaluation/experiments.js";
import { knowledgeExperiment } from "../../lab/evaluation/knowledge/experiment.js";
import { shadowKey } from "../../lab/evaluation/knowledge/relations.js";
import { makeLabRuntime, runOn } from "../../lab/evaluation/lab-runtime.js";
import { licenceExperiment } from "../../lab/evaluation/licence/experiment.js";
import { groupSegments } from "../../lab/evaluation/production-segmenter.js";
import { grammarExperiment } from "../../lab/evaluation/resolve-grammar/experiment.js";
import { readingExperiment } from "../../lab/evaluation/resolve-reading/experiment.js";
import { segmentInUnitsExperiment } from "../../lab/evaluation/segment-in-units-experiment.js";
import {
	type Context,
	goldMode,
	rawMode,
} from "../../lab/evaluation/segment-in-units-modes.js";
import { segmentedSourceOf } from "../../lab/evaluation/source-evaluation.js";
import { segmentInUnitsProjection } from "../../lab/evaluation/spec-corpus/segment-in-units.js";
import { ruleExampleRecords } from "../../lab/segmentation/harness/corpus.js";
import {
	attestationFor,
	attestationSchemaFor,
	readingFor,
	readingSchemaFor,
	unitSchema,
} from "../../lab/stored-json.js";
import {
	isRegisteredRoute,
	markTargetInSentenceFor,
} from "../../src/languages.js";
import type { SegmentLanguage } from "../../src/segment/segmented-sentence.js";

const deReading: Dumling.Reading<"de"> = {
	unitKind: "Reading",
	lemma: {
		unitKind: "Lemma",
		language: "de",
		family: "Lexeme",
		kind: "NOUN",
		coreFeatures: { gender: "Neut" },
		canonicalForm: "Haus",
	},
	emojiDescription: "🏠",
};

const enReading: Dumling.Reading<"en"> = {
	unitKind: "Reading",
	lemma: {
		unitKind: "Lemma",
		language: "en",
		family: "Lexeme",
		kind: "NOUN",
		coreFeatures: {
			abbr: null,
			extPos: null,
			numForm: null,
			numType: null,
		},
		canonicalForm: "house",
	},
	emojiDescription: "🏠",
};

const deAttestation: Dumling.Attestation<"de"> = {
	unitKind: "Attestation",
	surface: {
		unitKind: "Surface",
		language: "de",
		lemma: deReading.lemma,
		inflectionalFeatures: {
			case: "Nom",
			number: "Sing",
			gender: null,
		},
		surfaceFeatures: null,
		spelling: { kind: "Canonical" },
		normalizedSurface: "Haus",
	},
	members: [{ attested: "Haus", orthography: "Standard" }],
	realizationCoverage: "Full",
	valencyEvidence: [],
	articleEvidence: null,
};

const enAttestation: Dumling.Attestation<"en"> = {
	unitKind: "Attestation",
	surface: {
		unitKind: "Surface",
		language: "en",
		lemma: enReading.lemma,
		inflectionalFeatures: { number: "Sing" },
		surfaceFeatures: null,
		spelling: { kind: "Canonical" },
		normalizedSurface: "house",
	},
	members: [{ attested: "house", orthography: "Standard" }],
	realizationCoverage: "Full",
	articleEvidence: null,
};

const breakdownPieces = (language: string) => ({
	idealOutput: {
		kind: "Constituents" as const,
		pieces: [
			{
				letters: "Erb",
				target: {
					language,
					family: "Lexeme",
					kind: "NOUN",
					canonicalForm: "Erbe",
				},
			},
			{
				letters: "recht",
				target: {
					language,
					family: "Lexeme",
					kind: "NOUN",
					canonicalForm: "recht",
				},
			},
		],
	},
	output: {
		kind: "Constituents" as const,
		pieces: [
			{
				letters: "Erb",
				target: {
					language,
					family: "Lexeme",
					kind: "VERB",
					canonicalForm: "erben",
				},
			},
			{
				letters: "recht",
				target: {
					language,
					family: "Lexeme",
					kind: "NOUN",
					canonicalForm: "recht",
				},
			},
		],
	},
});

describe("lab language seam", () => {
	test("stored-json generic helpers validate any Dumling language and registered routes", () => {
		const deReadingSchema = readingSchemaFor("de");
		const enReadingSchema = readingSchemaFor("en");
		const deAttestationSchema = attestationSchemaFor("de");
		const enAttestationSchema = attestationSchemaFor("en");

		expect(deReadingSchema.safeParse(deReading).success).toBe(true);
		expect(deReadingSchema.safeParse(enReading).success).toBe(false);
		expect(enReadingSchema.safeParse(enReading).success).toBe(true);
		expect(deAttestationSchema.safeParse(deAttestation).success).toBe(true);
		expect(deAttestationSchema.safeParse(enAttestation).success).toBe(
			false,
		);
		expect(enAttestationSchema.safeParse(enAttestation).success).toBe(true);

		expect(readingFor(deReading, "de")).toBe(deReading);
		expect(readingFor(enReading, "en")).toBe(enReading);
		expect(() => readingFor(enReading, "de")).toThrow(
			"Expected a de Reading, not en",
		);
		expect(attestationFor(deAttestation, "de")).toBe(deAttestation);
		expect(attestationFor(enAttestation, "en")).toBe(enAttestation);
		expect(() => attestationFor(enAttestation, "de")).toThrow(
			"Expected a de Attestation, not en",
		);

		expect(
			isRegisteredRoute({
				language: "de",
				family: "Lexeme",
				kind: "NOUN",
			}),
		).toBe(true);
		expect(
			isRegisteredRoute({
				language: "de",
				family: "Lexeme",
				kind: "AUX",
			}),
		).toBe(false);
		expect(
			isRegisteredRoute({
				language: "nl",
				family: "Lexeme",
				kind: "NOUN",
			}),
		).toBe(true);
		expect(
			isRegisteredRoute({
				language: "he",
				family: "Lexeme",
				kind: "NOUN",
			}),
		).toBe(true);
		expect(
			unitSchema.safeParse({
				segments: [0],
				route: { language: "de", family: "Lexeme", kind: "NOUN" },
			}).success,
		).toBe(true);
		expect(
			unitSchema.safeParse({
				segments: [0],
				route: { language: "nl", family: "Lexeme", kind: "NOUN" },
			}).success,
		).toBe(true);
		expect(
			unitSchema.safeParse({
				segments: [0],
				route: { language: "he", family: "Lexeme", kind: "NOUN" },
			}).success,
		).toBe(true);
	});

	test("markTargetInSentenceFor guards unregistered and prototype keys, and segmentedSourceOf dispatches", () => {
		const segments = [
			{ kind: "ResolvableText" as const, text: "i", surface: "in" },
			{ kind: "ResolvableText" as const, text: "m", surface: "dem" },
			{ kind: "Whitespace" as const, text: " " },
			{ kind: "ResolvableText" as const, text: "Haus" },
		];
		expect(markTargetInSentenceFor("de", segments, [1, 3])).toBe(
			"in <TARGET>dem</TARGET> <TARGET>Haus</TARGET>",
		);
		expect(() =>
			markTargetInSentenceFor("en" as SegmentLanguage, segments, [1]),
		).toThrow(
			'markTargetInSentenceFor supports "de", "nl", "he" only, not "en"',
		);
		expect(() =>
			markTargetInSentenceFor(
				"toString" as SegmentLanguage,
				segments,
				[1],
			),
		).toThrow(
			'markTargetInSentenceFor supports "de", "nl", "he" only, not "toString"',
		);
		const source = segmentedSourceOf(
			{ text: "im Haus", segments, unresolved: [] },
			"de",
		);
		expect(source.input.language).toBe("de");
		expect(source.spans).toEqual([
			{ start: 0, end: 1 },
			{ start: 1, end: 2 },
			{ start: 2, end: 3 },
			{ start: 3, end: 7 },
		]);
	});

	test("experiment factories, spendsJev, isBreakdownExperiment, and ruleExampleRecords are parameterized by language", () => {
		expect(spendsJev("segment-in-units/de:dev")).toBe(true);
		expect(spendsJev("segment-in-units/de:heldout:raw")).toBe(true);
		expect(spendsJev("split-text/de:ud-drafts")).toBe(false);
		expect(spendsJev("resolve-grammar/de:dev")).toBe(false);

		expect(
			isBreakdownExperiment("segment-in-constituents/de:breakdown"),
		).toBe(true);
		expect(isBreakdownExperiment("segment-in-morphemes/nl:breakdown")).toBe(
			true,
		);
		expect(isBreakdownExperiment("segment-in-constituents/")).toBe(false);
		expect(isBreakdownExperiment("resolve-grammar/de:dev")).toBe(false);

		const nl = "nl" as SegmentLanguage;
		expect(segmentInUnitsExperiment(goldMode, "dev", nl).id).toBe(
			"segment-in-units/nl:dev",
		);
		expect(segmentInUnitsExperiment(rawMode, "heldout", nl).id).toBe(
			"segment-in-units/nl:heldout:raw",
		);
		expect(grammarExperiment("dev", false, nl).id).toBe(
			"resolve-grammar/nl:dev",
		);
		expect(readingExperiment("dev", nl).id).toBe("resolve-reading/nl:dev");
		expect(knowledgeExperiment("dev", nl).id).toBe("knowledge/nl:dev");
		expect(licenceExperiment("tuning", nl).id).toBe(
			"knowledge/nl:doublets:tuning",
		);
		expect(breakdownExperimentsFor(nl).map(({ id }) => id)).toEqual([
			"segment-in-constituents/nl:breakdown",
			"segment-in-constituents/nl:realtext",
			"segment-in-constituents/nl:adversarial",
			"segment-in-morphemes/nl:breakdown",
			"segment-in-morphemes/nl:realtext",
			"segment-in-morphemes/nl:adversarial",
		]);

		const projection = segmentInUnitsProjection("de");
		expect(projection.route).toBe("segment-in-units/de");
		expect(projection.language).toBe("de");

		const deExamples = ruleExampleRecords("de");
		expect(deExamples.size).toBeGreaterThan(0);
		expect([...deExamples].every((id) => id.startsWith("de/"))).toBe(true);
		const nlExamples = ruleExampleRecords(nl);
		expect(nlExamples.size).toBeGreaterThan(0);
		expect([...nlExamples].every((id) => id.startsWith("nl/"))).toBe(true);
		expect(ruleExampleRecords("he" as SegmentLanguage).size).toBe(0);

		const syntheticRecords = [
			{
				id: "de/haus",
				reading: deReading,
				knowledge: {
					breakdown: {
						morphemes: [{ letters: "Haus" }],
					},
				},
			},
			{
				id: "en/house",
				reading: enReading,
				knowledge: {
					breakdown: {
						morphemes: [{ letters: "house" }],
					},
				},
			},
		] as unknown as readonly Dumcorpus.BreakdownRecord[];
		const emptyHeldOut = new Map();
		expect(
			constituentsCases(
				"breakdown",
				syntheticRecords,
				emptyHeldOut,
				"de",
			).map(({ id }) => id),
		).toEqual(["de/haus"]);
		expect(
			morphemesCases(
				"breakdown",
				syntheticRecords,
				emptyHeldOut,
				"de",
			).map(({ id }) => id),
		).toEqual(["de/haus"]);
		expect(
			constituentsCases("breakdown", syntheticRecords, emptyHeldOut, nl),
		).toEqual([]);
		expect(
			morphemesCases("breakdown", syntheticRecords, emptyHeldOut, nl),
		).toEqual([]);
	});

	test("shadowKey folds according to Shadow language", () => {
		expect(
			shadowKey({
				language: "de",
				family: "Lexeme",
				kind: "NOUN",
				canonicalForm: "Straße",
			}),
		).toBe("Lexeme/NOUN/straße");
		expect(
			shadowKey({
				language: "en",
				family: "Lexeme",
				kind: "NOUN",
				canonicalForm: "House",
			}),
		).toBe("Lexeme/NOUN/house");
		expect(
			shadowKey({
				language: "he",
				family: "Lexeme",
				kind: "NOUN",
				canonicalForm: "בַּיִת",
			}),
		).toBe("Lexeme/NOUN/בַּיִת");
	});

	test("groupSegments dies on unregistered language and rawMode reference rejects non-de before asking jev", async () => {
		const runtime = makeLabRuntime();
		let jevCalls = 0;
		const unusedContext = {
			jev: {
				ask: () => () => {
					jevCalls++;
					return Promise.reject(Error("should not ask jev"));
				},
				model: "test-jev",
			},
			repetition: 0,
			calls: [],
		} as unknown as Context;
		try {
			const groupExit = await runOn(
				runtime,
				Effect.exit(
					groupSegments(
						{
							ask: () => {
								jevCalls++;
								return Promise.reject(
									Error("should not ask jev"),
								);
							},
						},
						[{ kind: "ResolvableText", text: "בית" }],
						"en" as SegmentLanguage,
					),
				),
				undefined,
			);
			expect(groupExit._tag).toBe("Failure");
			if (groupExit._tag === "Failure") {
				expect(String(groupExit.cause)).toContain(
					'segment.inUnits supports "de", "nl", "he" only, not "en"',
				);
			}

			const rawRefExit = await runOn(
				runtime,
				Effect.exit(
					rawMode.run("reference")(
						{
							language: "nl" as SegmentLanguage,
							sentence: "Het huis is groot.",
						},
						unusedContext,
					),
				),
				undefined,
			);
			expect(rawRefExit._tag).toBe("Failure");
			if (rawRefExit._tag === "Failure") {
				expect(String(rawRefExit.cause)).toContain(
					'The reference arm supports "de" only, not "nl"',
				);
			}
			expect(jevCalls).toBe(0);
		} finally {
			await runtime.dispose();
		}
	});

	test("breakdown noun-or-verb compound tolerance applies to German targets and not other languages", () => {
		const evaluator = evaluateConstituents({ case1: "word" });
		const deScore = evaluator({
			caseId: "case1",
			...breakdownPieces("de"),
		});
		expect(deScore.contractPass).toBe(false);
		expect(deScore.lenientPass).toBe(true);

		const nlScore = evaluator({
			caseId: "case1",
			...breakdownPieces("nl"),
		});
		expect(nlScore.contractPass).toBe(false);
		expect(nlScore.lenientPass).toBe(false);
	});
});
