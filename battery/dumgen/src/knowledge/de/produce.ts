/**
 * The German body of `knowledge.produce` (#883): binds German's aspect
 * producers, Paradigm job builder, and sentence marker to the shared
 * `produceKnowledgeWith` engine (`../produce-engine.js`).
 */
import * as Effect from "effect/Effect";
import type { CallLog } from "../../call.js";
import type { Jev } from "../../jev-call.js";
import type { Luna } from "../../luna-call.js";
import { markGermanTarget } from "../../resolve/de/reading.js";
import {
	type KnowledgeProductionHooks,
	type ProductionJob,
	produceKnowledgeWith,
} from "../produce-engine.js";
import type { KnowledgeProduction, ProduceKnowledgeInput } from "../types.js";
import { paradigmJobsOf } from "./paradigm.js";
import { produceGermanPragmatics } from "./pragmatics.js";
import { produceRelations } from "./relations.js";
import { produceSource } from "./source.js";
import {
	produceFormulaRole,
	produceLocutionType,
	produceSayingType,
} from "./structure.js";
import {
	produceDefinition,
	produceMeaning,
	produceTranscription,
	produceTranslation,
	produceTranslations,
} from "./text.js";
import { produceValency } from "./valency.js";

const germanProductionHooks: KnowledgeProductionHooks<"de"> = {
	markTargetInSentence: markGermanTarget,
	produceTranscription,
	produceDefinition,
	produceTranslation,
	produceTranslations,
	produceMeaning,
	produceRelations,
	produceValency,
	produceSource,
	produceLocutionType,
	produceSayingType,
	produceFormulaRole,
	producePragmatics: produceGermanPragmatics,
	paradigmJobsOf: (context, dimensions, origin, skipped) =>
		paradigmJobsOf(context, dimensions, origin, skipped).map(
			({ run, ...job }): ProductionJob<"de"> => ({
				...job,
				run: Effect.map(run, (output) => ({
					changes: [],
					...output,
				})),
			}),
		),
};

export const produceGermanKnowledge = <E>(
	input: ProduceKnowledgeInput<E, "de">,
): Effect.Effect<KnowledgeProduction<"de">, E, Jev | Luna | CallLog> =>
	produceKnowledgeWith(germanProductionHooks, input);
