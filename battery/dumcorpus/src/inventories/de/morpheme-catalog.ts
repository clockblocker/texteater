import {
	type MorphemeCatalogEntry,
	type MorphemeCatalogKind,
	type MorphemeCatalogPartRef,
	type MorphemeCatalogSense,
	type MorphemeCatalogTier,
	type MorphemeLocalizedText,
	type MorphemeSeparability,
	morphemeKeyFor,
	normalizeMorphemeForm,
} from "../morpheme-catalog-types.js";
import { dutchMorphemeCatalog } from "../nl/morpheme-catalog.js";
import { germanCompoundParticleMorphemeCatalog } from "./morpheme-catalog-compound-particles.js";
import { germanEndingMorphemeCatalog } from "./morpheme-catalog-endings.js";
import { germanInseparableMorphemeCatalog } from "./morpheme-catalog-inseparable.js";
import { germanInterfixMorphemeCatalog } from "./morpheme-catalog-interfixes.js";
import { germanParticleMorphemeCatalog } from "./morpheme-catalog-particles.js";
import { germanSuffixMorphemeCatalog } from "./morpheme-catalog-suffixes.js";

export type {
	MorphemeCatalogEntry,
	MorphemeCatalogKind,
	MorphemeCatalogPartRef,
	MorphemeCatalogSense,
	MorphemeCatalogTier,
	MorphemeLocalizedText,
	MorphemeSeparability,
};
export { dutchMorphemeCatalog, morphemeKeyFor, normalizeMorphemeForm };

/**
 * Complete curated German structural morpheme catalog covering 100% of
 * `germanPrefixes`, `germanHyphenPrefixes`, `germanSeparableParticles`
 * (plus dual `voll-`), `germanSuffixes`, `germanInterfixes`, and German
 * citation endings (`-en`, `-e`, `∅`) (ADR 0051, ADR 0059).
 */
export const germanMorphemeCatalog: readonly MorphemeCatalogEntry[] = [
	...germanInseparableMorphemeCatalog,
	...germanParticleMorphemeCatalog,
	...germanCompoundParticleMorphemeCatalog,
	...germanSuffixMorphemeCatalog,
	...germanInterfixMorphemeCatalog,
	...germanEndingMorphemeCatalog,
];

const catalogsByLanguage: Readonly<
	Record<string, readonly MorphemeCatalogEntry[]>
> = {
	de: germanMorphemeCatalog,
	nl: dutchMorphemeCatalog,
};

/** Languages that ship a curated structural morpheme catalog synced to Convex. */
export const morphemeCatalogLanguages: readonly string[] =
	Object.keys(catalogsByLanguage);

/** All curated structural morpheme entries across every supported language. */
export const allMorphemeCatalogEntries: readonly MorphemeCatalogEntry[] =
	Object.values(catalogsByLanguage).flat();

/** Returns curated morpheme gloss entries for `language`, or empty when none exist yet. */
export function morphemeCatalogFor(
	language: string,
): readonly MorphemeCatalogEntry[] {
	return catalogsByLanguage[language] ?? [];
}
