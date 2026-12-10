"use node";

import { v } from "convex/values";
import type { Jev, Luna } from "dumgen";
import { attitudeValues, registerValues } from "dumrel";
import type * as Dumrel from "dumrel/types";
import * as Effect from "effect/Effect";
import {
	dumgenTranslationAccumulator,
	type TranslationAccumulator,
} from "../server/translationAccumulation";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { type ActionCtx, internalAction } from "./_generated/server";
import { inspectedMutation, inspectedQuery } from "./model/convexEffect";
import {
	productionAccumulationEnabled,
	runKnowledgeAccumulationAction,
} from "./model/knowledgeAccumulationAction";
import { translationLanguageValidator } from "./model/validators";

const OWNER = "app/web · translationAccumulationActions";

/** Accumulates one occurrence's translations, after its click (ADR 0047). */
export const accumulate = internalAction({
	args: {
		attestationId: v.id("attestations"),
		languages: v.array(translationLanguageValidator),
		inspectRequestId: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, args) => {
		if (productionAccumulationEnabled()) {
			await accumulateTranslations(
				ctx,
				args,
				dumgenTranslationAccumulator,
			);
		}
		return null;
	},
});

/**
 * One run: the occurrence and its Reading's stored translations, the
 * model work, and the publication of what it found missing. A language
 * that failed adds nothing and is logged; a later click asks again.
 */
export async function accumulateTranslations(
	ctx: Pick<ActionCtx, "runQuery" | "runMutation">,
	args: {
		readonly attestationId: Id<"attestations">;
		readonly languages: readonly ("en" | "ru")[];
		readonly inspectRequestId?: string;
	},
	accumulate: TranslationAccumulator<Jev | Luna>,
): Promise<void> {
	const { inspectRequestId, ...input } = args;
	const beginArgs = {
		attestationId: input.attestationId,
		languages: [...input.languages],
	};
	await runKnowledgeAccumulationAction(ctx, {
		owner: OWNER,
		rootSpanName: "Accumulate translations",
		failedStepName: "Translation accumulation failed",
		failedLog: "TranslationAccumulationFailed",
		rejectedLog: "TranslationAccumulationRejected",
		args: input,
		...(inspectRequestId ? { inspectRequestId } : {}),
		loadOccurrence: () =>
			inspectedQuery(
				"Load translation accumulation input",
				OWNER,
				beginArgs,
				internal.translationAccumulation.begin,
				beginArgs,
			),
		run: ({ occurrence, reading, encounter, attestation }) => {
			const register = registerValues.find(
				(known): known is Dumrel.Register =>
					known === occurrence.register,
			);
			const attitude = attitudeValues.find(
				(known): known is Dumrel.Attitude =>
					known === occurrence.attitude,
			);
			return accumulate({
				encounter,
				reading,
				attestation,
				translations: occurrence.translations,
				...(occurrence.definition !== undefined
					? { definition: occurrence.definition }
					: {}),
				...(register !== undefined ? { register } : {}),
				...(attitude !== undefined ? { attitude } : {}),
			});
		},
		publish: (occurrence, { changes }) => {
			if (changes.length === 0) return Effect.succeed(null);
			const publishArgs = {
				readingId: occurrence.readingId,
				reading: occurrence.reading,
				changes: [...changes],
			};
			return inspectedMutation(
				"Publish accumulated translations",
				OWNER,
				publishArgs,
				internal.translationAccumulation.publish,
				publishArgs,
			);
		},
	});
}
