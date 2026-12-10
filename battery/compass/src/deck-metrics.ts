import {
	greatest,
	inRem,
	type Length,
	least,
	lengthPx,
	minus,
	paneWidth,
	times,
} from "./placement";

export type WritingDirection = "ltr" | "rtl";

/** A Card's width, and a Note's content column. */
export const CARD_WIDTH_REM = 26;
/** The whole Deck column: the front Card plus one Heading row per folded Card. */
export const PILE_HEIGHT_REM = 30;
/** A Card's Heading row, which is all a folded Card shows. */
export const HEADER_REM = 3;
/** The Pane bar above a Ground: the trail and the ← or X control (44px). */
export const BAR_REM = 2.75;
/** How far below a Pane's top its Deck starts. */
export const DECK_TOP_REM = 12;

/**
 * A Card's width in its Pane. It leaves room for the front Card's resting
 * scale and the return band's outline.
 */
export function cardWidth(openScale: number): Length {
	return greatest(
		inRem(0),
		least(
			inRem(CARD_WIDTH_REM),
			times(1 / Math.max(1, openScale), minus(paneWidth, inRem(2))),
		),
	);
}

/** A Card's width, in px, in a Pane `paneWidth` px wide; see `cardWidth`. */
export function cardWidthIn(
	paneWidthPx: number,
	rem: number,
	openScale: number,
): number {
	return lengthPx(
		cardWidth(openScale),
		{ width: paneWidthPx, height: 0 },
		rem,
	);
}
