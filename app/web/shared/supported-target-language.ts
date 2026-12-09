import type * as Dumling from "dumling/types";

/**
 * Every language a Scroll may name when it is submitted and stored. Only a
 * Supported Target Language is also resolved and has Notes.
 */
export const SCROLL_LANGUAGE_VALUES = [
	"de",
	"en",
	"he",
	"nl",
] as const satisfies readonly Dumling.Language[];

export type ScrollLanguage = (typeof SCROLL_LANGUAGE_VALUES)[number];

/** Whether `language` is one of the Scroll/Dumling languages tf-demo names. */
export function isScrollLanguage(
	language: unknown,
): language is ScrollLanguage {
	return (
		typeof language === "string" &&
		(SCROLL_LANGUAGE_VALUES as readonly string[]).includes(language)
	);
}

export const SUPPORTED_TARGET_LANGUAGE_VALUES = [
	"de",
	"nl",
	"he",
] as const satisfies readonly ScrollLanguage[];

export type SupportedTargetLanguage =
	(typeof SUPPORTED_TARGET_LANGUAGE_VALUES)[number];

/** Whether `language` is one of the target languages tf-demo resolves and holds Notes for. */
export function isSupportedTargetLanguage(
	language: unknown,
): language is SupportedTargetLanguage {
	return (
		typeof language === "string" &&
		(SUPPORTED_TARGET_LANGUAGE_VALUES as readonly string[]).includes(
			language,
		)
	);
}

/**
 * The default target language for a Scroll when none is specified or stored
 * on a legacy document. A Sentence detected in any language other than its
 * Scroll's target language, or in none, is a Plain Sentence (map #1175).
 */
export const SCROLL_TARGET_LANGUAGE = "de" satisfies SupportedTargetLanguage;

/**
 * Whether a Sentence with this Detected Language is shown but not clickable,
 * relative to its Scroll's language. A Scroll whose language is not yet a
 * supported target language leaves every Sentence plain rather than treating
 * another supported language as clickable.
 */
export function isPlainSentence(
	sentenceLanguage: string | undefined,
	scrollLanguage: ScrollLanguage = SCROLL_TARGET_LANGUAGE,
): boolean {
	return (
		!isSupportedTargetLanguage(scrollLanguage) ||
		sentenceLanguage !== scrollLanguage
	);
}
