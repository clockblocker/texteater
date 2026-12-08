import * as Panes from "compass";
import type { Destination } from "./gesture";
import type { MenuItem, SubjectRenderer } from "./subject";

/**
 * The renderer's view of the battery's Pane algebra: Sheets with their
 * ghosts marked, and the layout as it would be if the Held Card were let
 * go where it is now.
 */

/** A Sheet a Deck can belong to: a Ground rung or a Cover, found by id. */
export type SheetView<S> = Panes.SheetRef<S> & {
	/** A ghost: what a drop would make, not something the reader can touch. */
	readonly preview: boolean;
};

/** The Sheet id every ghost Cover wears; never a real Sheet's. */
const PREVIEW_SHEET = "preview";

/** Every Sheet in a Pane, bottom first, with its ghosts marked. */
export function sheetsOf<S>(pane: Panes.PaneNode<S>): readonly SheetView<S>[] {
	return Panes.sheetsOf(pane).map((sheet) => ({
		...sheet,
		preview: sheet.sheetId === PREVIEW_SHEET,
	}));
}

/** A Pane's Ground as a Sheet: the battery's `sheetsOf` always yields it first. */
export function groundSheetOf<S>(pane: Panes.PaneNode<S>): SheetView<S> {
	const ground = sheetsOf(pane)[0];
	if (!ground) throw new Error(`Pane ${pane.id} has no Ground`);
	return ground;
}

/** A Pane's top Sheet: its last Cover, or its Ground when it has none. */
export function topSheetOf<S>(pane: Panes.PaneNode<S>): SheetView<S> {
	const top = sheetsOf(pane).at(-1);
	if (!top) throw new Error(`Pane ${pane.id} has no Ground`);
	return top;
}

export function findSheet<S>(
	node: Panes.LayoutNode<S>,
	sheetId: string,
): SheetView<S> | null {
	const sheet = Panes.findSheet(node, sheetId);
	return sheet ? { ...sheet, preview: sheetId === PREVIEW_SHEET } : null;
}

/**
 * What is laid out while a Card is in hand: the real layout with the Cover
 * a drop here would push already in it, marked as a ghost, so the Pane's
 * Deck is hidden under it the way it would be. The drop only makes it real.
 */
export function previewLayout<S>(
	layout: Panes.LayoutNode<S>,
	held: Panes.Presentation<S> | null,
	destination: Destination | null,
): Panes.LayoutNode<S> {
	if (!held || destination?.kind !== "sheet") return layout;
	return Panes.updatePane(layout, destination.paneId, (pane) => ({
		...pane,
		covers: [
			...pane.covers,
			{ id: PREVIEW_SHEET, presentation: held, deck: null },
		],
	}));
}

/** The single shown Rooted Pane. */
export function shownPanes<S>(
	layout: Panes.LayoutNode<S>,
	activePaneId: string,
): readonly Panes.PaneNode<S>[] {
	const panes = Panes.panesOf(layout);
	const active =
		panes.find((pane) => pane.id === activePaneId) ?? panes[0] ?? null;
	return active ? [active] : [];
}

/** What a rung is called in the trail. */
export function rungLabel<S>(
	rung: Panes.Rung<S>,
	renderer: SubjectRenderer<S>,
	menu: readonly MenuItem[],
): string {
	if (rung.kind === "Sheet") return renderer.label(rung.presentation.subject);
	if (rung.kind === "Menu") return "Menu";
	return menu.find((item) => item.key === rung.item)?.label ?? rung.item;
}
