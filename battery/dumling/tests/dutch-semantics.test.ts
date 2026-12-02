import { describe, expect, test } from "bun:test";
import {
	canonicalFormKey,
	parseUnit,
	sameLemma,
	syncretismView,
	syncretize,
} from "dumling";
import type { Attestation, Lemma, Surface } from "dumling/types";

const nlAdp = (canonicalForm: string) =>
	({
		unitKind: "Lemma",
		language: "nl",
		family: "Lexeme",
		kind: "ADP",
		canonicalForm,
		coreFeatures: {},
	}) satisfies Lemma<"nl", "Lexeme", "ADP">;

const nlVerb = (canonicalForm: string, hasSepPrefix: "Yes" | null = null) =>
	({
		unitKind: "Lemma",
		language: "nl",
		family: "Lexeme",
		kind: "VERB",
		canonicalForm,
		coreFeatures: { hasSepPrefix },
	}) satisfies Lemma<"nl", "Lexeme", "VERB">;

describe("Dutch normalization and noun gender (nl/ADR-0008)", () => {
	test("folds Ĳ/ĳ ligatures to ij in Lemma identity", () => {
		const ligature = {
			unitKind: "Lemma",
			language: "nl",
			family: "Lexeme",
			kind: "NOUN",
			canonicalForm: "\u0132sberg",
			coreFeatures: { gender: "Com" },
		} satisfies Lemma<"nl", "Lexeme", "NOUN">;
		const plain = {
			...ligature,
			canonicalForm: "ijsberg",
		} satisfies Lemma<"nl", "Lexeme", "NOUN">;
		expect(sameLemma(ligature, plain)).toBe(true);
		expect(canonicalFormKey("\u0132sland", "nl")).toBe("ijsland");
		expect(canonicalFormKey("b\u0133na", "nl")).toBe("bijna");
	});

	test("accepts Com, Neut, and canonical mixed Com/Neut noun genders", () => {
		const matras = (gender: unknown) => ({
			unitKind: "Lemma",
			language: "nl",
			family: "Lexeme",
			kind: "NOUN",
			canonicalForm: "matras",
			coreFeatures: { gender },
		});
		expect(parseUnit(matras("Com")).success).toBe(true);
		expect(parseUnit(matras("Neut")).success).toBe(true);
		expect(parseUnit(matras(null)).success).toBe(true);
		expect(parseUnit(matras({ mixed: ["Com", "Neut"] })).success).toBe(
			true,
		);
		expect(parseUnit(matras({ mixed: ["Neut", "Com"] })).success).toBe(
			false,
		);
		expect(parseUnit(matras({ mixed: ["Com"] })).success).toBe(false);
		expect(parseUnit(matras("Masc")).success).toBe(false);
	});
});

describe("Dutch verbal Surfaces and Attestations (nl/ADR-0001, nl/ADR-0002, nl/ADR-0009)", () => {
	test("validates subject-expletive het and rejects non-3sg or missing evidence", () => {
		const regenen = nlVerb("regenen");
		const surface = {
			unitKind: "Surface",
			language: "nl",
			lemma: regenen,
			normalizedSurface: "het regent",
			spelling: { kind: "Canonical" },
			surfaceFeatures: null,
			inflectionalFeatures: {
				verbForm: "Fin",
				mood: "Ind",
				tense: "Pres",
				person: "3",
				number: "Sing",
				expletive: "Subject",
				perfect: null,
				future: null,
				voice: null,
				passive: null,
			},
		} satisfies Surface<"nl", "Lexeme", "VERB">;
		expect(parseUnit(surface).success).toBe(true);
		expect(
			parseUnit({
				...surface,
				normalizedSurface: "regent",
			}).success,
		).toBe(false);
		expect(
			parseUnit({
				...surface,
				inflectionalFeatures: {
					...surface.inflectionalFeatures,
					person: "1",
				},
			}).success,
		).toBe(false);

		const attestation = {
			unitKind: "Attestation",
			surface,
			members: [
				{ attested: "'t", orthography: "Shorthand" },
				{ attested: "regent", orthography: "Standard" },
			],
			realizationCoverage: "Full",
			expletiveEvidence: { attested: "'t", orthography: "Shorthand" },
			valencyEvidence: [],
		} satisfies Attestation<"nl", "Lexeme", "VERB">;
		expect(parseUnit(attestation).success).toBe(true);
		expect(
			parseUnit({ ...attestation, expletiveEvidence: null }).success,
		).toBe(false);
	});

	test("accepts conditional zou (Past + future: Yes) and causative laten (Cau)", () => {
		const gaan = nlVerb("gaan");
		expect(
			parseUnit({
				unitKind: "Surface",
				language: "nl",
				lemma: gaan,
				normalizedSurface: "zou gaan",
				spelling: { kind: "Canonical" },
				surfaceFeatures: null,
				inflectionalFeatures: {
					verbForm: "Fin",
					mood: "Ind",
					tense: "Past",
					person: "3",
					number: "Sing",
					expletive: null,
					perfect: null,
					future: "Yes",
					voice: null,
					passive: null,
				},
			}).success,
		).toBe(true);

		expect(
			parseUnit({
				unitKind: "Surface",
				language: "nl",
				lemma: nlVerb("knippen"),
				normalizedSurface: "laat knippen",
				spelling: { kind: "Canonical" },
				surfaceFeatures: null,
				inflectionalFeatures: {
					verbForm: "Fin",
					mood: "Ind",
					tense: "Pres",
					person: "1",
					number: "Sing",
					expletive: null,
					perfect: null,
					future: null,
					voice: "Cau",
					passive: null,
				},
			}).success,
		).toBe(true);
	});

	test("validates caseless valency, pronominal adverb spelling (mee/toe/erop), and lexical reflexive", () => {
		const wachten = nlVerb("wachten");
		const surface = {
			unitKind: "Surface",
			language: "nl",
			lemma: wachten,
			normalizedSurface: "wacht",
			spelling: { kind: "Canonical" },
			surfaceFeatures: null,
			inflectionalFeatures: {
				verbForm: "Fin",
				mood: "Ind",
				tense: "Pres",
				person: "1",
				number: "Sing",
				expletive: null,
				perfect: null,
				future: null,
				voice: null,
				passive: null,
			},
		} satisfies Surface<"nl", "Lexeme", "VERB">;

		for (const [word, prep] of [
			["op", "op"],
			["erop", "op"],
			["daarop", "op"],
			["waarop", "op"],
			["daarmee", "met"],
			["mee", "met"],
			["ertoe", "tot"],
			["toe", "tot"],
		] as const) {
			expect(
				parseUnit({
					unitKind: "Attestation",
					surface,
					members: [
						{ attested: "wacht", orthography: "Standard" },
						{ attested: word, orthography: "Standard" },
					],
					realizationCoverage: "Full",
					expletiveEvidence: null,
					valencyEvidence: [
						{
							member: 1,
							complement: {
								kind: "Preposition",
								preposition: nlAdp(prep),
							},
						},
					],
				}).success,
			).toBe(true);
		}

		// Mismatched preposition fails.
		expect(
			parseUnit({
				unitKind: "Attestation",
				surface,
				members: [
					{ attested: "wacht", orthography: "Standard" },
					{ attested: "eraan", orthography: "Standard" },
				],
				realizationCoverage: "Full",
				expletiveEvidence: null,
				valencyEvidence: [
					{
						member: 1,
						complement: {
							kind: "Preposition",
							preposition: nlAdp("op"),
						},
					},
				],
			}).success,
		).toBe(false);

		// Verbal reflexive succeeds with owned member; adnominal reflexive fails.
		expect(
			parseUnit({
				unitKind: "Attestation",
				surface,
				members: [
					{ attested: "wacht", orthography: "Standard" },
					{ attested: "zich", orthography: "Standard" },
				],
				realizationCoverage: "Full",
				expletiveEvidence: null,
				valencyEvidence: [
					{ member: 1, complement: { kind: "Reflexive" } },
				],
			}).success,
		).toBe(true);

		expect(
			parseUnit({
				unitKind: "Attestation",
				surface: {
					unitKind: "Surface",
					language: "nl",
					lemma: {
						unitKind: "Lemma",
						language: "nl",
						family: "Lexeme",
						kind: "ADJ",
						canonicalForm: "trots",
						coreFeatures: { comparable: "Yes" },
					},
					normalizedSurface: "trots",
					spelling: { kind: "Canonical" },
					surfaceFeatures: null,
					inflectionalFeatures: null,
				},
				members: [
					{ attested: "trots", orthography: "Standard" },
					{ attested: "zich", orthography: "Standard" },
				],
				realizationCoverage: "Full",
				articleEvidence: null,
				valencyEvidence: [
					{ member: 1, complement: { kind: "Reflexive" } },
				],
			}).success,
		).toBe(false);
	});
});

describe("Dutch closed classes and Syncretisms (nl/ADR-0005, nl/ADR-0008)", () => {
	test("validates Dutch PRON weak forms and Syncretisms (ze)", () => {
		const ze = (
			number: "Sing" | "Plur",
			gender: "Fem" | null,
			pronCase: "Nom" | "Acc" = "Nom",
		) =>
			({
				unitKind: "Lemma",
				language: "nl",
				family: "Lexeme",
				kind: "PRON",
				canonicalForm: "ze",
				coreFeatures: {
					case: pronCase,
					gender,
					number,
					person: "3",
					polite: null,
					poss: null,
					pronType: "Prs",
					variant: "Short",
				},
			}) satisfies Lemma<"nl", "Lexeme", "PRON">;

		const fem = ze("Sing", "Fem");
		const plur = ze("Plur", null);
		expect(parseUnit(fem).success).toBe(true);
		expect(parseUnit(plur).success).toBe(true);
		// Plural Prs cannot mark gender.
		expect(parseUnit(ze("Plur", "Fem")).success).toBe(false);
		// Prs cannot mark Com gender.
		expect(
			parseUnit({
				...fem,
				coreFeatures: { ...fem.coreFeatures, gender: "Com" },
			}).success,
		).toBe(false);

		const syn = syncretize([fem, plur]);
		expect(parseUnit(syn).success).toBe(true);
		expect(parseUnit(syncretismView(syn)).success).toBe(true);

		// A plural pillar Lemma cannot mark Surface gender either.
		expect(
			parseUnit({
				unitKind: "Surface",
				language: "nl",
				lemma: plur,
				normalizedSurface: "ze",
				spelling: { kind: "Canonical" },
				surfaceFeatures: null,
				inflectionalFeatures: {
					case: null,
					gender: "Fem",
					number: null,
					"gender[psor]": null,
					"number[psor]": null,
				},
			}).success,
		).toBe(false);
	});

	test("validates Dutch PART exclusivity and ADJ partitive -s", () => {
		const part = (coreFeatures: Record<string, unknown>) => ({
			unitKind: "Lemma",
			language: "nl",
			family: "Lexeme",
			kind: "PART",
			canonicalForm: "te",
			coreFeatures,
		});
		expect(
			parseUnit(part({ partType: "Inf", polarity: null })).success,
		).toBe(true);
		expect(
			parseUnit(part({ partType: null, polarity: "Neg" })).success,
		).toBe(true);
		expect(
			parseUnit(part({ partType: "Inf", polarity: "Neg" })).success,
		).toBe(false);
		expect(
			parseUnit(part({ partType: null, polarity: null })).success,
		).toBe(false);

		// Partitive ADJ (iets moois).
		expect(
			parseUnit({
				unitKind: "Surface",
				language: "nl",
				lemma: {
					unitKind: "Lemma",
					language: "nl",
					family: "Lexeme",
					kind: "ADJ",
					canonicalForm: "mooi",
					coreFeatures: { comparable: "Yes" },
				},
				normalizedSurface: "moois",
				spelling: { kind: "Canonical" },
				surfaceFeatures: null,
				inflectionalFeatures: {
					case: "Par",
					definite: null,
					degree: "Pos",
					gender: null,
					number: null,
				},
			}).success,
		).toBe(true);
	});
});
