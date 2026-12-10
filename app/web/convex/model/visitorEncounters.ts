import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

const ENCOUNTER_ADVANCE_BATCH = 256;
type VisitorEncounterContext = MutationCtx | QueryCtx;

function scheduleFacetSync(
	ctx: MutationCtx,
	encounterIds: readonly Id<"visitorEncounters">[],
	attestationId: Id<"attestations">,
) {
	if (encounterIds.length === 0) return Promise.resolve();
	return ctx.scheduler.runAfter(
		0,
		internal.encounterFacets.syncForEncounters,
		{
			encounterIds: [...encounterIds],
			attestationId,
		},
	);
}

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

export async function loadEncounteredSegmentIds(
	ctx: VisitorEncounterContext,
	input: { visitorId: string; sentenceId: Id<"sentences"> },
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
		surfaceId?: Id<"surfaces">;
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
		const attId = input.attestationId ?? existing.attestationId;
		if (
			attId &&
			(!existing.attestationId || existing.surfaceId === undefined)
		) {
			const occ = await encounteredOccurrence(
				ctx,
				attId,
				input.readingId ?? existing.readingId,
				input.surfaceId,
			);
			await ctx.db.patch(existing._id, occ);
			if (!existing.attestationId) {
				await scheduleFacetSync(ctx, [existing._id], attId);
			}
		}
		return { encounterId: existing._id, created: false as const };
	}

	const occ = input.attestationId
		? await encounteredOccurrence(
				ctx,
				input.attestationId,
				input.readingId,
				input.surfaceId,
			)
		: undefined;
	const encounterId = await ctx.db.insert("visitorEncounters", {
		requestId: input.requestId,
		visitorId: input.visitorId,
		scrollId: input.scrollId,
		sentenceId: input.sentenceId,
		segmentId: input.segmentId,
		...occ,
		encounteredAt: Date.now(),
	});
	if (input.attestationId) {
		await scheduleFacetSync(ctx, [encounterId], input.attestationId);
	}
	return { encounterId, created: true as const };
}

async function encounteredOccurrence(
	ctx: MutationCtx,
	attestationId: Id<"attestations">,
	readingId?: Id<"readings">,
	surfaceId?: Id<"surfaces">,
) {
	if (readingId !== undefined && surfaceId !== undefined) {
		return { attestationId, readingId, surfaceId };
	}
	const att = await ctx.db.get(attestationId);
	if (!att) {
		throw new Error("Visitor Encounter refers to a missing Attestation.");
	}
	return {
		attestationId,
		readingId: readingId ?? att.readingId,
		surfaceId: surfaceId ?? att.surfaceId,
	};
}

export async function advanceMemberEncounters(
	ctx: MutationCtx,
	input: {
		readonly segmentIds: readonly Id<"segments">[];
		readonly attestationId: Id<"attestations">;
		readonly readingId?: Id<"readings">;
		readonly surfaceId?: Id<"surfaces">;
	},
): Promise<boolean> {
	const occ = await encounteredOccurrence(
		ctx,
		input.attestationId,
		input.readingId,
		input.surfaceId,
	);
	const advanced: Id<"visitorEncounters">[] = [];
	let budget = ENCOUNTER_ADVANCE_BATCH;
	let done = true;
	for (let i = 0; i < input.segmentIds.length; i += 1) {
		const sid = input.segmentIds[i];
		if (!sid) continue;
		const rows = await ctx.db
			.query("visitorEncounters")
			.withIndex("by_segment_id_and_attestation_id", (q) =>
				q.eq("segmentId", sid).eq("attestationId", undefined),
			)
			.take(budget);
		await Promise.all(rows.map((e) => ctx.db.patch(e._id, occ)));
		for (const e of rows) advanced.push(e._id);
		budget -= rows.length;
		if (budget === 0) {
			await ctx.scheduler.runAfter(
				0,
				internal.visitorEncounters.advanceMemberEncounters,
				{
					segmentIds: input.segmentIds.slice(i),
					attestationId: input.attestationId,
				},
			);
			done = false;
			break;
		}
	}
	await scheduleFacetSync(ctx, advanced, input.attestationId);
	return done;
}
