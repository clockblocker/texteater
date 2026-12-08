/**
 * Lightweight runtime entry for language-keyed ADP Case Table validation
 * (ADR 0034, ADR 0053, #1397). Kept separate from `dumcorpus/inventories` so
 * `dumdict/planning` validates governed Valency Frames without loading authored
 * closed-class inventories or Syncretism tables into operational RSS.
 *
 * Validation reads only `allowed: readonly string[]`; presentation metadata
 * (`twoWay`, `preferred`, class-conditioned glosses) stays language-local.
 */
import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";
import {
	adpositionCaseTables,
	type FrameComplement,
	frameAdpositionCaseIssuesWithTable,
} from "./adposition-cases-core.js";
import {
	type AdpositionCaseIssue,
	frameAdpositionCaseIssues as germanFrameAdpositionCaseIssues,
} from "./de/check-adposition-cases.js";

/** Whether `language` registers an authored ADP Case Table (false for caseless languages). */
export function hasAdpositionCaseTable(language: Dumling.Language): boolean {
	return adpositionCaseTables[language] !== undefined;
}

/**
 * Validates a Valency Frame against each preposition's registered language ADP
 * Case Table (or `language` when given). Returns `[]` for caseless languages
 * without an ADP Case Table (#1397).
 */
export function frameAdpositionCaseIssues(
	frame: Dumrel.ValencyFrame,
	language?: Dumling.Language,
): AdpositionCaseIssue[] {
	if (language !== undefined) {
		if (language === "de") return germanFrameAdpositionCaseIssues(frame);
		const table = adpositionCaseTables[language];
		return table
			? frameAdpositionCaseIssuesWithTable(
					frame as readonly (readonly FrameComplement[])[],
					table,
					language,
				)
			: [];
	}
	return germanFrameAdpositionCaseIssues(frame);
}
