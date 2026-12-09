/**
 * Pure contextual placement solver for a dealt Deck inside its Pane.
 *
 * Instead of yanking reading prose upward toward a fixed `12rem` top shelf,
 * the solver brings the Deck to the clicked unit inside the active reading
 * column: below the sentence when comfortable space exists, flipping cleanly
 * above near the bottom of the viewport, narrowing to the clicked unit on
 * monster multi-line sentences, and requesting a minimal clamped scroll ONLY
 * when neither side fits on a tight screen.
 */

import {
	BAR_REM,
	cardWidthIn,
	DECK_TOP_REM,
	HEADER_REM,
	PILE_HEIGHT_REM,
	type WritingDirection,
} from "./geometry";
import {
	cssVar,
	deckVarNames,
	greatest,
	inRem,
	type Length,
	least,
	minus,
	type Placement,
	paneWidth,
	plus,
	times,
} from "./placement";

/**
 * Optional contextual anchoring parameters for a Deck's column.
 * When `deckId` is supplied, the column reads per-Deck CSS custom properties
 * (`--deck-inline-<id>`, `--deck-top-<id>`, `--deck-pile-<id>`) clamped strictly
 * inside the Pane's CSS anchor box, falling back cleanly to the classic
 * centered resting column (`topRem` / `PILE_HEIGHT_REM`) whenever unset.
 */
export type DeckPlacementOptions = {
	readonly topRem?: number;
	readonly deckId?: string;
	/** Evaluated px values of the Deck's CSS custom properties for JS geometry queries. */
	readonly vars?: Readonly<Record<string, number>>;
	/** Card count used to compute the count-aware minimum pile floor in CSS. */
	readonly count?: number;
	/** Top bar inset in rem (defaults to `BAR_REM`; smaller inside Covers). */
	readonly barRem?: number;
	/** Pane writing direction when reading px coordinates via `deckColumnIn` / `returnBandIn`. */
	readonly direction?: WritingDirection;
};

export function normalizeDeckPlacement(
	topOrOptions: number | DeckPlacementOptions | undefined,
): DeckPlacementOptions {
	if (typeof topOrOptions === "number") return { topRem: topOrOptions };
	return topOrOptions ?? {};
}

/** Pure CSS placement for a contextual Deck backed by per-`deckId` custom properties. */
export function contextualDeckColumn({
	deckId,
	width,
	room,
	centeredInline,
	openScale,
	topRem = DECK_TOP_REM,
	count = 1,
	barRem = BAR_REM,
}: {
	readonly deckId: string;
	readonly width: Length;
	readonly room: Length;
	readonly centeredInline: Length;
	readonly openScale: number;
	readonly topRem?: number;
	readonly count?: number;
	readonly barRem?: number;
}): Placement {
	const names = deckVarNames(deckId);
	const edgePad = least(
		inRem(1),
		times(0.5, greatest(inRem(0), minus(paneWidth, width))),
	);
	const desiredInline = cssVar(names.inlineStart, centeredInline);
	const inlineStart = greatest(
		edgePad,
		least(desiredInline, minus(paneWidth, plus(width, edgePad))),
	);
	const highest = inRem(Math.min(topRem, barRem));
	const desiredTop = cssVar(names.top, inRem(topRem));
	const desiredPile = cssVar(names.pile, inRem(PILE_HEIGHT_REM));
	const tails = inRem((Math.max(1, count) - 1) * HEADER_REM);
	const scale = Math.max(1, openScale);
	const invScale = Math.round((1 / scale) * 1e6) / 1e6;
	const minPile = inRem(
		Math.min(
			PILE_HEIGHT_REM,
			(Math.max(1, count) - 1) * HEADER_REM + HARD_MIN_FRONT_CARD_REM,
		),
	);
	const fitFromTop = plus(
		tails,
		times(
			invScale,
			greatest(inRem(0), minus(minus(room, desiredTop), tails)),
		),
	);
	const fitFromHighest = plus(
		tails,
		times(invScale, greatest(inRem(0), minus(minus(room, highest), tails))),
	);
	const height = greatest(
		inRem(0),
		least(desiredPile, greatest(minPile, fitFromTop), fitFromHighest),
	);
	const visualHeight = plus(
		tails,
		times(scale, greatest(inRem(HEADER_REM), minus(height, tails))),
	);
	return {
		inlineStart,
		top: greatest(highest, least(desiredTop, minus(room, visualHeight))),
		width,
		height,
	};
}

/** Side of the clicked anchor band where the Deck rests. */
export type DeckSide = "below" | "above";

/** Vertical interval in Pane-local px (top-down from the Pane's top edge). */
export type VerticalBand = {
	readonly top: number;
	readonly bottom: number;
};

/** Horizontal interval in Pane-local logical `inlineStart` px. */
export type InlineCorridor = {
	readonly start: number;
	readonly end: number;
};

/** Everything `solveDeckAnchor` needs, in Pane-local px. */
export type DeckAnchorInput = {
	readonly paneWidth: number;
	readonly paneHeight: number;
	readonly rem: number;
	readonly openScale: number;
	/** Number of Cards currently in the Deck (1..4). */
	readonly count: number;
	/** Expected final Card count (e.g. 4 while a Resolving Deck is still growing). */
	readonly expectedCount?: number;
	/** Unobstructed top edge inside the Pane (below Pane bar / Cover heading / sticky header). */
	readonly safeTop: number;
	/** Unobstructed bottom edge inside the Pane (above bottom foot air & iOS safe area). */
	readonly safeBottom: number;
	/** Active reading column horizontal corridor, already trimmed away from any companion dock. */
	readonly column: InlineCorridor;
	/** Logical `inlineStart` horizontal center of the clicked Segment, in Pane-local px. */
	readonly anchorInlineCenter: number;
	/** Clicked Segment vertical span in Pane-local px. */
	readonly segment: VerticalBand;
	/** Full clicked unit vertical span (all members of a split unit, or `segment`). */
	readonly unit: VerticalBand;
	/** Containing Sentence vertical span (clamped to visible scroller while containing `unit`). */
	readonly sentence: VerticalBand;
	/** Approximate reading line height in px. */
	readonly lineHeight: number;
	/** Current scroller `scrollTop`. */
	readonly scrollTop: number;
	/** Maximum reachable scroller `scrollTop`. */
	readonly maxScrollTop: number;
	/** Whether the solver may ask the scroller for a last-resort minimal nudge (`false` on resize). */
	readonly allowScroll?: boolean;
};

export type ResolvedDeckAnchor = {
	/** Logical `inlineStart` in Pane-local px (unscaled Card edge). */
	readonly inlineStartPx: number;
	/** Top edge in Pane-local px (post-scroll if `scrollDeltaPx !== 0`). */
	readonly topPx: number;
	/** Adaptive unscaled pile height in px (clamped to fit available space without scrolling). */
	readonly pileHeightPx: number;
	/** Rendered visual pile height in px including the open Card's downward `openScale` overhang. */
	readonly visualHeightPx: number;
	/** Whether the Deck sits below or above the clicked anchor. */
	readonly side: DeckSide;
	/** Scroll delta to apply to the host scroller (`0` on ~95%+ of clicks). */
	readonly scrollDeltaPx: number;
};

/** Comfortable front Card height (48px Heading + ~152px scrollable body). */
const MIN_FRONT_CARD_REM = 12.5;
/** Hard floor for the front Card on cramped/short viewports (48px Heading + 80px body). */
const HARD_MIN_FRONT_CARD_REM = 8;
/** Vertical breathing gap between the clicked sentence/unit and the Deck's nearest edge. */
export const ANCHOR_GAP_PX = 14;
/** Minimum Pane-edge horizontal inset for unscaled Card coordinates. */
const EDGE_PAD_X_PX = 16;
/** Ignore sub-2px scroll nudges so clicks never micro-jiggle the page. */
const SCROLL_DEADZONE_PX = 2;

function clamp(value: number, low: number, high: number): number {
	return Math.min(Math.max(value, low), Math.max(low, high));
}

function bandHeight(band: VerticalBand): number {
	return Math.max(0, band.bottom - band.top);
}

const TAIL_SCALE_BY_DEPTH = [1, 0.975, 0.95, 0.925] as const;

/**
 * Progressive resting scale for stacked Card Tails behind the open Card:
 * depth 0 (open) uses `openScale` (`1.0` at native text crispness), depth 1
 * rests at `0.975`, depth 2 at `0.95`, and depth 3+ at `0.925`, creating
 * layered stationery hierarchy without upscaling the front Card or truncating
 * long captions.
 */
export function tailScaleForDepth(depth: number, openScale: number): number {
	if (depth <= 0) return openScale;
	const index = Math.min(Math.floor(depth), TAIL_SCALE_BY_DEPTH.length - 1);
	return TAIL_SCALE_BY_DEPTH[index] ?? 0.925;
}

/** Minimum comfortable Deck pile height in px for `count` Cards. */
export function minComfortablePilePx(count: number, rem: number): number {
	const tails = Math.max(0, count - 1) * HEADER_REM;
	return Math.min(PILE_HEIGHT_REM, tails + MIN_FRONT_CARD_REM) * rem;
}

/** Hard minimum Deck pile height in px for `count` Cards on tight viewports. */
function hardMinPilePx(count: number, rem: number): number {
	const tails = Math.max(0, count - 1) * HEADER_REM;
	return Math.min(PILE_HEIGHT_REM, tails + HARD_MIN_FRONT_CARD_REM) * rem;
}

/**
 * Rendered visual height of a Deck pile when the bottom (last) Card is open
 * and scales downward from its top edge by `openScale`.
 */
export function visualPileHeightPx(
	pileHeightPx: number,
	count: number,
	rem: number,
	openScale: number,
): number {
	const scale = Math.max(1, openScale);
	const tails = Math.max(0, count - 1) * HEADER_REM * rem;
	const frontCard = Math.max(HEADER_REM * rem, pileHeightPx - tails);
	return tails + frontCard * scale;
}

/** Largest unscaled `pileHeightPx` whose visual scaled height fits inside `visualBudgetPx`. */
function unscaledPileForVisualBudget(
	visualBudgetPx: number,
	count: number,
	rem: number,
	openScale: number,
): number {
	const scale = Math.max(1, openScale);
	const tails = Math.max(0, count - 1) * HEADER_REM * rem;
	const availableForFront = Math.max(0, visualBudgetPx - tails);
	return tails + availableForFront / scale;
}

function solveInlineStart(input: DeckAnchorInput): number {
	const cardW = cardWidthIn(input.paneWidth, input.rem, input.openScale);
	const scaledW = cardW * Math.max(1, input.openScale);
	const overhangX = (scaledW - cardW) / 2;

	const paneEdgePad = Math.min(
		EDGE_PAD_X_PX + overhangX,
		Math.max(0, (input.paneWidth - cardW) / 2),
	);
	const paneMin = paneEdgePad;
	const paneMax = Math.max(paneMin, input.paneWidth - cardW - paneEdgePad);

	const colStart = Math.max(0, input.column.start);
	const colEnd = Math.min(
		input.paneWidth,
		Math.max(colStart, input.column.end),
	);
	const colWidth = colEnd - colStart;

	let minStart: number;
	let maxStart: number;
	if (colWidth >= scaledW) {
		// Column fits the scaled Card: stay strictly inside prose column, optical-flush at edges.
		minStart = clamp(colStart + overhangX, paneMin, paneMax);
		maxStart = clamp(colEnd - cardW - overhangX, minStart, paneMax);
	} else {
		// Narrow screen or tight split: center on the reading column, clamped strictly in Pane.
		const centered = colStart + (colWidth - cardW) / 2;
		minStart = maxStart = clamp(centered, paneMin, paneMax);
	}

	return Math.round(
		clamp(input.anchorInlineCenter - cardW / 2, minStart, maxStart),
	);
}

function spacesAround(
	band: VerticalBand,
	safeTop: number,
	safeBottom: number,
): { readonly below: number; readonly above: number } {
	return {
		below: Math.max(0, safeBottom - (band.bottom + ANCHOR_GAP_PX)),
		above: Math.max(0, band.top - ANCHOR_GAP_PX - safeTop),
	};
}

type PileScaleMetrics = {
	readonly count: number;
	readonly rem: number;
	readonly openScale: number;
};

function placeOnSide(
	band: VerticalBand,
	side: DeckSide,
	available: number,
	idealPile: number,
	safeTop: number,
	safeBottom: number,
	metrics: PileScaleMetrics,
): {
	readonly topPx: number;
	readonly pileHeightPx: number;
	readonly visualHeightPx: number;
} {
	const maxUnscaled = unscaledPileForVisualBudget(
		available,
		metrics.count,
		metrics.rem,
		metrics.openScale,
	);
	const pileHeightPx = Math.max(
		0,
		Math.floor(Math.min(idealPile, maxUnscaled)),
	);
	const visualHeightPx = Math.ceil(
		visualPileHeightPx(
			pileHeightPx,
			metrics.count,
			metrics.rem,
			metrics.openScale,
		),
	);
	const rawTop =
		side === "below"
			? band.bottom + ANCHOR_GAP_PX
			: band.top - ANCHOR_GAP_PX - visualHeightPx;
	const topPx = Math.round(
		clamp(rawTop, safeTop, Math.max(safeTop, safeBottom - visualHeightPx)),
	);
	return { topPx, pileHeightPx, visualHeightPx };
}

function tryZeroScrollPlacement(
	band: VerticalBand,
	preferMinVisual: number,
	minComfortVisual: number,
	idealPile: number,
	safeTop: number,
	safeBottom: number,
	metrics: PileScaleMetrics,
): {
	readonly side: DeckSide;
	readonly topPx: number;
	readonly pileHeightPx: number;
	readonly visualHeightPx: number;
} | null {
	const { below, above } = spacesAround(band, safeTop, safeBottom);
	if (below >= preferMinVisual) {
		return {
			side: "below",
			...placeOnSide(
				band,
				"below",
				below,
				idealPile,
				safeTop,
				safeBottom,
				metrics,
			),
		};
	}
	if (above >= preferMinVisual) {
		return {
			side: "above",
			...placeOnSide(
				band,
				"above",
				above,
				idealPile,
				safeTop,
				safeBottom,
				metrics,
			),
		};
	}
	if (below >= minComfortVisual) {
		return {
			side: "below",
			...placeOnSide(
				band,
				"below",
				below,
				idealPile,
				safeTop,
				safeBottom,
				metrics,
			),
		};
	}
	if (above >= minComfortVisual) {
		return {
			side: "above",
			...placeOnSide(
				band,
				"above",
				above,
				idealPile,
				safeTop,
				safeBottom,
				metrics,
			),
		};
	}
	return null;
}

/**
 * 4-tier Zero-Jump spatial solver:
 * 1. Full Sentence context, 0px scroll (below → above).
 * 2. Monster multi-line Sentence fallback to clicked unit band, still 0px scroll.
 * 3. Minimal strictly-clamped scroll ONLY when neither side fits comfortably.
 * 4. Micro-viewport floor (clamps inside `[safeTop, safeBottom]` with zero overflow).
 */
export function solveDeckAnchor(input: DeckAnchorInput): ResolvedDeckAnchor {
	const inlineStartPx = solveInlineStart(input);
	const safeTop = Math.max(0, input.safeTop);
	const safeBottom = Math.max(safeTop, input.safeBottom);
	const usableH = safeBottom - safeTop;

	const count = Math.max(1, input.count);
	const expected = Math.max(count, input.expectedCount ?? count);
	const metrics: PileScaleMetrics = {
		count,
		rem: input.rem,
		openScale: input.openScale,
	};
	const idealPile = PILE_HEIGHT_REM * input.rem;
	const minComfortVisual = visualPileHeightPx(
		minComfortablePilePx(count, input.rem),
		count,
		input.rem,
		input.openScale,
	);
	const preferMinVisual = visualPileHeightPx(
		minComfortablePilePx(expected, input.rem),
		expected,
		input.rem,
		input.openScale,
	);
	const hardMinVisual = visualPileHeightPx(
		hardMinPilePx(count, input.rem),
		count,
		input.rem,
		input.openScale,
	);

	// Tier 1: Keep the entire containing Sentence visible with 0px scroll.
	const sentenceFit = tryZeroScrollPlacement(
		input.sentence,
		preferMinVisual,
		minComfortVisual,
		idealPile,
		safeTop,
		safeBottom,
		metrics,
	);
	if (sentenceFit) {
		return {
			inlineStartPx,
			...sentenceFit,
			scrollDeltaPx: 0,
		};
	}

	// Tier 2: Monster Sentence (>= ~3–4 lines tall) — protect the clicked unit + half line, still 0px scroll.
	const unitH = bandHeight(input.unit);
	const sentenceH = bandHeight(input.sentence);
	const narrowedUnitBand: VerticalBand = {
		top: input.unit.top,
		bottom: Math.min(
			input.sentence.bottom,
			input.unit.bottom + Math.round(input.lineHeight * 0.45),
		),
	};
	const activeBand =
		sentenceH > unitH + input.lineHeight * 1.5
			? narrowedUnitBand
			: input.sentence;

	if (activeBand !== input.sentence) {
		const unitFit = tryZeroScrollPlacement(
			activeBand,
			preferMinVisual,
			minComfortVisual,
			idealPile,
			safeTop,
			safeBottom,
			metrics,
		);
		if (unitFit) {
			return {
				inlineStartPx,
				...unitFit,
				scrollDeltaPx: 0,
			};
		}
	}

	// Tier 3: Last-resort minimal scroll, strictly clamped so the anchor never leaves `[safeTop, safeBottom]`.
	const anchorBand =
		bandHeight(activeBand) <= usableH - hardMinVisual - ANCHOR_GAP_PX
			? activeBand
			: input.segment;
	const targetVisual = Math.min(
		minComfortVisual,
		Math.max(
			hardMinVisual,
			usableH - bandHeight(anchorBand) - ANCHOR_GAP_PX,
		),
	);

	if (input.allowScroll !== false && usableH > 0) {
		const maxUp = Math.min(
			Math.max(0, anchorBand.top - safeTop),
			Math.max(0, input.maxScrollTop - input.scrollTop),
		);
		const needUp = Math.max(
			0,
			anchorBand.bottom + ANCHOR_GAP_PX + targetVisual - safeBottom,
		);
		const deltaUp = Math.min(needUp, maxUp);
		const spaceBelowAfter = Math.max(
			0,
			safeBottom - (anchorBand.bottom - deltaUp + ANCHOR_GAP_PX),
		);

		const maxDown = Math.min(
			Math.max(0, safeBottom - anchorBand.bottom),
			Math.max(0, input.scrollTop),
		);
		const needDown = Math.max(
			0,
			safeTop + targetVisual + ANCHOR_GAP_PX - anchorBand.top,
		);
		const deltaDown = Math.min(needDown, maxDown);
		const spaceAboveAfter = Math.max(
			0,
			anchorBand.top + deltaDown - ANCHOR_GAP_PX - safeTop,
		);

		const belowReaches = spaceBelowAfter >= targetVisual - 1;
		const aboveReaches = spaceAboveAfter >= targetVisual - 1;

		let chosenSide: DeckSide;
		let rawDelta: number;
		let achievedSpace: number;

		if (belowReaches && aboveReaches) {
			if (deltaUp <= deltaDown) {
				chosenSide = "below";
				rawDelta = deltaUp;
				achievedSpace = spaceBelowAfter;
			} else {
				chosenSide = "above";
				rawDelta = -deltaDown;
				achievedSpace = spaceAboveAfter;
			}
		} else if (belowReaches) {
			chosenSide = "below";
			rawDelta = deltaUp;
			achievedSpace = spaceBelowAfter;
		} else if (aboveReaches) {
			chosenSide = "above";
			rawDelta = -deltaDown;
			achievedSpace = spaceAboveAfter;
		} else if (spaceBelowAfter >= spaceAboveAfter) {
			chosenSide = "below";
			rawDelta = deltaUp;
			achievedSpace = spaceBelowAfter;
		} else {
			chosenSide = "above";
			rawDelta = -deltaDown;
			achievedSpace = spaceAboveAfter;
		}

		const scrollDeltaPx =
			Math.abs(rawDelta) <= SCROLL_DEADZONE_PX ? 0 : Math.round(rawDelta);
		const shiftedBand: VerticalBand = {
			top: anchorBand.top - scrollDeltaPx,
			bottom: anchorBand.bottom - scrollDeltaPx,
		};
		const effectiveSpace =
			scrollDeltaPx === 0
				? spacesAround(anchorBand, safeTop, safeBottom)[chosenSide]
				: achievedSpace;

		if (effectiveSpace >= hardMinVisual) {
			return {
				inlineStartPx,
				side: chosenSide,
				...placeOnSide(
					shiftedBand,
					chosenSide,
					effectiveSpace,
					idealPile,
					safeTop,
					safeBottom,
					metrics,
				),
				scrollDeltaPx,
			};
		}
	}

	// Tier 4: Micro-viewport floor — fit cleanly inside `[safeTop, safeBottom]`.
	const { below, above } = spacesAround(anchorBand, safeTop, safeBottom);
	const side: DeckSide = below >= above ? "below" : "above";
	const visualBudget = Math.max(
		Math.min(hardMinVisual, usableH),
		Math.max(below, above),
	);
	return {
		inlineStartPx,
		side,
		...placeOnSide(
			anchorBand,
			side,
			visualBudget,
			idealPile,
			safeTop,
			safeBottom,
			metrics,
		),
		scrollDeltaPx: 0,
	};
}
