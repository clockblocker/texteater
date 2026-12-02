import { germanAdpositionEntry } from "dumcorpus/inventories";
import { SCROLL_TARGET_LANGUAGE } from "../shared/supported-target-language";

/**
 * A wording that cites a lexical reflexive, as a learner types it or a
 * sentence spells it before its verb, normalized for lookup (ADR 0052):
 * in German, its `sich` is removed wherever a Citation puts it (`sich
 * erinnern`, `es sich gemütlich machen`, `außer sich sein`, `zu sich
 * kommen`), so the wording finds its Lemma like any other. Languages
 * without a registered cited-reflexive policy (such as Hebrew) return the
 * wording unchanged.
 */
export function withoutCitedReflexive(
	wording: string,
	language: string = SCROLL_TARGET_LANGUAGE,
): string {
	if (language !== "de") return wording;
	const words = wording.trim().split(/\s+/u);
	const at = citedGermanReflexiveIndex(words);
	return at === null ? wording : words.toSpliced(at, 1).join(" ");
}

function citedGermanReflexiveIndex(words: readonly string[]): number | null {
	const leading = isWord(words[0], "es") ? 1 : 0;
	if (isWord(words[leading], "sich"))
		return words.length > leading + 1 ? leading : null;
	const after = words.findIndex(
		(word, index) =>
			index > 0 &&
			index < words.length - 1 &&
			isWord(word, "sich") &&
			isPreposition(words[index - 1] ?? ""),
	);
	return after < 0 ? null : after;
}

const isWord = (word: string | undefined, expected: string) =>
	word?.toLocaleLowerCase("de") === expected;

const isPreposition = (word: string) =>
	germanAdpositionEntry({
		family: "Lexeme",
		canonicalForm: word.toLocaleLowerCase("de"),
	}) !== null;
