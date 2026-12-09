import type { Infer } from "convex/values";
import { safeFailureMessage } from "../../server/resolutionFailure";
import type {
	ResolutionFailureCode,
	StoredResolutionReading,
} from "../../server/resolutionLifecycle";
import {
	projectResolutionGrammar,
	projectResolutionReading,
} from "../../server/resolutionSessionProjection";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { scheduleKnowledgeGeneration } from "./knowledgeScheduling";
import {
	type AttestationCore,
	buildOccurrenceFromCore,
	loadAttestationCore,
} from "./occurrenceAttestations";
import { finishSegmentResolution } from "./resolutionSegmentState";
import type { ResolutionSession } from "./resolutionSessionRow";
import type { readingCheckpointValidator } from "./validators";
import { ensureVisitorEncounter } from "./visitorEncounters";

/*
 * How a Resolution Session ends: Complete with a committed occurrence, or
 * Unresolved or PermanentFailure without one. Whichever comes first, a
 * committed occurrence wins (ADR-0004).
 */

type ReadingCheckpoint = Infer<typeof readingCheckpointValidator>;

export type ReadingAvailableUpdate = {
	readonly reading: StoredResolutionReading;
	readonly readingCheckpoint?: ReadingCheckpoint;
};

export type CompleteResolutionOptions = {
	readonly inspect?: boolean;
	readonly inspectRequestId?: string;
	readonly sentence?: Doc<"sentences">;
	readonly segment?: Doc<"segments">;
	readonly existingEncounterId?: Id<"visitorEncounters">;
	readonly readingCheckpoint?: ReadingCheckpoint;
	readonly knownCore?: AttestationCore;
};

export type CommittedOccurrence = Awaited<
	ReturnType<typeof completeResolutionSession>
>;

async function completeSessionWithCore(
	ctx: MutationCtx,
	session: ResolutionSession,
	attestationId: Id<"attestations">,
	options: CompleteResolutionOptions,
) {
	const [sentence, core] = await Promise.all([
		options.sentence !== undefined
			? Promise.resolve(options.sentence)
			: ctx.db.get(session.sentenceId),
		options.knownCore !== undefined
			? Promise.resolve(options.knownCore)
			: loadAttestationCore(ctx, attestationId),
	]);
	if (!sentence) throw new Error("The session's Sentence does not exist.");
	if (!core) throw new Error("Click refers to an invalid Attestation.");
	const readingId = core.reading._id;
	const encounterId =
		options.existingEncounterId ??
		(
			await ensureVisitorEncounter(ctx, {
				requestId: session.requestId,
				visitorId: session.visitorId,
				scrollId: sentence.scrollId,
				sentenceId: session.sentenceId,
				segmentId: session.segmentId,
				attestationId,
				readingId,
			})
		).encounterId;
	await ctx.db.patch(session._id, {
		lifecycle: {
			state: "Terminal",
			progress: "Committing",
			outcome: "Complete",
		},
		grammar: projectResolutionGrammar({
			attestation: core.publicAttestation,
		}),
		reading: projectResolutionReading(core.publicReading),
		readingId,
		attestationId,
		grammaticalCheckpoint: undefined,
		judged: undefined,
		...(options.readingCheckpoint
			? { readingCheckpoint: options.readingCheckpoint }
			: {}),
		failureMessage: undefined,
		failureCode: undefined,
		diagnosticId: undefined,
		updatedAt: Date.now(),
	});
	// Committed Attestation Membership replaces and clears the shared state.
	const segment =
		options.segment !== undefined
			? options.segment
			: await ctx.db.get(session.segmentId);
	if (segment?.resolutionState) {
		await ctx.db.patch(session.segmentId, { resolutionState: undefined });
	}
	await scheduleKnowledgeGeneration(ctx, {
		attemptKey: session.requestId,
		visitorId: session.visitorId,
		readingId,
		attestationId,
		...(options.inspect !== undefined ? { inspect: options.inspect } : {}),
		known: {
			reading: core.reading,
			lemma: core.lemma,
			...("inspectRequestId" in options
				? { inspectRequestId: options.inspectRequestId }
				: {}),
		},
	});
	return { encounterId, readingId, attestationId, sentence, core };
}

/**
 * Completes `session` with a committed occurrence without reconstructing the
 * full sentence-wide occurrence payload (used when callers don't return it).
 */
export async function completeResolutionSessionWithoutOccurrence(
	ctx: MutationCtx,
	session: ResolutionSession,
	attestationId: Id<"attestations">,
	options: CompleteResolutionOptions = {},
) {
	const { encounterId, readingId } = await completeSessionWithCore(
		ctx,
		session,
		attestationId,
		options,
	);
	return { encounterId, readingId, attestationId };
}

/**
 * Completes `session` with a committed occurrence: the Visitor's Encounter
 * advances to it (ADR-0002), the session converges on its projections, and
 * the occurrence's Reading is asked for Knowledge.
 */
export async function completeResolutionSession(
	ctx: MutationCtx,
	session: ResolutionSession,
	attestationId: Id<"attestations">,
	options: CompleteResolutionOptions = {},
) {
	const { encounterId, readingId, sentence, core } =
		await completeSessionWithCore(ctx, session, attestationId, options);
	const full = await buildOccurrenceFromCore(ctx, core, sentence);
	if (!full) throw new Error("Click refers to an invalid Attestation.");
	const occurrence = {
		attestationId,
		grammatical: {
			decision: "Resolved" as const,
			language: full.publicAttestation.surface.language,
			encounter: full.encounter,
			attestation: full.publicAttestation,
		},
		reading: full.publicReading,
	};
	return { encounterId, readingId, attestationId, occurrence };
}

export type ResolutionSessionEnding =
	| { readonly kind: "Unresolved" }
	| {
			readonly kind: "PermanentFailure";
			readonly message: string;
			readonly failureCode?: ResolutionFailureCode;
			readonly diagnosticId?: string;
	  };

/**
 * Ends `session` without an occurrence of its own. When another session has
 * already committed the clicked Segment, that occurrence wins instead: a
 * later terminal write never replaces it (ADR-0004).
 */
export async function settleResolutionSession(
	ctx: MutationCtx,
	session: ResolutionSession,
	ending: ResolutionSessionEnding,
	options: {
		readonly segment?: Doc<"segments">;
		readonly readingAvailable?: ReadingAvailableUpdate;
	} = {},
): Promise<
	| ({ readonly kind: "Complete" } & CommittedOccurrence)
	| { readonly kind: ResolutionSessionEnding["kind"] }
> {
	const segment =
		options.segment !== undefined
			? options.segment
			: await ctx.db.get(session.segmentId);
	const committed = segment?.attestationMembership?.attestationId;
	if (committed) {
		return {
			kind: "Complete",
			...(await completeResolutionSession(ctx, session, committed, {
				...(segment ? { segment } : {}),
				...(options.readingAvailable?.readingCheckpoint
					? {
							readingCheckpoint:
								options.readingAvailable.readingCheckpoint,
						}
					: {}),
			})),
		};
	}
	const progress = options.readingAvailable
		? ("ReadingAvailable" as const)
		: session.lifecycle.progress;
	const readingPatch = options.readingAvailable
		? {
				reading: options.readingAvailable.reading,
				...(options.readingAvailable.readingCheckpoint
					? {
							readingCheckpoint:
								options.readingAvailable.readingCheckpoint,
						}
					: {}),
			}
		: {};
	if (ending.kind === "Unresolved") {
		await ctx.db.patch(session._id, {
			lifecycle: { state: "Terminal", progress, outcome: "Unresolved" },
			...readingPatch,
			grammaticalCheckpoint: undefined,
			readingCheckpoint: undefined,
			judged: undefined,
			failureMessage: undefined,
			updatedAt: Date.now(),
		});
	} else {
		await ctx.db.patch(session._id, {
			lifecycle: {
				state: "Terminal",
				progress,
				outcome: "PermanentFailure",
			},
			...readingPatch,
			failureCode: ending.failureCode ?? "Internal",
			diagnosticId: ending.diagnosticId ?? crypto.randomUUID(),
			failureMessage: safeFailureMessage(ending.message),
			updatedAt: Date.now(),
		});
	}
	await finishSegmentResolution(ctx, session.segmentId, ending.kind);
	return { kind: ending.kind };
}
