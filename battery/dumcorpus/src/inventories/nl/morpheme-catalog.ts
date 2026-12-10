import type { MorphemeCatalogEntry } from "../morpheme-catalog-types.js";
import { dutchMorphemeCatalogPart1 } from "./morpheme-catalog-part-1.js";
import { dutchMorphemeCatalogPart2 } from "./morpheme-catalog-part-2.js";
import { dutchMorphemeCatalogPart3 } from "./morpheme-catalog-part-3.js";

/**
 * Complete curated Dutch structural morpheme catalog covering 100% of
 * `dutchInseparablePrefixes`, `dutchSeparableParticles`, `dutchInterfixes`,
 * Dutch derivational suffixes, and Dutch citation endings (nl/ADR-0006, ADR 0051, ADR 0059).
 */
export const dutchMorphemeCatalog: readonly MorphemeCatalogEntry[] = [
	...dutchMorphemeCatalogPart1,
	...dutchMorphemeCatalogPart2,
	...dutchMorphemeCatalogPart3,
];
