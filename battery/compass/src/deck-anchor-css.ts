import {
	BAR_REM,
	DECK_TOP_REM,
	HEADER_REM,
	PILE_HEIGHT_REM,
	type WritingDirection,
} from "./deck-metrics";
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

/** Side of the clicked anchor band where the Deck rests. */
export type DeckSide = "below" | "above";

/** Hard floor for the front Card on cramped/short viewports (48px Heading + 80px body). */
export const HARD_MIN_FRONT_CARD_REM = 8;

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
	/**
	 * Expected Card count (`>= count`) the Deck's Card height was solved for.
	 * Locking Card height to `reservedCount` prevents late `ReconcileDeck`
	 * tail additions from shrinking the open front Card.
	 */
	readonly reservedCount?: number;
	/**
	 * Which side of the clicked anchor the Deck rests on (`"below"` | `"above"`).
	 * On `"above"`, unused reserved slots sit above the visible Cards so the
	 * open front Card stays anchored in place as tails grow upward.
	 */
	readonly side?: DeckSide;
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
