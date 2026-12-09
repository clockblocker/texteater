/**
 * `dumcorpus/grammar-concepts`: lightweight pure Grammar Reference Graph
 * helpers (`resolveGrammarConcepts`, `extractEncounterFacets`,
 * `projectSurfaceAnchorStrip`, `isGuideExplainLinkable`) with zero Zod, zero
 * inventories, and zero guide catalog prose (ADR 0060). Safe for V8 Convex
 * isolates without bloating `dumcorpus/runtime`.
 */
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
