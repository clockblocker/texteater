import {
	frameWidth,
	greatest,
	inRem,
	type Length,
	least,
	lengthPx,
	minus,
	times,
} from "./placement";

export type WritingDirection = "ltr" | "rtl";

/** A Card's width, and a Note's content column. */
export const CARD_WIDTH_REM = 26;
/** The whole Deck column: the front Card plus one Heading row per folded Card. */
export const PILE_HEIGHT_REM = 30;
/** A Card's Heading row, which is all a folded Card shows. */
export const HEADER_REM = 3;
/** The Pane bar above a Ground: the trail and the `←` control (44px). */
export const BAR_REM = 2.75;
/** Default top offset for an unanchored Deck inside the frame. */
export const DECK_TOP_REM = 12;

/** A Card's width inside the frame, leaving 1rem horizontal breathing room on each side. */
export function cardWidth(openScale: number): Length {
	return greatest(
		inRem(0),
		least(
			inRem(CARD_WIDTH_REM),
			times(1 / Math.max(1, openScale), minus(frameWidth, inRem(2))),
		),
	);
}

/** A Card's width in px inside a frame `frameWidthPx` wide; see `cardWidth`. */
export function cardWidthIn(
	frameWidthPx: number,
	rem: number,
	openScale: number,
): number {
	return lengthPx(
		cardWidth(openScale),
		{ width: frameWidthPx, height: 0 },
		rem,
	);
}
