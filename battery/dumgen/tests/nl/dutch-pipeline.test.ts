import { describe, expect, test } from "bun:test";
import { parseUnit, routeOf } from "dumling";
import type * as Dumling from "dumling/types";
import * as Effect from "effect/Effect";
import {
	dutchPatternRegex,
	parseDutchPattern,
	printDutchPattern,
} from "../../src/knowledge/nl/valency-notation.js";
import { operations } from "../../src/operations.js";
import { writtenDutchSegments } from "../../src/segment/nl/segments.js";
import type { SegmentedSentence } from "../../src/segment/segmented-sentence.js";
import { knowledgeJev } from "../knowledge/support.js";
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

describe("Dutch segmentation & notation", () => {
	test("writtenDutchSegments handles apostrophe plurals, fusions, clitics and frozen 's", () => {
		const auto = writtenDutchSegments("De auto's rijden.").segments;
		expect(
			auto.filter((s) => s.kind === "ResolvableText").map((s) => s.text),
		).toEqual(["De", "auto's", "rijden"]);

		const zon = writtenDutchSegments(
			"Hij heeft zo'n mooi hondje.",
		).segments;
		const zonResolvable = zon.filter((s) => s.kind === "ResolvableText");
		expect(zonResolvable.map((s) => [s.text, s.surface])).toEqual([
			["Hij", undefined],
			["heeft", undefined],
			["zo", "zo"],
			["'n", "een"],
			["mooi", undefined],
			["hondje", undefined],
		]);

		const morgens = writtenDutchSegments(
			"Ze komen 's morgens wel even.",
		).segments;
		expect(
			morgens
				.filter((s) => s.kind === "ResolvableText")
				.map((s) => s.text),
		).toEqual(["Ze", "komen", "'s", "morgens", "wel", "even"]);

		const clitic = writtenDutchSegments("'t Is 'n goed idee.").segments;
		const cliticRes = clitic.filter((s) => s.kind === "ResolvableText");
		expect(cliticRes[0]).toEqual({
			kind: "ResolvableText",
			text: "'t",
			surface: "het",
		});
		expect(cliticRes[2]).toEqual({
			kind: "ResolvableText",
			text: "'n",
			surface: "een",
		});
	});

	test("dutchPatternRegex and parseDutchPattern/printDutchPattern roundtrip all Dutch complement kinds", () => {
		const regex = new RegExp(dutchPatternRegex, "u");
		const samples = [
			{ text: "-", verb: true },
			{ text: "S", verb: true },
			{ text: "S O", verb: true },
			{ text: "S IO O", verb: true },
			{ text: "S op NP", verb: true },
			{ text: "S zich O", verb: true },
			{ text: "S op zich", verb: true },
			{ text: "S op dat", verb: true },
			{ text: "S aan te+Inf", verb: true },
			{ text: "S Inf", verb: true },
			{ text: "S ergens", verb: true },
			{ text: "S ergens naartoe", verb: true },
			{ text: "S op een manier", verb: true },
			{ text: "S zolang", verb: true },
			{ text: "S zoveel", verb: true },
			{ text: "S ADJ", verb: true },
			{ text: "S O als ADJ", verb: true },
			{ text: "S O voor ADJ", verb: true },
			{ text: "het IO aan NP", verb: true },
			{ text: "op NP", verb: false },
		] as const;

		for (const { text, verb } of samples) {
			expect(regex.test(text)).toBe(true);
			const parsed = parseDutchPattern(text);
			expect(parsed.ok).toBe(true);
			if (parsed.ok) {
				expect(printDutchPattern(parsed.pattern, { verb })).toBe(text);
			}
		}
		expect(regex.test("S foo NP")).toBe(false);
		expect(parseDutchPattern("S foo NP").ok).toBe(false);
	});
});

describe("Dutch segment.inUnits, constituents & morphemes", () => {
	test("segment.inUnits groups separable verb, article+noun and keeps infinitive te separate", async () => {
		const jev = knowledgeJev((id) => {
			if (id === "rs_part_4") return "p6";
			if (id === "r_1") return "Lexeme/PRON";
			if (id === "r_2") return "Lexeme/VERB";
			if (id === "r_3") return "Lexeme/PRON";
			if (id === "r_4") return "Lexeme/ADP";
			if (id === "r_5") return "Lexeme/PART";
			if (id === "r_6") return "Lexeme/VERB";
			return id.startsWith("rs_") ? "none" : undefined;
		});
		const segmented = await Effect.runPromise(
			operations.segment
				.inUnits({
					language: "nl",
					paragraphs: [
						{ sentences: ["Ik probeer hem op te bellen."] },
					],
				})
				.pipe(
					Effect.provide(
						liveOver({
							jev: jev.ask,
							luna: fakeLuna(() => null).ask,
							segmentProposer: "disabled",
						}),
					),
				),
		);
		expect(segmented.language).toBe("nl");
		const sent = segmented.paragraphs[0]?.sentences[0];
		expect(sent?.failed).toBeUndefined();
		expect(sent?.units.map((u) => u.segments)).toEqual([
			[0],
			[2],
			[4],
			[6, 10],
			[8],
		]);
		expect(sent?.units[3]?.route).toEqual({
			language: "nl",
			family: "Lexeme",
			kind: "VERB",
		});
		expect(sent?.units[4]?.route).toEqual({
			language: "nl",
			family: "Lexeme",
			kind: "PART",
		});
	});

	test("segment.inConstituents and segment.inMorphemes split Dutch separable verbs, diminutives and stems", async () => {
		const opbellen: Dumling.Lemma<"nl", "Lexeme", "VERB"> = {
			unitKind: "Lemma",
			language: "nl",
			family: "Lexeme",
			kind: "VERB",
			canonicalForm: "opbellen",
			coreFeatures: { hasSepPrefix: "op" },
		};
		const hondje: Dumling.Lemma<"nl", "Lexeme", "NOUN"> = {
			unitKind: "Lemma",
			language: "nl",
			family: "Lexeme",
			kind: "NOUN",
			canonicalForm: "hondje",
			coreFeatures: { gender: "Neut" },
		};
		const wachten: Dumling.Lemma<"nl", "Lexeme", "VERB"> = {
			unitKind: "Lemma",
			language: "nl",
			family: "Lexeme",
			kind: "VERB",
			canonicalForm: "wachten",
			coreFeatures: { hasSepPrefix: null },
		};

		const layer = liveOver({
			jev: fakeJev({ split: "Split" }).ask,
			luna: fakeLuna(() => null).ask,
		});
		const opParts = await Effect.runPromise(
			operations.segment
				.inConstituents({
					reading: parseNlReading(opbellen, "📞"),
				})
				.pipe(Effect.provide(layer)),
		);
		expect(opParts).toEqual({
			kind: "Constituents",
			pieces: [
				{
					letters: "op",
					target: {
						language: "nl",
						family: "Morpheme",
						kind: "Prefix",
						canonicalForm: "op-",
					},
				},
				{
					letters: "bellen",
					target: {
						language: "nl",
						family: "Lexeme",
						kind: "VERB",
						canonicalForm: "bellen",
					},
				},
			],
		});

		const hondParts = await Effect.runPromise(
			operations.segment
				.inConstituents({
					reading: parseNlReading(hondje, "🐶"),
				})
				.pipe(Effect.provide(layer)),
		);
		expect(hondParts).toEqual({
			kind: "Constituents",
			pieces: [
				{
					letters: "hond",
					target: {
						language: "nl",
						family: "Lexeme",
						kind: "NOUN",
						canonicalForm: "hond",
					},
				},
				{
					letters: "je",
					target: {
						language: "nl",
						family: "Morpheme",
						kind: "Suffix",
						canonicalForm: "-je",
					},
				},
			],
		});

		const wachtMorph = await Effect.runPromise(
			operations.segment
				.inMorphemes({
					reading: parseNlReading(wachten, "⏳"),
				})
				.pipe(Effect.provide(layer)),
		);
		expect(wachtMorph).toEqual([
			{
				letters: "wacht",
				target: {
					language: "nl",
					family: "Morpheme",
					kind: "Root",
					canonicalForm: "wacht",
				},
			},
			{
				letters: "en",
				target: {
					language: "nl",
					family: "Morpheme",
					kind: "Ending",
					canonicalForm: "-en",
				},
			},
		]);
	});
});

describe("Dutch resolve.grammar & resolve.reading", () => {
	test("resolves closed PART, PRON, NOUN with Fused 'n, weather VERB, reflexive VERB and conditional VERB", async () => {
		const teSent = nlSentence("Ik probeer hem op te bellen.");
		const teRes = await Effect.runPromise(
			operations.resolve
				.grammar({
					language: "nl",
					sentence: teSent,
					unit: {
						segments: [8],
						route: {
							language: "nl",
							family: "Lexeme",
							kind: "PART",
						},
					},
					neighbours: {},
					lemmaCandidates: [],
				})
				.pipe(
					Effect.provide(
						liveOver({
							jev: fakeJev().ask,
							luna: fakeLuna(() => null).ask,
						}),
					),
				),
		);
		expect(teRes._tag).toBe("Resolved");
		if (teRes._tag === "Resolved") {
			expect(teRes.attestation.surface.lemma).toEqual({
				unitKind: "Lemma",
				language: "nl",
				family: "Lexeme",
				kind: "PART",
				canonicalForm: "te",
				coreFeatures: { partType: "Inf", polarity: null },
			});
		}

		const belSent = nlSentence("Ik bel haar morgen op.");
		const haarRes = await Effect.runPromise(
			operations.resolve
				.grammar({
					language: "nl",
					sentence: belSent,
					unit: {
						segments: [4],
						route: {
							language: "nl",
							family: "Lexeme",
							kind: "PRON",
						},
					},
					neighbours: {},
					lemmaCandidates: [],
				})
				.pipe(
					Effect.provide(
						liveOver({
							jev: fakeJev().ask,
							luna: fakeLuna(() => null).ask,
						}),
					),
				),
		);
		expect(haarRes._tag).toBe("Resolved");
		if (haarRes._tag === "Resolved") {
			expect(haarRes.attestation.surface.lemma.canonicalForm).toBe(
				"haar",
			);
		}

		const zonSent = nlSentence("Hij heeft zo'n mooi hondje.");
		const hondjeRes = await Effect.runPromise(
			operations.resolve
				.grammar({
					language: "nl",
					sentence: zonSent,
					unit: {
						segments: [5, 9],
						route: {
							language: "nl",
							family: "Lexeme",
							kind: "NOUN",
						},
					},
					neighbours: {},
					lemmaCandidates: [],
				})
				.pipe(
					Effect.provide(
						liveOver({
							jev: fakeJev({ number: "Sing" }).ask,
							luna: fakeLuna(() => ({
								emojiDescription: "🐶",
								canonicalForm: "hondje",
							})).ask,
						}),
					),
				),
		);
		expect(hondjeRes._tag).toBe("Resolved");
		if (hondjeRes._tag === "Resolved") {
			expect(hondjeRes.attestation.surface.lemma.canonicalForm).toBe(
				"hondje",
			);
			expect(hondjeRes.attestation.surface.lemma.coreFeatures).toEqual({
				gender: "Neut",
			});
			expect(hondjeRes.attestation.members[0]?.orthography).toBe("Fused");
			expect(hondjeRes.drafted).toBe("🐶");
		}

		const regentSent = nlSentence("Het regent vandaag.");
		const regentRes = await Effect.runPromise(
			operations.resolve
				.grammar({
					language: "nl",
					sentence: regentSent,
					unit: {
						segments: [0, 2],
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
								person: "3",
								number: "Sing",
							}).ask,
							luna: fakeLuna(() => ({
								emojiDescription: "🌧",
								canonicalForm: "regenen",
							})).ask,
						}),
					),
				),
		);
		expect(regentRes._tag).toBe("Resolved");
		if (regentRes._tag === "Resolved") {
			expect(regentRes.attestation.surface.normalizedSurface).toBe(
				"het regent",
			);
			expect(
				"expletiveEvidence" in regentRes.attestation &&
					regentRes.attestation.expletiveEvidence?.attested,
			).toBe("Het");
		}

		const reflSent = nlSentence("Zij herinnert zich het oude huis.");
		const reflUnit = {
			segments: [2, 4],
			route: {
				language: "nl",
				family: "Lexeme",
				kind: "VERB",
			} as const,
		};
		const reflGram = await Effect.runPromise(
			operations.resolve
				.grammar({
					language: "nl",
					sentence: reflSent,
					unit: reflUnit,
					neighbours: {},
					lemmaCandidates: [],
				})
				.pipe(
					Effect.provide(
						liveOver({
							jev: fakeJev({
								verbForm: "Fin",
								tense: "Pres",
								person: "3",
								number: "Sing",
							}).ask,
							luna: fakeLuna(() => ({
								emojiDescription: "🧠",
								canonicalForm: "herinneren",
							})).ask,
						}),
					),
				),
		);
		expect(reflGram._tag).toBe("Resolved");
		if (reflGram._tag === "Resolved") {
			expect(reflGram.attestation.surface.normalizedSurface).toBe(
				"herinnert",
			);
			const readingRes = await Effect.runPromise(
				operations.resolve
					.reading({
						attestation: reflGram.attestation,
						sentence: reflSent,
						unit: reflUnit,
						candidates: [],
						drafted: reflGram.drafted,
					})
					.pipe(
						Effect.provide(
							liveOver({
								jev: fakeJev().ask,
								luna: fakeLuna(() => "🧠").ask,
							}),
						),
					),
			);
			expect(readingRes).toEqual({
				_tag: "New",
				emojiDescription: "🪞🧠",
			});
		}

		const zouSent = nlSentence("Zij zou morgen komen.");
		const zouRes = await Effect.runPromise(
			operations.resolve
				.grammar({
					language: "nl",
					sentence: zouSent,
					unit: {
						segments: [2, 6],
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
								tense: "Past",
								person: "3",
								number: "Sing",
								perfect: "None",
								future: "Yes",
								voice: "Active",
							}).ask,
							luna: fakeLuna(() => ({
								emojiDescription: "🚶",
								canonicalForm: "komen",
								separablePrefix: null,
							})).ask,
						}),
					),
				),
		);
		expect(zouRes._tag).toBe("Resolved");
		if (zouRes._tag === "Resolved") {
			expect(zouRes.attestation.surface.normalizedSurface).toBe(
				"zou komen",
			);
			expect(
				"inflectionalFeatures" in zouRes.attestation.surface
					? zouRes.attestation.surface.inflectionalFeatures
					: null,
			).toMatchObject({
				verbForm: "Fin",
				tense: "Past",
				future: "Yes",
			});
		}
	});
});
