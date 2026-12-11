import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { deleteResolutionSessions } from "./resolutionSessions";

/** Segments one strip step deletes, each with its Encounters and emptied Attestation. */
export const STRIP_SEGMENT_BATCH = 128;
/** Encounters and Segments one strip step may delete, far below the write limit. */
export const STRIP_DELETE_BUDGET = 1_000;
const ENCOUNTER_PROBE = 16;

async function stripSentenceMeta(
	ctx: MutationCtx,
	sentence: Doc<"sentences">,
	budget: number,
): Promise<{ deleted: number; complete: boolean }> {
	const metaLimit = Math.min(STRIP_SEGMENT_BATCH, budget);
	const [sessions, explanations] = await Promise.all([
		ctx.db
			.query("resolutionSessions")
			.withIndex("by_sentence_id", (q) =>
				q.eq("sentenceId", sentence._id),
			)
			.take(metaLimit),
		ctx.db
			.query("pronounExplanations")
			.withIndex("by_sentence_id_and_pronoun_key", (q) =>
				q.eq("sentenceId", sentence._id),
			)
			.take(metaLimit),
	]);
	let deleted = 0;
	if (sessions.length > 0) {
		await deleteResolutionSessions(ctx, sessions);
		deleted += sessions.length;
		if (sessions.length === metaLimit || deleted >= budget) {
			return { deleted, complete: false };
		}
	}
	if (explanations.length > 0) {
		const toDelete = explanations.slice(0, budget - deleted);
		await Promise.all(toDelete.map(({ _id }) => ctx.db.delete(_id)));
		deleted += toDelete.length;
		if (
			explanations.length === metaLimit ||
			toDelete.length < explanations.length ||
			deleted >= budget
		) {
			return { deleted, complete: false };
		}
	}
	if (sentence.units !== undefined || sentence.segmentationFailed) {
		await ctx.db.patch(sentence._id, {
			units: undefined,
			segmentationFailed: undefined,
		});
	}
	return { deleted, complete: true };
}

async function deleteEmptiedAttestations(
	ctx: MutationCtx,
	attestationIds: ReadonlySet<Id<"attestations">>,
): Promise<number> {
	if (attestationIds.size === 0) return 0;
	const checks = await Promise.all(
		[...attestationIds].map(async (id) => {
			const [survivor, doc] = await Promise.all([
				ctx.db
					.query("segments")
					.withIndex("by_attestation_id", (q) =>
						q.eq("attestationMembership.attestationId", id),
					)
					.first(),
				ctx.db.get(id),
			]);
			return !survivor && doc ? id : null;
		}),
	);
	const doomed = checks.filter((id): id is Id<"attestations"> => id !== null);
	if (doomed.length > 0) {
		await Promise.all(doomed.map((id) => ctx.db.delete(id)));
	}
	return doomed.length;
}

function queueEncounterDeletes(
	ctx: MutationCtx,
	encounters: readonly Doc<"visitorEncounters">[],
	deletedEncounterIds: Id<"visitorEncounters">[],
	affectedVisitorReadings: {
		visitorId: string;
		readingId: Id<"readings">;
	}[],
	deletes: Promise<void>[],
): void {
	for (const encounter of encounters) {
		deletedEncounterIds.push(encounter._id);
		if (encounter.readingId) {
			affectedVisitorReadings.push({
				visitorId: encounter.visitorId,
				readingId: encounter.readingId,
			});
		}
		deletes.push(ctx.db.delete(encounter._id));
	}
}

async function cleanupDeletedEncounterSideEffects(
	ctx: MutationCtx,
	deletedEncounterIds: readonly Id<"visitorEncounters">[],
	affectedVisitorReadings: readonly {
		visitorId: string;
		readingId: Id<"readings">;
	}[],
): Promise<void> {
	if (deletedEncounterIds.length > 0) {
		const facetBuckets = await Promise.all(
			deletedEncounterIds.map((encounterId) =>
				ctx.db
					.query("visitorEncounterFacets")
					.withIndex("by_encounter_id", (q) =>
						q.eq("encounterId", encounterId),
					)
					.collect(),
			),
		);
		const facetRows = facetBuckets.flat();
		if (facetRows.length > 0) {
			await Promise.all(facetRows.map((row) => ctx.db.delete(row._id)));
		}
	}
	if (affectedVisitorReadings.length > 0) {
		await ctx.scheduler.runAfter(
			0,
			internal.visitorMorphemeFormations.recomputeForVisitorReadings,
			{ pairs: [...affectedVisitorReadings] },
		);
	}
}

async function stripSentenceSegmentChunk(
	ctx: MutationCtx,
	sentenceId: Id<"sentences">,
	budget: number,
): Promise<{ deleted: number; complete: boolean }> {
	const segLimit = Math.min(STRIP_SEGMENT_BATCH, budget);
	const segments = await ctx.db
		.query("segments")
		.withIndex("by_sentence_id_and_index", (q) =>
			q.eq("sentenceId", sentenceId),
		)
		.take(segLimit);
	if (segments.length === 0) return { deleted: 0, complete: true };
	const probeCap = Math.min(ENCOUNTER_PROBE, budget);
	const probed = await Promise.all(
		segments.map((segment) =>
			ctx.db
				.query("visitorEncounters")
				.withIndex("by_segment_id_and_attestation_id", (q) =>
					q.eq("segmentId", segment._id),
				)
				.take(probeCap),
		),
	);
	let deleted = 0;
	let hitBudget = false;
	const deletes: Promise<void>[] = [];
	const deletedEncounterIds: Id<"visitorEncounters">[] = [];
	const affectedVisitorReadings: {
		visitorId: string;
		readingId: Id<"readings">;
	}[] = [];
	const leftAttestationIds = new Set<Id<"attestations">>();
	for (const [index, segment] of segments.entries()) {
		const remaining = budget - deleted;
		if (remaining <= leftAttestationIds.size) {
			hitBudget = true;
			break;
		}
		const available = remaining - leftAttestationIds.size;
		let encounters = probed[index] ?? [];
		if (encounters.length === probeCap && available > probeCap) {
			encounters = await ctx.db
				.query("visitorEncounters")
				.withIndex("by_segment_id_and_attestation_id", (q) =>
					q.eq("segmentId", segment._id),
				)
				.take(available);
		}
		if (encounters.length >= available) {
			queueEncounterDeletes(
				ctx,
				encounters.slice(0, available),
				deletedEncounterIds,
				affectedVisitorReadings,
				deletes,
			);
			deleted += available;
			hitBudget = true;
			break;
		}
		queueEncounterDeletes(
			ctx,
			encounters,
			deletedEncounterIds,
			affectedVisitorReadings,
			deletes,
		);
		deletes.push(ctx.db.delete(segment._id));
		deleted += encounters.length + 1;
		const attestationId = segment.attestationMembership?.attestationId;
		if (attestationId) leftAttestationIds.add(attestationId);
		if (deleted + leftAttestationIds.size >= budget) {
			hitBudget = index < segments.length - 1;
			break;
		}
	}
	if (deletes.length > 0) await Promise.all(deletes);
	await cleanupDeletedEncounterSideEffects(
		ctx,
		deletedEncounterIds,
		affectedVisitorReadings,
	);
	deleted += await deleteEmptiedAttestations(ctx, leftAttestationIds);
	return {
		deleted,
		complete: !hitBudget && segments.length < segLimit && deleted < budget,
	};
}

/** Deletes up to `budget` rows of a Sentence's analysis. */
export async function stripSentenceAnalysisBatch(
	ctx: MutationCtx,
	sentence: Doc<"sentences">,
	budget: number,
): Promise<{ deleted: number; complete: boolean }> {
	if (budget <= 0) return { deleted: 0, complete: false };
	const meta = await stripSentenceMeta(ctx, sentence, budget);
	let deleted = meta.deleted;
	if (!meta.complete) return { deleted, complete: false };
	while (deleted < budget) {
		const chunk = await stripSentenceSegmentChunk(
			ctx,
			sentence._id,
			budget - deleted,
		);
		deleted += chunk.deleted;
		if (chunk.complete) return { deleted, complete: true };
		if (chunk.deleted === 0) break;
	}
	return { deleted, complete: false };
}
