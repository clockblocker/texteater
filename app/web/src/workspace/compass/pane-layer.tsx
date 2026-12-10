import { groundOf, type PaneNode, paneAnchor } from "compass";
import type { ReactNode } from "react";
import { GroundList, PaneBar } from "./pane-chrome";
import { groundSheetOf, rungLabel } from "./sheets";
import type { MenuItem, MenuItemView, SubjectRenderer } from "./subject";
import type { useDrag } from "./use-drag";
import type { useGroundFold } from "./use-ground-fold";
import type { useKeyboardLift } from "./use-keyboard-lift";
import type { WorkspaceCommands } from "./use-workspace-commands";

/**
 * The Compass's Rooted Pane, beneath the layer of Notes: the Pane bar and the
 * list its Ground shows while it is the Menu or a Menu Item. Render functions,
 * not components, so the Compass's element tree is the one it draws inline.
 */

/** What the Pane reads from the Compass that draws it. */
export type PaneScope<S> = {
	renderer: SubjectRenderer<S>;
	menu: readonly MenuItem[];
	renderMenuItem: (item: string, view: MenuItemView<S>) => ReactNode;
	rem: number;
	fold: ReturnType<typeof useGroundFold>;
	drags: ReturnType<typeof useDrag<S>>;
	commands: WorkspaceCommands<S>;
	keyboard: ReturnType<typeof useKeyboardLift<S>>;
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

function paneBackControl<S>(
	pane: PaneNode<S>,
	covered: boolean,
	scope: PaneScope<S>,
) {
	const below = pane.line.at(-2);
	return {
		label: below
			? `Back to ${rungLabel(below, scope.renderer, scope.menu)}`
			: "At the Menu",
		enabled: below !== undefined && !covered,
		onPress: () => scope.commands.back(pane.id),
	};
}

export function renderPane<S>(
	pane: PaneNode<S>,
	scope: PaneScope<S>,
): ReactNode {
	const { renderer, menu, rem, fold, drags, commands, keyboard, handleIn } =
		scope;
	const { label } = renderer;
	const ground = groundOf(pane);
	const groundSheet = groundSheetOf(pane);
	const covered = pane.covers.length > 0;
	/* the bar is a handle only while its Ground is a Sheet and uncovered */
	const lifts = ground.kind === "Sheet" && !covered;
	const barSelector = `[data-deck-pane="${pane.id}"] [data-pane-bar]`;
	const menuItemRung = pane.line[1];
	const activeMenuItem =
		menuItemRung?.kind === "MenuItem" ? menuItemRung.item : null;
	const isReading =
		ground.kind === "Sheet" &&
		Boolean(renderer.isReading?.(ground.presentation.subject));
	return (
		<section
			key={pane.id}
			data-deck-pane={pane.id}
			data-pane-kind="rooted"
			aria-label={`Rooted pane ${pane.id}`}
			/* the anchor its Notes are placed against */
			style={{ anchorName: paneAnchor(pane.id) }}
			className="relative col-start-1 row-start-1 h-full min-h-0 min-w-0 overflow-clip bg-paper"
		>
			<PaneBar
				rem={rem}
				covered={covered}
				handle={lifts ? "press" : "none"}
				holding={drags.barHolding === pane.id}
				scrolled={fold.isScrolled(pane)}
				isReading={isReading}
				menu={menu}
				activeMenuItem={activeMenuItem}
				onJumpToRung={(rungIndex) =>
					commands.jumpToRung(pane.id, rungIndex)
				}
				onSelectMenuItem={(item) =>
					commands.goToMenuItem(pane.id, item)
				}
				back={paneBackControl(pane, covered, scope)}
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
										keyboard.liftGround(groundSheet, bar);
									},
								},
							]
						: []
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
