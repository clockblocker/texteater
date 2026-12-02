/**
 * The Dutch body of `knowledge.accumulateValency` (nl/ADR-0009, ADR 0034):
 * binds Dutch's noun fast-skip heuristic, caseless Dutch pattern notation,
 * coverage prompts and pattern extractor to `accumulateValencyWith`.
 */
import type * as Effect from "effect/Effect";
import type { CallLog } from "../../call.js";
import type { Jev } from "../../jev-call.js";
import type { Luna } from "../../luna-call.js";
import { markDutchTarget } from "../../resolve/nl/reading.js";
import {
	accumulateValencyWith,
	type ValencyAccumulationHooks,
} from "../accumulate-valency-engine.js";
import type { AccumulateValencyInput, ValencyAccumulation } from "../types.js";
import {
	dutchValencyCoveragePolicy,
	dutchValencyCoverageQuestion,
	extractDutchValencyPattern,
} from "./valency.js";
import {
	dutchPatternKey,
	printStoredDutchPattern,
} from "./valency-notation.js";

/**
 * Fast-path skip for Dutch NOUN occurrences with no attested governed
 * preposition and no clause cues (`dat`/`of`/`te`/punctuation) in the sentence.
 */
function canFastSkipDutchNoun(input: AccumulateValencyInput<"nl">): boolean {
	if (input.reading.lemma.kind !== "NOUN") return false;
	const evidence =
		"valencyEvidence" in input.attestation
			? input.attestation.valencyEvidence
			: [];
	if (evidence.length > 0) return false;
	const text = input.sentence.segments.map(({ text }) => text).join("");
	return !/[,;:]|\b(?:dat|of|te|wie|wat|waar\w*)\b/iu.test(text);
}

function dutchEvidenceSummary(
	attestation: AccumulateValencyInput<"nl">["attestation"],
): readonly string[] {
	const evidence =
		"valencyEvidence" in attestation ? attestation.valencyEvidence : [];
	return evidence.map(({ complement }) => {
		if (complement.kind === "Preposition")
			return `${complement.preposition.canonicalForm} NP`;
		return complement.kind;
	});
}

const dutchValencyHooks: ValencyAccumulationHooks<"nl"> = {
	markTargetInSentence: markDutchTarget,
	canFastSkip: canFastSkipDutchNoun,
	patternKey: dutchPatternKey,
	printPattern: (pattern, context) =>
		printStoredDutchPattern(pattern, {
			verb: context.lemma.kind === "VERB",
		}),
	evidenceSummary: dutchEvidenceSummary,
	coveragePolicy: dutchValencyCoveragePolicy,
	coverageQuestion: dutchValencyCoverageQuestion,
	extractPattern: extractDutchValencyPattern,
};

export const accumulateDutchValency = (
	input: AccumulateValencyInput<"nl">,
): Effect.Effect<ValencyAccumulation<"nl">, never, Jev | Luna | CallLog> =>
	accumulateValencyWith(dutchValencyHooks, input);
