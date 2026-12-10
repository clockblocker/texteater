/**
 * What `translate.sentence` takes (#1210): one Sentence of a text in its
 * own language, the Sentences around it as context, and the Dumrel
 * translation language to translate it into. Out comes the translation as
 * text; nothing of it is stored as Knowledge.
 */
import type * as Dumrel from "dumrel/types";
import type { NeighbourSentences } from "../resolve/types.js";
import type { SegmentLanguage } from "../segment/segmented-sentence.js";

export type TranslateSentenceInput = {
	/** The Sentence's language (any registered `SegmentLanguage`). */
	readonly language: SegmentLanguage;
	/** The Sentence's text, as the host shows it. */
	readonly sentence: string;
	/** The Dumrel translation language to translate it into. */
	readonly into: Dumrel.TranslationLanguage;
	/**
	 * The Sentences just before and after it in its text, as far as the
	 * host has them. Luna reads them to settle what the Sentence leaves
	 * open and never translates them.
	 */
	readonly neighbours?: NeighbourSentences;
};

/** One locally resolved occurrence anchored inside `<target>…</target>` via `<r id="…">`. */
export type SelectionResolvedWord = {
	/** Short stable ID matching `<r id="…">` inside `markedPassage` (e.g. `"1"`). */
	readonly id: string;
	/** Resolved Lemma's canonical form (e.g. `"zustimmen"`, `"Schloss"`). */
	readonly lemma: string;
	/** Grammatical class or family (e.g. `"VERB"`, `"NOUN"`, `"Locution"`). */
	readonly kind: string;
	/** Optional phonetic reading for homographic scripts (e.g. Japanese kana). */
	readonly reading?: string;
	/** Optional Emoji Description naming the resolved Reading's exact sense. */
	readonly sense?: string;
	/** Optional definiteness note for zero-span hidden articles (e.g. Hebrew `בַּבַּיִת`). */
	readonly definite?: string;
	/** Optional dictionary glosses in the requested translation language(s). */
	readonly gloss?: {
		readonly [L in Dumrel.TranslationLanguage]?: readonly string[];
	};
};

/**
 * Silent sense disambiguation hint for a familiar or un-anchored resolved word
 * inside `<target>…</target>`. Guides Luna's sense choice without emitting `<r>`
 * tags on the wire.
 */
export type SelectionSenseHint = {
	/** Surface text as it appears inside `<target>`. */
	readonly surface: string;
	/** Resolved Lemma's canonical form. */
	readonly lemma: string;
	/** Grammatical class or family. */
	readonly kind: string;
	/** Optional phonetic reading for homographic scripts. */
	readonly reading?: string;
	/** Optional Emoji Description naming the resolved Reading's exact sense. */
	readonly sense?: string;
	/** Optional definiteness note for zero-span hidden articles. */
	readonly definite?: string;
	/** Optional dictionary glosses in the requested translation language(s). */
	readonly gloss?: {
		readonly [L in Dumrel.TranslationLanguage]?: readonly string[];
	};
};

/**
 * What `translate.selection` takes: the containing sentence(s) with the
 * Learner's selected span wrapped in `<target>…</target>` (which may contain
 * canonical `<b>`, `<i>`, and `<r id="…">` inline tags), optional resolved
 * word anchors & silent sense hints, neighbouring plain-text context sentences,
 * and one or more Dumrel translation languages.
 */
export type TranslateSelectionInput = {
	/** The passage's language (any registered `SegmentLanguage`). */
	readonly language: SegmentLanguage;
	/**
	 * The containing sentence(s) with the exact selected span wrapped in
	 * `<target>…</target>`. Inside `<target>`, canonical `<r id="…">`, `<b>`,
	 * and `<i>` tags may mark locally resolved words and Learner styles.
	 */
	readonly markedPassage: string;
	/** The Dumrel translation languages to translate the selected span into. */
	readonly into: readonly [
		Dumrel.TranslationLanguage,
		...Dumrel.TranslationLanguage[],
	];
	/**
	 * Locally resolved occurrences anchored in `<target>` via `<r id="…">`.
	 * Luna respects their resolved sense & glosses and wraps their translated
	 * counterparts in matching `<r id="…">` tags.
	 */
	readonly resolved?: readonly SelectionResolvedWord[];
	/**
	 * Familiar or overflow resolved words inside `<target>` passed silently
	 * for sense disambiguation only (no `<r>` tags expected in output).
	 */
	readonly senseHints?: readonly SelectionSenseHint[];
	/**
	 * The Sentences just before and after the containing sentence(s), as
	 * plain-text context only. Luna reads them to resolve referents and
	 * contrasts, and never translates them.
	 */
	readonly neighbours?: NeighbourSentences;
};

/** One contextual translation of the selected span into a target language. */
export type SelectionTranslation = {
	readonly language: Dumrel.TranslationLanguage;
	readonly translation: string;
};
