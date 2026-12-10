import { groundOf, type Rung, type WorkspaceState } from "compass";
import type { ReactNode } from "react";
import { GroundList, PaneBar } from "./pane-chrome";
import type { MenuItem, MenuItemView, SubjectRenderer } from "./subject";
import type { GroundFold } from "./use-ground-fold";
import type { WorkspaceCommands } from "./use-workspace-commands";

/**
 * The workspace's grounded backdrop beneath the layer of Notes: the top bar
 * and the list the Ground shows while it is the Menu or a Menu Item. Render
 * functions, not components, so the Compass's element tree stays flat.
 */

export type PaneScope<S> = {
	readonly renderer: SubjectRenderer<S>;
	readonly menu: readonly MenuItem[];
	readonly renderMenuItem: (item: string, view: MenuItemView<S>) => ReactNode;
	readonly fold: GroundFold;
	readonly commands: WorkspaceCommands<S>;
};

function rungLabel<S>(
	rung: Rung<S>,
	renderer: SubjectRenderer<S>,
	menu: readonly MenuItem[],
): string {
	switch (rung.kind) {
		case "Menu":
			return "Menu";
		case "MenuItem":
			return (
				menu.find((item) => item.key === rung.item)?.label ?? rung.item
			);
		case "Sheet":
			return renderer.label(rung.presentation.subject);
	}
}

function renderGroundRung<S>(
	state: WorkspaceState<S>,
	scope: PaneScope<S>,
	covered: boolean,
): ReactNode {
	const ground = groundOf(state);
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
					onPick={scope.commands.openMenuItem}
				/>
			) : (
				scope.renderMenuItem(ground.item, {
					select: scope.commands.select,
				})
			)}
		</div>
	);
}

function paneBackControl<S>(
	state: WorkspaceState<S>,
	covered: boolean,
	scope: PaneScope<S>,
) {
	const below = state.line.at(-2);
	return {
		label: below
			? `Back to ${rungLabel(below, scope.renderer, scope.menu)}`
			: "At the Menu",
		enabled: below !== undefined && !covered,
		onPress: scope.commands.back,
	};
}

export function renderPane<S>(
	state: WorkspaceState<S>,
	scope: PaneScope<S>,
): ReactNode {
	const { renderer, menu, fold, commands } = scope;
	const ground = groundOf(state);
	const covered = state.covers.length > 0;
	const menuItemRung = state.line[1];
	const activeMenuItem =
		menuItemRung?.kind === "MenuItem" ? menuItemRung.item : null;
	const isReading =
		ground.kind === "Sheet" &&
		Boolean(renderer.isReading?.(ground.presentation.subject));
	return (
		<section
			data-deck-pane=""
			data-pane-kind="rooted"
			aria-label="Workspace"
			className="relative col-start-1 row-start-1 h-full min-h-0 min-w-0 overflow-clip bg-paper"
		>
			<PaneBar
				covered={covered}
				scrolled={fold.isScrolled(state)}
				isReading={isReading}
				menu={menu}
				activeMenuItem={activeMenuItem}
				onJumpToRung={commands.jumpToRung}
				onSelectMenuItem={commands.goToMenuItem}
				back={paneBackControl(state, covered, scope)}
				trail={state.line.map((rung) =>
					rung.kind === "Sheet" && renderer.crumb
						? renderer.crumb(rung.presentation.subject)
						: rungLabel(rung, renderer, menu),
				)}
			/>
			{renderGroundRung(state, scope, covered)}
		</section>
	);
}
