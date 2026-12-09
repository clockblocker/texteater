/**
 * `dumcorpus/runtime`: lightweight pure runtime helpers that read no files,
 * load no Zod, and load none of the authored closed-class inventories or
 * Syncretism tables (ADR 0025). Intended for short-lived isolates (e.g.
 * Convex queries/mutations) that read authored catalog data from storage via
 * a port while keeping pure morphological rules in-process.
 */

export { germanAdpositionEntry } from "./de/adposition-cases.js";
export {
	type AnchorStripSibling,
	type EncounterFacetEmission,
	extractEncounterFacets,
	type GrammarConceptChip,
	type GrammarConceptFusionLike,
	type GrammarConceptInput,
	type GrammarConceptReason,
	type GrammarConceptValencyComplementLike,
	isGuideExplainLinkable,
	MAX_ENCOUNTER_FACETS_PER_ENCOUNTER,
	projectSurfaceAnchorStrip,
	resolveGrammarConcepts,
	type SurfaceAnchorStrip,
	type SurfaceAnchorStripInput,
} from "./grammar-concepts/index.js";
export { checkIfGrundform } from "./grundform/check-if-grundform.js";
export {
	dutchMorphemePolicy,
	germanMorphemePolicy,
} from "./morpheme-policies.js";
export { dutchCorePrepositions } from "./nl/core-prepositions.js";
export { reflexiveMarker } from "./reflexive-marker.js";
