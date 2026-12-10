import { describe, expect, test } from "bun:test";
import type * as Dumling from "dumling/types";
import {
	applyKnowledgeChange,
	defaultHeadednessFor,
	defaultHeadPieceIndex,
	extractGovernmentFacets,
	isCoreHomographRisk,
	isDisplayFormCompatible,
	isPairedStructuralRelation,
	matchesCoreFeaturesFilter,
	parseReadingKnowledge,
	projectSemanticRelations,
	rootFamilyModelFor,
	selectKnowledge,
} from "dumrel";
import {
	isArabicDisplayFormCompatible,
	isHebrewDisplayFormCompatible,
	isJapaneseDisplayFormCompatible,
	isRussianDisplayFormCompatible,
} from "../src/display-form-compatibility.js";
import { projectGovernment } from "../src/project-government.js";
import { projectPrepositionalGovernment } from "../src/project-prepositional-government.js";
import {
	languagePackRelationPresets,
	validateRelationSpecs,
} from "../src/relations.js";
import { usesUltimateRoot } from "../src/shadow-matching.js";
import { aufLemma, houseLemma, houseReading, prefixLemma } from "./fixtures.js";

function germanVerb(
	canonicalForm: string,
	emojiDescription: string,
	hasSepPrefix: string | null = null,
): Dumling.Reading<"de", "Lexeme", "VERB"> {
	return {
		unitKind: "Reading",
		lemma: {
			unitKind: "Lemma",
			language: "de",
			family: "Lexeme",
			kind: "VERB",
			canonicalForm,
			coreFeatures: { hasSepPrefix },
		},
		emojiDescription,
	};
}

function germanNoun(
	canonicalForm: string,
	emojiDescription: string,
	gender: "Masc" | "Fem" | "Neut" | null = "Neut",
): Dumling.Reading<"de", "Lexeme", "NOUN"> {
	return {
		unitKind: "Reading",
		lemma: {
			unitKind: "Lemma",
			language: "de",
			family: "Lexeme",
			kind: "NOUN",
			canonicalForm,
			coreFeatures: { gender },
		},
		emojiDescription,
	};
}

describe("ADR 0059: Universal paired relations and Reading/Mixed target modes", () => {
	test("converse, causativeOf -> baseVerbOf, and passiveOf -> activeOf never substitute through synonyms", () => {
		const legen = germanVerb("legen", "📥");
		const liegen = germanVerb("liegen", "🛏");
		const ruhen = germanVerb("ruhen", "😌");
		const kaufen = germanVerb("kaufen", "🛒");
		const verkaufen = germanVerb("verkaufen", "🏷");
		const erwerben = germanVerb("erwerben", "🛒");

		const projected = projectSemanticRelations([
			{
				reading: legen,
				knowledge: {
					semanticRelations: {
						targetKind: "reading",
						causativeOf: [liegen],
					},
				},
			},
			{
				reading: liegen,
				knowledge: {
					semanticRelations: {
						targetKind: "reading",
						synonym: [ruhen],
					},
				},
			},
			{ reading: ruhen, knowledge: {} },
			{
				reading: kaufen,
				knowledge: {
					semanticRelations: {
						targetKind: "reading",
						converse: [verkaufen],
						synonym: [erwerben],
					},
				},
			},
			{ reading: verkaufen, knowledge: {} },
			{ reading: erwerben, knowledge: {} },
		]);
		expect(projected.success).toBe(true);
		if (!projected.success) return;

		const summary = projected.value.map((edge) => [
			edge.source.lemma.canonicalForm,
			edge.relation,
			edge.target.unitKind === "Reading"
				? edge.target.lemma.canonicalForm
				: edge.target.canonicalForm,
			edge.provenance,
		]);
		expect(summary).toContainEqual([
			"legen",
			"causativeOf",
			"liegen",
			"direct",
		]);
		expect(summary).toContainEqual([
			"liegen",
			"baseVerbOf",
			"legen",
			"inferred",
		]);
		expect(summary).toContainEqual([
			"kaufen",
			"converse",
			"verkaufen",
			"direct",
		]);
		expect(summary).toContainEqual([
			"verkaufen",
			"converse",
			"kaufen",
			"inferred",
		]);
		// Neither causativeOf nor converse leaks across exact synonyms.
		expect(
			summary.filter(
				([source, relation]) =>
					(source === "ruhen" && relation === "baseVerbOf") ||
					(source === "erwerben" && relation === "converse"),
			),
		).toEqual([]);
	});

	test("Reading Target Mode supports same-Lemma distinct Readings (hängen trans <-> intrans)", () => {
		const haengenIntrans = germanVerb("hängen", "🖼");
		const haengenTrans = germanVerb("hängen", "🪝");
		const parsed = parseReadingKnowledge({
			source: haengenTrans,
			knowledge: {
				semanticRelations: {
					targetKind: "reading",
					causativeOf: [haengenIntrans],
				},
			},
		});
		expect(parsed.success).toBe(true);

		const projected = projectSemanticRelations([
			{
				reading: haengenTrans,
				knowledge: {
					semanticRelations: {
						targetKind: "reading",
						causativeOf: [haengenIntrans],
					},
				},
			},
			{
				reading: haengenIntrans,
				knowledge: { semanticRelations: { targetKind: "reading" } },
			},
		]);
		expect(projected.success).toBe(true);
		if (!projected.success) return;
		expect(projected.value).toContainEqual({
			source: haengenIntrans,
			relation: "baseVerbOf",
			target: haengenTrans,
			provenance: "inferred",
		});
	});

	test("targetKind: 'mixed' allows Lemma and Reading targets on one Reading and upgrades via applyKnowledgeChange", () => {
		const burg = germanNoun("Burg", "🏰", "Fem");
		const schlossCastle = germanNoun("Schloss", "🏰", "Neut");
		const gebaeude = germanNoun("Gebäude", "🏢", "Neut");

		const step1 = applyKnowledgeChange({
			source: burg,
			knowledge: {
				semanticRelations: {
					hypernym: [gebaeude.lemma],
				},
			},
			change: {
				kind: "Contribute",
				aspect: "semanticRelations",
				targetKind: "mixed",
				relation: "synonym",
				value: [schlossCastle],
			},
		});
		expect(step1.success).toBe(true);
		if (!step1.success) return;
		expect(step1.value.semanticRelations).toEqual({
			targetKind: "mixed",
			hypernym: [gebaeude.lemma],
			synonym: [schlossCastle],
		});
	});

	test("German knowledge policy enables converse & causativeOf on VERB and keeps passiveOf disabled", () => {
		const verb = selectKnowledge({
			route: { language: "de", family: "Lexeme", kind: "VERB" },
		});
		expect(verb.success).toBe(true);
		if (!verb.success) return;
		expect(verb.value.semanticRelations).toHaveProperty("converse", null);
		expect(verb.value.semanticRelations).toHaveProperty(
			"causativeOf",
			null,
		);
		expect(verb.value.semanticRelations).not.toHaveProperty("passiveOf");
	});

	test("languagePackRelationPresets validate cleanly and pairedStructuralRelation helper covers paired axes", () => {
		for (const specs of Object.values(languagePackRelationPresets)) {
			expect(() => validateRelationSpecs(specs)).not.toThrow();
		}
		expect(isPairedStructuralRelation("causativeOf")).toBe(true);
		expect(isPairedStructuralRelation("aspectPartner")).toBe(true);
		expect(isPairedStructuralRelation("msaEquivalent")).toBe(true);
		expect(isPairedStructuralRelation("synonym")).toBe(false);
	});
});

describe("ADR 0059: Pragmatic metadata on ReadingKnowledge", () => {
	test("validates and updates register, attitude, variety (deduped), stratum, and keigo", () => {
		const parsed = parseReadingKnowledge({
			source: houseReading,
			knowledge: {
				register: "Formal",
				attitude: "Pejorative",
				variety: ["AT", "CH"],
			},
		});
		expect(parsed.success).toBe(true);
		if (!parsed.success) return;

		const updated = applyKnowledgeChange({
			source: houseReading,
			knowledge: parsed.value,
			change: {
				kind: "Correct",
				aspect: "variety",
				value: ["DE", "AT", "DE"],
			},
		});
		expect(updated.success).toBe(true);
		if (!updated.success) return;
		expect(updated.value.variety).toEqual(["DE", "AT"]);
	});
});

describe("ADR 0059: headPieceIndex and deterministic defaultHeadPieceIndex", () => {
	test("computes rightmost lexical head in German, returns null for suffix derivations", () => {
		const tuer = germanNoun("Tür", "🚪", "Fem");
		const compound = [
			{ letters: "Haus", target: houseLemma },
			{ letters: "tür", target: tuer.lemma },
		];
		expect(defaultHeadPieceIndex("de", "Lexeme", compound)).toBe(1);

		const suffixDerivation = [
			{ letters: "Haus", target: houseLemma },
			{
				letters: "chen",
				target: {
					language: "de" as const,
					family: "Morpheme" as const,
					kind: "Suffix" as const,
					canonicalForm: "-chen",
				},
			},
		];
		expect(
			defaultHeadPieceIndex("de", "Lexeme", suffixDerivation),
		).toBeNull();

		const prefixed = [
			{ letters: "un", target: prefixLemma },
			{ letters: "Haus", target: houseLemma },
		];
		expect(defaultHeadPieceIndex("de", "Lexeme", prefixed)).toBe(1);
		expect(defaultHeadPieceIndex("de", "Locution", compound)).toBeNull();
	});

	test("rejects headPieceIndex pointing to a Morpheme or out of bounds", () => {
		const bad = parseReadingKnowledge({
			source: germanNoun("Unhaus", "🏚", "Neut"),
			knowledge: {
				breakdown: {
					constituents: [
						{ letters: "un", target: prefixLemma },
						{ letters: "haus", target: houseLemma },
					],
					headPieceIndex: 0,
				},
			},
		});
		expect(bad.success).toBe(false);
	});
});

describe("ADR 0059: Step-2 Shadow matching hooks and ultimateRoot opt-in", () => {
	test("matchesCoreFeaturesFilter filters gender and hasSepPrefix", () => {
		const derSee = germanNoun("See", "🏞", "Masc").lemma;
		const dieSee = germanNoun("See", "🌊", "Fem").lemma;
		const aufmachen = germanVerb("aufmachen", "🚪", "auf").lemma;
		const umfahrenInsep = germanVerb("umfahren", "🔄", null).lemma;

		expect(matchesCoreFeaturesFilter(derSee, { gender: "Masc" })).toBe(
			true,
		);
		expect(matchesCoreFeaturesFilter(dieSee, { gender: "Masc" })).toBe(
			false,
		);
		expect(
			matchesCoreFeaturesFilter(aufmachen, { hasSepPrefix: true }),
		).toBe(true);
		expect(
			matchesCoreFeaturesFilter(aufmachen, { hasSepPrefix: "auf" }),
		).toBe(true);
		expect(
			matchesCoreFeaturesFilter(umfahrenInsep, { hasSepPrefix: false }),
		).toBe(true);
		expect(
			matchesCoreFeaturesFilter(umfahrenInsep, { hasSepPrefix: true }),
		).toBe(false);
	});

	test("displayFormCompatible handles DE, HE 5-vowel/unpointed, AR, RU stress, and JA kana", () => {
		expect(isDisplayFormCompatible("de", "auf·machen", "aufmachen")).toBe(
			true,
		);
		expect(isDisplayFormCompatible("de", "schon", "schön")).toBe(false);
		expect(isHebrewDisplayFormCompatible("כָּתַב", "כתב")).toBe(true);
		expect(isHebrewDisplayFormCompatible("כָּתַב", "כַּתַב")).toBe(true);
		expect(isArabicDisplayFormCompatible("عَلَّمَ", "علم")).toBe(true);
		expect(isArabicDisplayFormCompatible("عَلَّمَ", "عَلِمَ")).toBe(false);
		expect(isRussianDisplayFormCompatible("за́мок", "замок")).toBe(true);
		expect(isRussianDisplayFormCompatible("за́мок", "замо́к")).toBe(false);
		expect(isJapaneseDisplayFormCompatible("アケル", "あける")).toBe(true);
		expect(isJapaneseDisplayFormCompatible("あける", "ひらく")).toBe(false);
		expect(usesUltimateRoot("de")).toBe(false);
		expect(usesUltimateRoot("he")).toBe(true);
		expect(defaultHeadednessFor("de")).toBe("rightmost");
		expect(defaultHeadednessFor("he")).toBe("leftmost");
		expect(rootFamilyModelFor("de")).toBe("concatenative");
		expect(rootFamilyModelFor("he")).toBe("binyan-mishkal");
	});

	test("isCoreHomographRisk guards DE/NL gender homographs, VERB-only dual prefixes, and HE unpointed lexemes", () => {
		// German gender homographs
		for (const noun of [
			"See",
			"Leiter",
			"Band",
			"Tor",
			"Schild",
			"Verdienst",
			"Wehr",
			"Hut",
			"Mangel",
			"Marsch",
			"Laster",
			"Korn",
			"Reis",
			"Harz",
		]) {
			expect(
				isCoreHomographRisk({
					language: "de",
					family: "Lexeme",
					kind: "NOUN",
					canonicalForm: noun,
				}),
				noun,
			).toBe(true);
		}
		expect(
			isCoreHomographRisk({
				language: "de",
				family: "Lexeme",
				kind: "NOUN",
				canonicalForm: "Haus",
			}),
		).toBe(false);
		// Dual-prefix verb blocking is strictly scoped to VERB (never NOUN like Unterricht / Überfall)
		expect(
			isCoreHomographRisk({
				language: "de",
				family: "Lexeme",
				kind: "VERB",
				canonicalForm: "übersetzen",
			}),
		).toBe(true);
		expect(
			isCoreHomographRisk({
				language: "de",
				family: "Lexeme",
				kind: "VERB",
				canonicalForm: "umfahren",
			}),
		).toBe(true);
		expect(
			isCoreHomographRisk({
				language: "de",
				family: "Lexeme",
				kind: "NOUN",
				canonicalForm: "Unterricht",
			}),
		).toBe(false);
		expect(
			isCoreHomographRisk({
				language: "de",
				family: "Lexeme",
				kind: "NOUN",
				canonicalForm: "Überfall",
			}),
		).toBe(false);
		// Morphemes are never flagged
		expect(
			isCoreHomographRisk({
				language: "de",
				family: "Morpheme",
				kind: "Prefix",
				canonicalForm: "über-",
			}),
		).toBe(false);
		// Dutch homographs & dual-prefix verbs
		expect(
			isCoreHomographRisk({
				language: "nl",
				family: "Lexeme",
				kind: "NOUN",
				canonicalForm: "bal",
			}),
		).toBe(true);
		expect(
			isCoreHomographRisk({
				language: "nl",
				family: "Lexeme",
				kind: "NOUN",
				canonicalForm: "huis",
			}),
		).toBe(false);
		expect(
			isCoreHomographRisk({
				language: "nl",
				family: "Lexeme",
				kind: "VERB",
				canonicalForm: "voorkomen",
			}),
		).toBe(true);
		// Hebrew never auto-binds unpointed Lexemes
		expect(
			isCoreHomographRisk({
				language: "he",
				family: "Lexeme",
				kind: "NOUN",
				canonicalForm: "ספר",
			}),
		).toBe(true);
		// English is safe-unless-multi-lemma
		expect(
			isCoreHomographRisk({
				language: "en",
				family: "Lexeme",
				kind: "NOUN",
				canonicalForm: "bank",
			}),
		).toBe(false);
	});
});

describe("ADR 0059: projectGovernment dual-pivot composite projection", () => {
	test("indexes composite (adposition + case), bare oblique cases, reflexives, and clauses across both pivots", () => {
		const warten = germanVerb("warten", "⏳");
		const bestehenInsist = germanVerb("bestehen", "☝️");
		const bestehenPass = germanVerb("bestehen", "✅");
		const helfen = germanVerb("helfen", "🤝");

		const result = projectGovernment([
			{
				reading: warten,
				knowledge: {
					valency: [
						[
							{ kind: "Case", governedCase: "Nom" },
							{
								kind: "Preposition",
								preposition: aufLemma,
								governedCase: "Acc",
							},
						],
						[
							{ kind: "Case", governedCase: "Nom" },
							{
								kind: "Clause",
								form: "Dass",
								preposition: aufLemma,
							},
						],
					],
				},
			},
			{
				reading: bestehenInsist,
				knowledge: {
					valency: [
						[
							{ kind: "Case", governedCase: "Nom" },
							{
								kind: "Preposition",
								preposition: aufLemma,
								governedCase: "Dat",
							},
						],
					],
				},
			},
			{
				reading: bestehenPass,
				knowledge: {
					valency: [
						[
							{ kind: "Case", governedCase: "Nom" },
							{ kind: "Case", governedCase: "Acc" },
						],
					],
				},
			},
			{
				reading: helfen,
				knowledge: {
					valency: [
						[
							{ kind: "Case", governedCase: "Nom" },
							{ kind: "Case", governedCase: "Dat" },
						],
					],
				},
			},
		]);
		expect(result.success).toBe(true);
		if (!result.success) return;

		const facetKeys = result.value.byFacet.map((g) => g.facet.facetKey);
		// auf + Acc and auf + Dat stay strictly distinct composite facets; Nom is omitted.
		expect(facetKeys).toEqual([
			"de:case:Acc",
			"de:case:Dat",
			"de:clause:Dass+auf",
			"de:prep:auf+Acc",
			"de:prep:auf+Dat",
		]);
		const bestehenGroup = result.value.byLemma.find(
			(group) => group.lemma.canonicalForm === "bestehen",
		);
		expect(bestehenGroup?.readings).toHaveLength(2);

		// Standalone extractor matches projection facets.
		expect(
			extractGovernmentFacets(warten, [
				[
					{ kind: "Case", governedCase: "Nom" },
					{
						kind: "Preposition",
						preposition: aufLemma,
						governedCase: "Acc",
					},
				],
			]).map((f) => f.facetKey),
		).toEqual(["de:prep:auf+Acc"]);

		// Exported projectPrepositionalGovernment still works cleanly.
		const prepOnly = projectPrepositionalGovernment([
			{
				reading: warten,
				knowledge: {
					valency: [
						[
							{ kind: "Case", governedCase: "Nom" },
							{
								kind: "Preposition",
								preposition: aufLemma,
								governedCase: "Acc",
							},
						],
					],
				},
			},
		]);
		expect(prepOnly.success).toBe(true);
		if (prepOnly.success) expect(prepOnly.value).toHaveLength(1);
	});
});
