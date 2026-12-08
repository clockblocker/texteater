import { describe, expect, test } from "bun:test";
import type { SourceSegment } from "./link-members";
import { excerptSourceSentence } from "./source-excerpt";
import { breakOf } from "./source-excerpt-pieces";
import { stitch } from "./source-excerpt-stitch";

const emptyOpeners = {
	determiners: new Set<string>(),
	prepositions: new Set<string>(),
};

describe("Case 4: Whitespace-free excerpt stitching, fusionGroup, and CJK/Arabic punctuation (#1396)", () => {
	test("recognizes CJK and Arabic weak/strong clause breaks", () => {
		expect(breakOf({ kind: "Punctuation", text: "、" })).toBe("weak");
		expect(breakOf({ kind: "Punctuation", text: "，" })).toBe("weak");
		expect(breakOf({ kind: "Punctuation", text: "،" })).toBe("weak");
		expect(breakOf({ kind: "Punctuation", text: "；" })).toBe("strong");
		expect(breakOf({ kind: "Punctuation", text: "：" })).toBe("strong");
		expect(breakOf({ kind: "Punctuation", text: "؛" })).toBe("strong");
	});

	test("trims whitespace-free CJK without ASCII spaces around ellipses, keeps fusionGroup atomic, and strips unpaired CJK quotes", () => {
		const segments: SourceSegment[] = [
			{ kind: "Punctuation", text: "「" },
			{ kind: "ResolvableText", text: "昨日" },
			{ kind: "ResolvableText", text: "から" },
			{ kind: "ResolvableText", text: "ずっと" },
			{ kind: "ResolvableText", text: "食べて", fusionGroup: 1 },
			{ kind: "ResolvableText", text: "る", fusionGroup: 1 },
			{ kind: "ResolvableText", text: "よ" },
			{ kind: "Punctuation", text: "」" },
		];
		// Range cutting mid-fusion (index 4 only) expands across fusionGroup 1 to keep [食べて, る] atomic
		// without expanding into ずっと or よ!
		const excerpt = stitch(
			segments,
			[{ from: 4, to: 5 }],
			[4],
			emptyOpeners,
			"none",
		);
		expect(excerpt.segments.map((s) => s.text).join("")).toBe("…食べてる…");
		expect(excerpt.memberSegmentIndices).toEqual([1]);

		// A CJK closing quote enclosing words stays, while an empty unpaired opening 「 before … is dropped.
		const enclosedQuote = stitch(
			segments,
			[{ from: 4, to: 8 }],
			[4],
			emptyOpeners,
			"none",
		);
		expect(enclosedQuote.segments.map((s) => s.text).join("")).toBe(
			"…食べてるよ」",
		);
		const strandedOpener = stitch(
			[
				{ kind: "ResolvableText", text: "彼" },
				{ kind: "Punctuation", text: "「" },
				{ kind: "ResolvableText", text: "今" },
			],
			[{ from: 0, to: 2 }],
			[0],
			emptyOpeners,
			"none",
		);
		expect(strandedOpener.segments.map((s) => s.text).join("")).toBe("彼…");
	});

	test("long whitespace-free sentence excerpts cleanly around target without gluing the whole sentence", () => {
		const filler: SourceSegment[] = Array.from({ length: 20 }, (_, i) => ({
			kind: "ResolvableText",
			text: `語${i}`,
		}));
		const segments: SourceSegment[] = [
			...filler,
			{ kind: "Punctuation", text: "、" },
			{ kind: "ResolvableText", text: "今" },
			{ kind: "ResolvableText", text: "食べて", fusionGroup: 1 },
			{ kind: "ResolvableText", text: "る", fusionGroup: 1 },
			{ kind: "Punctuation", text: "、" },
			...filler,
		];
		const excerpt = excerptSourceSentence(
			segments,
			[22],
			emptyOpeners,
			"none",
		);
		const text = excerpt.segments.map((s) => s.text).join("");
		expect(text.startsWith("…")).toBe(true);
		expect(text.startsWith("… ")).toBe(false);
		expect(text.endsWith("…")).toBe(true);
		expect(text.endsWith(" …")).toBe(false);
		expect(text).toContain("食べてる");
	});
});
