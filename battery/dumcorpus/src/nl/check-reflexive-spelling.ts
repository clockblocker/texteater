import { foldCase, normalizeForm } from "dumling";
import type * as Dumling from "dumling/types";
import { dutchReflexiveForms } from "../inventories/nl/morphology.js";

type ReflexiveSpellingIssue = {
	readonly path: string;
	readonly message: string;
};

const fold = (value: string) => foldCase(normalizeForm(value), "nl");

/**
 * Checks that a Dutch verbal Attestation's Reflexive evidence names a valid
 * caseless Dutch reflexive (`me`/`mij`/`je`/`jou`/`u`/`zich`/`ons`/`jullie`/
 * `*-zelf`) and that the normalized Surface omits the lexical reflexive
 * (nl/ADR-0009).
 */
export function dutchReflexiveSpellingIssues(
	attestation: Dumling.Attestation<"nl">,
): ReflexiveSpellingIssue[] {
	if (!("valencyEvidence" in attestation)) return [];
	const words = new Set(
		attestation.surface.normalizedSurface.split(" ").map(fold),
	);
	return attestation.valencyEvidence.flatMap(
		({ member, complement }, index) => {
			if (complement.kind !== "Reflexive" || member === null) return [];
			const owned = attestation.members[member];
			if (owned === undefined || owned.orthography === "Typo") return [];
			const spelled = fold(owned.attested);
			const issues: ReflexiveSpellingIssue[] = [];
			if (!dutchReflexiveForms.forms.has(spelled)) {
				issues.push({
					path: `valencyEvidence.${index}.member`,
					message: `${owned.attested} is not a Dutch reflexive pronoun`,
				});
			}
			if (words.has(spelled)) {
				issues.push({
					path: "surface.normalizedSurface",
					message: `The normalized Surface leaves out the lexical reflexive ${owned.attested}`,
				});
			}
			return issues;
		},
	);
}
