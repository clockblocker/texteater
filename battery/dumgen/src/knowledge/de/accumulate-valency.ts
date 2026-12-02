/**
 * The German body of `knowledge.accumulateValency` (ADR 0034): binds
 * German's noun fast-skip heuristic, E-VALBU pattern notation, coverage
 * prompts and pattern extractor to `accumulateValencyWith`
 * (`../accumulate-valency-engine.js`).
 */
import type * as Effect from "effect/Effect";
import type { CallLog } from "../../call.js";
import type { Jev } from "../../jev-call.js";
import type { Luna } from "../../luna-call.js";
import { markGermanTarget } from "../../resolve/de/reading.js";
import {
	accumulateValencyWith,
	type ValencyAccumulationHooks,
} from "../accumulate-valency-engine.js";
import type { AccumulateValencyInput, ValencyAccumulation } from "../types.js";
import { extractGermanValencyPattern } from "./valency.js";
import {
	valencyCoveragePolicy,
	valencyCoverageQuestion,
} from "./valency-accumulation-prompts.js";
import {
	germanPatternKey,
	printStoredGermanPattern,
} from "./valency-notation.js";

/**
 * Fast-path skip for German NOUN occurrences with no attested governed
 * preposition and no clause cues (comma/semicolon or infinitive `zu`) in the
 * sentence: a German noun governs only Preposition and Clause.
 */
function canFastSkipGermanNoun(input: AccumulateValencyInput<"de">): boolean {
	if (input.reading.lemma.kind !== "NOUN") return false;
	const evidence =
		"valencyEvidence" in input.attestation
			? input.attestation.valencyEvidence
			: [];
	if (evidence.length > 0) return false;
	const text = input.sentence.segments.map(({ text }) => text).join("");
	return !/[,;:]|\bzu\b/u.test(text);
}

/** Summarizes the occurrence's `valencyEvidence` for the jev coverage judge. */
function germanEvidenceSummary(
	attestation: AccumulateValencyInput<"de">["attestation"],
): readonly string[] {
	const evidence =
		"valencyEvidence" in attestation ? attestation.valencyEvidence : [];
	return evidence.map(({ complement }) => {
		if (complement.kind === "Preposition")
			return `${complement.preposition.canonicalForm}+${complement.governedCase}`;
		if (complement.kind === "Reflexive")
			return "governedCase" in complement
				? `Reflexive(${complement.governedCase})`
				: "Reflexive";
		return complement.kind;
	});
}

const germanValencyHooks: ValencyAccumulationHooks<"de"> = {
	markTargetInSentence: markGermanTarget,
	canFastSkip: canFastSkipGermanNoun,
	patternKey: germanPatternKey,
	printPattern: (pattern, context) =>
		printStoredGermanPattern(pattern, {
			verb: context.lemma.kind === "VERB",
		}),
	evidenceSummary: germanEvidenceSummary,
	coveragePolicy: valencyCoveragePolicy,
	coverageQuestion: valencyCoverageQuestion,
	extractPattern: extractGermanValencyPattern,
};

export const accumulateGermanValency = (
	input: AccumulateValencyInput<"de">,
): Effect.Effect<ValencyAccumulation<"de">, never, Jev | Luna | CallLog> =>
	accumulateValencyWith(germanValencyHooks, input);
