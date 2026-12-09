/**
 * `dumcorpus/grammar-concepts`: lightweight pure Grammar Reference Graph
 * helpers (`resolveGrammarConcepts`, `extractEncounterFacets`,
 * `projectSurfaceAnchorStrip`, `isGuideExplainLinkable`) with zero Zod, zero
 * inventories, and zero guide catalog prose (ADR 0060). Safe for V8 Convex
 * isolates without bloating `dumcorpus/runtime`.
 */
export {
	adpositionReadingMeta,
	extractEncounterFacets,
	type GrammarConceptChip,
	type GrammarConceptFusionLike,
	type GrammarConceptInput,
	isGuideExplainLinkable,
	projectSurfaceAnchorStrip,
	resolveGrammarConcepts,
} from "./grammar-concepts/index.js";
