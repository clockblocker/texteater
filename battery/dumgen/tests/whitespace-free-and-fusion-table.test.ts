import { describe, expect, test } from "bun:test";
import {
	buildEngineSentence,
	computeBracketClauses,
	fusedSiblingsOf,
} from "../src/segment/engine/types.js";
import {
	type FusionTable,
	fusedPieceAt,
	isSafeForBlindCut,
	splitClitic,
	splitProclitic,
	validateFusionTable,
} from "../src/segment/fusion-table.js";
import type { Segment } from "../src/segment/segmented-sentence.js";

describe("Case 4: Whitespace-free segmentation seam (fusionGroup + wordSeparation) (#1396)", () => {
	test("whitespace-free Japanese and Mandarin sentences produce zero bogus fusedWords or fusedSiblings", () => {
		const jaSegments: Segment[] = [
			{ kind: "ResolvableText", text: "私" },
			{ kind: "ResolvableText", text: "は" },
			{ kind: "ResolvableText", text: "日本語" },
			{ kind: "ResolvableText", text: "が" },
			{ kind: "ResolvableText", text: "わかります" },
			{ kind: "Punctuation", text: "。" },
		];
		const jaSentence = buildEngineSentence(jaSegments, (s) => s, "none");
		expect(jaSentence.pieces.every((p) => p.fusedWord === undefined)).toBe(
			true,
		);
		expect(fusedSiblingsOf(jaSentence).size).toBe(0);

		const zhSegments: Segment[] = [
			{ kind: "ResolvableText", text: "我" },
			{ kind: "ResolvableText", text: "洗" },
			{ kind: "ResolvableText", text: "了" },
			{ kind: "ResolvableText", text: "一个" },
			{ kind: "ResolvableText", text: "澡" },
		];
		const zhSentence = buildEngineSentence(zhSegments, (s) => s, "none");
		expect(zhSentence.pieces.every((p) => p.fusedWord === undefined)).toBe(
			true,
		);
		expect(fusedSiblingsOf(zhSentence).size).toBe(0);
	});

	test("explicit fusionGroup marks genuine boundary contractions inside whitespace-free sentences (今食べてる。)", () => {
		const segments: Segment[] = [
			{ kind: "ResolvableText", text: "今" },
			{
				kind: "ResolvableText",
				text: "食べて",
				surface: "食べて",
				fusionGroup: 1,
			},
			{
				kind: "ResolvableText",
				text: "る",
				surface: "いる",
				fusionGroup: 1,
			},
			{ kind: "Punctuation", text: "。" },
		];
		const sentence = buildEngineSentence(segments, (s) => s, "none");
		expect(sentence.pieces[0]?.fusedWord).toBeUndefined();
		expect(sentence.pieces[1]?.fusedWord).toBe("食べてる");
		expect(sentence.pieces[2]?.fusedWord).toBe("食べてる");
		const siblings = fusedSiblingsOf(sentence);
		expect(siblings.has(1)).toBe(false);
		expect(siblings.get(2)).toEqual([2, 3]);
		expect(siblings.get(3)).toEqual([2, 3]);
	});

	test("whitespace-separated languages keep backwards-compatible adjacency fallback when fusionGroup is omitted", () => {
		const segments: Segment[] = [
			{ kind: "ResolvableText", text: "I", surface: "in" },
			{ kind: "ResolvableText", text: "m", surface: "dem" },
			{ kind: "Whitespace", text: " " },
			{ kind: "ResolvableText", text: "Wald" },
		];
		const sentence = buildEngineSentence(segments);
		expect(sentence.pieces[0]?.fusedWord).toBe("Im");
		expect(sentence.pieces[1]?.fusedWord).toBe("Im");
		expect(sentence.pieces[2]?.fusedWord).toBeUndefined();
		expect(fusedSiblingsOf(sentence).get(1)).toEqual([1, 2]);
	});
});

describe("Case 4: Generalized FusionTable (chained clitics, zero-span hidden components, safeForBlindCut, multi-script abbreviations) (#1396)", () => {
	const hebrewTable: FusionTable = {
		language: "he",
		abbreviationCase: "Authored",
		fusions: [
			{
				form: "ובבית",
				components: [
					{ span: "ו", surface: "ו", role: "Conjunction" },
					{ span: "ב", surface: "ב", role: "Adposition" },
					{ span: "", surface: "ה", role: "Article" },
					{ span: "בית", surface: "בית", role: "Host" },
				],
				oneLiner: "ובבית = ו + ב + ה + בית",
				register: "Standard",
			},
		],
		clitics: [
			{
				clitic: "ו",
				surface: "ו",
				role: "Conjunction",
				attachment: "Attached",
				position: "Proclitic",
				safeForBlindCut: false,
				hosts: null,
				oneLiner: "conjunction prefix",
				register: "Standard",
			},
			{
				clitic: "ב",
				surface: "ב",
				role: "Adposition",
				attachment: "Attached",
				position: "Proclitic",
				safeForBlindCut: false,
				hosts: null,
				oneLiner: "preposition prefix",
				register: "Standard",
			},
			{
				clitic: "מ",
				surface: "מן",
				role: "Adposition",
				attachment: "Attached",
				position: "Proclitic",
				safeForBlindCut: false,
				hosts: null,
				oneLiner: "from prefix",
				register: "Standard",
			},
			{
				clitic: "ו",
				surface: "הוא",
				role: "Possessive",
				attachment: "Attached",
				position: "Enclitic",
				safeForBlindCut: false,
				hosts: null,
				oneLiner: "3ms possessive suffix",
				register: "Standard",
			},
		],
		abbreviations: [
			{
				text: "צה״ל",
				surface: "צבא ההגנה לישראל",
				kind: "PROPN",
				marker: "Gershayim",
				oneLiner: "IDF",
			},
			{
				text: "דו״ח",
				surface: "דין וחשבון",
				kind: "NOUN",
				marker: "Gershayim",
				oneLiner: "report",
			},
			{
				text: "וכו׳",
				surface: "וכולי",
				kind: null,
				marker: "Geresh",
				oneLiner: "etc.",
			},
		],
	};

	test("validates multi-script abbreviations (Dot, Gershayim, Geresh, None) and rejects marker mismatches", () => {
		expect(() => validateFusionTable(hebrewTable)).not.toThrow();
		const ruAndFiTable: FusionTable = {
			language: "en",
			abbreviationCase: "Authored",
			fusions: [],
			clitics: [
				{
					clitic: "-ка",
					surface: "ка",
					role: "Host",
					attachment: "Attached",
					position: "Enclitic",
					safeForBlindCut: true,
					hosts: null,
					oneLiner: "softening particle",
					register: "Colloquial",
				},
				{
					clitic: "kä",
					surface: "kä",
					role: "Conjunction",
					attachment: "Attached",
					position: "Enclitic",
					safeForBlindCut: true,
					hosts: ["en"],
					oneLiner: "negation + conjunction",
					register: "Standard",
				},
				{
					clitic: "る",
					surface: "いる",
					role: "Verb",
					attachment: "Attached",
					position: "Enclitic",
					safeForBlindCut: false,
					hosts: null,
					oneLiner: "te-iru contraction",
					register: "Colloquial",
				},
			],
			abbreviations: [
				{
					text: "т.д.",
					surface: "так далее",
					kind: null,
					marker: "Dot",
					oneLiner: "etc.",
				},
				{
					text: "NATO",
					surface: "North Atlantic Treaty Organization",
					kind: "PROPN",
					marker: "None",
					oneLiner: "NATO",
				},
			],
		};
		expect(() => validateFusionTable(ruAndFiTable)).not.toThrow();

		// Invalid Gershayim marker without gershayim throws.
		expect(() =>
			validateFusionTable({
				...hebrewTable,
				abbreviations: [
					{
						text: "צהל",
						surface: "צבא ההגנה לישראל",
						kind: "PROPN",
						marker: "Gershayim",
						oneLiner: "missing gershayim",
					},
				],
			}),
		).toThrow(/marker Gershayim/);
	});

	test("zero-span hidden component indexing maps visible segments to true Fusion.components index (ובבית)", () => {
		const segments: Segment[] = [
			{ kind: "ResolvableText", text: "ו" },
			{ kind: "ResolvableText", text: "ב" },
			{ kind: "ResolvableText", text: "בית" },
		];
		const hostPiece = fusedPieceAt(hebrewTable, segments, 2);
		expect(hostPiece).toBeDefined();
		// Visible index 2 ("בית") maps to component index 3 (skipping zero-span hidden ה at index 2).
		expect(hostPiece?.component).toBe(3);
		expect(hostPiece?.role).toBe("Host");
		expect(hostPiece?.pieces).toEqual([
			{ span: "ו", surfaces: ["ו"] },
			{ span: "ב", surfaces: ["ב"] },
			{ span: "", surfaces: ["ה"] },
			{ span: "בית", surfaces: ["בית"] },
		]);
		expect(fusedPieceAt(hebrewTable, segments, 0)?.component).toBe(0);
		expect(fusedPieceAt(hebrewTable, segments, 1)?.component).toBe(1);
	});

	test("validates chained Proclitic* + Host + Enclitic* stacks across Hebrew, Arabic, Finnish, Japanese, and Russian", () => {
		// Hebrew 4-piece ובביתו (Proclitic ו + Proclitic ב + Host בית + Enclitic ו).
		const heSegments: Segment[] = [
			{ kind: "ResolvableText", text: "ו" },
			{ kind: "ResolvableText", text: "ב" },
			{ kind: "ResolvableText", text: "בית" },
			{ kind: "ResolvableText", text: "ו" },
		];
		const heHost = fusedPieceAt(hebrewTable, heSegments, 2);
		expect(heHost?.component).toBe(2);
		expect(heHost?.pieces).toEqual([
			{ span: "ו", surfaces: ["ו"] },
			{ span: "ב", surfaces: ["ב"] },
			{ span: "בית", surfaces: [] },
			{ span: "ו", surfaces: ["הוא"] },
		]);

		// Arabic 4-piece وبكتابهم (و + ب + كتاب + هم).
		const arTable: FusionTable = {
			language: "he",
			abbreviationCase: "Authored",
			fusions: [],
			clitics: [
				{
					clitic: "و",
					surface: "و",
					role: "Conjunction",
					attachment: "Attached",
					position: "Proclitic",
					safeForBlindCut: false,
					hosts: null,
					oneLiner: "and",
					register: "Standard",
				},
				{
					clitic: "ب",
					surface: "ب",
					role: "Adposition",
					attachment: "Attached",
					position: "Proclitic",
					safeForBlindCut: false,
					hosts: null,
					oneLiner: "in/with",
					register: "Standard",
				},
				{
					clitic: "هم",
					surface: "هم",
					role: "Possessive",
					attachment: "Attached",
					position: "Enclitic",
					safeForBlindCut: false,
					hosts: null,
					oneLiner: "their",
					register: "Standard",
				},
			],
			abbreviations: [],
		};
		const arSegments: Segment[] = [
			{ kind: "ResolvableText", text: "و" },
			{ kind: "ResolvableText", text: "ب" },
			{ kind: "ResolvableText", text: "كتاب" },
			{ kind: "ResolvableText", text: "هم" },
		];
		expect(fusedPieceAt(arTable, arSegments, 3)?.pieces).toEqual([
			{ span: "و", surfaces: ["و"] },
			{ span: "ب", surfaces: ["ب"] },
			{ span: "كتاب", surfaces: [] },
			{ span: "هم", surfaces: ["هم"] },
		]);

		// Japanese 今食べてる。 with fusionGroup + wordSeparation: "none".
		const jaTable: FusionTable = {
			language: "en",
			abbreviationCase: "Authored",
			fusions: [],
			clitics: [
				{
					clitic: "る",
					surface: "いる",
					role: "Verb",
					attachment: "Attached",
					position: "Enclitic",
					safeForBlindCut: false,
					hosts: null,
					oneLiner: "te-iru contraction",
					register: "Colloquial",
				},
			],
			abbreviations: [],
		};
		const jaSegments: Segment[] = [
			{ kind: "ResolvableText", text: "今" },
			{ kind: "ResolvableText", text: "食べて", fusionGroup: 1 },
			{ kind: "ResolvableText", text: "る", fusionGroup: 1 },
		];
		expect(fusedPieceAt(jaTable, jaSegments, 0, "none")).toBeUndefined();
		expect(fusedPieceAt(jaTable, jaSegments, 2, "none")).toEqual({
			pieces: [
				{ span: "食べて", surfaces: [] },
				{ span: "る", surfaces: ["いる"] },
			],
			component: 1,
		});
	});

	test("safeForBlindCut protects bare Semitic words (מכתב, בית, ורד) from Stage-0 blind cutting while permitting safe clitics (скажи-ка, enkä)", () => {
		for (const clitic of hebrewTable.clitics) {
			expect(isSafeForBlindCut(clitic)).toBe(false);
		}
		expect(splitProclitic(hebrewTable, "מכתב")).toBeUndefined();
		expect(splitProclitic(hebrewTable, "בית")).toBeUndefined();
		expect(splitProclitic(hebrewTable, "ורד")).toBeUndefined();
		expect(splitClitic(hebrewTable, "ביתו")).toBeUndefined();

		const safeTable: FusionTable = {
			language: "en",
			abbreviationCase: "Authored",
			fusions: [],
			clitics: [
				{
					clitic: "-ка",
					surface: "ка",
					role: "Host",
					attachment: "Attached",
					position: "Enclitic",
					safeForBlindCut: true,
					hosts: null,
					oneLiner: "particle",
					register: "Colloquial",
				},
				{
					clitic: "kä",
					surface: "kä",
					role: "Conjunction",
					attachment: "Attached",
					position: "Enclitic",
					safeForBlindCut: true,
					hosts: ["en"],
					oneLiner: "nor",
					register: "Standard",
				},
			],
			abbreviations: [],
		};
		expect(splitClitic(safeTable, "скажи-ка")?.host).toBe("скажи");
		expect(splitClitic(safeTable, "enkä")?.host).toBe("en");
		expect(splitClitic(safeTable, "sankä")).toBeUndefined();

		const frenchProcliticTable: FusionTable = {
			language: "en",
			abbreviationCase: "Authored",
			fusions: [],
			clitics: [
				{
					clitic: "l'",
					surface: "le",
					role: "Article",
					attachment: "Attached",
					position: "Proclitic",
					safeForBlindCut: true,
					hosts: null,
					oneLiner: "elided definite article",
					register: "Standard",
				},
			],
			abbreviations: [],
		};
		expect(splitProclitic(frenchProcliticTable, "l'homme")?.host).toBe(
			"homme",
		);
		expect(splitProclitic(frenchProcliticTable, "L'homme")?.host).toBe(
			"homme",
		);
		expect(splitProclitic(frenchProcliticTable, "L’Homme")?.host).toBe(
			"Homme",
		);
	});

	test("breaks clauses, spans, and bracket clauses on CJK and Arabic punctuation", () => {
		const jpSegments: Segment[] = [
			{ kind: "ResolvableText", text: "朝" },
			{ kind: "Punctuation", text: "、" },
			{ kind: "Punctuation", text: "「" },
			{ kind: "ResolvableText", text: "本" },
			{ kind: "Punctuation", text: "」" },
			{ kind: "ResolvableText", text: "読む" },
			{ kind: "Punctuation", text: "。" },
			{ kind: "ResolvableText", text: "寝る" },
		];
		const jpSentence = buildEngineSentence(jpSegments, (s) => s, "none");
		const jpPieces = jpSentence.pieces;
		// `、` breaks clause and bracket clause.
		expect(jpPieces[0]?.clause).toBe(0);
		expect(jpPieces[1]?.clause).toBeGreaterThan(0);
		// `「...」` pushes and pops a nested span around `本`.
		expect(jpPieces[1]?.span).not.toBe(jpPieces[0]?.span);
		expect(jpPieces[2]?.span).toBe(jpPieces[0]?.span);
		// `。` breaks both clause and span.
		expect(jpPieces[3]?.span).not.toBe(jpPieces[2]?.span);
		const jpBracket = computeBracketClauses(jpSentence);
		expect(jpBracket.get(1)).toBe(0);
		expect(jpBracket.get(2)).toBe(1);
		expect(jpBracket.get(4)).toBe(2);

		const arSegments: Segment[] = [
			{ kind: "ResolvableText", text: "قرأ" },
			{ kind: "Punctuation", text: "،" },
			{ kind: "ResolvableText", text: "كتب" },
			{ kind: "Punctuation", text: "؛" },
			{ kind: "ResolvableText", text: "نام" },
			{ kind: "Punctuation", text: "؟" },
			{ kind: "ResolvableText", text: "نعم" },
		];
		const arSentence = buildEngineSentence(arSegments);
		expect(arSentence.pieces.map((p) => p.clause)).toEqual([0, 1, 2, 3]);
		expect(arSentence.pieces[3]?.span).not.toBe(arSentence.pieces[2]?.span);
		const arBracket = computeBracketClauses(arSentence);
		expect([
			arBracket.get(1),
			arBracket.get(2),
			arBracket.get(3),
			arBracket.get(4),
		]).toEqual([0, 1, 2, 3]);
	});
});
