import { expect, test } from "bun:test";
import {
	applyStyleToRange,
	isStyleActiveInRange,
	normalizeStyleSpans,
	sliceStyledRuns,
	snapStyleRange,
	styleSpansDigest,
	toggleStyleRange,
} from "../shared/sentence-decorations";

test("toggleStyleRange toggles bold and italic independently, merges overlaps, and trims whitespace", () => {
	const text = "Aber dann freut sie sich sehr, dass er bleibt.";
	// Select " sich " [19..25] with stray spaces around it -> snaps cleanly to "sich" [20..24].
	const step1 = toggleStyleRange([], 19, 25, "bold", text, "de");
	expect(step1).toEqual({
		active: true,
		spans: [{ start: 20, end: 24, style: "bold" }],
	});
	expect(text.slice(20, 24)).toBe("sich");

	// Overlap italic on "freut sie sich" [10..24] while bold stays intact on [20..24].
	const step2 = toggleStyleRange(step1.spans, 10, 24, "italic", text, "de");
	expect(step2.active).toBe(true);
	expect(step2.spans).toEqual([
		{ start: 10, end: 24, style: "italic" },
		{ start: 20, end: 24, style: "bold" },
	]);

	// Toggling italic off on just "sie" [16..19] splits the italic span cleanly without leaving trailing spaces.
	const step3 = toggleStyleRange(step2.spans, 16, 19, "italic", text, "de");
	expect(step3.active).toBe(false);
	expect(step3.spans).toEqual([
		{ start: 10, end: 15, style: "italic" },
		{ start: 20, end: 24, style: "bold" },
		{ start: 20, end: 24, style: "italic" },
	]);
	expect(text.slice(10, 15)).toBe("freut");

	// Toggling bold on [20..24] again removes it.
	const step4 = toggleStyleRange(step3.spans, 20, 24, "bold", text, "de");
	expect(step4.active).toBe(false);
	expect(step4.spans).toEqual([
		{ start: 10, end: 15, style: "italic" },
		{ start: 20, end: 24, style: "italic" },
	]);
});

test("snapStyleRange preserves grapheme clusters across Russian combining marks, Hebrew niqqud, and plane-2 kanji", () => {
	// Russian combining acute U+0301 on "о" in "лицо́м" (index 3='о', index 4='\u0301', index 5='м').
	const ru = "лицо\u0301м";
	// Cutting at UTF-16 offset 4 (between 'о' and combining acute) snaps cleanly to full cluster [3..5].
	expect(snapStyleRange(ru, 4, 6, "ru")).toEqual({ start: 3, end: 6 });

	// Hebrew with niqqud ("בַּיִת"): cutting inside combining vowel snaps outward.
	const he = "ב\u05B7\u05BCי\u05B4ת";
	expect(snapStyleRange(he, 1, 3, "he")).toEqual({ start: 0, end: 3 });

	// Japanese Plane-2 surrogate pair ("𠮷野家"): '𠮷' is 2 UTF-16 code units [0..2].
	const ja = "𠮷野家";
	expect(snapStyleRange(ja, 1, 2, "ja")).toEqual({ start: 0, end: 2 });
});

test("snapStyleRange expands sub-word cuts to whole-word boundaries on Arabic to preserve cursive joining", () => {
	const ar = "في الكتاب الجديد";
	// Sub-word slice inside "الكتاب" [3..9] expands to the full Arabic word [3..9].
	expect(snapStyleRange(ar, 4, 6, "ar")).toEqual({ start: 3, end: 9 });
	expect(ar.slice(3, 9)).toBe("الكتاب");
});

test("sliceStyledRuns partitions sub-word prefix styling and overlapping bold+italic cleanly", () => {
	const text = "zustimmen";
	const spans = normalizeStyleSpans(
		[
			{ start: 0, end: 2, style: "italic" },
			{ start: 0, end: 9, style: "bold" },
		],
		text,
		"de",
	);
	expect(sliceStyledRuns(text, 0, spans)).toEqual([
		{ text: "zu", start: 0, end: 2, bold: true, italic: true },
		{ text: "stimmen", start: 2, end: 9, bold: true, italic: false },
	]);
});

test("isStyleActiveInRange, applyStyleToRange, and styleSpansDigest work deterministically", () => {
	const text = "Du stimmst mir zu.";
	const bolded = applyStyleToRange([], 3, 17, "bold", true, text, "de");
	expect(isStyleActiveInRange(bolded, 3, 10, "bold", text, "de")).toBe(true);
	expect(isStyleActiveInRange(bolded, 0, 10, "bold", text, "de")).toBe(false);
	expect(styleSpansDigest([{ sentenceId: "s1", spans: bolded }])).toBe(
		"s1:b3-17",
	);
});
