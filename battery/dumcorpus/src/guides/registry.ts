import type * as Dumling from "dumling/types";
import { compileAuthoredGuides } from "./compile.js";
import { germanGuides } from "./de/index.js";
import { dutchGuides } from "./nl/index.js";
import type { CompiledAuthoredGuide } from "./types.js";

/**
 * All reviewed, build-time-compiled Authored Guides across every supported
 * language (ADR 0058). Node/build/sync-only — never import from a V8 Convex
 * isolate or client bundle.
 */
export const authoredGuides: readonly CompiledAuthoredGuide[] = [
	...compileAuthoredGuides(germanGuides),
	...compileAuthoredGuides(dutchGuides),
];

/** Returns all compiled Authored Guides for one target language. */
export function guidesForLanguage<L extends Dumling.Language>(
	language: L,
): readonly CompiledAuthoredGuide<L>[] {
	return authoredGuides.filter(
		(guide): guide is CompiledAuthoredGuide<L> =>
			guide.language === language,
	);
}
