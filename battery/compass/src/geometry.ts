/**
 * Where things sit in a workspace: the Deck's column, a Pane's drop
 * regions, a Sheet's box, and which region a pointer is over.
 *
 * It is pure. Whatever only the page knows, the root font size and the
 * measured Pane boxes, comes in as an argument, and so does anything that
 * depends on what a Subject is, such as how wide its content column is.
 * Sizes are written in rem and come out in px at the `rem` given; boxes
 * are in the coordinates of the frame the Panes were measured in. Edges
 * are logical: the writing direction decides which physical side each
 * one sits on.
 *
 * A resting Note's place, a Sheet's or a Deck slot's, is a `Placement`:
 * the renderer draws it as CSS, and a gesture reads it in px.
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
import type { Edge, Presentation } from "./model";
import {
	greatest,
	inRem,
	type Length,
	least,
	lengthPx,
	minus,
	type Placement,
	paneHeight,
	paneWidth,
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

/**
 * A Card lifted from a Link or a Segment, or a Text lifted off its Ground,
 * rests in no Deck; this is the height it is held at.
 */
export const LOOSE_CARD_REM = 18;
/** How far the return band reaches below the Deck's Cards. */
const RETURN_PAD_REM = 3;
/**
 * The least a Deck shrinks to in a short Pane: room for a front Card's
 * Heading and a few lines of it under the Headings of the Cards behind.
 */
const MIN_PILE_REM = 16;
/** The air a Deck keeps under its foot, inside its Pane. */
const DECK_FOOT_REM = 1;

/**
 * Below this viewport width, the `md` breakpoint, a screen is narrow: it
 * shows one Pane and makes no splits, so a Pane has no side edges and a
 * Cover fills it (tf-demo ADR 0008).
 */
export const NARROW_BELOW_REM = 48;

/**
 * A Cover's box: rising sheet inset `SHEET_TOP_REM` from the Pane's top,
 * flush to its foot, and capped at `SHEET_MAX_WIDTH_REM` horizontally with
 * `SHEET_INSET_X_REM` breathing room on each side. A Ground fills its Pane.
 */
const SHEET_INSET_X_REM = 1.5;
const SHEET_TOP_REM = 0.75;
const SHEET_MAX_WIDTH_REM = 56;

/** A spawned Pane never takes more than this share of the Pane it splits. */
const SPAWN_SHARE = 0.5;

/** A side region takes at most this share of its Pane, whatever it would spawn. */
const EDGE_SHARE = 0.3;

/**
 * A destination is left only once the pointer is this far outside its
 * region. A pointer's distance, so px whatever the root size.
 */
export const HYSTERESIS_PX = 12;

/** The gap a clicked Sentence keeps above the Deck once the Text has moved. */
export const DEAL_GAP_PX = 8;

/** The stacking bands over the Panes, lowest first. */
export const Z = {
	/** A Ground; each Cover above it is one higher, up to `sheetZ`'s cap. */
	sheet: 1,
	/** The Deck's Cards, rising toward the front one. */
	deck: 10,
	zone: 30,
	/** The return band, over the Deck's Pane's zones. */
	returnZone: 35,
	/** The Held Card, over everything until it is let go. */
	held: 40,
} as const;

/** Whether a viewport `width` px wide is a narrow screen, at the `rem` given. */
export function isNarrow(width: number, rem: number): boolean {
	return width < NARROW_BELOW_REM * rem;
}

/* ----------------------------------------------------------------- Deck */

/** How far below a Note's top edge the hand holds it, in px. */
const HAND_GRIP_PX = 24;

/**
 * The box a Note is held at when it is lifted out of a Sheet or from
 * nowhere, `height` px tall: Card-wide for a Pane `paneWidth` wide,
 * centred on the hand at client (`x`, `y`) and held `HAND_GRIP_PX` below
 * its top. It never leaves the frame across. `frame` is the frame's
 * client box; the box comes out in frame coordinates.
 */
export function handBoxIn(
	frame: Box,
	paneWidth: number,
	x: number,
	y: number,
	height: number,
	rem: number,
	openScale: number,
): Box {
	const width = cardWidthIn(paneWidth, rem, openScale);
	return {
		left: Math.max(
			0,
			Math.min(frame.width - width, x - frame.left - width / 2),
		),
		top: y - frame.top - HAND_GRIP_PX,
		width,
		height,
	};
}

/**
 * The front Card's height in a Deck of `count` Cards whose column is
 * `pileHeight` tall: what is left of it under one Heading row per Card
 * behind, and never less than a Heading row.
 */
function cardHeight(count: number, pileHeight: Length): Length {
	return greatest(
		inRem(HEADER_REM),
		minus(pileHeight, inRem((Math.max(1, count) - 1) * HEADER_REM)),
	);
}

/** The front Card's height, in px, at the `rem` given; see `cardHeight`. */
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

/**
 * The full capacity column for `cap` Cards (`Math.max(count, reservedCount)`),
 * before projecting to the subset of Cards currently visible.
 */
function deckCapacityColumn(
	openScale: number,
	options: DeckPlacementOptions,
	cap: number,
): Placement {
	const { topRem = DECK_TOP_REM, deckId, barRem = BAR_REM } = options;
	const width = cardWidth(openScale);
	const room = greatest(inRem(0), minus(paneHeight, inRem(DECK_FOOT_REM)));
	const centeredInline = times(0.5, minus(paneWidth, width));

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

/**
 * The Deck's visible column in its Pane: where its currently resting Cards sit.
 * Centered by default; when `deckId` is given, tracks the Deck's contextual CSS
 * custom properties clamped inside the Pane's anchor box so zoom/resize stay pure CSS.
 */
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

/** The Deck's column in a measured Pane, in frame coordinates; see `deckColumn`. */
export function deckColumnIn(
	pane: Box,
	rem: number,
	openScale: number,
	topOrOptions: number | DeckPlacementOptions = DECK_TOP_REM,
): Box {
	const options = normalizeDeckPlacement(topOrOptions);
	return placementBox(
		deckColumn(openScale, options),
		pane,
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

/** A resting Card's slot in its Deck: its place, depth from open Card, placement, and z. */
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
 * The places of a Deck of `count` resting Cards in their Pane, the top of
 * the column first: each one Heading row below the one before, every one
 * as tall as the front Card. A renderer that places its Cards in px reads
 * them through `placementBox`, so its pile is this one.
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
	return Array.from({ length: count }, (_, index) => ({
		inlineStart: capColumn.inlineStart,
		top: plus(capColumn.top, inRem((offset + index) * HEADER_REM)),
		width: capColumn.width,
		height,
	}));
}

/**
 * Where a Deck's resting Cards sit in their Pane, in drawing order: the
 * last in rank on top of the column, at the places `deckPlacements`
 * gives. The Card `frontId` names is open, or the first in rank when it
 * names none of `cards`; the Cards drawn before it are folded above it
 * and the rest below. Their z rises toward the open Card from both sides,
 * one step per slot, and the open Card is over all of them. Past
 * `OPEN_RISE` slots away they all rest at `Z.deck`, which is safe: a Deck
 * that long has slots one Heading row tall (`cardHeight`), so no two of
 * them overlap. A Card in hand is the renderer's to lift over the rest.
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

/** Where a Deck is drawn: how far below its Pane's top, and on what screen. */
export type DeckOptions = DeckPlacementOptions & {
	/** A narrow screen: its Panes have no side edges. */
	readonly narrow?: boolean;
};

/**
 * The return band over a Deck: covers both the Pane's middle band between its
 * side edges AND the Deck's own contextual horizontal column, from the Deck's
 * top to `RETURN_PAD_REM` below its column.
 */
export function returnBandIn(
	pane: Box,
	columnRem: number,
	rem: number,
	openScale: number,
	{ narrow = false, ...placement }: DeckOptions = {},
): Box {
	const column = deckColumnIn(pane, rem, openScale, placement);
	const side = narrow ? 0 : edgeWidth(columnRem, pane.width, rem);
	const left = Math.min(pane.left + side, column.left);
	const right = Math.max(
		pane.left + pane.width - side,
		column.left + column.width,
	);
	return {
		left,
		top: column.top,
		width: Math.max(0, right - left),
		height: column.height + RETURN_PAD_REM * rem,
	};
}

/* --------------------------------------------------------------- Sheets */

/**
 * Where a Cover sits in its Pane: a centered rising editorial sheet, inset
 * `SHEET_TOP_REM` from the Pane's top, flush to its foot, and capped to
 * `min(paneWidth - 3rem, 56rem)` horizontally. A Cover carries its own bar.
 * On a narrow screen it fills its Pane: what would have been a Pane of its
 * own opens full-screen as a Cover.
 */
export function coverPlacement(narrow = false): Placement {
	if (narrow) {
		return {
			inlineStart: inRem(0),
			top: inRem(0),
			width: paneWidth,
			height: paneHeight,
		};
	}
	const width = greatest(
		inRem(0),
		least(
			minus(paneWidth, inRem(2 * SHEET_INSET_X_REM)),
			inRem(SHEET_MAX_WIDTH_REM),
		),
	);
	return {
		inlineStart: times(0.5, minus(paneWidth, width)),
		top: inRem(SHEET_TOP_REM),
		width,
		height: greatest(inRem(0), minus(paneHeight, inRem(SHEET_TOP_REM))),
	};
}

/**
 * The z of a Pane's Sheet `index` places up its stack, its Ground at 0:
 * one step over the Sheet below it, capped just under `Z.deck` so a Pane
 * of any number of Covers stays under the top Sheet's Deck. The capped
 * Sheets tie, which is safe: a renderer draws a Pane's Sheets bottom
 * first, so of two tied Covers the higher one still comes later in
 * document order and draws over the other.
 */
export function sheetZ(index: number): number {
	return Math.min(Z.sheet + index, Z.deck - 1);
}

/** Where a Ground sits: the whole Pane under its bar, `barRem` tall. */
export function groundPlacement(barRem = BAR_REM): Placement {
	return {
		inlineStart: inRem(0),
		top: inRem(barRem),
		width: paneWidth,
		height: greatest(inRem(0), minus(paneHeight, inRem(barRem))),
	};
}

/**
 * How wide the Pane a Card spawns opens: its content column, `columnRem`,
 * plus the Cover insets, so a Note gets the room it lays out in and no
 * more, capped at half of the Pane it splits.
 */
export function spawnSize(
	columnRem: number,
	paneWidth: number,
	rem: number,
): number {
	const natural = (columnRem + 2 * SHEET_INSET_X_REM) * rem;
	return Math.round(Math.min(natural, paneWidth * SPAWN_SHARE));
}

/* ---------------------------------------------------------- drop regions */

/**
 * Where a drop lands, read off the Pane: inside the rectangle a Pane on
 * either side would take, it spawns that Pane; on the Pane bar it lands
 * nowhere; anywhere else in the Pane it opens as a Cover there. An edge
 * region is the very rectangle a drop there produces, so the zone drawn,
 * the preview and the Pane it becomes are one box. `dropRegions` is the
 * one place this geometry is written; the hit test, the drawn zones and
 * the preview all read it.
 */
export type DropRegions = {
	/** Where a drop opens a Cover in this Pane: between the sides, under the bar. */
	readonly cover: Box;
	/** Where a drop spawns a Pane on this side: the Pane it spawns. */
	readonly edges: readonly { readonly edge: Edge; readonly box: Box }[];
	/** The Pane bar: chrome, never a drop. */
	readonly bar: Box;
};

/** How wide a Pane's side regions are: the Pane it would spawn, capped at `EDGE_SHARE`. */
export function edgeWidth(
	columnRem: number,
	paneWidth: number,
	rem: number,
): number {
	return Math.min(
		spawnSize(columnRem, paneWidth, rem),
		paneWidth * EDGE_SHARE,
	);
}

export type DropOptions = {
	/** The Pane bar's height; a Floating Pane's bar is its Ground's Heading. */
	readonly barRem?: number;
	readonly direction?: WritingDirection;
	/**
	 * Whether the Pane has side edges to drop on. Without them, as on a
	 * narrow screen or wherever splits are off, nothing spawns a Pane and
	 * the cover region spans the Pane.
	 */
	readonly edges?: boolean;
};

/**
 * A Pane's drop regions for a held Card whose content column is
 * `columnRem`, in frame coordinates. The inline-start edge sits on the
 * left in left-to-right text and on the right in right-to-left text.
 */
export function dropRegions(
	pane: Box,
	columnRem: number,
	rem: number,
	{ barRem = BAR_REM, direction = "ltr", edges = true }: DropOptions = {},
): DropRegions {
	const side = edges ? edgeWidth(columnRem, pane.width, rem) : 0;
	const bar = barRem * rem;
	const [left, right]: readonly [Edge, Edge] =
		direction === "rtl"
			? ["inline-end", "inline-start"]
			: ["inline-start", "inline-end"];
	return {
		cover: {
			left: pane.left + side,
			top: pane.top + bar,
			width: pane.width - 2 * side,
			height: pane.height - bar,
		},
		edges: edges
			? [
					{
						edge: left,
						box: {
							left: pane.left,
							top: pane.top,
							width: side,
							height: pane.height,
						},
					},
					{
						edge: right,
						box: {
							left: pane.left + pane.width - side,
							top: pane.top,
							width: side,
							height: pane.height,
						},
					},
				]
			: [],
		bar: {
			left: pane.left,
			top: pane.top,
			width: pane.width,
			height: bar,
		},
	};
}

/** The physical side a logical edge sits on, for a renderer that needs one. */
export function sideOf(
	edge: Edge,
	direction: WritingDirection,
): "left" | "right" {
	return (edge === "inline-start") === (direction === "ltr")
		? "left"
		: "right";
}

/** A drop region a pointer is over: a Pane's cover region or one of its edges. */
export type Region =
	| { readonly kind: "cover"; readonly paneId: string }
	| { readonly kind: "edge"; readonly paneId: string; readonly edge: Edge };

/**
 * The region under the pointer at (`x`, `y`), or `null` over a Pane bar or
 * outside every Pane. `held` is the region the pointer was last over: it
 * is kept, the very object, until the pointer is `HYSTERESIS_PX` outside
 * it or on its Pane's bar, so leaving a region takes a little more than
 * entering it did. Otherwise Panes are read in order, and in each the bar
 * first, then the edges, then the cover region.
 */
export function regionAt(
	panes: readonly {
		readonly paneId: string;
		readonly regions: DropRegions;
	}[],
	x: number,
	y: number,
	held: Region | null = null,
): Region | null {
	const heldRegions = held
		? panes.find((pane) => pane.paneId === held.paneId)?.regions
		: undefined;
	if (held && heldRegions) {
		const box =
			held.kind === "edge"
				? heldRegions.edges.find((e) => e.edge === held.edge)?.box
				: heldRegions.cover;
		if (
			box &&
			inside(box, x, y, HYSTERESIS_PX) &&
			!inside(heldRegions.bar, x, y)
		)
			return held;
	}
	for (const { paneId, regions } of panes) {
		if (inside(regions.bar, x, y)) return null;
		for (const { edge, box } of regions.edges)
			if (inside(box, x, y)) return { kind: "edge", paneId, edge };
		if (inside(regions.cover, x, y)) return { kind: "cover", paneId };
	}
	return null;
}

/* ---------------------------------------------------------------- boxes */

/** Whether (`x`, `y`) is in `box`, or within `grow` px of it. */
export function inside(box: Box, x: number, y: number, grow = 0): boolean {
	return (
		x >= box.left - grow &&
		x <= box.left + box.width + grow &&
		y >= box.top - grow &&
		y <= box.top + box.height + grow
	);
}

function sameBox(a: Box | undefined, b: Box | undefined): boolean {
	return (
		a !== undefined &&
		b !== undefined &&
		a.left === b.left &&
		a.top === b.top &&
		a.width === b.width &&
		a.height === b.height
	);
}

/** Whether two sets of measured boxes, keyed by id, are the same. */
export function sameBoxes(
	a: Readonly<Record<string, Box>>,
	b: Readonly<Record<string, Box>>,
): boolean {
	const ids = Object.keys(b);
	return (
		ids.length === Object.keys(a).length &&
		ids.every((id) => sameBox(a[id], b[id]))
	);
}
