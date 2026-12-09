"use node";

import { v } from "convex/values";
import type { Jev, Luna } from "dumgen";
import * as Effect from "effect/Effect";
import {
	dumgenValencyAccumulator,
	type ValencyAccumulator,
} from "../server/valencyAccumulation";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { type ActionCtx, internalAction } from "./_generated/server";
import { inspectedMutation, inspectedQuery } from "./model/convexEffect";
import {
	productionAccumulationEnabled,
	runKnowledgeAccumulationAction,
} from "./model/knowledgeAccumulationAction";

const OWNER = "app/web · valencyAccumulationActions";

/** Accumulates one occurrence's concrete Valency Pattern, after its click (ADR 0034). */
export const accumulate = internalAction({
	args: {
		attestationId: v.id("attestations"),
		inspectRequestId: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		if (productionAccumulationEnabled()) {
			await accumulateValency(ctx, args, dumgenValencyAccumulator);
		}
		return null;
	},
});

/**
 * One run: the occurrence and its Reading's stored patterns, the model work,
 * and publication of any new pattern plus the Attestation's realized pattern.
 */
export async function accumulateValency(
	ctx: Pick<ActionCtx, "runQuery" | "runMutation">,
	args: {
		readonly attestationId: Id<"attestations">;
		readonly inspectRequestId?: string;
	},
	accumulate: ValencyAccumulator<Jev | Luna>,
): Promise<void> {
	const { inspectRequestId, ...input } = args;
	await runKnowledgeAccumulationAction(ctx, {
		owner: OWNER,
		rootSpanName: "Accumulate valency",
		failedStepName: "Valency accumulation failed",
		failedLog: "ValencyAccumulationFailed",
		rejectedLog: "ValencyAccumulationRejected",
		args: input,
		...(inspectRequestId ? { inspectRequestId } : {}),
		loadOccurrence: () =>
			inspectedQuery(
				"Load valency accumulation input",
				OWNER,
				{ attestationId: input.attestationId },
				internal.valencyAccumulation.begin,
				{ attestationId: input.attestationId },
			),
		run: ({ occurrence, reading, encounter, attestation }) =>
			accumulate({
				encounter,
				reading,
				attestation,
				valency: occurrence.valency,
			}),
		publish: (occurrence, { changes, realizedPattern }) => {
			if (changes.length === 0 && realizedPattern === null) {
				return Effect.succeed(null);
			}
			const publishArgs = {
				attestationId: input.attestationId,
				readingId: occurrence.readingId,
				reading: occurrence.reading,
				changes: [...changes],
				realizedPattern,
			};
			return inspectedMutation(
				"Publish accumulated valency",
				OWNER,
				publishArgs,
				internal.valencyAccumulation.publish,
				publishArgs,
			);
		},
	});
}
