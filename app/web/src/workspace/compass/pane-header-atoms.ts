import * as Atom from "effect/reactivity/Atom";
import type { YoutubeBookPartLink } from "../../../shared/youtube";

/** Sibling chapter/part jump metadata published by the active Scroll view. */
export type PaneChapterMenu = {
	readonly currentScrollId: string;
	readonly parts: readonly YoutubeBookPartLink[];
	readonly onSelectPart: (part: YoutubeBookPartLink) => void;
};

/** Active chapter list for the Location Popover, or null outside multi-part Scrolls. */
export const paneChapterMenuAtom = Atom.make<PaneChapterMenu | null>(null);
