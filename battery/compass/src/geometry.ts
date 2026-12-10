/**
 * Pure single-pane workspace geometry: Deck columns and slots, Ground and
 * Cover placements, narrow-screen breakpoint, and stacking z-order (web ADR
 * 0012, 0013).
 *
 * Every resting Note place is written once as a `Placement`: the renderer
 * emits it as container-relative CSS (`placementStyle`), and gesture/layout
 * helpers evaluate the exact same AST in px (`placementBox`).
 */

import {
	contextualDeckColumn,
	type DeckPlacementOptions,
	normalizeDeckPlacement,
} from "./deck-anchor";
import {
	BAR_REM,
	CARD_WIDTH_REM,
	cardWidth,
	cardWidthIn,
	DECK_TOP_REM,
	HEADER_REM,
	PILE_HEIGHT_REM,
	type WritingDirection,
} from "./deck-metrics";
import type { Presentation } from "./model";
import {
	type FrameBox,
	frameHeight,
	frameWidth,
	greatest,
	inRem,
	type Length,
	least,
	lengthPx,
	minus,
	type Placement,
	placementBox,
	plus,
	times,
} from "./placement";

export type Box = {
	readonly left: number;
	readonly top: number;
	readonly width: number;
	readonly height: number;
};

export {
	BAR_REM,
	CARD_WIDTH_REM,
	cardWidthIn,
	DECK_TOP_REM,
	HEADER_REM,
	PILE_HEIGHT_REM,
	type WritingDirection,
};

/* ---------------------------------------------------------------- sizes */

/** Minimum unanchored Deck pile height in a short frame. */
const MIN_PILE_REM = 16;
/** Air a Deck keeps under its foot inside the frame. */
const DECK_FOOT_REM = 1;

/** Below `md` (48rem), Covers fill the frame and rails collapse (web ADR 0013). */
export const NARROW_BELOW_REM = 48;

/** Cover rising sheet geometry on wide viewports. */
const SHEET_INSET_X_REM = 1.5;
const SHEET_TOP_REM = 0.75;
const SHEET_MAX_WIDTH_REM = 56;

/** Gap a clicked Sentence keeps above the Deck in the fallback scroll helper. */
export const DEAL_GAP_PX = 8;

/** Stacking bands inside `[data-deck-frame]`, lowest first. */
export const Z = {
	/** Ground and Cover sheets (capped below `Z.deck` via `sheetZ`). */
	sheet: 1,
	/** Deck Cards, rising toward the open front Card. */
	deck: 10,
} as const;

/** Whether an effective frame width is narrow at `rem`. */
export function isNarrow(width: number, rem: number): boolean {
	return width < NARROW_BELOW_REM * rem;
}

/* ----------------------------------------------------------------- Deck */

function cardHeight(count: number, pileHeight: Length): Length {
	return greatest(
		inRem(HEADER_REM),
		minus(pileHeight, inRem((Math.max(1, count) - 1) * HEADER_REM)),
	);
}

/** Front Card height in px for `count` Cards inside `pileHeight`. */
export function cardHeightPx(
	count: number,
	rem: number,
	pileHeight = PILE_HEIGHT_REM * rem,
): number {
	return lengthPx(
		cardHeight(count, inRem(pileHeight / rem)),
		{ width: 0, height: 0 },
		rem,
	);
}

function deckCapacityColumn(
	openScale: number,
	options: DeckPlacementOptions,
	cap: number,
): Placement {
	const { topRem = DECK_TOP_REM, deckId, barRem = BAR_REM } = options;
	const width = cardWidth(openScale);
	const room = greatest(inRem(0), minus(frameHeight, inRem(DECK_FOOT_REM)));
	const centeredInline = times(0.5, minus(frameWidth, width));

	if (deckId) {
		return contextualDeckColumn({
			deckId,
			width,
			room,
			centeredInline,
			openScale,
			topRem,
			count: cap,
			barRem,
		});
	}

	const highest = Math.min(topRem, BAR_REM);
	const height = greatest(
		inRem(0),
		least(
			inRem(PILE_HEIGHT_REM),
			greatest(inRem(MIN_PILE_REM), minus(room, inRem(topRem))),
			minus(room, inRem(highest)),
		),
	);
	return {
		inlineStart: centeredInline,
		top: greatest(
			inRem(highest),
			least(inRem(topRem), minus(room, height)),
		),
		width,
		height,
	};
}

function deckColumn(
	openScale: number,
	topOrOptions: number | DeckPlacementOptions = DECK_TOP_REM,
): Placement {
	const options = normalizeDeckPlacement(topOrOptions);
	const n = Math.max(1, options.count ?? 1);
	const cap = Math.max(n, options.reservedCount ?? n);
	const capColumn = deckCapacityColumn(openScale, options, cap);
	if (cap === n) return capColumn;
	const offset = options.side === "above" ? cap - n : 0;
	const cardH = cardHeight(cap, capColumn.height);
	return {
		inlineStart: capColumn.inlineStart,
		top:
			offset > 0
				? plus(capColumn.top, inRem(offset * HEADER_REM))
				: capColumn.top,
		width: capColumn.width,
		height: n === 1 ? cardH : plus(inRem((n - 1) * HEADER_REM), cardH),
	};
}

/** The Deck's visible column in px against a measured frame; see `deckColumn`. */
export function deckColumnIn(
	frame: FrameBox,
	rem: number,
	openScale: number,
	topOrOptions: number | DeckPlacementOptions = DECK_TOP_REM,
): Box {
	const options = normalizeDeckPlacement(topOrOptions);
	return placementBox(
		deckColumn(openScale, options),
		frame,
		rem,
		options.direction ?? "ltr",
		options.vars,
	);
}

/**
 * Where a Card sits in its Deck: the open one in front, or folded above
 * or below it, which puts its Heading at its lower edge as a Card Tail.
 */
export type Place = "above" | "open" | "below";

/** A resting Card's slot in its Deck: place, depth from front Card, placement, and z. */
export type DeckSlot<S> = {
	readonly card: Presentation<S>;
	readonly place: Place;
	/** Distance in slots from the open front Card (`0` = open, `1..3` = receding Tails). */
	readonly depth: number;
	readonly placement: Placement;
	readonly z: number;
};

/** How far over `Z.deck` the open Card rests; its neighbours step down from it. */
const OPEN_RISE = 9;

/**
 * The places of a Deck of `count` resting Cards inside `[data-deck-frame]`,
 * top of column first: each one Heading row below the one before, every one
 * as tall as the front Card.
 */
export function deckPlacements(
	count: number,
	openScale: number,
	topOrOptions: number | DeckPlacementOptions = DECK_TOP_REM,
): readonly Placement[] {
	if (count <= 0) return [];
	const options = normalizeDeckPlacement(topOrOptions);
	const cap = Math.max(count, options.reservedCount ?? count);
	const capColumn = deckCapacityColumn(openScale, options, cap);
	const height = cardHeight(cap, capColumn.height);
	const offset = options.side === "above" ? cap - count : 0;
	return Array.from({ length: count }, (_, index) => {
		const slotOffset = offset + index;
		return {
			inlineStart: capColumn.inlineStart,
			top:
				slotOffset === 0
					? capColumn.top
					: plus(capColumn.top, inRem(slotOffset * HEADER_REM)),
			width: capColumn.width,
			height,
		};
	});
}

/**
 * Where a Deck's resting Cards sit in drawing order: last in rank at the top
 * of the column. The Card named by `frontId` is open (else the first in rank).
 */
export function deckSlots<S>(
	cards: readonly Presentation<S>[],
	frontId: string | null,
	openScale: number,
	topOrOptions: number | DeckPlacementOptions = DECK_TOP_REM,
): readonly DeckSlot<S>[] {
	const count = cards.length;
	const placements = deckPlacements(count, openScale, topOrOptions);
	const order = [...cards].reverse();
	const frontAt = order.findIndex((card) => card.id === frontId);
	const openAt = frontAt === -1 ? count - 1 : frontAt;
	return order.flatMap((card, index) => {
		const placement = placements[index];
		if (!placement) return [];
		const place: Place =
			index < openAt ? "above" : index > openAt ? "below" : "open";
		const depth = Math.abs(index - openAt);
		return [
			{
				card,
				place,
				depth,
				placement,
				z: Z.deck + Math.max(0, OPEN_RISE - depth),
			},
		];
	});
}

/* --------------------------------------------------------------- Sheets */

/**
 * Where a Cover sits in `[data-deck-frame]`: a centered rising editorial sheet,
 * inset `SHEET_TOP_REM` from the top, flush to the foot, capped at
 * `min(100% - 3rem, 56rem)` horizontally. On narrow screens it fills the frame.
 */
export function coverPlacement(narrow = false): Placement {
	if (narrow) {
		return {
			inlineStart: inRem(0),
			top: inRem(0),
			width: frameWidth,
			height: frameHeight,
		};
	}
	const width = greatest(
		inRem(0),
		least(
			minus(frameWidth, inRem(2 * SHEET_INSET_X_REM)),
			inRem(SHEET_MAX_WIDTH_REM),
		),
	);
	return {
		inlineStart: times(0.5, minus(frameWidth, width)),
		top: inRem(SHEET_TOP_REM),
		width,
		height: greatest(inRem(0), minus(frameHeight, inRem(SHEET_TOP_REM))),
	};
}

/** Stacking z-index of a Sheet at `index` (Ground at `0`), capped below `Z.deck`. */
export function sheetZ(index: number): number {
	return Math.min(Z.sheet + index, Z.deck - 1);
}

/** Where a Ground sits: the whole frame under its bar (`barRem` tall). */
export function groundPlacement(barRem = BAR_REM): Placement {
	return {
		inlineStart: inRem(0),
		top: inRem(barRem),
		width: frameWidth,
		height:
			barRem === 0
				? frameHeight
				: greatest(inRem(0), minus(frameHeight, inRem(barRem))),
	};
}
