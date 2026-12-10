import type { MorphemeCatalogEntry } from "../morpheme-catalog-types.js";
import { germanModifierSuffixMorphemeCatalog } from "./morpheme-catalog-suffixes-modifiers.js";
import { germanNominalSuffixMorphemeCatalog } from "./morpheme-catalog-suffixes-nominal.js";

/**
 * Curated German derivational suffixes covering 100% of `germanSuffixes`
 * (`affixes.ts`), with multi-sense entries for polysemous suffixes (`-er`, `-ig`)
 * and explicit `allomorphs` (`-keit`/`-igkeit` -> `-heit`) (ADR 0051, ADR 0059).
 */
export const germanSuffixMorphemeCatalog: readonly MorphemeCatalogEntry[] = [
	...germanNominalSuffixMorphemeCatalog,
	...germanModifierSuffixMorphemeCatalog,
];
