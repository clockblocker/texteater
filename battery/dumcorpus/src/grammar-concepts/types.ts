/**
 * Language-neutral contracts for Grammar Reference Graph concept resolution,
 * bounded Visitor Encounter facet extraction, and Surface anchor-strip
 * projection (ADR 0060). Zero Zod, zero inventory or catalog imports so V8
 * Convex isolates can import these via `dumcorpus/runtime`.
 */

type GrammarConceptReason =
	| "inflection"
	| "core"
	| "attestation"
	| "fusion"
	| "participle"
	| "valency"
	| "adp"
	| "orthography";

/** One resolved clickable Grammar Chip pointing to an Authored Guide (ADR 0060). */
export type GrammarConceptChip = {
	readonly guideId: string;
	readonly reason: GrammarConceptReason;
	readonly facetKey?: string;
};

export type GrammarConceptFusionLike = {
	readonly spelling: string;
	readonly components: readonly {
		readonly span: string;
		readonly surface: string;
	}[];
};

type GrammarConceptValencyComplementLike = {
	readonly kind: string;
	readonly governedCase?: string;
	readonly preposition?: { readonly canonicalForm: string };
};

/**
 * Language-neutral input to `resolveGrammarConcepts` and
 * `extractEncounterFacets` (ADR 0060). Intentionally omits German-specific
 * fields such as `grundform`.
 */
export type GrammarConceptInput = {
	readonly language: string;
	readonly family?: string;
	readonly kind?: string;
	readonly canonicalForm?: string;
	/** Open features of an ADR 0046 Lemma Syncretism (`lemma.syncretic`). */
	readonly syncretic?: readonly string[];
	readonly surface?: {
		readonly normalizedSurface?: string;
		readonly spelling?: {
			readonly kind: "Canonical" | "Variant";
			readonly variantTags?: readonly string[];
		};
		/** Open features of an ADR 0046 Surface Syncretism (`surface.syncretic`). */
		readonly syncretic?: readonly string[];
	};
	readonly coreFeatures?: Readonly<Record<string, unknown>> | null;
	readonly inflectionalFeatures?: Readonly<Record<string, unknown>> | null;
	readonly attestation?: {
		readonly members?: readonly {
			readonly attested?: string;
			readonly orthography?: string;
			readonly fusion?: GrammarConceptFusionLike;
		}[];
		readonly fusions?: readonly GrammarConceptFusionLike[];
		readonly hasZuInfinitive?: boolean;
		readonly auxiliaryEvidence?: readonly {
			readonly canonicalForm: string;
			readonly emojiDescription?: string;
		}[];
		readonly valencyEvidence?: readonly {
			readonly complement?: GrammarConceptValencyComplementLike;
		}[];
	};
	readonly valency?: readonly (readonly GrammarConceptValencyComplementLike[])[];
	readonly breakdown?: {
		readonly kind?: string;
	};
	readonly readingMeta?: {
		readonly emojiDescription?: string;
		readonly isTwoWayAdp?: boolean;
		readonly adpAllowedCases?: readonly string[];
		readonly hasParticipialAdjectives?: boolean;
	};
};

/** One bounded inverse-index facet emitted for a Visitor Encounter (ADR 0060). */
export type EncounterFacetEmission = {
	readonly facetKey: string;
	readonly salient: boolean;
};

/** One already-met sibling Surface of the same Lemma shown in an Anchor Strip. */
type AnchorStripSibling = {
	readonly surfaceKey: string;
	readonly normalizedSurface: string;
	readonly summary?: string;
};

/** Language-pack input to `projectSurfaceAnchorStrip` (ADR 0060). */
export type SurfaceAnchorStripInput = {
	readonly language: string;
	readonly kind?: string;
	readonly canonicalForm: string;
	readonly normalizedSurface: string;
	readonly siblingSurfaces?: readonly AnchorStripSibling[];
};

/** Compact form-contrast projection shown on a Surface Note (ADR 0060). */
export type SurfaceAnchorStrip = {
	readonly baseForm: string;
	readonly currentForm: string;
	readonly stemDiff?: {
		readonly stem: string;
		readonly ending: string;
	};
	readonly isStemChange?: boolean;
	readonly siblingSurfaces?: readonly AnchorStripSibling[];
};
