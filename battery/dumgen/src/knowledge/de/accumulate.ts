/**
 * The German body of `knowledge.accumulateTranslations` (ADR 0047): binds
 * German's prompts and sentence marker to `accumulateTranslationsWith`
 * (`../accumulate-engine.js`).
 */
import type * as Effect from "effect/Effect";
import type { CallLog } from "../../call.js";
import type { Jev } from "../../jev-call.js";
import type { Luna } from "../../luna-call.js";
import { markGermanTarget } from "../../resolve/de/reading.js";
import {
	accumulateTranslationsWith,
	type TranslationAccumulationHooks,
} from "../accumulate-engine.js";
import type {
	AccumulateTranslationsInput,
	TranslationAccumulation,
} from "../types.js";
import {
	coveragePolicy,
	coverageQuestion,
	occurrenceTranslationPrompt,
} from "./accumulation-prompts.js";

const germanTranslationHooks: TranslationAccumulationHooks = {
	markTargetInSentence: markGermanTarget,
	coveragePolicy,
	coverageQuestion,
	occurrenceTranslationPrompt,
};

export const accumulateGermanTranslations = (
	input: AccumulateTranslationsInput<"de">,
): Effect.Effect<TranslationAccumulation<"de">, never, Jev | Luna | CallLog> =>
	accumulateTranslationsWith(germanTranslationHooks, input);
