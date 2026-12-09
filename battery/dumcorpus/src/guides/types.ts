import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";

/** Broad pedagogical category of an Authored Guide (ADR 0058). */
export type GuideScope =
	| "LexicalUsage"
	| "Grammar"
	| "Orthography"
	| "Contrast";

/** CEFR-style learner level band. */
export type GuideLevel = "A1" | "A2" | "B1" | "B2" | "C1";

/** Per-L1 salience priority controlling promotion or suppression (ADR 0058). */
export type GuidePriority = "High" | "Normal" | "Low" | "Suppress";

/** Which Note kinds a Guide anchor may surface on. */
export type GuideNoteScope = "Reading" | "Surface" | "Attestation" | "Lemma";

/** Semantic highlight role inside a static GuideExample. */
export type HighlightRole = "trigger" | "effect" | "contrast";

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

/** Whole-word outer token inside a static GuideExample (ADR 0058). */
export type ExampleToken = {
	readonly text: string;
	readonly role?: HighlightRole;
	readonly segments?: readonly ExampleSegment[];
	readonly morphHint?: MorphHint;
	readonly pitch?: string;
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

/** One concise scannable beat inside a Guide Sheet (ADR 0058). */
export type GuideBeat = {
	readonly heading: string;
	readonly body: string;
};

/** Localized copy of a Guide in one Explanation Language (authored form). */
export type AuthoredLocalizedGuideCopy = {
	readonly title: string;
	readonly oneLiner: string;
	readonly beats: readonly GuideBeat[];
	readonly examples: readonly AuthorGuideExample[];
	readonly l1Contrast?: string;
};

/** Localized copy of a Guide after build-time example DSL compilation. */
export type CompiledLocalizedGuideCopy = {
	readonly title: string;
	readonly oneLiner: string;
	readonly beats: readonly GuideBeat[];
	readonly examples: readonly GuideExample[];
	readonly l1Contrast?: string;
};

/** Serializable feature value matcher evaluated by the isolate-safe matcher. */
export type FeatureMatch =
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

/** Pre-made learner Guide as authored in `dumcorpus/guides/<lang>/` (ADR 0058). */
export type AuthoredGuide<L extends Dumling.Language = Dumling.Language> = {
	readonly id: string;
	readonly language: L;
	readonly scope: GuideScope;
	readonly level: GuideLevel;
	/** Empty array marks a Linkable Concept Guide (reached via `relatedGuides` or `explain.usage`). */
	readonly anchors: readonly GuideAnchor[];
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

/** Pre-made learner Guide after compiling its example DSL into static tokens. */
export type CompiledAuthoredGuide<
	L extends Dumling.Language = Dumling.Language,
> = Omit<AuthoredGuide<L>, "copy"> & {
	readonly copy: Readonly<
		{ readonly en: CompiledLocalizedGuideCopy } & Partial<
			Record<Dumrel.TranslationLanguage, CompiledLocalizedGuideCopy>
		>
	>;
};
