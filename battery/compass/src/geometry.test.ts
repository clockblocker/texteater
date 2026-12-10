import { describe, expect, test } from "bun:test";
import {
	BAR_REM,
	type Box,
	CARD_WIDTH_REM,
	cardHeightPx,
	cardWidthIn,
	coverPlacement,
	DECK_TOP_REM,
	deckColumnIn,
	deckSlots,
	groundPlacement,
	HEADER_REM,
	isNarrow,
	NARROW_BELOW_REM,
	PILE_HEIGHT_REM,
	sheetZ,
	Z,
} from "./geometry";
import { placementBox, placementStyle } from "./placement";

const REM = 16;
const OPEN_SCALE = 1.05;
/** A wide frame, offset so nothing passes by starting at zero. */
const FRAME: Box = { left: 100, top: 50, width: 1200, height: 900 };

const coverBoxIn = (frame: Box, rem: number, narrow = false) =>
	placementBox(coverPlacement(narrow), frame, rem);
const groundBoxIn = (frame: Box, rem: number, barRem?: number) =>
	placementBox(groundPlacement(barRem), frame, rem);

function boxAt(box: Box, scale: number): Box {
	return {
		left: box.left * scale,
		top: box.top * scale,
		width: box.width * scale,
		height: box.height * scale,
	};
}

describe("isNarrow", () => {
	test("a frame is narrow below the md breakpoint, at the root size given", () => {
		expect(isNarrow(NARROW_BELOW_REM * REM - 1, REM)).toBe(true);
		expect(isNarrow(NARROW_BELOW_REM * REM, REM)).toBe(false);
		expect(isNarrow(800, 20)).toBe(true);
	});
});

describe("Sheet boxes", () => {
	test("a Cover is a centered rising sheet, inset 0.75rem from the top, flush to the foot, and capped at 56rem", () => {
		expect(coverBoxIn(FRAME, REM)).toEqual({
			left: 100 + (1200 - 56 * REM) / 2,
			top: 50 + 0.75 * REM,
			width: 56 * REM,
			height: 900 - 0.75 * REM,
		});
		const medium: Box = { left: 100, top: 50, width: 800, height: 900 };
		expect(coverBoxIn(medium, REM)).toEqual({
			left: 100 + 1.5 * REM,
			top: 50 + 0.75 * REM,
			width: 800 - 3 * REM,
			height: 900 - 0.75 * REM,
		});
	});

	test("a Ground fills its frame under the bar and emits clean container CSS", () => {
		expect(BAR_REM).toBe(2.75);
		expect(groundBoxIn(FRAME, REM)).toEqual({
			left: 100,
			top: 94,
			width: 1200,
			height: 856,
		});
		expect(groundBoxIn(FRAME, REM, 4.5).top).toBe(50 + 72);
		expect(placementStyle(groundPlacement(0))).toEqual({
			insetInlineStart: "0px",
			top: "0px",
			width: "100%",
			height: "100%",
		});
		expect(placementStyle(groundPlacement())).toEqual({
			insetInlineStart: "0px",
			top: "2.75rem",
			width: "100%",
			height: "max(0px, (100% - 2.75rem))",
		});
	});

	test("on a narrow screen a Cover fills the frame", () => {
		expect(coverBoxIn(FRAME, REM, true)).toEqual(FRAME);
		expect(placementStyle(coverPlacement(true))).toEqual({
			insetInlineStart: "0px",
			top: "0px",
			width: "100%",
			height: "100%",
		});
	});

	test("neither collapses below zero in a tiny frame and both scale with rem", () => {
		const tiny: Box = { left: 0, top: 0, width: 10, height: 10 };
		expect(coverBoxIn(tiny, REM)).toMatchObject({ width: 0, height: 0 });
		expect(groundBoxIn(tiny, REM)).toMatchObject({ height: 0 });
		expect(coverBoxIn(boxAt(FRAME, 1.25), 20)).toEqual(
			boxAt(coverBoxIn(FRAME, REM), 1.25),
		);
		expect(groundBoxIn(boxAt(FRAME, 1.25), 20)).toEqual(
			boxAt(groundBoxIn(FRAME, REM), 1.25),
		);
	});
});

describe("sheetZ", () => {
	const z = Array.from({ length: 13 }, (_, index) => sheetZ(index));

	test("a Ground rests at Z.sheet and each Cover steps up, staying below Z.deck", () => {
		expect(z.slice(0, 9)).toEqual(
			Array.from({ length: 9 }, (_, index) => Z.sheet + index),
		);
		for (const sheet of z) expect(sheet).toBeLessThan(Z.deck);
		const slots = deckSlots(
			Array.from({ length: 25 }, (_, index) => ({
				id: `card-${index.toString()}`,
				subject: index.toString(),
			})),
			null,
			OPEN_SCALE,
		);
		expect(Math.max(...z)).toBeLessThan(Math.min(...slots.map((s) => s.z)));
		z.forEach((sheet, index) => {
			if (index > 0)
				expect(sheet).toBeGreaterThanOrEqual(z[index - 1] ?? 0);
		});
	});
});

describe("the Deck", () => {
	test("column is centred in the frame at DECK_TOP_REM and scales with rem", () => {
		expect(deckColumnIn(FRAME, 16, OPEN_SCALE)).toEqual({
			left: 100 + (1200 - CARD_WIDTH_REM * REM) / 2,
			top: 50 + DECK_TOP_REM * REM,
			width: CARD_WIDTH_REM * REM,
			height: PILE_HEIGHT_REM * REM,
		});
		expect(deckColumnIn(FRAME, 20, OPEN_SCALE).top).toBe(50 + 240);
		expect(deckColumnIn(FRAME, 20, OPEN_SCALE, 3).top).toBe(50 + 60);
	});

	test("cardWidthIn narrows inside a narrow frame", () => {
		expect(cardWidthIn(300, REM, OPEN_SCALE)).toBeCloseTo(268 / 1.05);
		expect(cardWidthIn(10, REM, OPEN_SCALE)).toBe(0);
	});

	test("cardHeightPx gives up one Heading row per folded Card and never falls below HEADER_REM", () => {
		expect(cardHeightPx(1, REM)).toBe(PILE_HEIGHT_REM * REM);
		expect(cardHeightPx(4, REM)).toBe(
			(PILE_HEIGHT_REM - 3 * HEADER_REM) * REM,
		);
		expect(cardHeightPx(0, REM)).toBe(cardHeightPx(1, REM));
		expect(cardHeightPx(4, REM, 300)).toBe(300 - 3 * HEADER_REM * REM);
		expect(cardHeightPx(12, REM, 300)).toBe(HEADER_REM * REM);
	});

	describe("in a short frame", () => {
		const foot = (box: Box) => box.top + box.height;
		const frameOf = (height: number): Box => ({ ...FRAME, height });

		test("shrinks to fit below its top, then rises without crossing BAR_REM", () => {
			const mid = frameOf(560);
			const midCol = deckColumnIn(mid, REM, OPEN_SCALE);
			expect(midCol.top).toBe(50 + DECK_TOP_REM * REM);
			expect(foot(midCol)).toBe(foot(mid) - REM);
			expect(midCol.height).toBeLessThan(PILE_HEIGHT_REM * REM);

			const short = frameOf(350);
			const shortCol = deckColumnIn(short, REM, OPEN_SCALE);
			expect(shortCol.height).toBe(16 * REM);
			expect(foot(shortCol)).toBe(foot(short) - REM);
			expect(shortCol.top).toBeLessThan(50 + DECK_TOP_REM * REM);

			const tiny = frameOf(200);
			const tinyCol = deckColumnIn(tiny, REM, OPEN_SCALE);
			expect(tinyCol.top).toBe(50 + BAR_REM * REM);
			expect(foot(tinyCol)).toBe(foot(tiny) - REM);
		});

		test("stays non-negative and inside the frame at every height", () => {
			for (const height of [0, 40, 120, 300, 480, 700, 900, 2000]) {
				const frame = frameOf(height);
				const column = deckColumnIn(frame, REM, OPEN_SCALE);
				expect(column.height).toBeGreaterThanOrEqual(0);
				expect(foot(column)).toBeLessThanOrEqual(
					Math.max(foot(frame), column.top),
				);
			}
		});
	});
});
