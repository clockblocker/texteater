import {
	isSupportedTargetLanguage,
	type SupportedTargetLanguage,
} from "../../shared/supported-target-language";
import { GERMAN_PHRASE_OPENERS } from "./de/phrase-openers";
import { HEBREW_PHRASE_OPENERS } from "./he/phrase-openers";
import { DUTCH_PHRASE_OPENERS } from "./nl/phrase-openers";
import type { PhraseOpeners } from "./phrase-openers-types";

export type { PhraseOpeners };

const PHRASE_OPENERS = {
	de: GERMAN_PHRASE_OPENERS,
	he: HEBREW_PHRASE_OPENERS,
	nl: DUTCH_PHRASE_OPENERS,
} satisfies Record<SupportedTargetLanguage, PhraseOpeners>;

const NONE: PhraseOpeners = {
	determiners: new Set(),
	prepositions: new Set(),
};

/**
 * The words that open a phrase in `language`, lowercase: the articles,
 * demonstrative, possessive and negative determiners its Authored Inventory
 * holds, and its governable prepositions. A Source Context's excerpt never
 * cuts right after a determiner. A language without an inventory has none.
 */
export function phraseOpenersFor(language: string): PhraseOpeners {
	return isSupportedTargetLanguage(language)
		? PHRASE_OPENERS[language]
		: NONE;
}
