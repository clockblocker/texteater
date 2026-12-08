import { dutchCorePrepositions, dutchInventory } from "dumcorpus/inventories";
import type { PhraseOpeners } from "../universal/blocks/renderers/common/phrase-openers-types";

const OPENING_DETERMINER_TYPES = new Set(["Art", "Dem", "Prs", "Neg"]);

export const DUTCH_PHRASE_OPENERS: PhraseOpeners = {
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
