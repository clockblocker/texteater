import type * as Dumling from "dumling/types";
import { isDutchPluralOnlyNoun } from "../inventories/nl/morphology.js";

type PluralOnlyIssue = {
	readonly path: string;
	readonly message: string;
};

/**
 * Dutch pluralia tantum nouns (`hersenen`, `kosten`, `ouders`, ...) carry Core
 * `gender: null` (nl/ADR-0008).
 */
export function dutchPluralOnlyIssues(
	attestation: Dumling.Attestation<"nl">,
): PluralOnlyIssue[] {
	const { lemma } = attestation.surface;
	if (
		lemma.family !== "Lexeme" ||
		lemma.kind !== "NOUN" ||
		!isDutchPluralOnlyNoun(lemma.canonicalForm)
	)
		return [];
	if (lemma.coreFeatures.gender === null) return [];
	return [
		{
			path: "surface.lemma.coreFeatures.gender",
			message: `${lemma.canonicalForm} has no singular, so its Core gender is null (nl/noun-gender-and-article)`,
		},
	];
}
