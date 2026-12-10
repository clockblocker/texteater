import * as Panes from "compass";
import type { MenuItem, SubjectRenderer } from "./subject";

/**
 * The renderer's view of the battery's Pane algebra: Sheets, Ground/top
 * helpers, and trail labels (no ghost Cover previews).
 */

/** A Sheet a Deck can belong to: a Ground rung or a Cover, found by id. */
export type SheetView<S> = Panes.SheetRef<S>;

/** Every Sheet in a Pane, bottom first. */
export function sheetsOf<S>(pane: Panes.PaneNode<S>): readonly SheetView<S>[] {
	return Panes.sheetsOf(pane);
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
	return Panes.findSheet(node, sheetId);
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
