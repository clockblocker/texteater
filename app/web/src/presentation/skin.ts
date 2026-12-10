import { CARD_WIDTH_REM } from "compass";
import { formLayout, type PresentationForm } from "./form";

/**
 * A Presentation's paper skin: the one place its box is drawn. The app's
 * renderer, the Notes gallery and Deck interactions all put this on the
 * element they move, so a change here changes all three.
 */

/**
 * The paper: its fill, its border slot (transparent at rest so armed state
 * borders never shift layout), and `overflow-clip` so every edge of the Note
 * is its own without establishing a redundant scroll container. Cards keep
 * layout containment (`contain: layout`) to isolate Deck slot changes while
 * Grounds and Covers avoid `contain: paint` so large anchored scrollers never
 * drop compositor tiles under GPU memory pressure.
 */
const PAPER = "flex flex-col overflow-clip border bg-clip-padding";
const CARD_CONTAIN = "[contain:layout]";
/** Tokenized Card corners (`16px`, `--radius-xl: 1rem`); a rising Cover rounds only its top corners. */
const CARD_CORNERS = "rounded-xl";
const COVER_CORNERS = "rounded-t-2xl rounded-b-none";
/**
 * A Card is all handle, so none of it selects; a Sheet's text does, and
 * its Heading is the handle.
 */
const CARD = "select-none";
/** A Card a hand can pick up says so, and keeps a touch from scrolling the page under it. */
const CARD_HANDLE = "cursor-grab touch-none active:cursor-grabbing";

function tailTier(depth: number): 1 | 2 | 3 {
	if (depth >= 3) return 3;
	if (depth === 2) return 2;
	return 1;
}

function tailSurfaceClass(depth: number): string {
	const tier = tailTier(depth);
	const base =
		tier === 3
			? "border-[var(--border-card-tail-far)] bg-paper-tail-far [--note-bg:var(--paper-tail-far)] shadow-card-tail-far"
			: tier === 2
				? "border-[var(--border-card-tail-mid)] bg-paper-tail-mid [--note-bg:var(--paper-tail-mid)] shadow-card-tail-mid"
				: "border-[var(--border-card-tail)] bg-paper-tail [--note-bg:var(--paper-tail)] shadow-card-tail";
	return `${CARD_CORNERS} ${base} [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--border-card-rest)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[color-mix(in_oklab,var(--note-bg)_55%,var(--paper-elevated))]`;
}

/**
 * The classes of a Presentation's box in `form`. `liftable` is off where
 * nothing picks a Card up, as in a gallery. `depth` (`1..3+`) steps stacked
 * Card Tails gently down into shaded stationery planes behind the open Card.
 */
export function boxClass(
	form: PresentationForm,
	liftable = true,
	depth = 1,
): string {
	const { sheet } = formLayout(form);
	const surface =
		form === "card"
			? `${CARD_CORNERS} border-[var(--border-card-rest)] bg-paper-elevated [--note-bg:var(--paper-elevated)] shadow-card-rest`
			: form === "tail-above" || form === "tail-below"
				? tailSurfaceClass(depth)
				: form === "ground"
					? "border-transparent bg-paper shadow-none"
					: `${COVER_CORNERS} border-[var(--border-cover)] bg-paper shadow-cover`;
	return [
		PAPER,
		surface,
		sheet ? "" : CARD_CONTAIN,
		sheet ? "" : CARD,
		sheet || !liftable ? "" : CARD_HANDLE,
	]
		.filter(Boolean)
		.join(" ");
}

/**
 * The border colour a box rests at, as CSS, for an engine that animates
 * the border to a fate's colour and back: one real 1px border carries both
 * the subtle resting rim and armed states (`--link` / `--destructive`), so
 * the box never stacks a second outer shadow ring around a transparent border.
 */
export function restingBorder(form: PresentationForm, depth = 1): string {
	if (form === "ground") return "transparent";
	if (form === "card") return "var(--border-card-rest)";
	if (form === "tail-above" || form === "tail-below") {
		const tier = tailTier(depth);
		if (tier === 3) return "var(--border-card-tail-far)";
		if (tier === 2) return "var(--border-card-tail-mid)";
		return "var(--border-card-tail)";
	}
	return "var(--border-cover)";
}

/**
 * The shadow a Presentation casts for a lift of 0, at rest, to 1, in the
 * hand: active Cards rest on `--shadow-card-rest` and rise to
 * `--shadow-card-lift`, inactive deck tails recede by depth to
 * `--shadow-card-tail*`, Covers cast `--shadow-cover`, and Grounds cast none.
 * Resolved purely through CSS custom properties so Light & Dark stay synced.
 */
export function paperShadow(
	form: PresentationForm,
	lift = 0,
	depth = 1,
): string {
	if (form === "ground") return "none";
	if (form === "cover" || form === "sheet") return "var(--shadow-cover)";
	if (form === "tail-above" || form === "tail-below") {
		if (lift > 0.5) return "var(--shadow-card-lift)";
		const tier = tailTier(depth);
		if (tier === 3) return "var(--shadow-card-tail-far)";
		if (tier === 2) return "var(--shadow-card-tail-mid)";
		return "var(--shadow-card-tail)";
	}
	return lift > 0.5 ? "var(--shadow-card-lift)" : "var(--shadow-card-rest)";
}

/** The Notes page's gutter; a Sheet's ← and × hang inside it. */
export const COVER_GUTTER_REM = 2.5;

/**
 * A Note's column in one form. As a Sheet its gutters hold ← and ×, and
 * whichever draws them, a Cover's Heading or a Floating Pane's bar, sets
 * its title on `body`, the Blocks' column. The gutters widen as a Card
 * becomes a Sheet and the column widens with them, so the text keeps its
 * measure and its place. `columnRem` is the Subject's Sheet column; a
 * Card's is `CARD_WIDTH_REM`.
 *
 * A Sheet's Blocks never lay out wider than the Notes page's column
 * (`--container-note`), however much room `columnRem` asks the Pane for,
 * so `body` stops there too. Without that cap a Note's title started
 * 2.5rem before its Blocks in any Pane wider than the Notes page's column.
 */
export function sheetColumn(columnRem: number, sheet: boolean) {
	const column = sheet ? columnRem : CARD_WIDTH_REM;
	const gutterRem = sheet ? COVER_GUTTER_REM : 1;
	const width = `${(column + 2 * (gutterRem - 1)).toString()}rem`;
	return {
		/** The Blocks' column, gutters included: a CSS width. */
		body: sheet ? `min(${width}, var(--container-note))` : width,
		/** The padding either side of the Blocks, inside `body`, in rem. */
		gutterRem,
		/** The Card's title row is centred at this width. */
		column: `${column.toString()}rem`,
	};
}
