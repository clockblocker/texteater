import {
	createWorkspace,
	type WorkspaceState,
	workspaceReducer,
} from "compass";
import type { MenuItem } from "./compass/subject";
import type { WorkspaceSubject } from "./workspace-subject";

/**
 * The Menu's items: the Library, Lenses, and Settings (web ADR 0008),
 * and where the workspace starts.
 */
export const LIBRARY = "library";
export const LENSES = "lenses";
export const SETTINGS = "settings";

export const MENU: readonly MenuItem[] = [
	{ key: LIBRARY, label: "Library" },
	{ key: LENSES, label: "Lenses" },
	{ key: SETTINGS, label: "Settings" },
];
export const MENU_ITEMS: ReadonlySet<string> = new Set(
	MENU.map(({ key }) => key),
);

/** Where the workspace starts: single-pane Ground at the Library. */
export function initialWorkspace(): WorkspaceState<WorkspaceSubject> {
	return workspaceReducer(createWorkspace<WorkspaceSubject>(), {
		type: "StepUp",
		to: { kind: "MenuItem", item: LIBRARY },
	});
}
