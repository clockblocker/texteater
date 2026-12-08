import * as Atom from "effect/reactivity/Atom";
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
	readonly toggleTheme: () => void;
	/** Set only in development builds so Playground needs no dedicated sidebar/header in the Workspace. */
	readonly openPlayground?: () => void;
};

/** Active chapter list for the Location Popover, or null outside multi-part Scrolls. */
export const paneChapterMenuAtom = Atom.make<PaneChapterMenu | null>(null);

/** App-shell theme & dev actions for the unified App Menu (`≡`). */
export const shellNavActionsAtom = Atom.make<ShellNavActions | null>(null);
