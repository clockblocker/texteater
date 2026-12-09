import {
	dutchCorePrepositions,
	germanAdpositionEntry,
} from "dumcorpus/runtime";
import { sharedLanguageAdapter } from "../shared/languages/registry";
import {
	SCROLL_TARGET_LANGUAGE,
	type SupportedTargetLanguage,
} from "../shared/supported-target-language";

const PREPOSITION_PREDICATES: Readonly<
	Record<SupportedTargetLanguage, (foldedWord: string) => boolean>
> = {
	de: (foldedWord) =>
		germanAdpositionEntry({
			family: "Lexeme",
			canonicalForm: foldedWord,
		}) !== null,
	nl: (foldedWord) => dutchCorePrepositions.has(foldedWord),
	// No cited lexical-reflexive policy in the Hebrew adapter.
	he: () => false,
};

/**
 * A wording that cites a lexical reflexive, as a learner types it or a
 * sentence spells it before its verb, normalized for lookup (ADR 0052):
 * strips the language adapter's `reflexivePronoun` (e.g. `sich` in German,
 * `zich` in Dutch) when it leads, follows the language's `expletivePronoun`,
 * or follows a preposition in the language's preposition predicate. Languages
 * without a registered cited-reflexive policy return the wording unchanged.
 */
export function withoutCitedReflexive(
	wording: string,
	language: string = SCROLL_TARGET_LANGUAGE,
): string {
	const adapter = sharedLanguageAdapter(language);
	if (!adapter?.reflexivePronoun) return wording;
	const words = wording.trim().split(/\s+/u);
	const isPrep = (word: string) =>
		PREPOSITION_PREDICATES[adapter.language](adapter.foldWord(word));
	const at = citedReflexiveIndex(
		words,
		adapter.foldWord,
		adapter.expletivePronoun,
		adapter.reflexivePronoun,
		isPrep,
	);
	return at === null ? wording : words.toSpliced(at, 1).join(" ");
}

function citedReflexiveIndex(
	words: readonly string[],
	foldWord: (word: string) => string,
	expletive: string | null,
	reflexive: string,
	isPrep: (word: string) => boolean,
): number | null {
	const isWord = (word: string | undefined, expected: string | null) =>
		word !== undefined && expected !== null && foldWord(word) === expected;
	const leading = isWord(words[0], expletive) ? 1 : 0;
	if (isWord(words[leading], reflexive))
		return words.length > leading + 1 ? leading : null;
	const after = words.findIndex(
		(word, index) =>
			index > 0 &&
			index < words.length - 1 &&
			isWord(word, reflexive) &&
			isPrep(words[index - 1] ?? ""),
	);
	return after < 0 ? null : after;
}
