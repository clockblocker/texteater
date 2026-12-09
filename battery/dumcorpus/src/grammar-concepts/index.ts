import { germanAdpositionEntry } from "../de/adposition-cases.js";
import {
	extractGermanEncounterFacets,
	projectGermanSurfaceAnchorStrip,
} from "./de-facets.js";
import { MAX_ENCOUNTER_FACETS_PER_ENCOUNTER } from "./de-helpers.js";
import { resolveGermanGrammarConcepts } from "./de-resolve.js";
import type {
	EncounterFacetEmission,
	GrammarConceptChip,
	GrammarConceptInput,
	SurfaceAnchorStrip,
	SurfaceAnchorStripInput,
} from "./types.js";

export type {
	EncounterFacetEmission,
	GrammarConceptChip,
	GrammarConceptFusionLike,
	GrammarConceptInput,
	SurfaceAnchorStrip,
	SurfaceAnchorStripInput,
} from "./types.js";
export { MAX_ENCOUNTER_FACETS_PER_ENCOUNTER };

/**
 * Pure, isolate-safe language-pack dispatcher that resolves grammatical
 * features, core metadata, attestations, and valency into clickable Authored
 * Guide chips (ADR 0060).
 */
export function resolveGrammarConcepts(
	input: GrammarConceptInput,
): readonly GrammarConceptChip[] {
	switch (input.language) {
		case "de":
			return resolveGermanGrammarConcepts(input);
		default:
			return [];
	}
}

/**
 * Pure, isolate-safe language-pack dispatcher that extracts bounded (`<= 8`),
 * salience-tagged encounter facets for `visitorEncounterFacets` (ADR 0060).
 */
export function extractEncounterFacets(
	input: GrammarConceptInput,
): readonly EncounterFacetEmission[] {
	switch (input.language) {
		case "de":
			return extractGermanEncounterFacets(input);
		default:
			return [];
	}
}

/**
 * Pure, isolate-safe language-pack hook projecting a compact Surface Anchor
 * Strip (`unterschiedlich -> unterschiedlich·en`, `gehen -> ging`, plus
 * already-met sibling Surfaces) for Surface Notes (ADR 0060).
 */
export function projectSurfaceAnchorStrip(
	input: SurfaceAnchorStripInput,
): SurfaceAnchorStrip | null {
	switch (input.language) {
		case "de":
			return projectGermanSurfaceAnchorStrip(input);
		default:
			return null;
	}
}

/**
 * Returns whether an Authored Guide should be exposed to `explain.usage` LLM
 * context (ADR 0060): excludes `category`/`group` hubs and 0-beat Tier-B stubs
 * unless explicitly opted in.
 */
export function isGuideExplainLinkable(guide: {
	readonly taxonomy?: { readonly role: "category" | "group" | "feature" };
	readonly explainLinkable?: boolean;
	readonly copy: { readonly en: { readonly beats: readonly unknown[] } };
}): boolean {
	if (guide.explainLinkable !== undefined) {
		return guide.explainLinkable;
	}
	if (
		guide.taxonomy?.role === "category" ||
		guide.taxonomy?.role === "group"
	) {
		return false;
	}
	return guide.copy.en.beats.length > 0;
}

/**
 * Language-neutral adposition reading metadata (`isTwoWayAdp`,
 * `adpAllowedCases`) resolved inside the language pack (ADR 0060).
 */
export function adpositionReadingMeta(input: {
	readonly language: string;
	readonly family: string;
	readonly kind: string;
	readonly canonicalForm: string;
}):
	| {
			readonly isTwoWayAdp: boolean;
			readonly adpAllowedCases: readonly string[];
	  }
	| undefined {
	if (input.language !== "de" || input.kind !== "ADP") return undefined;
	const entry = germanAdpositionEntry({
		family: input.family,
		canonicalForm: input.canonicalForm,
	});
	if (!entry) return undefined;
	if (entry.family === "Locution") {
		return {
			isTwoWayAdp: entry.cases.twoWay,
			adpAllowedCases: entry.cases.allowed,
		};
	}
	return {
		isTwoWayAdp: Object.values(entry.positions).some(
			(pos) => pos?.twoWay === true,
		),
		adpAllowedCases: [
			...new Set(
				Object.values(entry.positions).flatMap(
					(pos) => pos?.allowed ?? [],
				),
			),
		],
	};
}
