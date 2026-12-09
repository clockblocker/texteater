import type * as Dumrel from "dumrel/types";

/**
 * Curated L1 learner gloss for one productive morpheme (`Prefix`, `Suffix`,
 * `Suffixoid`, or `Root`) synced to Convex so Affix/Root Hub-Spoke Lenses show
 * real explanatory context instead of hollow headings (ADR 0059).
 */
export type MorphemeCatalogEntry = {
	readonly language: "de";
	readonly canonicalForm: string;
	readonly kind: "Prefix" | "Suffix" | "Suffixoid";
	readonly separability?: "Inseparable" | "Separable" | "Dual" | "Nominal";
	readonly gloss: { readonly [K in Dumrel.TranslationLanguage]: string };
	readonly coreFunction: {
		readonly [K in Dumrel.TranslationLanguage]: string;
	};
	readonly examples: readonly string[];
};

/**
 * Curated German morpheme catalog covering inseparable verb prefixes,
 * nominal/adjectival prefixes, core separable & dual particles, and productive
 * derivational suffixes from `affixes.ts` and `verb-prefixes.ts` (ADR 0059).
 */
import { germanInseparableMorphemeCatalog } from "./morpheme-catalog-inseparable.js";
import { germanParticleMorphemeCatalog } from "./morpheme-catalog-particles.js";
import { germanSuffixMorphemeCatalog } from "./morpheme-catalog-suffixes.js";

export const germanMorphemeCatalog: readonly MorphemeCatalogEntry[] = [
	...germanInseparableMorphemeCatalog,
	...germanParticleMorphemeCatalog,
	...germanSuffixMorphemeCatalog,
];

/** Returns curated morpheme gloss entries for `language`, or empty when none exist yet. */
export function morphemeCatalogFor(
	language: string,
): readonly MorphemeCatalogEntry[] {
	return language === "de" ? germanMorphemeCatalog : [];
}
