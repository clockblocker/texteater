import type * as Dumling from "dumling/types";
import { spellsDutchExpletiveHet } from "../inventories/nl/morphology.js";

type ExpletiveSpellingIssue = {
	readonly path: string;
	readonly message: string;
};

/**
 * Checks that Dutch subject-expletive evidence spells `het` (Standard) or
 * `'t`/`’t` (Shorthand) (nl/ADR-0001).
 */
export function dutchExpletiveSpellingIssues(
	attestation: Dumling.Attestation<"nl">,
): ExpletiveSpellingIssue[] {
	if (!("expletiveEvidence" in attestation)) return [];
	const evidence = attestation.expletiveEvidence;
	if (!evidence || spellsDutchExpletiveHet(evidence)) return [];
	return [
		{
			path: "expletiveEvidence",
			message: `${evidence.attested} (${evidence.orthography}) does not spell the Dutch subject expletive het`,
		},
	];
}
