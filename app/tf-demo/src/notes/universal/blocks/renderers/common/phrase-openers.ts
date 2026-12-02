import {
	authoredRealizations,
	dutchCorePrepositions,
	dutchInventory,
	germanGovernablePrepositions,
} from "dumcorpus/inventories";

/** Determiners that open a noun phrase and never stand for one alone. */
const OPENING_DETERMINER_TYPES = new Set(["Art", "Dem", "Prs", "Neg"]);

/** The words that open a phrase in one language, lowercase. */
export type PhraseOpeners = {
	readonly determiners: ReadonlySet<string>;
	readonly prepositions: ReadonlySet<string>;
};

const GERMAN_PHRASE_OPENERS: PhraseOpeners = {
	determiners: new Set(
		authoredRealizations.flatMap(({ member, spelled }) => {
			const { lemma } = member;
			if (
				lemma.language !== "de" ||
				lemma.kind !== "DET" ||
				!("pronType" in lemma.coreFeatures)
			) {
				return [];
			}
			const { pronType } = lemma.coreFeatures;
			return typeof pronType === "string" &&
				OPENING_DETERMINER_TYPES.has(pronType)
				? [spelled.toLowerCase()]
				: [];
		}),
	),
	prepositions: new Set(germanGovernablePrepositions),
};

const DUTCH_PHRASE_OPENERS: PhraseOpeners = {
	determiners: new Set([
		...dutchInventory.members.flatMap(({ lemma }) => {
			if (lemma.kind !== "DET" || !("pronType" in lemma.coreFeatures)) {
				return [];
			}
			const { pronType } = lemma.coreFeatures;
			return typeof pronType === "string" &&
				OPENING_DETERMINER_TYPES.has(pronType)
				? [lemma.canonicalForm.toLocaleLowerCase("nl")]
				: [];
		}),
		"onze",
		"je",
		"zo'n",
		"zo’n",
		"'t",
		"’t",
		"'n",
		"’n",
		"m'n",
		"m’n",
		"z'n",
		"z’n",
		"d'r",
		"d’r",
	]),
	prepositions: new Set(dutchCorePrepositions),
};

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
	if (language === "de") return GERMAN_PHRASE_OPENERS;
	if (language === "nl") return DUTCH_PHRASE_OPENERS;
	return NONE;
}
