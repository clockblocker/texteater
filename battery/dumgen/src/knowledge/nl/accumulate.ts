/**
 * The Dutch body of `knowledge.accumulateTranslations` (ADR 0047): binds
 * Dutch prompts and target marker to `accumulateTranslationsWith`.
 */
import type * as Effect from "effect/Effect";
import type { CallLog } from "../../call.js";
import type { Jev } from "../../jev-call.js";
import type { Luna } from "../../luna-call.js";
import { markDutchTarget } from "../../resolve/nl/reading.js";
import {
	accumulateTranslationsWith,
	type TranslationAccumulationHooks,
} from "../accumulate-engine.js";
import type {
	AccumulateTranslationsInput,
	TranslationAccumulation,
} from "../types.js";
import {
	dutchOccurrenceTranslationPrompt,
	dutchTranslationCoveragePolicy,
	dutchTranslationCoverageQuestion,
} from "./prompts.js";

const dutchTranslationHooks: TranslationAccumulationHooks = {
	markTargetInSentence: markDutchTarget,
	coveragePolicy: dutchTranslationCoveragePolicy,
	coverageQuestion: dutchTranslationCoverageQuestion,
	occurrenceTranslationPrompt: dutchOccurrenceTranslationPrompt,
};

export const accumulateDutchTranslations = (
	input: AccumulateTranslationsInput<"nl">,
): Effect.Effect<TranslationAccumulation<"nl">, never, Jev | Luna | CallLog> =>
	accumulateTranslationsWith(dutchTranslationHooks, input);
