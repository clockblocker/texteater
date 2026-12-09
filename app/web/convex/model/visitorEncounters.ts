import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

/** Encounters one transaction advances before it hands the rest on. */
const ENCOUNTER_ADVANCE_BATCH = 256;

type VisitorEncounterContext = MutationCtx | QueryCtx;

async function findVisitorEncounter(
	ctx: VisitorEncounterContext,
	input: {
		visitorId: string;
		sentenceId: Id<"sentences">;
		segmentId: Id<"segments">;
	},
) {
	const [encounter] = await ctx.db
		.query("visitorEncounters")
		.withIndex("by_visitor_id_and_sentence_id_and_segment_id", (q) =>
			q
				.eq("visitorId", input.visitorId)
				.eq("sentenceId", input.sentenceId)
				.eq("segmentId", input.segmentId),
		)
		.take(1);
	return encounter ?? null;
}

/**
 * The Segments of one Sentence this Visitor has encountered, read as one
 * index range. A Visitor holds at most one Visitor Encounter per Segment, so
 * the range is bounded by the Sentence's Segments.
 */
export async function loadEncounteredSegmentIds(
	ctx: VisitorEncounterContext,
	input: {
		visitorId: string;
		sentenceId: Id<"sentences">;
	},
) {
	const encounters = await ctx.db
		.query("visitorEncounters")
		.withIndex("by_visitor_id_and_sentence_id_and_segment_id", (q) =>
			q
				.eq("visitorId", input.visitorId)
				.eq("sentenceId", input.sentenceId),
		)
		.collect();
	return new Set(encounters.map(({ segmentId }) => segmentId));
}

export async function ensureVisitorEncounter(
	ctx: MutationCtx,
	input: {
		requestId: string;
		visitorId: string;
		scrollId: Id<"scrolls">;
		sentenceId: Id<"sentences">;
		segmentId: Id<"segments">;
		attestationId?: Id<"attestations">;
		readingId?: Id<"readings">;
	},
) {
	const existing = await findVisitorEncounter(ctx, input);
	if (existing) {
		if (
			input.attestationId &&
			existing.attestationId &&
			existing.attestationId !== input.attestationId
		) {
			throw new Error(
				"Visitor Encounter refers to a different committed Attestation.",
			);
		}
		if (input.attestationId && !existing.attestationId) {
			await ctx.db.patch(
				existing._id,
				await encounteredOccurrence(
					ctx,
					input.attestationId,
					input.readingId,
				),
			);
		}
		return { encounterId: existing._id, created: false as const };
	}

	const encounterId = await ctx.db.insert("visitorEncounters", {
		requestId: input.requestId,
		visitorId: input.visitorId,
		scrollId: input.scrollId,
		sentenceId: input.sentenceId,
		segmentId: input.segmentId,
		...(input.attestationId
			? await encounteredOccurrence(
					ctx,
					input.attestationId,
					input.readingId,
				)
			: {}),
		encounteredAt: Date.now(),
	});
	return { encounterId, created: true as const };
}

/**
 * The occurrence an Encounter advances to, with its Reading beside it so a
 * Reading Note can page this Visitor's Source Contexts by Reading.
 */
async function encounteredOccurrence(
	ctx: MutationCtx,
	attestationId: Id<"attestations">,
	knownReadingId?: Id<"readings">,
) {
	if (knownReadingId !== undefined) {
		return { attestationId, readingId: knownReadingId };
	}
	const attestation = await ctx.db.get(attestationId);
	if (!attestation) {
		throw new Error("Visitor Encounter refers to a missing Attestation.");
	}
	return { attestationId, readingId: attestation.readingId };
}

/**
 * Advances every Visitor's Encounter of an occurrence's member Segments to
 * that occurrence. An occurrence is encountered through any of its members,
 * whoever committed it, so each such Visitor finds it among their Source
 * Contexts. A commit with more Encounters than one batch hands the rest to a
 * scheduled continuation and returns `false`; returns `true` when all
 * unadvanced encounters were patched inline.
 */
export async function advanceMemberEncounters(
	ctx: MutationCtx,
	input: {
		readonly segmentIds: readonly Id<"segments">[];
		readonly attestationId: Id<"attestations">;
		readonly readingId?: Id<"readings">;
	},
): Promise<boolean> {
	const occurrence = await encounteredOccurrence(
		ctx,
		input.attestationId,
		input.readingId,
	);
	let budget = ENCOUNTER_ADVANCE_BATCH;
	for (let index = 0; index < input.segmentIds.length; index += 1) {
		const segmentId = input.segmentIds[index];
		if (!segmentId) continue;
		const unadvanced = await ctx.db
			.query("visitorEncounters")
			.withIndex("by_segment_id_and_attestation_id", (q) =>
				q.eq("segmentId", segmentId).eq("attestationId", undefined),
			)
			.take(budget);
		await Promise.all(
			unadvanced.map((encounter) =>
				ctx.db.patch(encounter._id, occurrence),
			),
		);
		budget -= unadvanced.length;
		if (budget === 0) {
			await ctx.scheduler.runAfter(
				0,
				internal.visitorEncounters.advanceMemberEncounters,
				{
					segmentIds: input.segmentIds.slice(index),
					attestationId: input.attestationId,
				},
			);
			return false;
		}
	}
	return true;
}
