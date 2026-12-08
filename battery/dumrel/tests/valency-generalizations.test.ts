import { describe, expect, test } from "bun:test";
import type * as Dumling from "dumling/types";
import { parseReadingKnowledge } from "../src/index.js";
import {
	dumrelLanguagePacks,
	governedCaseValues,
} from "../src/languages/registry.js";
import type { GermanGovernedCase, LanguageGovernedCase } from "../src/types.js";

describe("Case 5A.1 & 5A.3: per-language governedCases and pack-owned recurrence caps (#1397)", () => {
	test("governedCases lives on DumrelLanguagePack and narrows per language", () => {
		expect(dumrelLanguagePacks.de.valency.governedCases).toEqual([
			"Acc",
			"Dat",
			"Gen",
		]);
		expect(governedCaseValues).toEqual(["Acc", "Dat", "Gen"]);
		const deCase: GermanGovernedCase = "Dat";
		const scopedDe: LanguageGovernedCase<"de"> = deCase;
		expect(scopedDe).toBe("Dat");
	});

	test("Hebrew allows double DirectObject while rejecting double Subject and identical Preposition repetition", () => {
		const heLimed: Dumling.Reading<"he", "Lexeme", "VERB"> = {
			unitKind: "Reading",
			lemma: {
				unitKind: "Lemma",
				language: "he",
				family: "Lexeme",
				kind: "VERB",
				canonicalForm: "לימד",
				coreFeatures: { hebBinyan: "PIEL", hebExistential: null },
			},
			emojiDescription: "🏫",
		};
		const heAl: Dumling.Lemma<"he", "Lexeme", "ADP"> = {
			unitKind: "Lemma",
			language: "he",
			family: "Lexeme",
			kind: "ADP",
			canonicalForm: "על",
			coreFeatures: { abbr: null, case: null },
		};
		const heBe: Dumling.Lemma<"he", "Lexeme", "ADP"> = {
			unitKind: "Lemma",
			language: "he",
			family: "Lexeme",
			kind: "ADP",
			canonicalForm: "ב",
			coreFeatures: { abbr: null, case: null },
		};

		// Double DirectObject (לימד את התלמידים עברית) is permitted in Hebrew.
		expect(
			parseReadingKnowledge({
				source: heLimed,
				knowledge: {
					valency: [
						[
							{ kind: "Subject" },
							{ kind: "DirectObject" },
							{ kind: "DirectObject" },
						],
					],
				},
			}).success,
		).toBe(true);

		// Two distinct prepositions pass.
		expect(
			parseReadingKnowledge({
				source: heLimed,
				knowledge: {
					valency: [
						[
							{ kind: "Subject" },
							{ kind: "Preposition", preposition: heAl },
							{ kind: "Preposition", preposition: heBe },
						],
					],
				},
			}).success,
		).toBe(true);

		// Identical preposition repetition is rejected by Hebrew's checkPattern.
		expect(
			parseReadingKnowledge({
				source: heLimed,
				knowledge: {
					valency: [
						[
							{ kind: "Subject" },
							{ kind: "Preposition", preposition: heAl },
							{ kind: "Preposition", preposition: heAl },
						],
					],
				},
			}).success,
		).toBe(false);

		// Double Subject is rejected globally.
		expect(
			parseReadingKnowledge({
				source: heLimed,
				knowledge: {
					valency: [[{ kind: "Subject" }, { kind: "Subject" }]],
				},
			}).success,
		).toBe(false);
	});

	test("English still rejects double DirectObject via its own language pack", () => {
		const enGive: Dumling.Reading<"en", "Lexeme", "VERB"> = {
			unitKind: "Reading",
			lemma: {
				unitKind: "Lemma",
				language: "en",
				family: "Lexeme",
				kind: "VERB",
				canonicalForm: "give",
				coreFeatures: { abbr: null, extPos: null, phrasal: null },
			},
			emojiDescription: "🎁",
		};
		expect(
			parseReadingKnowledge({
				source: enGive,
				knowledge: {
					valency: [
						[
							{ kind: "Subject" },
							{ kind: "DirectObject" },
							{ kind: "DirectObject" },
						],
					],
				},
			}).success,
		).toBe(false);
	});
});
