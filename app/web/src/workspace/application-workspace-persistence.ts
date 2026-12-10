import { decodeWorkspace, encodeWorkspace, type WorkspaceState } from "compass";
import { migrateLegacyLocalStorageKey } from "@/lib/storage-migration";
import { isWorkspaceSubject, type WorkspaceSubject } from "./workspace-subject";

/**
 * Workspace Persistence (web ADR 0003, 0013): persists the single-pane Ground
 * line, Cover stack, Decks, and id counter. Delegates encoding, validation,
 * and legacy multi-pane Split collapse to `battery/compass` so unrecognized
 * shapes fall back safely and legacy learners never lose their Ground or Covers.
 */
const STORAGE_KEY = "textfresser.workspace.compass.v1";
const LEGACY_STORAGE_KEY = "tf-demo.workspace.compass.v1";

export type ApplicationWorkspaceStorage = {
	readonly getItem: (key: string) => string | null;
	readonly setItem: (key: string, value: string) => void;
	readonly removeItem?: (key: string) => void;
};

export function loadApplicationWorkspace(
	fallback: () => WorkspaceState<WorkspaceSubject>,
	menuItems: ReadonlySet<string>,
	storage: ApplicationWorkspaceStorage | null = browserStorage(),
): WorkspaceState<WorkspaceSubject> {
	if (!storage) return fallback();
	try {
		if (storage.removeItem) {
			migrateLegacyLocalStorageKey(
				LEGACY_STORAGE_KEY,
				STORAGE_KEY,
				storage as Pick<Storage, "getItem" | "setItem" | "removeItem">,
			);
		}
		const raw =
			storage.getItem(STORAGE_KEY) ?? storage.getItem(LEGACY_STORAGE_KEY);
		if (!raw) return fallback();
		const decoded = decodeWorkspace(JSON.parse(raw), {
			isSubject: isWorkspaceSubject,
			isMenuItem: (item) => menuItems.has(item),
		});
		return decoded ?? fallback();
	} catch {
		return fallback();
	}
}

export function saveApplicationWorkspace(
	state: WorkspaceState<WorkspaceSubject>,
	storage: ApplicationWorkspaceStorage | null = browserStorage(),
): void {
	if (!storage) return;
	try {
		storage.setItem(STORAGE_KEY, JSON.stringify(encodeWorkspace(state)));
	} catch {
		// Browser storage can be unavailable while the in-memory workspace remains valid.
	}
}

function browserStorage(): ApplicationWorkspaceStorage | null {
	try {
		return typeof window === "undefined" ? null : window.localStorage;
	} catch {
		return null;
	}
}
