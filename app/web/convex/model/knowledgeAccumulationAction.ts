"use node";

import type { Jev, Luna } from "dumgen";
import type * as Dumling from "dumling/types";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import {
	annotateInspectionStep,
	markSpanFailed,
	recordFailedStep,
} from "../../server/inspectionCapture";
import { parseSupportedReading } from "../../server/operationalParsing";
import { internalErrorDescriptor } from "../../server/resolutionFailure";
import {
	parseResolvedGrammar,
	type ResolvedGrammar,
} from "../../server/resolutionGrammar";
import type { SupportedTargetLanguage } from "../../shared/supported-target-language";
import type { Id } from "../_generated/dataModel";
import { type ActionCtx, env } from "../_generated/server";
import { type ConvexActionCtx, runConvexEffect } from "./convexEffect";
import { deploymentDumgen, modelTransports } from "./deploymentDumgen";
import { inspectionFor } from "./inspectionAction";

/** Production post-click accumulation requires `TF_KNOWLEDGE_PRODUCTION=1` and both model keys. */
export function productionAccumulationEnabled(): boolean {
	const { jev, luna } = modelTransports();
	return env.TF_KNOWLEDGE_PRODUCTION === "1" && Boolean(jev && luna);
}

type OccurrenceSnapshot = {
	readonly readingId: Id<"readings">;
	readonly reading: unknown;
	readonly encounter: unknown;
	readonly attestation: unknown;
};

type AccumulationOutcome = {
	readonly failures: readonly {
		readonly leaf?: string;
		readonly code: string;
	}[];
};

type PublishResult =
	| { readonly status: "Committed" }
	| { readonly status: "Rejected"; readonly message: string };

/**
 * Shared Node action runner for post-click Knowledge accumulation (translation
 * and valency), preserving per-slice inspection spans, owners, and logs.
 */
export async function runKnowledgeAccumulationAction<
	Args extends { readonly attestationId: Id<"attestations"> },
	Occurrence extends OccurrenceSnapshot,
	Result extends AccumulationOutcome,
	E = never,
>(
	ctx: Pick<ActionCtx, "runQuery" | "runMutation">,
	config: {
		readonly owner: string;
		readonly rootSpanName: string;
		readonly failedStepName: string;
		readonly failedLog: string;
		readonly rejectedLog: string;
		readonly args: Args;
		readonly inspectRequestId?: string;
		readonly loadOccurrence: () => Effect.Effect<
			Occurrence | null,
			Cause.UnknownError,
			ConvexActionCtx
		>;
		readonly run: (input: {
			readonly occurrence: NoInfer<Occurrence>;
			readonly reading: Dumling.Reading<SupportedTargetLanguage>;
			readonly encounter: ResolvedGrammar["encounter"];
			readonly attestation: ResolvedGrammar["attestation"];
		}) => Effect.Effect<Result, E, Jev | Luna>;
		readonly publish: (
			occurrence: NoInfer<Occurrence>,
			result: NoInfer<Result>,
		) => Effect.Effect<
			PublishResult | null,
			Cause.UnknownError,
			ConvexActionCtx
		>;
	},
): Promise<void> {
	const program = Effect.gen(function* () {
		yield* annotateInspectionStep(config.owner, config.args);
		const occurrence = yield* config.loadOccurrence();
		if (!occurrence) return;
		const reading = parseSupportedReading(occurrence.reading);
		const { encounter, attestation } = parseResolvedGrammar({
			encounter: occurrence.encounter,
			attestation: occurrence.attestation,
		});
		const exit = yield* Effect.exit(
			config
				.run({ occurrence, reading, encounter, attestation })
				.pipe(Effect.provide(deploymentDumgen())),
		);
		if (Exit.isFailure(exit)) {
			if (Cause.hasInterruptsOnly(exit.cause))
				return yield* Effect.interrupt;
			const error = Cause.squash(exit.cause);
			yield* recordFailedStep(
				config.failedStepName,
				config.owner,
				config.args,
				error,
			);
			yield* Effect.logError(config.failedLog).pipe(
				Effect.annotateLogs({
					attestationId: config.args.attestationId,
					...internalErrorDescriptor(error),
				}),
			);
			return;
		}
		const result = exit.value;
		if (result.failures.length > 0) {
			yield* markSpanFailed;
			yield* Effect.logError(config.failedLog).pipe(
				Effect.annotateLogs({
					attestationId: config.args.attestationId,
					failures: result.failures.map(({ leaf, code }) => ({
						leaf,
						code,
					})),
				}),
			);
		}
		const published = yield* config.publish(occurrence, result);
		if (published?.status === "Rejected") {
			yield* markSpanFailed;
			yield* Effect.logError(config.rejectedLog).pipe(
				Effect.annotateLogs({
					attestationId: config.args.attestationId,
					message: published.message,
				}),
			);
		}
	}).pipe(Effect.withSpan(config.rootSpanName, { root: true }));

	const inspection = config.inspectRequestId
		? inspectionFor(ctx, config.inspectRequestId, true, "PostClick")
		: undefined;
	await runConvexEffect(ctx, program, { inspection });
}
