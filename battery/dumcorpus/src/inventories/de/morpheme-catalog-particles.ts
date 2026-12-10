import type { MorphemeCatalogEntry } from "../morpheme-catalog-types.js";
import { germanDualParticlesPart1 } from "./morpheme-catalog-particles-dual-1.js";
import { germanDualParticlesPart2 } from "./morpheme-catalog-particles-dual-2.js";
import { germanSeparableParticlesPart1 } from "./morpheme-catalog-particles-sep-1.js";
import { germanSeparableParticlesPart2 } from "./morpheme-catalog-particles-sep-2.js";

/**
 * Core German separable and dual verb particles (`catalogTier: "core"`).
 * Every dual prefix carries multi-sense separable vs inseparable glosses and
 * `seeGuideId: "de/separable-verbs"` (ADR 0051, ADR 0059).
 */
export const germanParticleMorphemeCatalog: readonly MorphemeCatalogEntry[] = [
	...germanSeparableParticlesPart1,
	...germanSeparableParticlesPart2,
	...germanDualParticlesPart1,
	...germanDualParticlesPart2,
];
