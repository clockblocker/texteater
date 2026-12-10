/**
 * The Dutch body of `knowledge.produce`: binds Dutch's aspect producers,
 * Paradigm job builder, and sentence marker to `produceKnowledgeWith`.
 */
import * as Effect from "effect/Effect";
import type { CallLog } from "../../call.js";
import type { Jev } from "../../jev-call.js";
import type { Luna } from "../../luna-call.js";
import { markDutchTarget } from "../../resolve/nl/reading.js";
import {
	type KnowledgeProductionHooks,
	type ProductionJob,
	produceKnowledgeWith,
} from "../produce-engine.js";
import type { KnowledgeProduction, ProduceKnowledgeInput } from "../types.js";
import { dutchParadigmJobsOf } from "./paradigm.js";
import { produceDutchPragmatics } from "./pragmatics.js";
import { produceDutchRelations } from "./relations.js";
import { produceDutchSource } from "./source.js";
import {
	produceDutchFormulaRole,
	produceDutchLocutionType,
	produceDutchSayingType,
} from "./structure.js";
import {
	produceDutchDefinition,
	produceDutchMeaning,
	produceDutchTranscription,
	produceDutchTranslation,
	produceDutchTranslations,
} from "./text.js";
import { produceDutchValency } from "./valency.js";

const dutchProductionHooks: KnowledgeProductionHooks<"nl"> = {
	markTargetInSentence: markDutchTarget,
	produceTranscription: produceDutchTranscription,
	produceDefinition: produceDutchDefinition,
	produceTranslation: produceDutchTranslation,
	produceTranslations: produceDutchTranslations,
	produceMeaning: produceDutchMeaning,
	produceRelations: produceDutchRelations,
	produceValency: produceDutchValency,
	produceSource: produceDutchSource,
	produceLocutionType: produceDutchLocutionType,
	produceSayingType: produceDutchSayingType,
	produceFormulaRole: produceDutchFormulaRole,
	producePragmatics: produceDutchPragmatics,
	paradigmJobsOf: (context, dimensions, origin, skipped) =>
		dutchParadigmJobsOf(context, dimensions, origin, skipped).map(
			({ run, ...job }): ProductionJob<"nl"> => ({
				...job,
				run: Effect.map(run, (output) => ({
					changes: [],
					...output,
				})),
			}),
		),
};

export const produceDutchKnowledge = <E>(
	input: ProduceKnowledgeInput<E, "nl">,
): Effect.Effect<KnowledgeProduction<"nl">, E, Jev | Luna | CallLog> =>
	produceKnowledgeWith(dutchProductionHooks, input);
