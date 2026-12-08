import {
	groundOf,
	isRooted,
	type LayoutNode,
	type PaneNode,
	paneAnchor,
} from "compass";
import {
	ResizableSplit,
	ResizableSplitHandle,
	ResizableSplitRegion,
} from "lego";
import type { ReactNode } from "react";
import { sheetColumn } from "@/presentation/skin";
import { GROUND_COLUMN_STYLE, GroundList, PaneBar } from "./pane-chrome";
import type { SheetActions } from "./presentation-view";
import { groundSheetOf, PREVIEW_PANE, rungLabel } from "./sheets";
import type { MenuItem, MenuItemView, SubjectRenderer } from "./subject";
import type { useDrag } from "./use-drag";
import type { useGroundFold } from "./use-ground-fold";
import type { useKeyboardLift } from "./use-keyboard-lift";
import type { WorkspaceCommands } from "./use-workspace-commands";

/**
 * The Compass's Panes, beneath the layer of Notes: the layout's splits,
 * and each Pane's bar and the list its Ground shows while it is the Menu
 * or a Menu Item. These are render functions, not components, so the
 * Compass's element tree is the one it draws inline.
 */

/** What the Panes read from the Compass that draws them. */
export type PaneScope<S> = {
	renderer: SubjectRenderer<S>;
	menu: readonly MenuItem[];
	renderMenuItem: (item: string, view: MenuItemView<S>) => ReactNode;
	rem: number;
	fold: ReturnType<typeof useGroundFold>;
	drags: ReturnType<typeof useDrag<S>>;
	commands: WorkspaceCommands<S>;
	keyboard: ReturnType<typeof useKeyboardLift<S>>;
	inert: SheetActions<S>;
	actionsOf: (
		paneId: string,
		sheetId: string,
		presentationId: string,
	) => SheetActions<S>;
	handleIn: (selector: string) => HTMLElement | null;
};

function renderGroundRung<S>(
	pane: PaneNode<S>,
	scope: PaneScope<S>,
	covered: boolean,
): ReactNode {
	const ground = groundOf(pane);
	if (ground.kind !== "Menu" && ground.kind !== "MenuItem") return null;
	return (
		<div
			data-ground-id={ground.id}
			inert={covered || undefined}
			aria-hidden={covered || undefined}
			className="h-full"
		>
			{ground.kind === "Menu" ? (
				<GroundList
					title="Menu"
					items={scope.menu}
					onPick={(item) =>
						scope.commands.openMenuItem(pane.id, item)
					}
				/>
			) : (
				scope.renderMenuItem(ground.item, {
					paneId: pane.id,
					select: (subject) =>
						scope.commands.select(pane.id, subject),
				})
			)}
		</div>
	);
}

function paneColumnWidth<S>(
	pane: PaneNode<S>,
	renderer: SubjectRenderer<S>,
): string {
	const ground = groundOf(pane);
	if (!isRooted(pane) && ground.kind === "Sheet") {
		return sheetColumn(
			renderer.columnRem(ground.presentation.subject),
			true,
		).body;
	}
	return GROUND_COLUMN_STYLE.maxWidth;
}

function paneBackControl<S>(
	pane: PaneNode<S>,
	covered: boolean,
	scope: PaneScope<S>,
) {
	if (!isRooted(pane)) return null;
	const below = pane.line.at(-2);
	return {
		label: below
			? `Back to ${rungLabel(below, scope.renderer, scope.menu)}`
			: "At the Menu",
		enabled: below !== undefined && !covered,
		onPress: () => scope.commands.back(pane.id),
	};
}

function renderPane<S>(pane: PaneNode<S>, scope: PaneScope<S>): ReactNode {
	const {
		renderer,
		menu,
		rem,
		fold,
		drags,
		commands,
		keyboard,
		inert,
		actionsOf,
		handleIn,
	} = scope;
	const { label } = renderer;
	const preview = pane.id === PREVIEW_PANE;
	const rooted = isRooted(pane);
	const ground = groundOf(pane);
	const groundSheet = groundSheetOf(pane);
	const covered = pane.covers.length > 0;
	/* the bar is a handle only while its Ground is a Sheet and uncovered */
	const lifts = ground.kind === "Sheet" && !covered;
	const barSelector = `[data-deck-pane="${pane.id}"] [data-pane-bar]`;
	const menuItemRung = pane.line[1];
	const activeMenuItem =
		rooted && menuItemRung?.kind === "MenuItem" ? menuItemRung.item : null;
	return (
		<section
			key={pane.id}
			data-deck-pane={pane.id}
			data-pane-kind={rooted ? "rooted" : "floating"}
			aria-label={
				rooted ? `Rooted pane ${pane.id}` : `Floating pane ${pane.id}`
			}
			data-preview={preview || undefined}
			/* the anchor its Notes are placed against */
			style={{ anchorName: paneAnchor(pane.id) }}
			className={`relative h-full min-h-0 overflow-clip bg-paper ${preview ? "pointer-events-none" : ""}`}
		>
			<PaneBar
				rem={rem}
				barRem={fold.barRemOf(pane)}
				covered={covered}
				preview={preview}
				handle={lifts ? (rooted ? "press" : "drag") : "none"}
				holding={drags.barHolding === pane.id}
				scrolled={rooted ? fold.isScrolled(pane) : false}
				menu={rooted ? menu : undefined}
				activeMenuItem={activeMenuItem}
				onJumpToRung={
					rooted
						? (rungIndex) => commands.jumpToRung(pane.id, rungIndex)
						: undefined
				}
				onSelectMenuItem={
					rooted
						? (item) => commands.goToMenuItem(pane.id, item)
						: undefined
				}
				columnWidth={paneColumnWidth(pane, renderer)}
				back={paneBackControl(pane, covered, scope)}
				clear={
					rooted
						? null
						: {
								label: "Close pane",
								enabled: true,
								onPress: () => commands.back(pane.id),
							}
				}
				keys={
					lifts && groundSheet.presentation
						? [
								{
									text: "Lift",
									label: `Lift ${label(groundSheet.presentation.subject)}`,
									enabled: true,
									onPress: () => {
										const bar = handleIn(barSelector);
										if (!bar) return;
										if (rooted)
											keyboard.liftGround(
												groundSheet,
												bar,
											);
										else
											keyboard.liftSheet(
												groundSheet,
												bar,
											);
									},
								},
							]
						: []
				}
				title={
					!rooted && ground.kind === "Sheet"
						? renderer.render(
								ground.presentation.subject,
								{
									form: "sheet",
									place: "open",
									ground: true,
									covered,
									lit: null,
									...(preview
										? inert
										: actionsOf(
												pane.id,
												ground.id,
												ground.presentation.id,
											)),
								},
								"heading",
							)
						: null
				}
				trail={pane.line.map((rung) =>
					rung.kind === "Sheet" && renderer.crumb
						? renderer.crumb(rung.presentation.subject)
						: rungLabel(rung, renderer, menu),
				)}
				onPointerDown={(event) => drags.paneBarDown(event, pane)}
				onPointerMove={drags.paneBarMove}
				onStop={drags.stopBarHold}
			/>
			{/* the Menu and a Menu Item are the Ground's first rungs:
			    lists, in the Pane */}
			{renderGroundRung(pane, scope, covered)}
		</section>
	);
}

export function renderLayout<S>(
	node: LayoutNode<S>,
	scope: PaneScope<S>,
): ReactNode {
	if (node.kind === "Pane") return renderPane(node, scope);
	const [a, b] = node.children;
	return (
		/* keyed by its shape too: a preview that swaps sides is a new
		   split, and opens at its size rather than inheriting one */
		<ResizableSplit
			key={`${node.id}:${a.id}:${b.id}`}
			orientation={node.direction}
		>
			<ResizableSplitRegion
				id={a.id}
				minSize={240}
				defaultSize={
					node.fresh?.paneId === a.id ? node.fresh.size : undefined
				}
			>
				{renderLayout(a, scope)}
			</ResizableSplitRegion>
			<ResizableSplitHandle aria-label="Resize panes" />
			<ResizableSplitRegion
				id={b.id}
				minSize={240}
				defaultSize={
					node.fresh?.paneId === b.id ? node.fresh.size : undefined
				}
			>
				{renderLayout(b, scope)}
			</ResizableSplitRegion>
		</ResizableSplit>
	);
}
