import { v } from "convex/values";
import type * as Dumling from "dumling/types";
import { internal } from "./_generated/api";
import { internalMutation } from "./_generated/server";
import { syncGovernmentEdges } from "./model/governmentEdges";
import { lemmaValue } from "./model/occurrenceAttestations";
import {
	MAX_MOVED_OWNERS,
	moveLinksToStoredLemma,
	processReferenceBatch,
} from "./model/pendingLinks";

const BACKFILL_BATCH_SIZE = 100;
const LINK_BACKFILL_BATCH_SIZE = 50;

/**
 * Idempotent cursor-paginated backfill for `governmentEdges` across existing
 * `accumulatedKnowledge` rows (ADR 0059).
 */
export const backfillGovernmentEdges = internalMutation({
	args: { cursor: v.optional(v.union(v.string(), v.null())) },
	returns: v.object({
		processed: v.number(),
		isDone: v.boolean(),
		continueCursor: v.string(),
	}),
	handler: async (ctx, { cursor }) => {
		const page = await ctx.db.query("accumulatedKnowledge").paginate({
			cursor: cursor ?? null,
			numItems: BACKFILL_BATCH_SIZE,
		});
		for (const row of page.page) {
			await syncGovernmentEdges(ctx, row.ownerReadingKey, row.knowledge);
		}
		return {
			processed: page.page.length,
			isDone: page.isDone,
			continueCursor: page.continueCursor,
		};
	},
});

/**
 * Continuation mutation scheduled by `moveLinksToStoredLemma` whenever a hot
 * Shadow hub has more than `MAX_MOVED_OWNERS` (200) referencing Readings.
 */
export const continueMoveLinksToStoredLemma = internalMutation({
	args: {
		shadowId: v.id("shadows"),
		lemmaJson: v.string(),
		mode: v.union(v.literal("promote"), v.literal("retract")),
		cursor: v.union(v.string(), v.null()),
	},
	returns: v.object({
		movedCount: v.number(),
		isDone: v.boolean(),
	}),
	handler: async (ctx, { shadowId, lemmaJson, mode, cursor }) => {
		const lemma = JSON.parse(lemmaJson) as Dumling.Lemma;
		const page = await ctx.db
			.query("structuralShadowReferences")
			.withIndex("by_shadow_id", (q) => q.eq("shadowId", shadowId))
			.paginate({ cursor, numItems: MAX_MOVED_OWNERS });
		const movedOwners = await processReferenceBatch(ctx, {
			lemma,
			mode,
			rows: page.page,
		});
		if (!page.isDone) {
			await ctx.scheduler.runAfter(
				0,
				internal.backfillLenses.continueMoveLinksToStoredLemma,
				{
					shadowId,
					lemmaJson,
					mode,
					cursor: page.continueCursor,
				},
			);
		}
		return {
			movedCount: movedOwners.size,
			isDone: page.isDone,
		};
	},
});

/**
 * Idempotent cursor-paginated maintenance backfill that reconciles pending
 * Breakdown/Source links (including `Merge.parts` and previously materialized
 * authored Lemmas) against all stored dictionary Lemmas.
 */
export const backfillPendingBreakdownLinks = internalMutation({
	args: { cursor: v.optional(v.union(v.string(), v.null())) },
	returns: v.object({
		processedLemmas: v.number(),
		movedOwners: v.number(),
		isDone: v.boolean(),
		continueCursor: v.string(),
	}),
	handler: async (ctx, { cursor }) => {
		const page = await ctx.db.query("dictionaryLemmas").paginate({
			cursor: cursor ?? null,
			numItems: LINK_BACKFILL_BATCH_SIZE,
		});
		let movedOwners = 0;
		for (const row of page.page) {
			const lemmaDoc = await ctx.db.get(row.lemmaId);
			if (!lemmaDoc) continue;
			const moved = await moveLinksToStoredLemma(
				ctx,
				lemmaValue(lemmaDoc) as Dumling.Lemma,
			);
			movedOwners += moved.size;
		}
		return {
			processedLemmas: page.page.length,
			movedOwners,
			isDone: page.isDone,
			continueCursor: page.continueCursor,
		};
	},
});
