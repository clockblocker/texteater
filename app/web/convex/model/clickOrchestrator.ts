"use node";

import { type Jev, type Luna, operations, type SegmentProposer } from "dumgen";
import * as Effect from "effect/Effect";
import type { ReadingResolution } from "../../server/clickResolution";
import { dumgenClickResolution } from "../../server/dumgenClickResolution";
import { lemmaIdentityKey } from "../../server/linguisticIdentity";
import { createTfDemoOrchestrator } from "../../server/linguisticOrchestration";
import { parseSupportedReading } from "../../server/operationalParsing";
import type {
	LateResolvedClickCommit,
	OrchestrationPersistence,
	ResolutionProgressObserver,
	ResolvedClickCommit,
	ResolveSegmentInput,
	ReusedResolvedClickCommit,
	UnresolvedClickCommit,
} from "../../server/orchestrationPorts";
import type { ResolutionSessionGuard } from "../../server/resolutionLifecycle";
import { projectResolutionReading } from "../../server/resolutionSessionProjection";
import { storedUnitOf } from "../../server/storedSegments";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
import { requireJev, resegment } from "./deploymentDumgen";
import { readingValue, surfaceValue } from "./occurrenceAttestations";
import {
	convexId,
	parsedResolutionContext,
} from "./resolutionSessionLifecycle";

export { parsedResolutionContext };

/**
 * The click orchestrator for one action. Its grammar is Dumgen's
 * `resolve.grammar` (#876) and its Reading Dumgen's `resolve.reading`
 * (#877), judged over the Lemma's stored Readings, which Dumdict finds by
 * the case-folded Lemma identity (#764). Its model work needs Dumgen's
 * `Jev | Luna | SegmentProposer`, which the action provides once
 * (`clickDumgen`), and a deployment with no TypeSafe key fails a click only
 * once it needs a model.
 */
export function orchestratorFor(
	ctx: ActionCtx,
	sessionGuard: ResolutionSessionGuard | null,
	observer?: ResolutionProgressObserver,
) {
	return createTfDemoOrchestrator<Jev | Luna | SegmentProposer>({
		resolution: dumgenClickResolution(
			() => operations,
			(lemma) =>
				ctx
					.runQuery(
						internal.dumdictStorage.queries.findReadingCandidates,
						{
							lemmaKey: lemmaIdentityKey(lemma),
							includeOptionallyReflexive: true,
						},
					)
					.then((loaded) => loaded.optionallyReflexive),
			Effect.orDie(requireJev),
		),
		resegment,
		findStoredReadings: async (lemma, opts) => {
			const loaded = await ctx.runQuery(
				internal.dumdictStorage.queries.findReadingCandidates,
				{
					lemmaKey: lemmaIdentityKey(lemma),
					includeOptionallyReflexive:
						opts?.includeOptionallyReflexive === true,
				},
			);
			return {
				readings: loaded.readings.map(parseSupportedReading),
				...(opts?.includeOptionallyReflexive
					? { optionallyReflexive: loaded.optionallyReflexive }
					: {}),
			};
		},
		persistence: createConvexPersistence(ctx, sessionGuard),
		...(observer ? { observer } : {}),
	});
}

/**
 * Every Occurrence commit runs under the Resolution Session that asked for it
 * and settles that session in its own transaction (ADR-0004). Scroll submission
 * has no session and makes no commit.
 */
function sessionCommitGuard(
	sessionGuard: ResolutionSessionGuard | null,
): ResolutionSessionGuard {
	if (!sessionGuard) {
		throw new Error("An Occurrence commit needs its Resolution Session.");
	}
	return sessionGuard;
}

function createConvexPersistence(
	ctx: ActionCtx,
	sessionGuard: ResolutionSessionGuard | null,
): OrchestrationPersistence {
	return {
		async loadResolutionContext(input) {
			return parsedResolutionContext(
				await ctx.runQuery(internal.resolutionContext.load, {
					...input,
					sentenceId: convexId<"sentences">(input.sentenceId),
				}),
			);
		},
		async persistResolvedClick(input) {
			const { readingAvailable, succeeded } = input.progress ?? {};
			return ctx.runMutation(internal.persistence.persistResolvedClick, {
				...convexSegmentSelectionArgs(input),
				readingDecision: input.readingDecision,
				...(input.readingCandidates
					? { readingCandidates: [...input.readingCandidates] }
					: {}),
				...(readingAvailable
					? {
							readingAvailable: {
								reading: projectResolutionReading(
									readingAvailable.reading,
								),
								readingCheckpoint: {
									resolution: readingCheckpointOf(
										readingAvailable.readingResolution,
									),
									reading: readingValue(
										readingAvailable.reading,
										readingAvailable.reading.lemma,
									),
								},
							},
						}
					: {}),
				...(succeeded
					? {
							succeeded: {
								phase: succeeded.phase,
								generationEvents: [
									...succeeded.generationEvents,
								],
							},
						}
					: {}),
				reading: readingValue(input.reading, input.reading.lemma),
				readingKey: input.readingKey,
				occurrence: {
					...input.occurrence,
					attestation: {
						...input.occurrence.attestation,
						surface: surfaceValue(
							input.occurrence.attestation.surface,
							input.occurrence.attestation.surface.lemma,
						),
						members: input.occurrence.attestation.members.map(
							(member) => ({ ...member }),
						),
					},
					memberSegmentIndices: [
						...input.occurrence.memberSegmentIndices,
					],
				},
				sessionGuard: sessionCommitGuard(sessionGuard),
			}) as Promise<ResolvedClickCommit>;
		},
		async persistReusedResolvedClick(input) {
			return ctx.runMutation(
				internal.persistence.persistReusedResolvedClick,
				{
					...convexSegmentSelectionArgs(input),
					attestationId: input.attestationId as Id<"attestations">,
					sessionGuard: sessionCommitGuard(sessionGuard),
				},
			) as Promise<ReusedResolvedClickCommit>;
		},
		async storeResegmentedSentence(input) {
			return ctx.runMutation(
				internal.persistence.storeResegmentedSentence,
				{
					...convexSegmentSelectionArgs(input),
					segments: input.segments.map((segment) => ({ ...segment })),
					units: input.units.map((unit) => storedUnitOf(unit)),
					sessionGuard: sessionCommitGuard(sessionGuard),
				},
			);
		},
		async persistUnresolvedClick(input) {
			return ctx.runMutation(
				internal.persistence.persistUnresolvedClick,
				{
					...convexSegmentSelectionArgs(input),
					sessionGuard: sessionCommitGuard(sessionGuard),
				},
			) as Promise<UnresolvedClickCommit | LateResolvedClickCommit>;
		},
	};
}

/** A Reading resolution as its checkpoint stores it. */
function readingCheckpointOf({ candidates, ...resolution }: ReadingResolution) {
	return {
		...resolution,
		...(candidates ? { candidates: [...candidates] } : {}),
	};
}

function convexSegmentSelectionArgs(input: ResolveSegmentInput) {
	return {
		requestId: input.requestId,
		visitorId: input.visitorId,
		sentenceId: input.sentenceId as Id<"sentences">,
		clickedSegmentIndex: input.clickedSegmentIndex,
	};
}
