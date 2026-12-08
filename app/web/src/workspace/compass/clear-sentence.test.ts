import { describe, expect, test } from "bun:test";
import { type ClearScrollInput, clearScrollDelta } from "./clear-sentence";

/**
 * Standard desktop Scroll geometry:
 * - Pane bar = 36 px (`BAR_REM = 2.25`) -> `scrollerTop = 36`
 * - Deck top = 192 px (`DECK_TOP_REM = 12`) -> `bandHeight = 156`
 * - Comfort band (no scroll needed) = `[44, 184]`
 * - Target safe band (landing zone) = `[52, 176]` (`safeHeight = 124`, ~4.5 lines)
 * - Prose line height = 27.36 px (`text-lg leading-[1.52]`)
 */
const LINE = 27.36;
const BASE: Omit<ClearScrollInput, "segment" | "unit" | "sentence"> = {
	scrollerTop: 36,
	deckTop: 192,
	lineHeight: LINE,
	scrollTop: 0,
	maxScrollTop: 2000,
};

const lineSpan = (top: number, lines = 1) => ({
	top,
	bottom: top + lines * LINE,
});

describe("clearScrollDelta", () => {
	test("long literary sentence: clicking a word already above the Deck never moves the screen", () => {
		// Reproduces the 9-line opening sentence of Der Zauberberg: clicking
		// `wird` on line 2 (split unit `wird ... kennenlernen` across lines 2–3).
		const sentence = lineSpan(92, 9);
		const segment = lineSpan(92 + LINE, 1);
		const unit = lineSpan(92 + LINE, 2);

		expect(clearScrollDelta({ ...BASE, segment, unit, sentence })).toBe(0);
	});

	test("long sentence: clicking a word straddling the Deck clears the unit plus one trailing line without clipping its top", () => {
		const sentence = lineSpan(92, 9);
		// Line 4 (`174.08 .. 201.44`) crosses `deckTop = 192`.
		const segment = lineSpan(92 + 3 * LINE, 1);
		const delta = clearScrollDelta({
			...BASE,
			segment,
			unit: segment,
			sentence,
		});

		expect(delta).toBeGreaterThan(0);
		// Lands with one line of trailing context above `safeBottom = 176`.
		expect(segment.bottom + LINE - delta).toBeCloseTo(176, 1);
		// Clicked word stays comfortably below `safeTop = 52`.
		expect(segment.top - delta).toBeGreaterThanOrEqual(52);
	});

	test("long sentence: clicking the last line behind the Deck scrolls it right above the Deck without overscrolling past the sentence", () => {
		const sentence = lineSpan(92, 9);
		const segment = lineSpan(92 + 8 * LINE, 1);
		const delta = clearScrollDelta({
			...BASE,
			segment,
			unit: segment,
			sentence,
		});

		expect(sentence.bottom - delta).toBeCloseTo(176, 1);
		expect(segment.top - delta).toBeGreaterThanOrEqual(52);
	});

	test("long sentence: a multi-line split unit spanning almost the whole safe band never gets pushed above safeTop", () => {
		const sentence = lineSpan(92, 9);
		// 4-line split unit (`109.44 px <= safeHeight 124 px`) straddling Deck.
		const unit = lineSpan(119, 4);
		const segment = lineSpan(119, 1);
		const delta = clearScrollDelta({ ...BASE, segment, unit, sentence });

		expect(delta).toBeGreaterThan(0);
		expect(unit.top - delta).toBeGreaterThanOrEqual(52);
		expect(unit.bottom - delta).toBeLessThanOrEqual(176);
	});

	test("extreme split unit taller than the safe band falls back to keeping the clicked segment visible", () => {
		const sentence = lineSpan(92, 10);
		// Split unit spans 6 lines (164 px > 124 px safe band).
		const unit = lineSpan(92 + LINE, 6);
		// User clicked the first member on line 2, already clear above the Deck.
		const topSegment = lineSpan(92 + LINE, 1);
		expect(
			clearScrollDelta({
				...BASE,
				segment: topSegment,
				unit,
				sentence,
			}),
		).toBe(0);

		// User clicked the far member on line 7, hidden behind the Deck.
		const bottomSegment = lineSpan(92 + 6 * LINE, 1);
		const delta = clearScrollDelta({
			...BASE,
			segment: bottomSegment,
			unit,
			sentence,
		});
		expect(delta).toBeGreaterThan(0);
		expect(bottomSegment.top - delta).toBeGreaterThanOrEqual(52);
		expect(bottomSegment.bottom - delta).toBeLessThanOrEqual(176);
	});

	test("short sentence already inside the comfort band does not scroll", () => {
		const sentence = lineSpan(92, 3);
		const segment = lineSpan(92 + LINE, 1);

		expect(
			clearScrollDelta({ ...BASE, segment, unit: segment, sentence }),
		).toBe(0);
	});

	test("short sentence below the Deck scrolls whole into the safe band right above the Deck", () => {
		const sentence = lineSpan(480, 2);
		const segment = lineSpan(480, 1);
		const delta = clearScrollDelta({
			...BASE,
			segment,
			unit: segment,
			sentence,
		});

		expect(sentence.bottom - delta).toBeCloseTo(176, 1);
		expect(sentence.top - delta).toBeGreaterThanOrEqual(52);
	});

	test("4-line sentence whose last line pokes behind the Deck nudges gently so all 4 lines sit cleanly in view", () => {
		const sentence = lineSpan(92, 4); // 92 .. 201.44 (height 109.44 <= 124)
		const segment = lineSpan(92, 1);
		const delta = clearScrollDelta({
			...BASE,
			segment,
			unit: segment,
			sentence,
		});

		expect(delta).toBeCloseTo(sentence.bottom - 176, 1);
		expect(sentence.top - delta).toBeGreaterThanOrEqual(52);
	});

	test("short sentence scrolled slightly above the top bar does not yank back when the clicked word and rest of sentence are already clear", () => {
		const sentence = lineSpan(30, 3); // line 1 clipped, lines 2–3 in [57.36, 112.08]
		const segment = lineSpan(30 + LINE, 1);

		expect(
			clearScrollDelta({
				...BASE,
				scrollTop: 80,
				segment,
				unit: segment,
				sentence,
			}),
		).toBe(0);
	});

	test("word clipped under the top bar scrolls gently upward into view", () => {
		const sentence = lineSpan(20, 8);
		const segment = lineSpan(24, 1);
		const delta = clearScrollDelta({
			...BASE,
			scrollTop: 200,
			segment,
			unit: segment,
			sentence,
		});

		expect(delta).toBeCloseTo(24 - 52, 1);
		expect(segment.top - delta).toBeCloseTo(52, 1);
	});

	test("ultra-short pane with no room above the Deck for a single line does not scroll", () => {
		const segment = lineSpan(180, 1);
		expect(
			clearScrollDelta({
				...BASE,
				scrollerTop: 36,
				deckTop: 50, // only 14 px < 27.36 px line height
				segment,
				unit: segment,
				sentence: segment,
			}),
		).toBe(0);
	});

	test("tight pane with room for one line shrinks margins gracefully and reveals the clicked segment", () => {
		const segment = lineSpan(180, 1);
		const delta = clearScrollDelta({
			...BASE,
			scrollerTop: 36,
			deckTop: 80, // 44 px band for a 27.36 px line -> ~8.3 px margin top & bottom
			segment,
			unit: segment,
			sentence: segment,
		});

		expect(delta).toBeGreaterThan(0);
		expect(segment.top - delta).toBeGreaterThanOrEqual(36);
		expect(segment.bottom - delta).toBeLessThanOrEqual(80);
	});

	test("clamps cleanly to the scroller bounds and ignores sub-2px micro-adjustments", () => {
		const segment = lineSpan(400, 1);
		// Already at maxScrollTop -> cannot scroll further.
		expect(
			clearScrollDelta({
				...BASE,
				scrollTop: 500,
				maxScrollTop: 500,
				segment,
				unit: segment,
				sentence: segment,
			}),
		).toBe(0);

		// Only 1.5 px of remaining scroll room -> suppressed by deadzone.
		expect(
			clearScrollDelta({
				...BASE,
				scrollTop: 498.5,
				maxScrollTop: 500,
				segment,
				unit: segment,
				sentence: segment,
			}),
		).toBe(0);
	});
});
