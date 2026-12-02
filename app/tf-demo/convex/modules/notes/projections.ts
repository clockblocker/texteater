import type * as Dumling from "dumling/types";
import { parseReadingKnowledge } from "dumrel";
import type * as Dumrel from "dumrel/types";

import { parseSupportedReading } from "../../../server/operationalParsing";
import type { SupportedTargetLanguage } from "../../../shared/supported-target-language";

export { isUnitReadingFamily } from "./unitReadingFamilies";

/** Reconstructs and validates the foundational Reading value at the database seam. */
export function projectReadingValue(
	reading: { readonly emojiDescription?: string },
	lemma: {
		readonly language: string;
		readonly family: string;
		readonly kind: string;
		readonly canonicalForm: string;
		readonly coreFeatures: unknown;
	},
): Dumling.Reading<SupportedTargetLanguage> {
	return parseSupportedReading({
		unitKind: "Reading",
		lemma: {
			unitKind: "Lemma",
			language: lemma.language,
			family: lemma.family,
			kind: lemma.kind,
			canonicalForm: lemma.canonicalForm,
			coreFeatures: lemma.coreFeatures,
		},
		...(reading.emojiDescription === undefined
			? {}
			: { emojiDescription: reading.emojiDescription }),
	});
}

/** Validates stored identityless Knowledge without applying presentation policy. */
export function projectReadingKnowledge(
	source: Dumling.Reading<SupportedTargetLanguage>,
	value: unknown,
): Dumrel.ReadingKnowledge<Dumling.Reading<SupportedTargetLanguage>> {
	const parsed = parseReadingKnowledge({ source, knowledge: value ?? {} });
	if (!parsed.success) throw parsed.error;
	return parsed.value;
}
