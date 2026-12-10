import { describe, expect, test } from "bun:test";
import { parseUnit, routeOf } from "dumling";
import type * as Dumling from "dumling/types";
import * as Effect from "effect/Effect";
import { operations } from "../../src/operations.js";
import { writtenDutchSegments } from "../../src/segment/nl/segments.js";
import type { SegmentedSentence } from "../../src/segment/segmented-sentence.js";
import { knowledgeLuna } from "../knowledge/support.js";
import { liveOver } from "../live-over.js";
import { fakeJev, fakeLuna } from "../resolve/support.js";

function nlSentence(text: string): SegmentedSentence {
	return { ...writtenDutchSegments(text), units: [] };
}

function parseNlReading(
	lemma: Dumling.Lemma<"nl">,
	emojiDescription: string,
): Dumling.Reading<"nl"> {
	const parsed = parseUnit(
		{ unitKind: "Reading", lemma, emojiDescription },
		{ unitKind: "Reading", ...routeOf(lemma) },
	);
	if (!parsed.success) throw parsed.error;
	return parsed.chain.value as Dumling.Reading<"nl">;
}

describe("Dutch knowledge, translate & explain", () => {
	test("knowledge.produce generates Dutch IPA, definition, en/ru translations, caseless valency and verb principal parts", async () => {
		const sent = nlSentence("Wij hebben op de trein gewacht.");
		const gram = await Effect.runPromise(
			operations.resolve
				.grammar({
					language: "nl",
					sentence: sent,
					unit: {
						segments: [2, 4, 10],
						route: {
							language: "nl",
							family: "Lexeme",
							kind: "VERB",
						},
					},
					neighbours: {},
					lemmaCandidates: [],
				})
				.pipe(
					Effect.provide(
						liveOver({
							jev: fakeJev({
								verbForm: "Fin",
								tense: "Pres",
								person: "1",
								number: "Plur",
								perfect: "Yes",
								future: "None",
								voice: "Active",
							}).ask,
							luna: fakeLuna(() => ({
								emojiDescription: "⏳",
								canonicalForm: "wachten",
								separablePrefix: null,
							})).ask,
						}),
					),
				),
		);
		expect(gram._tag).toBe("Resolved");
		if (gram._tag !== "Resolved") return;

		const reading = parseNlReading(gram.attestation.surface.lemma, "⏳");
		const luna = knowledgeLuna({
			transcription: "ˈʋɑxtə(n)",
			meaning: {
				definition: "ergens blijven tot iemand of iets komt",
				registerAndTone: "neutral",
				translations: {
					en: [
						[
							{ kind: "Text", text: "wait" },
							{ kind: "Preposition", text: "for" },
							{ kind: "Slot", text: "something" },
						],
					],
				},
			},
			valency: "S op NP",
			verbForms: {
				preterite: ["wachtte"],
				preteritePlur: ["wachtten"],
				pastParticiple: ["gewacht"],
			},
		});

		const produced = await Effect.runPromise(
			operations.knowledge
				.produce({
					language: "nl",
					reading,
					attestation: gram.attestation,
					sentence: { segments: sent.segments, target: [2, 4, 10] },
					request: {
						transcription: null,
						definition: null,
						translations: { en: null },
						valency: null,
					},
					paradigm: {
						dimensions: [
							"preterite",
							"preteritePlur",
							"pastParticiple",
						],
					},
					origin: "New",
				})
				.pipe(
					Effect.provide(
						liveOver({ jev: fakeJev().ask, luna: luna.ask }),
					),
				),
		);

		expect(produced.failures).toEqual([]);
		expect(produced.changes.map((c) => c.aspect)).toEqual([
			"transcription",
			"definition",
			"translations",
			"valency",
		]);
		const valencyChange = produced.changes.find(
			(c) => c.aspect === "valency",
		);
		expect(
			valencyChange && "value" in valencyChange
				? valencyChange.value
				: [],
		).toEqual([
			[
				{ kind: "Subject" },
				{
					kind: "Preposition",
					preposition: {
						unitKind: "Lemma",
						language: "nl",
						family: "Lexeme",
						kind: "ADP",
						canonicalForm: "op",
						coreFeatures: {},
					},
				},
			],
		]);
		expect(
			produced.paradigmChanges
				.filter((c) => c.kind === "Contribute")
				.map((c) => [c.dimension, c.value]),
		).toEqual([
			["preterite", "wachtte"],
			["preteritePlur", "wachtten"],
			["pastParticiple", "gewacht"],
		]);
	});

	test("translate.sentence and explain.pronoun support Dutch", async () => {
		const translated = await Effect.runPromise(
			operations.translate
				.sentence({
					language: "nl",
					into: "en",
					sentence: "Ze komen 's morgens wel even.",
				})
				.pipe(
					Effect.provide(
						liveOver({
							jev: fakeJev().ask,
							luna: fakeLuna(
								() => "They'll drop by briefly in the morning.",
							).ask,
						}),
					),
				),
		);
		expect(translated).toBe("They'll drop by briefly in the morning.");

		const segs = writtenDutchSegments(
			"Het meisje lacht. Zij is blij.",
		).segments;
		const explained = await Effect.runPromise(
			operations.explain
				.pronoun({
					language: "nl",
					passage: [
						{
							segments: segs.map((s, index) => ({
								index,
								text: s.text,
							})),
							candidates: [[0, 2]],
						},
					],
					pronoun: [7],
				})
				.pipe(
					Effect.provide(
						liveOver({
							jev: fakeJev().ask,
							luna: fakeLuna(() => ({
								refersTo: "Candidates",
								ids: ["n1"],
							})).ask,
						}),
					),
				),
		);
		expect(explained).toEqual([{ sentence: 0, segments: [0, 2] }]);
	});

	test("knowledge.accumulateTranslations and knowledge.accumulateValency work for Dutch (including noun fast-skip)", async () => {
		const verbSent = nlSentence("Wij wachten op de trein.");
		const verbLemma: Dumling.Lemma<"nl", "Lexeme", "VERB"> = {
			unitKind: "Lemma",
			language: "nl",
			family: "Lexeme",
			kind: "VERB",
			canonicalForm: "wachten",
			coreFeatures: { hasSepPrefix: null },
		};
		const verbReading = parseNlReading(verbLemma, "⏳");
		const verbAttestation: Dumling.Attestation<"nl"> = {
			unitKind: "Attestation",
			members: [
				{ attested: "wachten", orthography: "Standard" },
				{ attested: "op", orthography: "Standard" },
			],
			realizationCoverage: "Full",
			expletiveEvidence: null,
			valencyEvidence: [
				{
					member: 1,
					complement: {
						kind: "Preposition",
						preposition: {
							unitKind: "Lemma",
							language: "nl",
							family: "Lexeme",
							kind: "ADP",
							canonicalForm: "op",
							coreFeatures: {},
						},
					},
				},
			],
			surface: {
				unitKind: "Surface",
				language: "nl",
				lemma: verbLemma,
				normalizedSurface: "wachten",
				spelling: { kind: "Canonical" },
				surfaceFeatures: null,
				inflectionalFeatures: {
					verbForm: "Fin",
					mood: "Ind",
					tense: "Pres",
					person: "1",
					number: "Plur",
					expletive: null,
					perfect: null,
					future: null,
					voice: null,
					passive: null,
				},
			},
		};

		const transAcc = await Effect.runPromise(
			operations.knowledge
				.accumulateTranslations({
					language: "nl",
					reading: verbReading,
					attestation: verbAttestation,
					sentence: { segments: verbSent.segments, target: [2, 4] },
					translations: {
						en: [
							[
								{ kind: "Text", text: "wait" },
								{ kind: "Preposition", text: "for" },
								{ kind: "Slot", text: "something" },
							],
						],
					},
				})
				.pipe(
					Effect.provide(
						liveOver({
							jev: fakeJev({ translation: "t0" }).ask,
							luna: fakeLuna(() => null).ask,
						}),
					),
				),
		);
		expect(transAcc.failures).toEqual([]);
		expect(transAcc.changes).toEqual([]);

		const valAcc = await Effect.runPromise(
			operations.knowledge
				.accumulateValency({
					language: "nl",
					reading: verbReading,
					attestation: verbAttestation,
					sentence: { segments: verbSent.segments, target: [2, 4] },
					valency: [],
				})
				.pipe(
					Effect.provide(
						liveOver({
							jev: fakeJev().ask,
							luna: knowledgeLuna({
								valencyAccumulation: "S op NP",
							}).ask,
						}),
					),
				),
		);
		expect(valAcc.failures).toEqual([]);
		expect(valAcc.changes).toHaveLength(1);
		expect(valAcc.realizedPattern).toHaveLength(2);

		const nounSent = nlSentence("Een groot huis.");
		const nounLemma: Dumling.Lemma<"nl", "Lexeme", "NOUN"> = {
			unitKind: "Lemma",
			language: "nl",
			family: "Lexeme",
			kind: "NOUN",
			canonicalForm: "huis",
			coreFeatures: { gender: "Neut" },
		};
		const nounAttestation: Dumling.Attestation<"nl"> = {
			unitKind: "Attestation",
			members: [
				{ attested: "Een", orthography: "Standard" },
				{ attested: "huis", orthography: "Standard" },
			],
			realizationCoverage: "Full",
			articleEvidence: { kind: "Owned", member: 0 },
			valencyEvidence: [],
			surface: {
				unitKind: "Surface",
				language: "nl",
				lemma: nounLemma,
				normalizedSurface: "huis",
				spelling: { kind: "Canonical" },
				surfaceFeatures: null,
				inflectionalFeatures: { number: "Sing" },
			},
		};
		const jevSpy = fakeJev();
		const lunaSpy = fakeLuna(() => null);
		const skipped = await Effect.runPromise(
			operations.knowledge
				.accumulateValency({
					language: "nl",
					reading: parseNlReading(nounLemma, "🏠"),
					attestation: nounAttestation,
					sentence: { segments: nounSent.segments, target: [0, 4] },
					valency: [],
				})
				.pipe(
					Effect.provide(
						liveOver({ jev: jevSpy.ask, luna: lunaSpy.ask }),
					),
				),
		);
		expect(skipped).toEqual({
			changes: [],
			realizedPattern: null,
			failures: [],
		});
		expect(jevSpy.sent).toHaveLength(0);
		expect(lunaSpy.sent).toHaveLength(0);
	});

	test("non-🪞 Dutch Reading fails validation on an unattested Reflexive instead of coercing it to DirectObject", async () => {
		const sent = nlSentence("Zij wast het kind.");
		const lemma: Dumling.Lemma<"nl", "Lexeme", "VERB"> = {
			unitKind: "Lemma",
			language: "nl",
			family: "Lexeme",
			kind: "VERB",
			canonicalForm: "wassen",
			coreFeatures: { hasSepPrefix: null },
		};
		const attestation: Dumling.Attestation<"nl"> = {
			unitKind: "Attestation",
			members: [{ attested: "wast", orthography: "Standard" }],
			realizationCoverage: "Full",
			expletiveEvidence: null,
			valencyEvidence: [],
			surface: {
				unitKind: "Surface",
				language: "nl",
				lemma,
				normalizedSurface: "wast",
				spelling: { kind: "Canonical" },
				surfaceFeatures: null,
				inflectionalFeatures: {
					verbForm: "Fin",
					mood: "Ind",
					tense: "Pres",
					person: "3",
					number: "Sing",
					expletive: null,
					perfect: null,
					future: null,
					voice: null,
					passive: null,
				},
			},
		};
		const produced = await Effect.runPromise(
			operations.knowledge
				.produce({
					language: "nl",
					reading: parseNlReading(lemma, "🧼"),
					attestation,
					sentence: { segments: sent.segments, target: [2] },
					request: { valency: null },
					origin: "New",
				})
				.pipe(
					Effect.provide(
						liveOver({
							jev: fakeJev().ask,
							luna: knowledgeLuna({ valency: "S zich" }).ask,
						}),
					),
				),
		);
		expect(
			produced.changes.find((c) => c.aspect === "valency"),
		).toBeUndefined();
		expect(produced.failures).toEqual([
			expect.objectContaining({
				aspect: "valency",
				leaf: "Reflexive",
				code: "Unresolved",
			}),
		]);
	});
});
