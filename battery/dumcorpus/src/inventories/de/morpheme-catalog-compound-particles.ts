import type { MorphemeCatalogEntry } from "../morpheme-catalog-types.js";
import { compoundParticleSpecsPart1 } from "./morpheme-catalog-compound-particles-1.js";
import { compoundParticleSpecsPart2 } from "./morpheme-catalog-compound-particles-2.js";
import { compoundParticleSpecsPart3 } from "./morpheme-catalog-compound-particles-3.js";
import { buildCompoundParticles } from "./morpheme-catalog-compound-spec.js";

/**
 * Compound, directional, and idiomatic German separable particles completing
 * 100% coverage of `germanSeparableParticles` (`verb-prefixes.ts`) with
 * clickable component `parts` links (ADR 0051, ADR 0059).
 */
export const germanCompoundParticleMorphemeCatalog: readonly MorphemeCatalogEntry[] =
	buildCompoundParticles([
		...compoundParticleSpecsPart1,
		...compoundParticleSpecsPart2,
		...compoundParticleSpecsPart3,
	]);
