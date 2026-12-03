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

/**
 * What `translate.selection` takes: the containing sentence(s) with the
 * Learner's selected span wrapped in `<target>…</target>`, neighbouring
 * context sentences, and one or more Dumrel translation languages.
 */
export type TranslateSelectionInput = {
	/** The passage's language (any registered `SegmentLanguage`). */
	readonly language: SegmentLanguage;
	/**
	 * The containing sentence(s) with the exact selected span wrapped in
	 * `<target>…</target>`.
	 */
	readonly markedPassage: string;
	/** The Dumrel translation languages to translate the selected span into. */
	readonly into: readonly [
		Dumrel.TranslationLanguage,
		...Dumrel.TranslationLanguage[],
	];
	/**
	 * The Sentences just before and after the containing sentence(s), as
	 * context only. Luna reads them to resolve referents and contrasts, and
	 * never translates them.
	 */
	readonly neighbours?: NeighbourSentences;
};

/** One contextual translation of the selected span into a target language. */
export type SelectionTranslation = {
	readonly language: Dumrel.TranslationLanguage;
	readonly translation: string;
};
