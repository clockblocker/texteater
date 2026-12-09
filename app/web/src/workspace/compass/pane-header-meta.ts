import * as Atom from "effect/reactivity/Atom";
import type { ThemePreset } from "lego";
import type { YoutubeBookPartLink } from "../../../shared/youtube";

/** Sibling chapter/part jump metadata published by the active Scroll view. */
export type PaneChapterMenu = {
	readonly currentScrollId: string;
	readonly parts: readonly YoutubeBookPartLink[];
	readonly onSelectPart: (part: YoutubeBookPartLink) => void;
};

/** Optional app-shell actions surfaced inside the Pane's unified App Menu. */
export type ShellNavActions = {
	readonly isDark: boolean;
	readonly resolvedPreset: ThemePreset;
	readonly toggleTheme: () => void;
	readonly setPreset: (preset: ThemePreset) => void;
};

/** Active chapter list for the Location Popover, or null outside multi-part Scrolls. */
export const paneChapterMenuAtom = Atom.make<PaneChapterMenu | null>(null);

/** App-shell theme action for the unified App Menu (`≡`). */
export const shellNavActionsAtom = Atom.make<ShellNavActions | null>(null);
