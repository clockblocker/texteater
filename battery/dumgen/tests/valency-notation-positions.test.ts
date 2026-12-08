import { describe, expect, test } from "bun:test";
import {
	type PatternWords,
	parsePattern,
	printPattern,
} from "../src/knowledge/valency-notation.js";

describe("Case 5A.5: Valency notation postpositions, circumpositions, and dual-position guard (#1397)", () => {
	const heads = new Set(["N", "A", "D", "G"]);

	test("parses and prints Turkish postpositions (D göre) and Japanese particles (N を)", () => {
		const trWords: PatternWords = {
			isPrefix: () => false,
			isSuffix: (w) => w === "göre" || w === "için",
			headLength: (words, i) => (heads.has(words[i] ?? "") ? 1 : 0),
			isOpener: () => false,
			empty: "-",
		};
		const tr = parsePattern("D göre", trWords);
		expect(tr).toEqual({
			ok: true,
			pattern: { complements: [{ head: "D", suffix: "göre" }] },
		});
		if (tr.ok) expect(printPattern(tr.pattern, trWords)).toBe("D göre");

		const jaWords: PatternWords = {
			isPrefix: () => false,
			isSuffix: (w) => w === "を" || w === "に",
			headLength: (words, i) => (heads.has(words[i] ?? "") ? 1 : 0),
			isOpener: () => false,
			empty: "-",
		};
		const ja = parsePattern("N を N に", jaWords);
		expect(ja).toEqual({
			ok: true,
			pattern: {
				complements: [
					{ head: "N", suffix: "を" },
					{ head: "N", suffix: "に" },
				],
			},
		});
		if (ja.ok) expect(printPattern(ja.pattern, jaWords)).toBe("N を N に");
	});

	test("parses circumpositions (um G willen) and applies dual-position ambiguity guard (A über A vs A über)", () => {
		const deExtended: PatternWords = {
			isPrefix: (w) => w === "um" || w === "über",
			isSuffix: (w) => w === "über" || w === "wegen",
			isCircumCloser: (prefix, w) => prefix === "um" && w === "willen",
			headLength: (words, i) => (heads.has(words[i] ?? "") ? 1 : 0),
			isOpener: () => false,
			empty: "-",
		};

		const circum = parsePattern("um G willen", deExtended);
		expect(circum).toEqual({
			ok: true,
			pattern: {
				complements: [{ prefix: "um", head: "G", suffix: "willen" }],
			},
		});
		if (circum.ok)
			expect(printPattern(circum.pattern, deExtended)).toBe(
				"um G willen",
			);

		// Dual-position guard: `A über A` parses as `[A, über A]`, never `[A über, A]`.
		const prefixWins = parsePattern("A über A", deExtended);
		expect(prefixWins).toEqual({
			ok: true,
			pattern: {
				complements: [{ head: "A" }, { prefix: "über", head: "A" }],
			},
		});

		// Trailing `A über` (no head follows `über`) parses as postposition `[A über]`.
		const trailingPost = parsePattern("A über", deExtended);
		expect(trailingPost).toEqual({
			ok: true,
			pattern: {
				complements: [{ head: "A", suffix: "über" }],
			},
		});
	});
});
