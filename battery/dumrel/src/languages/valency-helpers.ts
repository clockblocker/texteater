import type { ParsingError } from "common-utils/validation";
import { structuralKeys } from "../fingerprint.js";
import { issue, type Path } from "../issue.js";
import type { ValencyComplement, ValencyPattern } from "../types.js";

/**
 * Enforces per-language once-per-pattern recurrence caps on `kinds` by full
 * structural identity (#1397). Two distinct prepositions (`mit` + `über`) have
 * distinct keys and pass; identical repetition (`mit` + `mit`, or repeated
 * `DirectObject` where disallowed) is rejected.
 */
export function duplicateComplementIssue(
	pattern: ValencyPattern,
	path: Path,
	kinds: ReadonlySet<ValencyComplement["kind"]>,
): ParsingError | undefined {
	const key = structuralKeys();
	const seen = new Set<string>();
	for (const [index, complement] of pattern.entries()) {
		if (!kinds.has(complement.kind)) continue;
		const identity = key(complement);
		if (seen.has(identity))
			return issue(
				[...path, index],
				"A Valency Pattern lists each Preposition, Subject or object complement once",
			);
		seen.add(identity);
	}
	return undefined;
}
