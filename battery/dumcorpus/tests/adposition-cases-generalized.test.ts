import { describe, expect, test } from "bun:test";
import {
	frameAdpositionCaseIssues,
	hasAdpositionCaseTable,
} from "../src/adposition-cases.js";
import {
	type AdpositionCaseTable,
	frameAdpositionCaseIssuesWithTable,
} from "../src/adposition-cases-core.js";

describe("Case 5A.2: Language-keyed ADP Case Table validation core (#1397)", () => {
	test("registers German and treats caseless languages as no-ops", () => {
		expect(hasAdpositionCaseTable("de")).toBe(true);
		expect(hasAdpositionCaseTable("en")).toBe(false);
		expect(hasAdpositionCaseTable("nl")).toBe(false);
		expect(hasAdpositionCaseTable("he")).toBe(false);
		expect(frameAdpositionCaseIssues([], "he")).toEqual([]);
	});

	test("validates multi-case Russian (с, по) and Turkish (için) tables strictly on allowed cases", () => {
		const ruTable: AdpositionCaseTable = {
			lookup: ({ canonicalForm }) => {
				if (canonicalForm === "с")
					return {
						family: "Lexeme",
						positions: {
							Prep: { allowed: ["Gen", "Ins", "Acc"] },
						},
					};
				if (canonicalForm === "по")
					return {
						family: "Lexeme",
						positions: {
							Prep: { allowed: ["Dat", "Acc", "Loc"] },
						},
					};
				return undefined;
			},
		};
		const trTable: AdpositionCaseTable = {
			lookup: ({ canonicalForm }) =>
				canonicalForm === "için"
					? {
							family: "Lexeme",
							positions: { Post: { allowed: ["Nom", "Gen"] } },
						}
					: undefined,
		};

		expect(
			frameAdpositionCaseIssuesWithTable(
				[
					[
						{
							kind: "Preposition",
							preposition: {
								language: "ru",
								family: "Lexeme",
								canonicalForm: "с",
							},
							governedCase: "Ins",
						},
						{
							kind: "Preposition",
							preposition: {
								language: "ru",
								family: "Lexeme",
								canonicalForm: "по",
							},
							governedCase: "Loc",
						},
					],
				],
				ruTable,
				"ru",
			),
		).toEqual([]);

		// Disallowed case on Russian `с` (Dat) is flagged.
		expect(
			frameAdpositionCaseIssuesWithTable(
				[
					[
						{
							kind: "Preposition",
							preposition: {
								language: "ru",
								family: "Lexeme",
								canonicalForm: "с",
							},
							governedCase: "Dat",
						},
					],
				],
				ruTable,
				"ru",
			),
		).toEqual([
			{
				path: "knowledge.valency.0.0.governedCase",
				message: "с does not take Dat",
			},
		]);

		// Turkish postposition `için` accepts Nom/Gen and rejects Dat.
		expect(
			frameAdpositionCaseIssuesWithTable(
				[
					[
						{
							kind: "Preposition",
							preposition: {
								language: "tr",
								family: "Lexeme",
								canonicalForm: "için",
							},
							governedCase: "Gen",
						},
					],
				],
				trTable,
				"tr",
			),
		).toEqual([]);
		expect(
			frameAdpositionCaseIssuesWithTable(
				[
					[
						{
							kind: "Preposition",
							preposition: {
								language: "tr",
								family: "Lexeme",
								canonicalForm: "için",
							},
							governedCase: "Dat",
						},
					],
				],
				trTable,
				"tr",
			),
		).toHaveLength(1);
	});
});
