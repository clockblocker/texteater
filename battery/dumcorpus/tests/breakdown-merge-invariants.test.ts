import { describe, expect, test } from "bun:test";
import { breakdownInvariantIssues } from "../src/breakdown-invariants.js";

describe("Case 2 breakdown-invariants: Merge atoms & BreakdownMorphologyPolicy (#1394)", () => {
	test("validates Merge atom Morpheme targets and rejects malformed Morpheme spellings inside parts", () => {
		const heLibrary = {
			unitKind: "Reading" as const,
			lemma: {
				unitKind: "Lemma" as const,
				language: "he" as const,
				family: "Lexeme" as const,
				kind: "NOUN" as const,
				canonicalForm: "ספרייה",
				coreFeatures: { abbr: null, gender: "Fem" },
			},
			emojiDescription: "📚",
		};
		expect(
			breakdownInvariantIssues(heLibrary, {
				breakdown: {
					morphemes: [
						{
							letters: "ספר",
							parts: [
								{
									language: "he",
									family: "Morpheme",
									kind: "Root",
									canonicalForm: "ס-פ-ר",
								},
								{
									language: "he",
									family: "Morpheme",
									kind: "Transfix",
									canonicalForm: "קֶטֶל",
								},
							],
						},
						{
							letters: "ייה",
							target: {
								language: "he",
								family: "Morpheme",
								kind: "Suffix",
								canonicalForm: "-ייה",
							},
						},
					],
				},
			}),
		).toEqual([]);

		// Malformed Suffix (missing leading hyphen) inside parts is caught.
		const bad = breakdownInvariantIssues(heLibrary, {
			breakdown: {
				morphemes: [
					{
						letters: "ספר",
						parts: [
							{
								language: "he",
								family: "Morpheme",
								kind: "Root",
								canonicalForm: "ס-פ-ר",
							},
							{
								language: "he",
								family: "Morpheme",
								kind: "Suffix",
								canonicalForm: "bad",
							},
						],
					},
				],
			},
		});
		expect(bad.map((issue) => issue.path)).toEqual([
			"knowledge.breakdown.morphemes.0.parts.1.canonicalForm",
		]);
	});

	test("supports POS-scoped citationEndingsByKind and custom lettersFit via BreakdownMorphologyPolicy", () => {
		const nounReading = {
			unitKind: "Reading" as const,
			lemma: {
				unitKind: "Lemma" as const,
				language: "he" as const,
				family: "Lexeme" as const,
				kind: "NOUN" as const,
				canonicalForm: "תחנת",
				coreFeatures: { abbr: null, gender: "Fem" },
			},
			emojiDescription: "🚉",
		};
		const issues = breakdownInvariantIssues(
			nounReading,
			{
				breakdown: {
					constituents: [
						{
							letters: "תחנ",
							target: {
								language: "he",
								family: "Lexeme",
								kind: "NOUN",
								canonicalForm: "תחנה",
							},
						},
						{
							letters: "ת",
							target: {
								language: "he",
								family: "Morpheme",
								kind: "Suffix",
								canonicalForm: "-ת",
							},
						},
					],
				},
			},
			{
				lettersFit: (letters, target) =>
					target.canonicalForm === "תחנה" && letters === "תחנ"
						? true
						: undefined,
			},
		);
		expect(issues).toEqual([]);
	});
});
