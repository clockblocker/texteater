import { describe, expect, test } from "bun:test";
import type { Box } from "./geometry";
import {
	cssVar,
	deckVarNames,
	frameHeight,
	frameWidth,
	greatest,
	inRem,
	minus,
	type Placement,
	placementBox,
	placementStyle,
	times,
} from "./placement";

const FRAME: Box = { left: 100, top: 50, width: 1200, height: 900 };

/** Centred, 10rem wide, 2rem down, filling the rest of the frame. */
const placement: Placement = {
	inlineStart: times(0.5, minus(frameWidth, inRem(10))),
	top: inRem(2),
	width: inRem(10),
	height: greatest(inRem(0), minus(frameHeight, inRem(2))),
};

describe("placementBox", () => {
	test("reads a placement in px against a measured frame Box or size-only FrameBox", () => {
		expect(placementBox(placement, FRAME, 16)).toEqual({
			left: 100 + (1200 - 160) / 2,
			top: 50 + 32,
			width: 160,
			height: 900 - 32,
		});
		expect(
			placementBox(placement, { width: 1200, height: 900 }, 16),
		).toEqual({
			left: (1200 - 160) / 2,
			top: 32,
			width: 160,
			height: 900 - 32,
		});
	});

	test("measures inline-start from the frame's right edge in right-to-left text", () => {
		const start: Placement = { ...placement, inlineStart: inRem(1) };
		expect(placementBox(start, FRAME, 16, "rtl").left).toBe(
			100 + 1200 - 16 - 160,
		);
	});
});

describe("placementStyle", () => {
	test("emits container-relative % and rem CSS with zero CSS Anchor Positioning", () => {
		expect(placementStyle(placement)).toEqual({
			insetInlineStart: "calc(0.5 * (100% - 10rem))",
			top: "2rem",
			width: "10rem",
			height: "max(0px, (100% - 2rem))",
		});
	});

	test("wraps arithmetic var() fallbacks in calc() so they are valid at root and inside min()/max()", () => {
		const withVar: Placement = {
			...placement,
			inlineStart: cssVar(
				"--deck-inline-1",
				times(0.5, minus(frameWidth, inRem(26))),
			),
		};
		expect(placementStyle(withVar).insetInlineStart).toBe(
			"var(--deck-inline-1, calc(0.5 * (100% - 26rem)))",
		);
	});

	test("refuses cross-axis reads (e.g. frame width in a block property)", () => {
		expect(() =>
			placementStyle({ ...placement, top: frameWidth }),
		).toThrow();
		expect(() =>
			placementStyle({ ...placement, width: frameHeight }),
		).toThrow();
	});

	test("deckVarNames sanitizes non-ident characters", () => {
		expect(deckVarNames("deck 2/a")).toEqual({
			inlineStart: "--deck-inline-deck_2_a",
			top: "--deck-top-deck_2_a",
			pile: "--deck-pile-deck_2_a",
		});
	});
});
