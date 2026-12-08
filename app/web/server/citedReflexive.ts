import {
	dutchCorePrepositions,
	germanAdpositionEntry,
} from "dumcorpus/inventories";
import { SCROLL_TARGET_LANGUAGE } from "../shared/supported-target-language";

/**
 * A wording that cites a lexical reflexive, as a learner types it or a
 * sentence spells it before its verb, normalized for lookup (ADR 0052):
 * - German removes `sich` (`sich erinnern`, `es sich gemütlich machen`,
 *   `außer sich sein`, `zu sich kommen`).
 * - Dutch removes `zich` (`zich herinneren`, `het zich gemakkelijk maken`,
 *   `op zich nemen`, `het in zich hebben`; nl/ADR-0009).
 * Languages without a registered cited-reflexive policy (such as Hebrew)
 * return the wording unchanged.
 */
export function withoutCitedReflexive(
	wording: string,
	language: string = SCROLL_TARGET_LANGUAGE,
): string {
	if (language !== "de" && language !== "nl") return wording;
	const words = wording.trim().split(/\s+/u);
	const at =
		language === "de"
			? citedReflexiveIndex(
					words,
					"de",
					"es",
					"sich",
					isGermanPreposition,
				)
			: citedReflexiveIndex(
					words,
					"nl",
					"het",
					"zich",
					isDutchPreposition,
				);
	return at === null ? wording : words.toSpliced(at, 1).join(" ");
}

function citedReflexiveIndex(
	words: readonly string[],
	locale: string,
	expletive: string,
	reflexive: string,
	isPrep: (word: string) => boolean,
): number | null {
	const leading = isWord(words[0], expletive, locale) ? 1 : 0;
	if (isWord(words[leading], reflexive, locale))
		return words.length > leading + 1 ? leading : null;
	const after = words.findIndex(
		(word, index) =>
			index > 0 &&
			index < words.length - 1 &&
			isWord(word, reflexive, locale) &&
			isPrep(words[index - 1] ?? ""),
	);
	return after < 0 ? null : after;
}

const foldDutch = (word: string) =>
	word.toLocaleLowerCase("nl").replace(/ĳ/gu, "ij");

const isWord = (word: string | undefined, expected: string, locale: string) =>
	word !== undefined &&
	(locale === "nl" ? foldDutch(word) : word.toLocaleLowerCase(locale)) ===
		expected;

const isGermanPreposition = (word: string) =>
	germanAdpositionEntry({
		family: "Lexeme",
		canonicalForm: word.toLocaleLowerCase("de"),
	}) !== null;

const isDutchPreposition = (word: string) =>
	dutchCorePrepositions.has(foldDutch(word));
