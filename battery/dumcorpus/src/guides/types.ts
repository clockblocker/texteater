import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";

/** Broad pedagogical category of an Authored Guide (ADR 0058). */
type GuideScope = "LexicalUsage" | "Grammar" | "Orthography" | "Contrast";

/** CEFR-style learner level band. */
type GuideLevel = "A1" | "A2" | "B1" | "B2" | "C1";

/** Per-L1 salience priority controlling promotion or suppression (ADR 0058). */
type GuidePriority = "High" | "Normal" | "Low" | "Suppress";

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

/** Orthogonal reference-graph placement metadata on an Authored Guide (ADR 0060). */
type GuideTaxonomy = {
	readonly role: GuideTaxonomyRole;
	readonly parentId?: string;
	readonly secondaryParentIds?: readonly string[];
	readonly order: number;
	readonly nativeTerm?: string;
	readonly nativeTermTranslit?: string;
	readonly shortCode?: string;
};

/** Vetted adult external reference link attached to a Guide or Category Hub (ADR 0060). */
type GuideExternalLink = {
	readonly label: string;
	readonly url: string;
	readonly source: string;
	readonly language?: string;
};

/**
 * Sub-word segment inside a non-joining-script `ExampleToken` (ja, fi, de, nl,
 * en, ru). CI-banned on cursive/abjad scripts (`ar`, `he`) per ADR 0058.
 */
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

/**
 * Semitic morphological callout rendered cleanly beside an unbroken cursive
 * word without splitting its Arabic/Hebrew spans (ADR 0058).
 */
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

/** Whole-word outer token inside a static GuideExample or ReferenceTable (ADR 0058). */
export type ExampleToken = {
	readonly text: string;
	readonly role?: HighlightRole;
	readonly segments?: readonly ExampleSegment[];
	readonly morphHint?: MorphHint;
	readonly pitch?: string;
};

/** Gloss-free compiled target-language span for ReferenceTable cells and calloutChips (ADR 0060). */
export type CompiledTargetSpan = {
	readonly tokens: readonly ExampleToken[];
	readonly plain?: string;
};

/** Compiled, static, script-safe example stored in the catalog snapshot. */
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

/** Compact authoring input compiled at build time into `GuideExample`. */
export type AuthorGuideExample = {
	readonly dsl: string;
	readonly plainTarget?: string;
	readonly translit?: string;
	readonly literal?: string;
	readonly gloss: string;
	readonly variety?: string;
	readonly ungrammatical?: true;
	readonly morphHints?: Readonly<Record<string, MorphHint>>;
	readonly pitches?: Readonly<Record<string, string>>;
	readonly contrast?: Omit<AuthorGuideExample, "contrast">;
};

/** Column or row header semantic tone for a ReferenceTable (ADR 0060). */
type ReferenceTableColumnTone =
	| "neutral"
	| "trigger"
	| "effect"
	| "contrast"
	| "masculine"
	| "feminine"
	| "neuter"
	| "common";

/** Discovery visibility tier for a Guide Accumulator Band (ADR 0061). */
type GuideAccumulatorVisibility = "skeleton" | "earned";

/**
 * One live discovery band inside a Grammar Guide (ADR 0061) where structural
 * morpheme patterns (or facet-backed categories) accumulate the learner's own
 * encountered words and auto-surfaced exceptions without canned examples.
 */
export type GuideAccumulatorBand = {
	readonly id: string;
	readonly order: number;
	readonly source: "morpheme" | "facet";
	/** Required when `source === "facet"`, forbidden when `source === "morpheme"`. */
	readonly facetKey?: string;
	readonly visibility: GuideAccumulatorVisibility;
	readonly tone?: ReferenceTableColumnTone;
	readonly label: Readonly<Record<Dumrel.TranslationLanguage, string>>;
	readonly shortLabel: Readonly<Record<Dumrel.TranslationLanguage, string>>;
	/** Optional concise structural/semantic reminder shown quietly inside the band. */
	readonly note?: Readonly<Record<Dumrel.TranslationLanguage, string>>;
	/**
	 * Optional expected feature value on matched formations. Learner words whose
	 * observed feature contradicts this value auto-split into `Exceptions you met`.
	 */
	readonly expectedMatch?: {
		readonly feature: string;
		readonly value: string | boolean;
	};
};

/** Column specification for a ReferenceTable (CI-capped at 5 columns). */
type ReferenceTableColumn = {
	readonly label: string;
	readonly shortHeader?: string;
	readonly sublabel?: string;
	readonly tone?: ReferenceTableColumnTone;
};

/** Optional grouped super-header spanning contiguous columns (no rowSpan). */
type ReferenceTableGroupHeader = {
	readonly label: string;
	readonly colSpan: number;
};

/** Visual emphasis for one ReferenceTable cell (ADR 0060). */
type ReferenceTableCellEmphasis =
	| "baseline"
	| "changed"
	| "accent"
	| "note"
	| "masculine"
	| "feminine"
	| "neuter"
	| "common";

/** Compiled cell inside a script-safe ReferenceTable (ADR 0060). */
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

/** Authored cell input before build-time DSL compilation. */
export type AuthorReferenceTableCell = {
	readonly text?: string;
	readonly targetDsl?: string;
	readonly morphHints?: Readonly<Record<string, MorphHint>>;
	readonly pitches?: Readonly<Record<string, string>>;
	readonly plain?: string;
	readonly translit?: string;
	readonly unvoweledVisibility?: "visible" | "hidden";
	readonly sublabel?: string;
	readonly emphasis?: ReferenceTableCellEmphasis;
	readonly colSpan?: number;
	readonly targetGuideId?: string;
};

/** Compiled row inside a ReferenceTable (ADR 0060). */
type ReferenceTableRow = {
	readonly label?: string;
	readonly sublabel?: string;
	readonly tone?: ReferenceTableColumnTone;
	readonly rowGroup?: string;
	readonly targetGuideId?: string;
	readonly cells: readonly ReferenceTableCell[];
};

/** Authored row input before build-time DSL compilation. */
type AuthorReferenceTableRow = {
	readonly label?: string;
	readonly sublabel?: string;
	readonly tone?: ReferenceTableColumnTone;
	readonly rowGroup?: string;
	readonly targetGuideId?: string;
	readonly cells: readonly AuthorReferenceTableCell[];
};

/** Compiled script-safe diff table on localized Guide copy (ADR 0060). */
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

/** Authored ReferenceTable input compiled at build time into `ReferenceTable`. */
export type AuthorReferenceTable = {
	readonly id?: string;
	readonly caption?: string;
	readonly scriptMode?: "pointed-toggle" | "dual-inline";
	readonly collapsible?: {
		readonly label: string;
		readonly defaultOpen?: boolean;
	};
	readonly groupHeaders?: readonly ReferenceTableGroupHeader[];
	readonly columns: readonly ReferenceTableColumn[];
	readonly rows: readonly AuthorReferenceTableRow[];
	readonly takeaway?: string;
	readonly calloutChipsDsl?: readonly string[];
};

/** One concise scannable beat inside a Guide Sheet (ADR 0058). */
type GuideBeat = {
	readonly heading: string;
	readonly body: string;
};

/** Localized copy of a Guide in one Explanation Language (authored form). */
type AuthoredLocalizedGuideCopy = {
	readonly title: string;
	/** Concise localized Sentence-case label for Note concept chips (<= 24 chars). */
	readonly chipLabel?: string;
	readonly oneLiner: string;
	readonly beats: readonly GuideBeat[];
	readonly tables?: readonly AuthorReferenceTable[];
	readonly examples: readonly AuthorGuideExample[];
	readonly l1Contrast?: string;
};

/** Localized copy of a Guide after build-time example & table DSL compilation. */
export type CompiledLocalizedGuideCopy = {
	readonly title: string;
	/** Concise localized Sentence-case label for Note concept chips (<= 24 chars). */
	readonly chipLabel?: string;
	readonly oneLiner: string;
	readonly beats: readonly GuideBeat[];
	readonly tables?: readonly ReferenceTable[];
	readonly examples: readonly GuideExample[];
	readonly l1Contrast?: string;
};

/** Serializable feature value matcher evaluated by the isolate-safe matcher. */
type FeatureMatch =
	| string
	| boolean
	| null
	| { readonly oneOf: readonly (string | boolean | null)[] }
	| { readonly present: boolean };

/**
 * Serializable secondary predicate evaluated over candidate rows returned by
 * an indexed `triggerKey` lookup (ADR 0058). Pure JSON — zero runtime JS.
 */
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
		 * whenever `valency` / `realizedValencyPattern` is absent or empty, so
		 * Click-1 async Knowledge loading never fires a false positive.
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

/**
 * One declarative attachment rule for an Authored Guide. Compiles to an
 * indexed `authoredCatalogGuideTriggers` row in Convex.
 */
export type GuideAnchor = {
	/**
	 * Indexed trigger key (`reading:`, `lemma:`, `fusionComponent:`,
	 * `fusionCombo:`, `articleEvidence:`, `orthography:`, `relation:`,
	 * `morpheme:`, `valency:`, `feature:`, `tag:`, `route:`).
	 */
	readonly triggerKey: string;
	readonly noteScopes: readonly GuideNoteScope[];
	/**
	 * When true, a high-surprise Grammar/Orthography Guide may claim the front
	 * Reading Card's single 1-line cue slot when no Reading-level Guide occupies
	 * it or when `click-story.ts` deals no Surface/Attestation Tail (ADR 0058).
	 */
	readonly surfaceOnFront?: true;
	readonly priority?: number;
	readonly where?: GuidePredicate;
};

/** Pre-made learner Guide as authored in `dumcorpus/guides/<lang>/` (ADR 0058 / ADR 0060). */
export type AuthoredGuide<L extends string = Dumling.Language> = {
	readonly id: string;
	readonly language: L;
	readonly scope: GuideScope;
	/** Optional on multi-level Category/Group hubs; required on feature and anchored guides (ADR 0060). */
	readonly level?: GuideLevel;
	/** Empty array marks a passive Linkable Concept Guide or Category Hub. */
	readonly anchors: readonly GuideAnchor[];
	readonly taxonomy?: GuideTaxonomy;
	readonly externalLinks?: readonly GuideExternalLink[];
	readonly encounterFacets?: readonly string[];
	/** Live discovery bands accumulating structural morpheme patterns or facets (ADR 0061). */
	readonly accumulatorBands?: readonly GuideAccumulatorBand[];
	/** Explicitly opt in/out of `explain.usage` LLM context; category/group hubs & 0-beat stubs default false. */
	readonly explainLinkable?: boolean;
	readonly supersedes?: readonly string[];
	readonly relatedGuides?: readonly string[];
	readonly relatedUnitKeys?: readonly string[];
	readonly priorityByL1?: Readonly<
		Partial<Record<Dumrel.TranslationLanguage, GuidePriority>>
	>;
	readonly copy: Readonly<
		{ readonly en: AuthoredLocalizedGuideCopy } & Partial<
			Record<Dumrel.TranslationLanguage, AuthoredLocalizedGuideCopy>
		>
	>;
};

/** Pre-made learner Guide after compiling its example & table DSL into static tokens. */
export type CompiledAuthoredGuide<L extends string = Dumling.Language> = Omit<
	AuthoredGuide<L>,
	"copy"
> & {
	readonly copy: Readonly<
		{ readonly en: CompiledLocalizedGuideCopy } & Partial<
			Record<Dumrel.TranslationLanguage, CompiledLocalizedGuideCopy>
		>
	>;
};
