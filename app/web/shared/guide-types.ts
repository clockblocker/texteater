import type * as Dumrel from "dumrel/types";

/** Broad pedagogical category of an Authored Guide (ADR 0058). */
export type GuideScope =
	| "LexicalUsage"
	| "Grammar"
	| "Orthography"
	| "Contrast";

/** CEFR-style learner level band. */
type GuideLevel = "A1" | "A2" | "B1" | "B2" | "C1";

/** Per-L1 salience priority controlling promotion or suppression (ADR 0058). */
export type GuidePriority = "High" | "Normal" | "Low" | "Suppress";

/** Which Note kinds a Guide anchor may surface on. */
type GuideNoteScope = "Reading" | "Surface" | "Attestation" | "Lemma";

/** Semantic highlight role inside a static GuideExample or ReferenceTable. */
export type HighlightRole =
	| "trigger"
	| "effect"
	| "contrast"
	| "masculine"
	| "feminine"
	| "neuter"
	| "common";

/** Role of a guide node inside the Grammar Reference Graph (ADR 0060). */
type GuideTaxonomyRole = "category" | "group" | "feature";

/** Orthogonal reference-graph placement metadata (ADR 0060). */
export type GuideTaxonomy = {
	readonly role: GuideTaxonomyRole;
	readonly parentId?: string;
	readonly secondaryParentIds?: readonly string[];
	readonly order: number;
	readonly nativeTerm?: string;
	readonly nativeTermTranslit?: string;
	readonly shortCode?: string;
};

/** Vetted adult external reference link (ADR 0060). */
type GuideExternalLink = {
	readonly label: string;
	readonly url: string;
	readonly source: string;
	readonly language?: string;
};

export type ExampleSegment = {
	readonly text: string;
	readonly reading?: string;
	readonly readingMark?: {
		readonly start: number;
		readonly end: number;
		readonly role: HighlightRole;
	};
	readonly role?: HighlightRole;
};

export type MorphHint =
	| {
			readonly kind: "root";
			readonly root: string;
			readonly pattern?: string;
	  }
	| {
			readonly kind: "decomp";
			readonly expr: string;
	  };

export type ExampleToken = {
	readonly text: string;
	readonly role?: HighlightRole;
	readonly segments?: readonly ExampleSegment[];
	readonly morphHint?: MorphHint;
	readonly pitch?: string;
};

export type CompiledTargetSpan = {
	readonly tokens: readonly ExampleToken[];
	readonly plain?: string;
};

export type GuideExample = {
	readonly tokens: readonly ExampleToken[];
	readonly plainTarget?: string;
	readonly translit?: string;
	readonly literal?: string;
	readonly gloss: string;
	readonly variety?: string;
	readonly ungrammatical?: true;
	readonly contrast?: Omit<GuideExample, "contrast">;
};

type ReferenceTableColumnTone =
	| "neutral"
	| "trigger"
	| "effect"
	| "contrast"
	| "masculine"
	| "feminine"
	| "neuter"
	| "common";

type GuideBandTone = ReferenceTableColumnTone;

type GuideAccumulatorVisibility = "skeleton" | "earned";

export type GuideAccumulatorBand = {
	readonly id: string;
	readonly order: number;
	readonly source: "morpheme" | "facet";
	readonly facetKey?: string;
	readonly visibility: GuideAccumulatorVisibility;
	readonly tone?: GuideBandTone;
	readonly label: Readonly<Record<Dumrel.TranslationLanguage, string>>;
	readonly shortLabel: Readonly<Record<Dumrel.TranslationLanguage, string>>;
	readonly note?: Readonly<Record<Dumrel.TranslationLanguage, string>>;
	readonly expectedMatch?: {
		readonly feature: string;
		readonly value: string | boolean;
	};
};

type ReferenceTableColumn = {
	readonly label: string;
	readonly shortHeader?: string;
	readonly sublabel?: string;
	readonly tone?: ReferenceTableColumnTone;
};

type ReferenceTableGroupHeader = {
	readonly label: string;
	readonly colSpan: number;
};

type ReferenceTableCellEmphasis =
	| "baseline"
	| "changed"
	| "accent"
	| "note"
	| "masculine"
	| "feminine"
	| "neuter"
	| "common";

export type ReferenceTableCell = {
	readonly text?: string;
	readonly target?: CompiledTargetSpan;
	readonly plain?: string;
	readonly translit?: string;
	readonly unvoweledVisibility?: "visible" | "hidden";
	readonly sublabel?: string;
	readonly emphasis?: ReferenceTableCellEmphasis;
	readonly colSpan?: number;
	readonly targetGuideId?: string;
};

type ReferenceTableRow = {
	readonly label?: string;
	readonly sublabel?: string;
	readonly tone?: ReferenceTableColumnTone;
	readonly rowGroup?: string;
	readonly targetGuideId?: string;
	readonly cells: readonly ReferenceTableCell[];
};

export type ReferenceTable = {
	readonly id?: string;
	readonly caption?: string;
	readonly scriptMode?: "pointed-toggle" | "dual-inline";
	readonly collapsible?: {
		readonly label: string;
		readonly defaultOpen?: boolean;
	};
	readonly groupHeaders?: readonly ReferenceTableGroupHeader[];
	readonly columns: readonly ReferenceTableColumn[];
	readonly rows: readonly ReferenceTableRow[];
	readonly takeaway?: string;
	readonly calloutChips?: readonly CompiledTargetSpan[];
};

type GuideBeat = {
	readonly heading: string;
	readonly body: string;
};

export type CompiledLocalizedGuideCopy = {
	readonly title: string;
	readonly chipLabel?: string;
	readonly oneLiner: string;
	readonly beats: readonly GuideBeat[];
	readonly tables?: readonly ReferenceTable[];
	readonly examples: readonly GuideExample[];
	readonly l1Contrast?: string;
};

export type FeatureMatch =
	| string
	| boolean
	| null
	| { readonly oneOf: readonly (string | boolean | null)[] }
	| { readonly present: boolean };

export type GuidePredicate = {
	readonly allOf?: readonly GuidePredicate[];
	readonly anyOf?: readonly GuidePredicate[];
	readonly lemma?: {
		readonly family?: string;
		readonly kind?: string;
		readonly canonicalForm?: string;
		readonly coreFeatures?: Readonly<Record<string, FeatureMatch>>;
	};
	readonly surface?: {
		readonly spellingKind?: "Canonical" | "Variant";
		readonly variantTagsAny?: readonly string[];
		readonly inflectionalFeatures?: Readonly<Record<string, FeatureMatch>>;
		readonly holdsToken?: string;
	};
	readonly attestation?: {
		readonly hasExpletiveEvidence?: boolean;
		readonly hasArticleEvidence?: "Owned" | "Shared" | "Hidden";
		readonly hasAuxiliaryEvidence?: {
			readonly canonicalForm?: string;
			readonly emojiDescription?: string;
		};
		readonly hasFusion?: {
			readonly form?: string;
			readonly components?: readonly string[];
		};
		readonly fusionHasZeroSpanComponent?: boolean;
		readonly hasOrthography?: "Typo" | "Shorthand" | "Fused";
		readonly isSplit?: boolean;
		readonly realizationCoverage?: "Full" | "Partial";
	};
	readonly valency?: {
		readonly hasComplementKind?: string;
		readonly governedCase?: string;
		readonly governedPreposition?: string;
		/**
		 * 3-valued subject/complement absence check (ADR 0058): evaluates `false`
		 * whenever `valency` / `realizedValencyPattern` is absent or empty.
		 */
		readonly lacksComplement?: "Subject" | "Nom" | "Acc" | "Dat" | "Gen";
	};
	readonly relation?: {
		readonly hasKind?: string;
	};
	readonly morpheme?: {
		readonly kind?: string;
		readonly form?: string;
	};
	readonly polarity?: "Pos" | "Neg";
	readonly variety?: string;
};

type GuideAnchor = {
	readonly triggerKey: string;
	readonly noteScopes: readonly GuideNoteScope[];
	readonly surfaceOnFront?: true;
	readonly priority?: number;
	readonly where?: GuidePredicate;
};

export type CompiledAuthoredGuide = {
	readonly id: string;
	readonly language: string;
	readonly scope: GuideScope;
	readonly level?: GuideLevel;
	readonly anchors: readonly GuideAnchor[];
	readonly taxonomy?: GuideTaxonomy;
	readonly externalLinks?: readonly GuideExternalLink[];
	readonly encounterFacets?: readonly string[];
	readonly accumulatorBands?: readonly GuideAccumulatorBand[];
	readonly explainLinkable?: boolean;
	readonly supersedes?: readonly string[];
	readonly relatedGuides?: readonly string[];
	readonly relatedUnitKeys?: readonly string[];
	readonly priorityByL1?: Readonly<
		Partial<Record<Dumrel.TranslationLanguage, GuidePriority>>
	>;
	readonly copy: Readonly<
		{ readonly en: CompiledLocalizedGuideCopy } & Partial<
			Record<Dumrel.TranslationLanguage, CompiledLocalizedGuideCopy>
		>
	>;
};

export type GuideTriggerRow = {
	readonly triggerKey: string;
	readonly guideId: string;
	readonly language: string;
	readonly noteScopes: readonly GuideNoteScope[];
	readonly surfaceOnFront?: boolean;
	readonly priority?: number;
	readonly where?: GuidePredicate;
};

type GuideValencyComplementLike = {
	readonly kind: string;
	readonly governedCase?: string;
	readonly preposition?: { readonly canonicalForm: string };
};

type GuideValencyEvidenceLike = {
	readonly complement?: GuideValencyComplementLike;
	readonly realizedCase?: string;
};

type GuideAuxiliaryEvidenceLike = {
	readonly canonicalForm: string;
	readonly emojiDescription: string;
};

export type GuideFusionLike = {
	readonly spelling: string;
	readonly components: readonly {
		readonly span: string;
		readonly surface: string;
	}[];
};

/**
 * Isolate-safe evaluation context passed into `extractGuideTriggerKeys` and
 * `matchGuides`. Accepts optional active-Deck Surface/Attestation context on a
 * Reading Note (Click-1 Invariant #1).
 */
export type GuideCandidateInput = {
	readonly noteScope: GuideNoteScope;
	readonly language: string;
	readonly explanationLanguage: Dumrel.TranslationLanguage;
	readonly reading?: {
		readonly emojiDescription?: string;
	};
	readonly lemma?: {
		readonly family: string;
		readonly kind: string;
		readonly canonicalForm: string;
		readonly coreFeatures?: Readonly<Record<string, unknown>>;
	};
	readonly surface?: {
		readonly normalizedSurface?: string;
		readonly spelling?: {
			readonly kind: "Canonical" | "Variant";
			readonly variantTags?: readonly string[];
		};
		readonly inflectionalFeatures?: Readonly<
			Record<string, unknown>
		> | null;
	};
	readonly attestation?: {
		readonly members?: readonly {
			readonly attested: string;
			readonly orthography: string;
			readonly fusion?: GuideFusionLike;
		}[];
		readonly realizationCoverage?: "Full" | "Partial";
		readonly expletiveEvidence?: unknown;
		readonly articleEvidence?: { readonly kind?: string } | null;
		readonly auxiliaryEvidence?: readonly GuideAuxiliaryEvidenceLike[];
		readonly valencyEvidence?: readonly GuideValencyEvidenceLike[];
		readonly fusions?: readonly GuideFusionLike[];
		readonly isSplit?: boolean;
	};
	readonly valency?: readonly (readonly GuideValencyComplementLike[])[];
	readonly relationKinds?: readonly string[];
	readonly morphemes?: readonly {
		readonly kind: string;
		readonly form: string;
	}[];
};

export type VisitorGuideStateStatus = "Seen" | "Dismissed" | "Reopened";

export type ProjectedGuideCue = {
	readonly guideId: string;
	readonly language: string;
	readonly scope: GuideScope;
	readonly level: GuideLevel;
	readonly title: string;
	readonly oneLiner: string;
	readonly locale: Dumrel.TranslationLanguage;
	readonly surfaceOnFront: boolean;
	readonly status: VisitorGuideStateStatus | "New";
};

export type ProjectedUsageTip = {
	readonly tip: string;
	readonly locale: Dumrel.TranslationLanguage;
	readonly seeGuideId?: string;
	readonly seeGuideTitle?: string;
	readonly seeGuideSubtitle?: string;
};

/** One clickable Grammar Reference Chip projected on a Note (ADR 0060). */
export type ProjectedConceptChip = {
	readonly guideId: string;
	readonly title: string;
	readonly shortLabel: string;
	readonly reason: string;
	readonly nativeTerm?: string;
};
