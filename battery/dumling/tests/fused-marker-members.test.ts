import { describe, expect, test } from "bun:test";
import { parseUnit } from "../src/index.js";
import { verb } from "./composition-fixtures.js";

describe("Case 5A.4: namesMarkerMembers resolves Fused component.surface (#1397)", () => {
	test("German fused preposition (arbeitet am Projekt: span 'a' -> surface 'an') passes parseUnit", () => {
		const fusion = {
			spelling: "am",
			components: [
				{ span: "a", surface: "an" },
				{ span: "m", surface: "dem" },
			],
		};
		const an = {
			unitKind: "Lemma",
			language: "de",
			family: "Lexeme",
			kind: "ADP",
			canonicalForm: "an",
			coreFeatures: {},
		};
		const auf = { ...an, canonicalForm: "auf" };
		const base = {
			unitKind: "Attestation",
			surface: {
				...verb,
				normalizedSurface: "arbeitet",
				inflectionalFeatures: {
					...verb.inflectionalFeatures,
					expletive: null,
				},
			},
			realizationCoverage: "Full",
			members: [
				{ attested: "arbeitet", orthography: "Standard" },
				{ attested: "a", orthography: "Fused", fusion, component: 0 },
			],
			expletiveEvidence: null,
		};

		expect(
			parseUnit({
				...base,
				valencyEvidence: [
					{
						member: 1,
						complement: {
							kind: "Preposition",
							preposition: an,
							governedCase: "Dat",
						},
						realizedCase: "Dat",
					},
				],
			}).success,
		).toBe(true);

		// Mismatched preposition ("auf" vs fusion surface "an") is still rejected.
		expect(
			parseUnit({
				...base,
				valencyEvidence: [
					{
						member: 1,
						complement: {
							kind: "Preposition",
							preposition: auf,
							governedCase: "Dat",
						},
						realizedCase: "Dat",
					},
				],
			}).success,
		).toBe(false);
	});

	test("Hebrew fused prepositions (סמכתי עליו -> על, suppletive איתו -> עם) pass parseUnit", () => {
		const heVerbSurface = {
			unitKind: "Surface",
			language: "he",
			normalizedSurface: "סמך",
			spelling: { kind: "Canonical" },
			surfaceFeatures: null,
			lemma: {
				unitKind: "Lemma",
				language: "he",
				family: "Lexeme",
				kind: "VERB",
				canonicalForm: "סמך",
				coreFeatures: { hebBinyan: "PAAL", hebExistential: null },
			},
			inflectionalFeatures: {
				definite: null,
				gender: "Masc",
				mood: null,
				number: "Sing",
				person: "3",
				polarity: null,
				tense: "Past",
				verbForm: null,
				voice: "Act",
			},
		};
		const alavFusion = {
			spelling: "עליו",
			components: [
				{ span: "עלי", surface: "על" },
				{ span: "ו", surface: "הוא" },
			],
		};
		const itoFusion = {
			spelling: "איתו",
			components: [
				{ span: "אית", surface: "עם" },
				{ span: "ו", surface: "הוא" },
			],
		};
		const hePrep = (canonicalForm: string) => ({
			kind: "Preposition",
			preposition: {
				unitKind: "Lemma",
				language: "he",
				family: "Lexeme",
				kind: "ADP",
				canonicalForm,
				coreFeatures: { abbr: null, case: null },
			},
		});

		expect(
			parseUnit({
				unitKind: "Attestation",
				surface: heVerbSurface,
				realizationCoverage: "Full",
				members: [
					{ attested: "סמך", orthography: "Standard" },
					{
						attested: "עלי",
						orthography: "Fused",
						fusion: alavFusion,
						component: 0,
					},
				],
				valencyEvidence: [
					{ member: null, complement: { kind: "Subject" } },
					{ member: 1, complement: hePrep("על") },
				],
			}).success,
		).toBe(true);

		expect(
			parseUnit({
				unitKind: "Attestation",
				surface: heVerbSurface,
				realizationCoverage: "Full",
				members: [
					{ attested: "סמך", orthography: "Standard" },
					{
						attested: "אית",
						orthography: "Fused",
						fusion: itoFusion,
						component: 0,
					},
				],
				valencyEvidence: [
					{ member: null, complement: { kind: "Subject" } },
					{ member: 1, complement: hePrep("עם") },
				],
			}).success,
		).toBe(true);
	});
});
