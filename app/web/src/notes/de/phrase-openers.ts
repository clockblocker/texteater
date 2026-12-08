import {
	authoredRealizations,
	germanGovernablePrepositions,
} from "dumcorpus/inventories";
import type { PhraseOpeners } from "../universal/blocks/renderers/common/phrase-openers-types";

const OPENING_DETERMINER_TYPES = new Set(["Art", "Dem", "Prs", "Neg"]);

export const GERMAN_PHRASE_OPENERS: PhraseOpeners = {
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
