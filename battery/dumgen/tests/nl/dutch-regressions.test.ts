import { describe, expect, test } from "bun:test";
import { parseUnit, routeOf } from "dumling";
import type * as Dumling from "dumling/types";
import * as Effect from "effect/Effect";
import { operations } from "../../src/operations.js";
import { writtenDutchSegments } from "../../src/segment/nl/segments.js";
import type { Route } from "../../src/segment/segmented-sentence.js";
import { liveOver } from "../live-over.js";
import { fakeJev, fakeLuna } from "../resolve/support.js";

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

async function resolveNl(
	text: string,
	segments: readonly number[],
	route: Extract<Route, { language: "nl" }>,
	jevAnswers: Readonly<Record<string, string>> = {},
	lunaOut: unknown = null,
) {
	const sentence = { ...writtenDutchSegments(text), units: [] };
	return Effect.runPromise(
		operations.resolve
			.grammar({
				language: "nl",
				sentence,
				unit: { segments: [...segments], route },
				neighbours: {},
				lemmaCandidates: [],
			})
			.pipe(
				Effect.provide(
					liveOver({
						jev: fakeJev(jevAnswers).ask,
						luna: fakeLuna(() => lunaOut).ask,
					}),
				),
			),
	);
}

describe("Dutch closed-class & orthography regressions", () => {
	test("stem DET and PRON surfaces pass strict 5-key Dumling schemas", async () => {
		const onze = await resolveNl(
			"Onze kat slaapt.",
			[0],
			{ language: "nl", family: "Lexeme", kind: "DET" },
			{ cell: "c0" },
		);
		expect(onze._tag).toBe("Resolved");

		const al = await resolveNl("Al het water.", [0], {
			language: "nl",
			family: "Lexeme",
			kind: "DET",
		});
		expect(al._tag).toBe("Resolved");
		if (
			al._tag === "Resolved" &&
			"inflectionalFeatures" in al.attestation.surface
		) {
			expect(al.attestation.surface.inflectionalFeatures).toBeNull();
		}

		const wiens = await resolveNl(
			"Wiens fiets is dit?",
			[0],
			{ language: "nl", family: "Lexeme", kind: "PRON" },
			{ cell: "c0" },
		);
		expect(wiens._tag).toBe("Resolved");

		const beiden = await resolveNl("Beiden komen.", [0], {
			language: "nl",
			family: "Lexeme",
			kind: "PRON",
		});
		expect(beiden._tag).toBe("Resolved");
		if (
			beiden._tag === "Resolved" &&
			"inflectionalFeatures" in beiden.attestation.surface
		) {
			expect(beiden.attestation.surface.inflectionalFeatures).toBeNull();
		}
	});

	test("sentence-initial Zo'n, curly zo’n, enclitic -ie, frozen 's morgens and clitic 's PART", async () => {
		const zonCap = await resolveNl(
			"Zo'n hondje blaft.",
			[1, 3],
			{ language: "nl", family: "Lexeme", kind: "NOUN" },
			{ number: "Sing" },
			{ canonicalForm: "hondje", emojiDescription: "🐶" },
		);
		expect(zonCap._tag).toBe("Resolved");
		if (zonCap._tag === "Resolved") {
			expect(zonCap.attestation.members[0]?.orthography).toBe("Fused");
		}

		const zonCurly = await resolveNl(
			"Hij heeft zo’n hondje.",
			[5, 7],
			{ language: "nl", family: "Lexeme", kind: "NOUN" },
			{ number: "Sing" },
			{ canonicalForm: "hondje", emojiDescription: "🐶" },
		);
		expect(zonCurly._tag).toBe("Resolved");
		if (zonCurly._tag === "Resolved") {
			expect(zonCurly.attestation.members[0]?.orthography).toBe("Fused");
		}

		const gaatIe = await resolveNl("Hoe gaat-ie?", [3], {
			language: "nl",
			family: "Lexeme",
			kind: "PRON",
		});
		expect(gaatIe._tag).toBe("Resolved");
		if (gaatIe._tag === "Resolved") {
			expect(gaatIe.attestation.members[0]?.orthography).toBe("Fused");
			expect(gaatIe.attestation.surface.normalizedSurface).toBe("ie");
		}

		const morgens = await resolveNl(
			"Ze komen 's morgens.",
			[4, 6],
			{ language: "nl", family: "Locution", kind: "ADV" },
			{},
			{ canonicalForm: "'s morgens", emojiDescription: "🌅" },
		);
		expect(morgens._tag).toBe("Resolved");
		if (morgens._tag === "Resolved") {
			expect(morgens.attestation.members[0]?.orthography).toBe(
				"Standard",
			);
		}

		const zegEens = await resolveNl("Zeg 's wat!", [2], {
			language: "nl",
			family: "Lexeme",
			kind: "PART",
		});
		expect(zegEens._tag).toBe("Resolved");
		if (zegEens._tag === "Resolved") {
			expect(zegEens.attestation.surface.lemma.canonicalForm).toBe(
				"eens",
			);
			expect(zegEens.attestation.members[0]?.orthography).toBe(
				"Shorthand",
			);
		}
	});
});

describe("Dutch open-route verb, noun & generic regressions", () => {
	test("handles joined separable verb, green-order passive, eventive perfect passive, imperative and inverted weather verb", async () => {
		const joined = await resolveNl(
			"Hij heeft haar opgebeld.",
			[2, 6],
			{ language: "nl", family: "Lexeme", kind: "VERB" },
			{
				verbForm: "Fin",
				tense: "Pres",
				person: "3",
				number: "Sing",
				perfect: "Yes",
				future: "None",
				voice: "Active",
			},
			{
				canonicalForm: "opbellen",
				emojiDescription: "📞",
				separablePrefix: "op",
			},
		);
		expect(joined._tag).toBe("Resolved");
		if (joined._tag === "Resolved") {
			expect(joined.attestation.surface.lemma.coreFeatures).toEqual({
				hasSepPrefix: "op",
			});
			expect(joined.attestation.surface.normalizedSurface).toBe(
				"heeft opgebeld",
			);
		}

		const greenPassive = await resolveNl(
			"Omdat het boek gelezen wordt.",
			[6, 8],
			{ language: "nl", family: "Lexeme", kind: "VERB" },
			{
				verbForm: "Fin",
				tense: "Pres",
				person: "3",
				number: "Sing",
				perfect: "None",
				future: "None",
				voice: "ProcessPassive",
			},
			{
				canonicalForm: "lezen",
				emojiDescription: "📖",
				separablePrefix: null,
			},
		);
		expect(greenPassive._tag).toBe("Resolved");
		if (greenPassive._tag === "Resolved") {
			expect(greenPassive.attestation.surface.normalizedSurface).toBe(
				"wordt gelezen",
			);
		}

		const perfPassive = await resolveNl(
			"De brief is geschreven.",
			[4, 6],
			{ language: "nl", family: "Lexeme", kind: "VERB" },
			{
				verbForm: "Fin",
				tense: "Pres",
				person: "3",
				number: "Sing",
				perfect: "Yes",
				future: "None",
				voice: "ProcessPassive",
			},
			{
				canonicalForm: "schrijven",
				emojiDescription: "✍️",
				separablePrefix: null,
			},
		);
		expect(perfPassive._tag).toBe("Resolved");
		if (
			perfPassive._tag === "Resolved" &&
			"inflectionalFeatures" in perfPassive.attestation.surface
		) {
			expect(
				perfPassive.attestation.surface.inflectionalFeatures,
			).toMatchObject({
				perfect: "Yes",
				voice: "Pass",
				passive: "Process",
			});
		}

		const impSep = await resolveNl(
			"Bel mij op!",
			[0, 4],
			{ language: "nl", family: "Lexeme", kind: "VERB" },
			{
				verbForm: "Imp",
				tense: "None",
				person: "2",
				number: "Sing",
				particleRole: "SeparablePrefix",
			},
			{
				canonicalForm: "opbellen",
				emojiDescription: "📞",
				separablePrefix: "op",
			},
		);
		expect(impSep._tag).toBe("Resolved");
		if (impSep._tag === "Resolved") {
			expect(impSep.attestation.surface.normalizedSurface).toBe("bel op");
		}

		const invertedWeather = await resolveNl(
			"Regent het vandaag?",
			[0, 2],
			{ language: "nl", family: "Lexeme", kind: "VERB" },
			{
				verbForm: "Fin",
				tense: "Pres",
				person: "3",
				number: "Sing",
			},
			{
				canonicalForm: "regenen",
				emojiDescription: "🌧",
				separablePrefix: null,
			},
		);
		expect(invertedWeather._tag).toBe("Resolved");
		if (invertedWeather._tag === "Resolved") {
			expect(invertedWeather.attestation.surface.normalizedSurface).toBe(
				"het regent",
			);
		}
	});

	test("handles de kastanje, INTJ, NUM, PROPN with article, Foreign, and Locution DET/PRON", async () => {
		const kastanje = await resolveNl(
			"De kastanje valt.",
			[0, 2],
			{ language: "nl", family: "Lexeme", kind: "NOUN" },
			{ number: "Sing" },
			{ canonicalForm: "kastanje", emojiDescription: "🌰" },
		);
		expect(kastanje._tag).toBe("Resolved");
		if (kastanje._tag === "Resolved") {
			expect(kastanje.attestation.surface.lemma.coreFeatures).toEqual({
				gender: "Com",
			});
		}

		const ja = await resolveNl("Ja, graag.", [0], {
			language: "nl",
			family: "Lexeme",
			kind: "INTJ",
		});
		expect(ja._tag).toBe("Resolved");
		if (ja._tag === "Resolved") {
			expect(ja.attestation.surface.lemma.coreFeatures).toEqual({
				partType: "Res",
			});
		}

		const num = await resolveNl(
			"Drie katten.",
			[0],
			{ language: "nl", family: "Lexeme", kind: "NUM" },
			{},
			{ canonicalForm: "drie", emojiDescription: "3️⃣" },
		);
		expect(num._tag).toBe("Resolved");

		const rijn = await resolveNl(
			"De Rijn stroomt.",
			[0, 2],
			{ language: "nl", family: "Lexeme", kind: "PROPN" },
			{ number: "Sing" },
			{ canonicalForm: "Rijn", emojiDescription: "🌊" },
		);
		expect(rijn._tag).toBe("Resolved");
		if (rijn._tag === "Resolved") {
			expect(rijn.attestation.surface.normalizedSurface).toBe("Rijn");
			expect(rijn.attestation.surface.lemma.coreFeatures).toEqual({
				article: "Definite",
				gender: "Com",
			});
		}

		const foreign = await resolveNl(
			"Dat is OK.",
			[4],
			{ language: "nl", family: "Foreign", kind: "Foreign" },
			{ sourceLang: "en" },
			{ canonicalForm: "OK" },
		);
		expect(foreign._tag).toBe("Resolved");
		if (foreign._tag === "Resolved") {
			expect(foreign.attestation.surface.normalizedSurface).toBe("OK");
		}

		const locDet = await resolveNl(
			"Wat voor boek is dat?",
			[0, 2],
			{ language: "nl", family: "Locution", kind: "DET" },
			{},
			{ canonicalForm: "wat voor", emojiDescription: "❓" },
		);
		expect(locDet._tag).toBe("Resolved");
	});

	test("breakdown normalizes diminutive allomorphs to -je, splits -n verbs and inseparable prefixes, and keeps en/er as Root", async () => {
		const layer = liveOver({
			jev: fakeJev({ split: "Split" }).ask,
			luna: fakeLuna(() => null).ask,
		});
		const boompje: Dumling.Lemma<"nl", "Lexeme", "NOUN"> = {
			unitKind: "Lemma",
			language: "nl",
			family: "Lexeme",
			kind: "NOUN",
			canonicalForm: "boompje",
			coreFeatures: { gender: "Neut" },
		};
		const boomParts = await Effect.runPromise(
			operations.segment
				.inConstituents({ reading: parseNlReading(boompje, "🌳") })
				.pipe(Effect.provide(layer)),
		);
		expect(boomParts).toEqual({
			kind: "Constituents",
			pieces: [
				{
					letters: "boom",
					target: {
						language: "nl",
						family: "Lexeme",
						kind: "NOUN",
						canonicalForm: "boom",
					},
				},
				{
					letters: "pje",
					target: {
						language: "nl",
						family: "Morpheme",
						kind: "Suffix",
						canonicalForm: "-je",
					},
				},
			],
		});

		const zien: Dumling.Lemma<"nl", "Lexeme", "VERB"> = {
			unitKind: "Lemma",
			language: "nl",
			family: "Lexeme",
			kind: "VERB",
			canonicalForm: "zien",
			coreFeatures: { hasSepPrefix: null },
		};
		const zienMorph = await Effect.runPromise(
			operations.segment
				.inMorphemes({ reading: parseNlReading(zien, "👀") })
				.pipe(Effect.provide(layer)),
		);
		expect(zienMorph.map((p) => [p.letters, p.target?.kind])).toEqual([
			["zie", "Root"],
			["n", "Ending"],
		]);

		const herinneren: Dumling.Lemma<"nl", "Lexeme", "VERB"> = {
			unitKind: "Lemma",
			language: "nl",
			family: "Lexeme",
			kind: "VERB",
			canonicalForm: "herinneren",
			coreFeatures: { hasSepPrefix: null },
		};
		const herMorph = await Effect.runPromise(
			operations.segment
				.inMorphemes({ reading: parseNlReading(herinneren, "🧠") })
				.pipe(Effect.provide(layer)),
		);
		expect(herMorph.map((p) => [p.letters, p.target?.kind])).toEqual([
			["her", "Prefix"],
			["inner", "Root"],
			["en", "Ending"],
		]);

		const en: Dumling.Lemma<"nl", "Lexeme", "CCONJ"> = {
			unitKind: "Lemma",
			language: "nl",
			family: "Lexeme",
			kind: "CCONJ",
			canonicalForm: "en",
			coreFeatures: {},
		};
		const enMorph = await Effect.runPromise(
			operations.segment
				.inMorphemes({ reading: parseNlReading(en, "➕") })
				.pipe(Effect.provide(layer)),
		);
		expect(enMorph[0]?.target?.kind).toBe("Root");
	});

	test("splits Dutch compounds with linking interfixes and accepts phonetic Dutch clippings", async () => {
		const dorpsplein: Dumling.Lemma<"nl", "Lexeme", "NOUN"> = {
			unitKind: "Lemma",
			language: "nl",
			family: "Lexeme",
			kind: "NOUN",
			canonicalForm: "dorpsplein",
			coreFeatures: { gender: "Neut" },
		};
		// Cuts for "dorpsplein": c0=dor+psplein, c1=dorp+splein, c2=dorps+plein
		const compoundRes = await Effect.runPromise(
			operations.segment
				.inConstituents({ reading: parseNlReading(dorpsplein, "🏘") })
				.pipe(
					Effect.provide(
						liveOver({
							jev: fakeJev({
								compound: "c2",
								leftKind: "NOUN",
								interfix: "Strip",
							}).ask,
							luna: fakeLuna(() => null).ask,
						}),
					),
				),
		);
		expect(compoundRes).toEqual({
			kind: "Constituents",
			pieces: [
				{
					letters: "dorp",
					target: {
						language: "nl",
						family: "Lexeme",
						kind: "NOUN",
						canonicalForm: "dorp",
					},
				},
				{
					letters: "s",
					target: {
						language: "nl",
						family: "Morpheme",
						kind: "Interfix",
						canonicalForm: "-s-",
					},
				},
				{
					letters: "plein",
					target: {
						language: "nl",
						family: "Lexeme",
						kind: "NOUN",
						canonicalForm: "plein",
					},
				},
			],
		});

		const biebSent = writtenDutchSegments("Ik ga naar de bieb.");
		const biebLemma: Dumling.Lemma<"nl", "Lexeme", "NOUN"> = {
			unitKind: "Lemma",
			language: "nl",
			family: "Lexeme",
			kind: "NOUN",
			canonicalForm: "bieb",
			coreFeatures: { gender: "Com" },
		};
		const biebAttestation: Dumling.Attestation<"nl"> = {
			unitKind: "Attestation",
			members: [
				{ attested: "de", orthography: "Standard" },
				{ attested: "bieb", orthography: "Standard" },
			],
			realizationCoverage: "Full",
			articleEvidence: { kind: "Owned", member: 0 },
			valencyEvidence: [],
			surface: {
				unitKind: "Surface",
				language: "nl",
				lemma: biebLemma,
				normalizedSurface: "bieb",
				spelling: { kind: "Canonical" },
				surfaceFeatures: null,
				inflectionalFeatures: { number: "Sing" },
			},
		};
		const biebKnow = await Effect.runPromise(
			operations.knowledge
				.produce({
					language: "nl",
					reading: parseNlReading(biebLemma, "📚"),
					attestation: biebAttestation,
					sentence: { segments: biebSent.segments, target: [6, 8] },
					request: { source: null },
					origin: "New",
				})
				.pipe(
					Effect.provide(
						liveOver({
							jev: fakeJev({
								formation: "Clipping",
								shortening: "Short",
							}).ask,
							luna: fakeLuna(() => ({
								base: "bibliotheek",
								kind: "NOUN",
							})).ask,
						}),
					),
				),
		);
		expect(biebKnow.failures).toEqual([]);
		expect(biebKnow.changes).toEqual([
			{
				kind: "Contribute",
				aspect: "source",
				value: {
					target: {
						language: "nl",
						family: "Lexeme",
						kind: "NOUN",
						canonicalForm: "bibliotheek",
					},
				},
			},
		]);
	});

	test("prose vibe-check guards: finite aux overrides Part, prefix beats prep, plural singular-gender fallback, Locution/VERB inflection", async () => {
		// 1. Finite auxiliary (`heeft opgebeld`) must never downgrade to bare Part.
		const perfect = await resolveNl(
			"Sanne heeft hem opgebeld.",
			[2, 6],
			{ language: "nl", family: "Lexeme", kind: "VERB" },
			{
				verbForm: "Part",
				tense: "Pres",
				person: "3",
				number: "Sing",
				perfect: "Yes",
				future: "None",
				voice: "Active",
			},
			{
				canonicalForm: "opbellen",
				emojiDescription: "📞",
				separablePrefix: "op",
			},
		);
		expect(perfect._tag).toBe("Resolved");
		if (
			perfect._tag === "Resolved" &&
			"inflectionalFeatures" in perfect.attestation.surface
		) {
			expect(
				perfect.attestation.surface.inflectionalFeatures,
			).toMatchObject({
				verbForm: "Fin",
				perfect: "Yes",
			});
		}

		// 2. Separable prefix matching Luna's `separablePrefix` beats jev's GovernedPreposition.
		const voorstellen = await resolveNl(
			"Dat stelt niks voor.",
			[2, 6],
			{ language: "nl", family: "Lexeme", kind: "VERB" },
			{
				verbForm: "Fin",
				tense: "Pres",
				person: "3",
				number: "Sing",
				particleRole: "GovernedPreposition",
			},
			{
				canonicalForm: "voorstellen",
				emojiDescription: "🤷",
				separablePrefix: "voor",
			},
		);
		expect(voorstellen._tag).toBe("Resolved");
		if (voorstellen._tag === "Resolved") {
			expect(voorstellen.attestation.surface.normalizedSurface).toBe(
				"voorstelt",
			);
			expect(
				"valencyEvidence" in voorstellen.attestation
					? voorstellen.attestation.valencyEvidence
					: undefined,
			).toEqual([]);
		}

		// 3. Regular plural noun (`de spoorwegen` → `spoorweg`) rejects spurious PluralOnly.
		const spoorweg = await resolveNl(
			"De spoorwegen rijden weer.",
			[0, 2],
			{ language: "nl", family: "Lexeme", kind: "NOUN" },
			{ number: "Plur", gender: "PluralOnly" },
			{ canonicalForm: "spoorweg", emojiDescription: "🚆" },
		);
		expect(spoorweg._tag).toBe("Resolved");
		if (spoorweg._tag === "Resolved") {
			expect(spoorweg.attestation.surface.lemma.coreFeatures).toEqual({
				gender: "Com",
			});
		}

		// 4. Locution/VERB gets real finite past inflection rather than hardcoded Inf.
		const locVerb = await resolveNl(
			"Hij rekening hield.",
			[2, 4],
			{ language: "nl", family: "Locution", kind: "VERB" },
			{
				verbForm: "Fin",
				tense: "Past",
				person: "3",
				number: "Sing",
			},
			{ canonicalForm: "rekening houden", emojiDescription: "📋" },
		);
		expect(locVerb._tag).toBe("Resolved");
		if (
			locVerb._tag === "Resolved" &&
			"inflectionalFeatures" in locVerb.attestation.surface
		) {
			expect(
				locVerb.attestation.surface.inflectionalFeatures,
			).toMatchObject({
				verbForm: "Fin",
				tense: "Past",
			});
		}
	});
});
