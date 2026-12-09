/**
 * What `explain.pronoun` and `explain.context` take and give.
 */

import type * as Dumrel from "dumrel/types";
import type { SegmentLanguage } from "../segment/segmented-sentence.js";

/** One Segment of a passage Sentence, numbered as the host numbers it. */
type PassageSegment = {
	readonly index: number;
	readonly text: string;
};

/** One Sentence of the passage, as much of it as the host gives. */
export type PassageSentence = {
	/** Its Segments in reading order; a cut Sentence holds only its last ones. */
	readonly segments: readonly PassageSegment[];
	/**
	 * The noun and proper-noun units the answer may name, each by its
	 * Segments' `index` numbers. The host picks them; `explain.pronoun`
	 * names nothing else.
	 */
	readonly candidates: readonly (readonly number[])[];
	/** The Sentence's start was cut off, so the passage begins mid-Sentence. */
	readonly cut?: true;
};

export type ExplainPronounInput = {
	/** The passage's language (any registered `SegmentLanguage`). */
	readonly language: SegmentLanguage;
	/** The context before the pronoun, then the pronoun's Sentence, last. */
	readonly passage: readonly PassageSentence[];
	/** The pronoun's Segments, by `index` in the last Sentence. */
	readonly pronoun: readonly number[];
};

/** A candidate the pronoun refers to: its Sentence in the passage and its Segments. */
export type Antecedent = {
	/** The Sentence's position in `passage`. */
	readonly sentence: number;
	/** The candidate's Segments, as the host gave them. */
	readonly segments: readonly number[];
};

export type ExplainContextInput = {
	/** The passage's language (any registered `SegmentLanguage`). */
	readonly language: SegmentLanguage;
	/**
	 * The containing Sentence(s) with the target span wrapped in
	 * `<target>…</target>`. Surrounding text is context only.
	 */
	readonly markedPassage: string;
	/** The language the Encyclopedia-style context entry is written in (`en` or `ru`). */
	readonly into: Dumrel.TranslationLanguage;
	/** Optional title of the text or video for topical and cultural grounding. */
	readonly title?: string;
	/** Optional surrounding Sentences for context only. */
	readonly neighbours?: {
		readonly before?: string;
		readonly after?: string;
	};
};

/** How niche or deep the cultural/historical knowledge behind a context entry is. */
const contextDifficultyValues = [
	"Trivial",
	"Easy",
	"Medium",
	"Challenging",
	"Formidable",
	"Legendary",
] as const;

export type ContextDifficulty = (typeof contextDifficultyValues)[number];

/**
 * An Encyclopedia-style contextual entry for a marked span: either a rich
 * context entry (`Context`) with difficulty, heading, multi-beat prose, and
 * optional aside, or an honest `Nothing` shrug when the span carries no hidden
 * cultural, historical, ironic, or idiomatic context to unpack.
 */
export type PassageContext =
	| {
			readonly kind: "Context";
			readonly difficulty: ContextDifficulty;
			readonly subject: string;
			readonly body: string;
			readonly aside?: string;
	  }
	| {
			readonly kind: "Nothing";
			/** Optional dry Encyclopedia shrug from Luna; absent when Jev short-circuited before Luna. */
			readonly note?: string;
	  };

/** Compact curated Guide metadata passed to Tier-2b `explain.usage` for verified deep-linking (ADR 0058). */
type ExplainUsageGuideSummary = {
	readonly guideId: string;
	readonly title: string;
	readonly oneLiner: string;
};

/** Input to Tier-2b `operations.explain.usage` (ADR 0058). */
export type ExplainUsageInput = {
	readonly language: SegmentLanguage;
	/** Sentence with the target unit wrapped in `<target>…</target>`. */
	readonly markedPassage: string;
	/** Learner's Explanation Language (`en` or `ru`). */
	readonly into: Dumrel.TranslationLanguage;
	readonly targetUnit?: {
		readonly canonicalForm?: string;
		readonly family?: string;
		readonly kind?: string;
	};
	/** Curated Authored Guides already matching this unit that the learner dismissed — resurfaced at $0 without calling Luna. */
	readonly dismissedMatchingGuideIds?: readonly string[];
	/** Catalog of curated Guides in `language` so Luna may deep-link only verified IDs. */
	readonly catalogGuides?: readonly ExplainUsageGuideSummary[];
	readonly neighbours?: {
		readonly before?: string;
		readonly after?: string;
	};
};

/** Result of Tier-2b `operations.explain.usage` (ADR 0058). */
export type UsageExplanation =
	| {
			readonly kind: "ResurfacedGuide";
			readonly guideId: string;
	  }
	| {
			readonly kind: "Explained";
			readonly headline: string;
			readonly body: string;
			/** Verified curated Guide ID from `catalogGuides`, when one covers the broader rule. */
			readonly linkedGuideId?: string;
	  };

/** One Reading summary passed into `operations.explain.contrast` (ADR 0059). */
export type ExplainContrastEntry = {
	readonly readingKey: string;
	readonly canonicalForm: string;
	readonly emojiDescription?: string;
	readonly kind?: string;
	readonly definition?: string;
	readonly translations?: readonly string[];
	readonly valency?: readonly string[];
	readonly register?: Dumrel.Register;
	readonly attitude?: Dumrel.Attitude;
	readonly variety?: readonly Dumrel.Variety[];
};

/** Input to `operations.explain.contrast` (ADR 0059). */
export type ExplainContrastInput = {
	readonly language: SegmentLanguage;
	/** Learner's Explanation Language (`en` or `ru`). */
	readonly into: Dumrel.TranslationLanguage;
	/** 2–4 distinct Readings to compare side by side. */
	readonly entries: readonly ExplainContrastEntry[];
	/** Matching curated ADR 0058 Contrast Guide ID for $0 short-circuit. */
	readonly matchingGuideId?: string;
};

export type ContrastItem = {
	readonly readingKey: string;
	readonly coreDistinction: string;
	readonly registerNote?: string;
	readonly valencyNote?: string;
};

export type ContrastMinimalPair = {
	readonly readingKey: string;
	readonly sentence: string;
	readonly translation: string;
	readonly highlight?: string;
};

/** Result of `operations.explain.contrast` (ADR 0059). */
export type ContrastExplanation =
	| {
			readonly kind: "LinkedGuide";
			readonly guideId: string;
	  }
	| {
			readonly kind: "Contrasted";
			readonly headline: string;
			readonly summary: string;
			readonly items: readonly ContrastItem[];
			readonly valencyComparison?: string;
			readonly minimalPairs: readonly ContrastMinimalPair[];
	  };
