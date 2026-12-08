import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";
import { germanAdpositionEntry } from "./de/adposition-cases.js";
import {
	type AdpositionCaseIssue,
	frameAdpositionCaseIssues as germanFrameAdpositionCaseIssues,
} from "./de/check-adposition-cases.js";

/** Minimal validation-core entry for one adposition: allowed governed cases only. */
type AdpositionCaseValidationEntry =
	| {
			readonly family: "Lexeme";
			readonly positions: {
				readonly [position: string]:
					| { readonly allowed: readonly string[] }
					| undefined;
			};
	  }
	| {
			readonly family: "Locution";
			readonly cases: { readonly allowed: readonly string[] };
	  };

/** Language-local ADP Case Table validation adapter. */
export type AdpositionCaseTable = {
	readonly lookup: (lemma: {
		readonly family: string;
		readonly canonicalForm: string;
	}) => AdpositionCaseValidationEntry | undefined;
	/** Optional reflexive case set enforced when a preposition leaves only one reflexive case. */
	readonly reflexiveCases?: readonly string[];
};

export const adpositionCaseTables: {
	readonly [L in Dumling.Language]?: AdpositionCaseTable;
} = {
	de: {
		lookup: (lemma) =>
			lemma.family === "Lexeme" || lemma.family === "Locution"
				? (germanAdpositionEntry({
						family: lemma.family,
						canonicalForm: lemma.canonicalForm,
					}) ?? undefined)
				: undefined,
		reflexiveCases: ["Acc", "Dat"],
	},
};

function allowedCasesOf(entry: AdpositionCaseValidationEntry): string[] {
	if (entry.family === "Locution") return [...entry.cases.allowed];
	const cases = new Set<string>();
	for (const position of Object.values(entry.positions)) {
		if (!position) continue;
		for (const grammaticalCase of position.allowed)
			cases.add(grammaticalCase);
	}
	return [...cases];
}

export type FrameComplement = {
	readonly kind: string;
	readonly preposition?: {
		readonly language?: string;
		readonly family: string;
		readonly canonicalForm: string;
	};
	readonly governedCase?: string;
};

/**
 * Validates one Valency Frame against an explicit `AdpositionCaseTable`,
 * checking only membership and `allowed: readonly string[]` (#1397).
 */
export function frameAdpositionCaseIssuesWithTable(
	frame: readonly (readonly FrameComplement[])[],
	table: AdpositionCaseTable,
	language?: string,
): AdpositionCaseIssue[] {
	const issues: AdpositionCaseIssue[] = [];
	for (const [patternIndex, pattern] of frame.entries()) {
		for (const [slotIndex, complement] of pattern.entries()) {
			const preposition = complement.preposition;
			if (!preposition) continue;
			if (
				language !== undefined &&
				preposition.language !== undefined &&
				preposition.language !== language
			)
				continue;
			const path = `knowledge.valency.${patternIndex}.${slotIndex}`;
			const entry = table.lookup(preposition);
			if (!entry) {
				issues.push({
					path: `${path}.preposition`,
					message: `The ADP Case Table does not list ${preposition.canonicalForm}`,
				});
				continue;
			}
			const allowed = allowedCasesOf(entry);
			if (
				complement.governedCase !== undefined &&
				!allowed.includes(complement.governedCase)
			) {
				issues.push({
					path: `${path}.governedCase`,
					message: `${preposition.canonicalForm} does not take ${complement.governedCase}`,
				});
			}
		}
	}
	return issues;
}

/**
 * Dispatches Valency Frame validation across registered language ADP Case
 * Tables (#1397). When `language` is omitted, inspects each complement's
 * `preposition.language` (defaulting omitted legacy language tags to `"de"`)
 * so every registered language is validated rather than only German.
 */
export function dispatchFrameAdpositionCaseIssues(
	frame: readonly (readonly FrameComplement[])[],
	tables: Readonly<Record<string, AdpositionCaseTable | undefined>>,
	language?: string,
): AdpositionCaseIssue[] {
	if (language !== undefined) {
		if (language === "de")
			return germanFrameAdpositionCaseIssues(
				frame as Dumrel.ValencyFrame,
			);
		const table = tables[language];
		return table
			? frameAdpositionCaseIssuesWithTable(frame, table, language)
			: [];
	}
	const languages = new Set<string>();
	for (const pattern of frame) {
		for (const complement of pattern) {
			if (!complement.preposition) continue;
			languages.add(complement.preposition.language ?? "de");
		}
	}
	const issues: AdpositionCaseIssue[] = [];
	for (const targetLanguage of languages) {
		if (targetLanguage === "de") {
			issues.push(
				...germanFrameAdpositionCaseIssues(
					frame as Dumrel.ValencyFrame,
				),
			);
			continue;
		}
		const table = tables[targetLanguage];
		if (table)
			issues.push(
				...frameAdpositionCaseIssuesWithTable(
					frame,
					table,
					targetLanguage,
				),
			);
	}
	return issues;
}
