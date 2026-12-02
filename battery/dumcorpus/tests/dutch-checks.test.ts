import { describe, expect, test } from "bun:test";
import { isSyncreticUnit, isSyncretism } from "dumling";
import type * as Dumling from "dumling/types";
import { attestationSyncretismIssues } from "../src/check-syncretisms.js";
import { dutchCorePrepositions } from "../src/inventories/nl/adpositions.js";
import { dutchSplitAdverbParts } from "../src/inventories/nl/adverbs.js";
import {
	dutchClosedVerbForms,
	dutchModalVerbs,
} from "../src/inventories/nl/auxiliaries.js";
import { dutchInventory } from "../src/inventories/nl/inventory.js";
import {
	dutchAbbreviations,
	dutchClitics,
	dutchFusions,
	dutchMorphemePolicy,
	dutchSeparableParticles,
	isDutchFreeGenderNoun,
} from "../src/inventories/nl/morphology.js";
import {
	dutchPronounSyncretisms,
	dutchReflexivityUnit,
	dutchSubjectExpletiveHet,
} from "../src/inventories/nl/pronouns.js";
import { dutchSyncretismFor } from "../src/inventories/nl/syncretisms.js";
import { closedRoute } from "../src/inventories.js";
import { dutchArticleAgreementIssues } from "../src/nl/check-article-agreement.js";
import { dutchExpletiveSpellingIssues } from "../src/nl/check-expletive-spelling.js";
import { dutchParticleIssues } from "../src/nl/check-particles.js";
import { dutchPluralOnlyIssues } from "../src/nl/check-plural-only.js";
import { dutchReflexiveSpellingIssues } from "../src/nl/check-reflexive-spelling.js";

const nlNoun = (
	canonicalForm: string,
	gender: Dumling.Lemma<"nl", "Lexeme", "NOUN">["coreFeatures"]["gender"],
): Dumling.Lemma<"nl", "Lexeme", "NOUN"> => ({
	unitKind: "Lemma",
	language: "nl",
	family: "Lexeme",
	kind: "NOUN",
	canonicalForm,
	coreFeatures: { gender },
});

const nlVerb = (
	canonicalForm: string,
	hasSepPrefix: string | null = null,
): Dumling.Lemma<"nl", "Lexeme", "VERB"> => ({
	unitKind: "Lemma",
	language: "nl",
	family: "Lexeme",
	kind: "VERB",
	canonicalForm,
	coreFeatures: { hasSepPrefix },
});

const nounAtt = (
	canonicalForm: string,
	gender: Dumling.Lemma<"nl", "Lexeme", "NOUN">["coreFeatures"]["gender"],
	number: "Sing" | "Plur",
	articleText: string,
): Dumling.Attestation<"nl"> => ({
	unitKind: "Attestation",
	surface: {
		unitKind: "Surface",
		language: "nl",
		lemma: nlNoun(canonicalForm, gender),
		normalizedSurface: canonicalForm,
		surfaceFeatures: null,
		inflectionalFeatures: { number },
		spelling: { kind: "Canonical" },
	},
	members: [
		{ attested: articleText, orthography: "Standard" },
		{ attested: canonicalForm, orthography: "Standard" },
	],
	realizationCoverage: "Full",
	articleEvidence: { kind: "Owned", member: 0 },
	valencyEvidence: [],
});

const verbAtt = (
	normalizedSurface: string,
	extra: Partial<Dumling.Attestation<"nl", "Lexeme", "VERB">>,
): Dumling.Attestation<"nl", "Lexeme", "VERB"> => ({
	unitKind: "Attestation",
	surface: {
		unitKind: "Surface",
		language: "nl",
		lemma: nlVerb("regenen"),
		normalizedSurface,
		surfaceFeatures: null,
		inflectionalFeatures: {
			verbForm: "Fin",
			mood: "Ind",
			tense: "Pres",
			person: "3",
			number: "Sing",
			expletive: null,
			voice: null,
			perfect: null,
			future: null,
			passive: null,
		},
		spelling: { kind: "Canonical" },
	},
	members: [{ attested: "regent", orthography: "Standard" }],
	realizationCoverage: "Full",
	expletiveEvidence: null,
	valencyEvidence: [],
	...extra,
});

describe("Dutch inventory invariants and syncretisms (ADR 0046, nl/ADR-0005)", () => {
	test("Dutch closed routes, intra-language pillar uniqueness, and relative entries hold", () => {
		expect(
			closedRoute({ language: "nl", family: "Lexeme", kind: "AUX" }),
		).toBe(true);
		expect(
			closedRoute({ language: "nl", family: "Lexeme", kind: "DET" }),
		).toBe(true);
		expect(
			closedRoute({ language: "nl", family: "Lexeme", kind: "PRON" }),
		).toBe(true);
		expect(
			closedRoute({ language: "nl", family: "Lexeme", kind: "PART" }),
		).toBe(true);
		expect(
			closedRoute({ language: "nl", family: "Lexeme", kind: "ADP" }),
		).toBe(false);
		expect(
			closedRoute({ language: "nl", family: "Lexeme", kind: "ADV" }),
		).toBe(false);

		const hasRelDetWelk = dutchInventory.members.some(({ lemma }) => {
			const core: Readonly<Record<string, unknown>> = lemma.coreFeatures;
			return (
				lemma.kind === "DET" &&
				lemma.canonicalForm === "welk" &&
				core.pronType === "Rel"
			);
		});
		expect(hasRelDetWelk).toBe(true);

		const wieMembers = dutchInventory.members.filter(
			({ lemma }) =>
				lemma.kind === "PRON" && lemma.canonicalForm === "wie",
		);
		expect(wieMembers).toHaveLength(2);
		for (const { lemma } of wieMembers) {
			const core: Readonly<Record<string, unknown>> = lemma.coreFeatures;
			expect(core.gender).toBeNull();
		}

		const seenPillars = new Map<string, string>();
		for (const { lemma } of dutchInventory.members) {
			if (
				isSyncreticUnit(lemma) ||
				(lemma.kind !== "PRON" && lemma.kind !== "DET")
			)
				continue;
			const core: Readonly<Record<string, unknown>> = lemma.coreFeatures;
			const isPillar =
				(lemma.kind === "DET" && core.pronType === "Art") ||
				(lemma.kind === "PRON" &&
					core.pronType === "Prs" &&
					core.case !== null);
			if (!isPillar) continue;
			const key = `${lemma.kind}:${JSON.stringify(core)}`;
			const prev = seenPillars.get(key);
			if (prev !== undefined) expect(prev).toBe(lemma.canonicalForm);
			seenPillars.set(key, lemma.canonicalForm);
		}
	});

	test("Dutch PRON Syncretisms follow ADR 0046 and validate through check-syncretisms", () => {
		expect(dutchPronounSyncretisms).toHaveLength(6);
		for (const member of dutchPronounSyncretisms) {
			expect(isSyncretism(member.lemma)).toBe(true);
			expect(dutchSyncretismFor(member.lemma)).toBe(member);
			const syncretic =
				"syncretic" in member.lemma
					? (member.lemma.syncretic as readonly string[])
					: [];
			expect(syncretic).not.toContain("case");
		}
		const zijSyn = dutchPronounSyncretisms[0];
		if (!zijSyn) throw Error("Expected Dutch zij syncretism");
		const validAtt: Dumling.Attestation<"nl"> = {
			unitKind: "Attestation",
			surface: {
				unitKind: "Surface",
				language: "nl",
				lemma: zijSyn.lemma as Dumling.Lemma<"nl", "Lexeme", "PRON">,
				normalizedSurface: "zij",
				surfaceFeatures: null,
				inflectionalFeatures: null,
				spelling: { kind: "Canonical" },
			},
			members: [{ attested: "Zij", orthography: "Standard" }],
			realizationCoverage: "Full",
			articleEvidence: null,
		};
		expect(attestationSyncretismIssues(validAtt)).toEqual([]);
	});

	test("Dutch morphology, fusion, clitic, adverb, and auxiliary tables match ADRs", () => {
		expect(dutchCorePrepositions.has("op")).toBe(true);
		expect(dutchCorePrepositions.has("met")).toBe(true);
		expect(dutchSeparableParticles.has("weer")).toBe(true);
		expect(dutchSplitAdverbParts.heads.has("er")).toBe(true);
		expect(dutchSplitAdverbParts.tails.has("mee")).toBe(true);
		expect(dutchClosedVerbForms.zijn).toContain("geweest");
		expect(dutchClosedVerbForms.zijn).toContain("ware");
		expect(dutchClosedVerbForms.hoeven).toContain("gehoefd");
		expect(dutchModalVerbs).toContain("kunnen");
		expect(dutchFusions["zo'n"]?.components).toEqual([
			{ span: "zo", surface: "zo" },
			{ span: "'n", surface: "een" },
		]);
		expect(dutchClitics["'t"]).toEqual(["het"]);
		expect(dutchAbbreviations["bijv."]).toBe("bijvoorbeeld");
		expect(dutchMorphemePolicy.endings.get("en")).toBe("-en");
		expect(dutchMorphemePolicy.zeroEndingKinds.has("NOUN")).toBe(true);
		expect(dutchMorphemePolicy.zeroEndingKinds.has("PROPN")).toBe(true);
		expect(dutchMorphemePolicy.zeroEndingKinds.has("ADV")).toBe(false);
		expect(isDutchFreeGenderNoun("deksel")).toBe(true);
		expect(isDutchFreeGenderNoun("spoor")).toBe(false);
		expect(dutchReflexivityUnit.lemma.canonicalForm).toBe("zich");
		expect(dutchSubjectExpletiveHet.lemma.canonicalForm).toBe("het");
	});
});

describe("Dutch attestation checks", () => {
	test("article agreement and plural-only checks", () => {
		expect(
			dutchArticleAgreementIssues(nounAtt("hond", "Com", "Sing", "de")),
		).toEqual([]);
		expect(
			dutchArticleAgreementIssues(nounAtt("huis", "Neut", "Sing", "het")),
		).toEqual([]);
		expect(
			dutchArticleAgreementIssues(
				nounAtt("huizen", "Neut", "Plur", "de"),
			),
		).toEqual([]);
		expect(
			dutchArticleAgreementIssues(nounAtt("hond", "Com", "Sing", "het")),
		).toHaveLength(1);
		expect(
			dutchArticleAgreementIssues(nounAtt("huis", "Neut", "Sing", "de")),
		).toHaveLength(1);
		expect(
			dutchArticleAgreementIssues(
				nounAtt("huizen", "Neut", "Plur", "een"),
			),
		).toHaveLength(1);
		expect(
			dutchArticleAgreementIssues(
				nounAtt("deksel", { mixed: ["Com", "Neut"] }, "Sing", "de"),
			),
		).toEqual([]);
		expect(
			dutchArticleAgreementIssues(
				nounAtt("deksel", { mixed: ["Com", "Neut"] }, "Sing", "het"),
			),
		).toEqual([]);
		expect(
			dutchPluralOnlyIssues(nounAtt("hersenen", null, "Plur", "de")),
		).toEqual([]);
		expect(
			dutchPluralOnlyIssues(nounAtt("hersenen", "Com", "Plur", "de")),
		).toHaveLength(1);
	});

	test("expletive het spelling check", () => {
		expect(
			dutchExpletiveSpellingIssues(
				verbAtt("regent", {
					expletiveEvidence: {
						attested: "het",
						orthography: "Standard",
					},
				}),
			),
		).toEqual([]);
		expect(
			dutchExpletiveSpellingIssues(
				verbAtt("regent", {
					expletiveEvidence: {
						attested: "'t",
						orthography: "Shorthand",
					},
				}),
			),
		).toEqual([]);
		expect(
			dutchExpletiveSpellingIssues(
				verbAtt("regent", {
					expletiveEvidence: {
						attested: "er",
						orthography: "Standard",
					},
				}),
			),
		).toHaveLength(1);
	});

	test("caseless reflexive spelling and Surface omission check", () => {
		expect(
			dutchReflexiveSpellingIssues(
				verbAtt("herinnert", {
					members: [
						{ attested: "herinnert", orthography: "Standard" },
						{ attested: "zich", orthography: "Standard" },
					],
					valencyEvidence: [
						{ complement: { kind: "Reflexive" }, member: 1 },
					],
				}),
			),
		).toEqual([]);
		expect(
			dutchReflexiveSpellingIssues(
				verbAtt("herinnert zich", {
					members: [
						{ attested: "herinnert", orthography: "Standard" },
						{ attested: "zich", orthography: "Standard" },
					],
					valencyEvidence: [
						{ complement: { kind: "Reflexive" }, member: 1 },
					],
				}),
			),
		).toHaveLength(1);
		expect(
			dutchReflexiveSpellingIssues(
				verbAtt("herinnert", {
					members: [
						{ attested: "herinnert", orthography: "Standard" },
						{ attested: "hem", orthography: "Standard" },
					],
					valencyEvidence: [
						{ complement: { kind: "Reflexive" }, member: 1 },
					],
				}),
			),
		).toHaveLength(1);
	});

	test("closed PART inventory check", () => {
		const partAtt = (
			canonicalForm: string,
			coreFeatures: Dumling.Lemma<"nl", "Lexeme", "PART">["coreFeatures"],
		): Dumling.Attestation<"nl", "Lexeme", "PART"> => ({
			unitKind: "Attestation",
			surface: {
				unitKind: "Surface",
				language: "nl",
				lemma: {
					unitKind: "Lemma",
					language: "nl",
					family: "Lexeme",
					kind: "PART",
					canonicalForm,
					coreFeatures,
				},
				normalizedSurface: canonicalForm,
				surfaceFeatures: null,
				spelling: { kind: "Canonical" },
			},
			members: [{ attested: canonicalForm, orthography: "Standard" }],
			realizationCoverage: "Full",
		});
		expect(
			dutchParticleIssues(
				partAtt("niet", { partType: null, polarity: "Neg" }),
			),
		).toEqual([]);
		expect(
			dutchParticleIssues(
				partAtt("te", { partType: "Inf", polarity: null }),
			),
		).toEqual([]);
		expect(
			dutchParticleIssues(
				partAtt("wel", { partType: "Mod", polarity: null }),
			),
		).toEqual([]);
		expect(
			dutchParticleIssues(
				partAtt("onbekend", { partType: "Mod", polarity: null }),
			),
		).toHaveLength(1);
	});
});
