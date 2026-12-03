import { describe, expect, test } from "bun:test";
import * as Effect from "effect/Effect";
import { segmentEnglishUnits } from "../../src/segment/en/units.js";
import { segmentHebrewUnits } from "../../src/segment/he/units.js";
import type { Segment } from "../../src/segment/segmented-sentence.js";
import {
	makeAsk,
	picked,
	prob,
	simpleSegments,
	staticPropose,
	unitTexts,
} from "./engine-support.js";

describe("Unified segmentation engine — Hebrew (he)", () => {
	test("handles ה definite article vs relativizer, vetoes ו/ש, keeps contiguous בבקשה as Lexeme, and supports smichut", async () => {
		// Segments: [ו][ה][בית] [ה][נמצא] [ב][בקשה] [בית] [ספר]
		const segments: Segment[] = [
			{ kind: "ResolvableText", text: "ו" },
			{ kind: "ResolvableText", text: "ה" },
			{ kind: "ResolvableText", text: "בית" },
			{ kind: "Whitespace", text: " " },
			{ kind: "ResolvableText", text: "ה" },
			{ kind: "ResolvableText", text: "נמצא" },
			{ kind: "Whitespace", text: " " },
			{ kind: "ResolvableText", text: "ב" },
			{ kind: "ResolvableText", text: "בקשה" },
			{ kind: "Whitespace", text: " " },
			{ kind: "ResolvableText", text: "בית" },
			{ kind: "Whitespace", text: " " },
			{ kind: "ResolvableText", text: "ספר" },
		];
		// Pieces: 1:ו 2:ה 3:בית 4:ה 5:נמצא 6:ב 7:בקשה 8:בית 9:ספר
		const { ask } = makeAsk({
			a_noul_art_2_3: prob(0.95), // definite article הבית -> keep!
			a_noul_art_4_5: prob(0.1), // relativizer הנמצא -> split!
			a_loc_2_m_6: picked("fixed"),
			a_loc_2_m_7: picked("fixed"),
			"a_noul_construct-compound_8_9": prob(0.9),
			r_1: picked("Lexeme/CCONJ"),
			r_2_3: picked("Lexeme/NOUN"),
			r_4: picked("Lexeme/SCONJ"),
			r_5: picked("Lexeme/VERB"),
			r_6_7: picked("Lexeme/INTJ"),
			r_8_9: picked("Lexeme/NOUN"),
		});
		const res = await Effect.runPromise(
			segmentHebrewUnits(
				{ segments },
				ask,
				staticPropose({
					clauses: [{ start: 1, end: 9 }],
					proposals: [
						// Must be vetoed by `ו` never-merge rule!
						{
							members: [1, 3],
							relation: "article-head",
							head: 3,
							dependent: 1,
							verbSubkind: null,
							subMembers: null,
						},
						{
							members: [2, 3],
							relation: "article-head",
							head: 3,
							dependent: 2,
							verbSubkind: null,
							subMembers: null,
						},
						{
							members: [4, 5],
							relation: "article-head",
							head: 5,
							dependent: 4,
							verbSubkind: null,
							subMembers: null,
						},
						{
							members: [6, 7],
							relation: "locution",
							head: null,
							dependent: null,
							verbSubkind: null,
							subMembers: [[6], [7]],
						},
						{
							members: [8, 9],
							relation: "construct-compound",
							head: null,
							dependent: null,
							verbSubkind: null,
							subMembers: null,
						},
					],
					borderline: [],
				}),
			),
		);
		expect(unitTexts(segments, res.units)).toEqual([
			["ו"],
			["ה", "בית"],
			["ה"],
			["נמצא"],
			["ב", "בקשה"],
			["בית", "ספר"],
		]);
		// Single contiguous word `בבקשה` takes Lexeme family (`contiguousWordIsLexeme: true`)!
		expect(res.units[4]?.route).toEqual({
			language: "he",
			family: "Lexeme",
			kind: "INTJ",
		});
		expect(res.units[5]?.route).toEqual({
			language: "he",
			family: "Lexeme",
			kind: "NOUN",
		});
	});

	test("vetoes bare Hebrew negation לא attached to a verb", async () => {
		const segments = simpleSegments(["הוא", "לא", "הלך", "."]);
		const { ask } = makeAsk({
			r_1: picked("Lexeme/PRON"),
			r_2: picked("Lexeme/PART"),
			r_3: picked("Lexeme/VERB"),
		});
		const res = await Effect.runPromise(
			segmentHebrewUnits(
				{ segments },
				ask,
				staticPropose({
					clauses: [{ start: 1, end: 3 }],
					proposals: [
						{
							members: [2, 3],
							relation: "verbal-complex",
							head: 3,
							dependent: 2,
							verbSubkind: "auxiliary",
							subMembers: null,
						},
					],
					borderline: [],
				}),
			),
		);
		expect(unitTexts(segments, res.units)).toEqual([
			["הוא"],
			["לא"],
			["הלך"],
		]);
	});
});

describe("Unified segmentation engine — English (en)", () => {
	test("vetoes modal will and bare to, groups phrasal verb, article across adjectives, and possessive clitic", async () => {
		// Pieces: 1:Mary 2:'s 3:old 4:friend 5:will 6:not 7:to 8:look 9:the 10:old 11:word 12:up
		const segments = simpleSegments([
			"Mary",
			"'s",
			"old",
			"friend",
			"will",
			"not",
			"to",
			"look",
			"the",
			"old",
			"word",
			"up",
			".",
		]);
		const { ask } = makeAsk({
			"a_noul_possessive-clitic_1_2": prob(0.95),
			r_1_2: picked("Lexeme/PROPN"),
			r_3: picked("Lexeme/ADJ"),
			r_4: picked("Lexeme/NOUN"),
			r_5: picked("Lexeme/AUX"),
			r_7: picked("Lexeme/PART"),
			r_9_11: picked("Lexeme/NOUN"),
			r_10: picked("Lexeme/ADJ"),
		});
		const res = await Effect.runPromise(
			segmentEnglishUnits(
				{ segments },
				ask,
				staticPropose({
					clauses: [{ start: 1, end: 12 }],
					proposals: [
						{
							members: [1, 2],
							relation: "possessive-clitic",
							head: 1,
							dependent: 2,
							verbSubkind: null,
							subMembers: null,
						},
						// Must be vetoed by English modal veto!
						{
							members: [5, 8],
							relation: "verbal-complex",
							head: 8,
							dependent: 5,
							verbSubkind: "auxiliary",
							subMembers: null,
						},
						// Must be vetoed by negation veto!
						{
							members: [6, 8],
							relation: "verbal-complex",
							head: 8,
							dependent: 6,
							verbSubkind: "auxiliary",
							subMembers: null,
						},
						// Must be vetoed by bare infinitive `to` veto!
						{
							members: [7, 8],
							relation: "verbal-complex",
							head: 8,
							dependent: 7,
							verbSubkind: "auxiliary",
							subMembers: null,
						},
						{
							members: [8, 12],
							relation: "verbal-complex",
							head: 8,
							dependent: 12,
							verbSubkind: "phrasal-particle",
							subMembers: null,
						},
						{
							members: [9, 11],
							relation: "article-head",
							head: 11,
							dependent: 9,
							verbSubkind: null,
							subMembers: null,
						},
					],
					borderline: [],
				}),
			),
		);
		expect(unitTexts(segments, res.units)).toEqual([
			["Mary", "'s"],
			["old"],
			["friend"],
			["will"],
			["not"],
			["to"],
			["look", "up"],
			["the", "word"],
			["old"],
		]);
		expect(res.units[4]?.route).toEqual({
			language: "en",
			family: "Lexeme",
			kind: "PART",
		});
		expect(res.units[6]?.route).toEqual({
			language: "en",
			family: "Lexeme",
			kind: "VERB",
		});
		expect(res.units[7]?.route).toEqual({
			language: "en",
			family: "Lexeme",
			kind: "NOUN",
		});
	});

	test("picks main verb head in 3-piece English verbal complex, vetoes split infinitive to, and audits particle-prep clash", async () => {
		// Pieces: 1:She 2:has 3:looked 4:over 5:the 6:notes 7:to 8:boldly 9:go
		const segments = simpleSegments([
			"She",
			"has",
			"looked",
			"over",
			"the",
			"notes",
			"to",
			"boldly",
			"go",
			".",
		]);
		const mock = makeAsk({
			// Particle-prep clash audit on `over` before `the notes`: particle wins
			a_gov_4_3: picked("governed", { governed: 0.9, adjunct: 0.05 }),
			r_1: picked("Lexeme/PRON"),
			r_5_6: picked("Lexeme/NOUN"),
			r_7: picked("Lexeme/PART"),
			r_8: picked("Lexeme/ADV"),
			r_9: picked("Lexeme/VERB"),
		});
		const res = await Effect.runPromise(
			segmentEnglishUnits(
				{ segments },
				mock.ask,
				staticPropose({
					clauses: [{ start: 1, end: 9 }],
					proposals: [
						// 3-piece bundle without explicit head: must pick `looked` (3), not `over` (4),
						// and audit `over` (4) via particle-prep clash `a_gov_4_3`.
						{
							members: [2, 3, 4],
							relation: "verbal-complex",
							head: null,
							dependent: null,
							verbSubkind: null,
							subMembers: null,
						},
						{
							members: [5, 6],
							relation: "article-head",
							head: 6,
							dependent: 5,
							verbSubkind: null,
							subMembers: null,
						},
						// Non-adjacent split infinitive `to ... go` must be vetoed!
						{
							members: [7, 9],
							relation: "verbal-complex",
							head: 9,
							dependent: 7,
							verbSubkind: "auxiliary",
							subMembers: null,
						},
					],
					borderline: [],
				}),
			),
		);
		expect(mock.ids).toContain("a_gov_4_3");
		expect(unitTexts(segments, res.units)).toEqual([
			["She"],
			["has", "looked", "over"],
			["the", "notes"],
			["to"],
			["boldly"],
			["go"],
		]);
		expect(res.units[1]?.route).toEqual({
			language: "en",
			family: "Lexeme",
			kind: "VERB",
		});
	});
});
