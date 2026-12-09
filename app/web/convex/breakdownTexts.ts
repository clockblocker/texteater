import { v } from "convex/values";

import { internalMutation, internalQuery } from "./_generated/server";
import {
	deleteBreakdownTextRows,
	findBreakdownText,
	syncBreakdownText,
} from "./model/breakdownTexts";

const BACKFILL_BATCH_SIZE = 100;

export const loadSync = internalQuery({
	args: { ownerReadingKey: v.string() },
	returns: v.union(
		v.null(),
		v.object({
			scrollId: v.id("scrolls"),
			sentenceId: v.id("sentences"),
			constituentsKey: v.string(),
			pendingConstituentsKey: v.optional(v.string()),
		}),
	),
	handler: async (ctx, { ownerReadingKey }) => {
		const row = await findBreakdownText(ctx, ownerReadingKey);
		if (!row) return null;
		return {
			scrollId: row.scrollId,
			sentenceId: row.sentenceId,
			constituentsKey: row.constituentsKey,
			...(row.pendingConstituentsKey !== undefined
				? { pendingConstituentsKey: row.pendingConstituentsKey }
				: {}),
		};
	},
});

/** Deletes the state row and its stripped Scroll rows. */
export const deleteRows = internalMutation({
	args: { ownerReadingKey: v.string() },
	returns: v.null(),
	handler: async (ctx, { ownerReadingKey }) => {
		const row = await findBreakdownText(ctx, ownerReadingKey);
		if (!row) return null;
		await deleteBreakdownTextRows(ctx, row.scrollId);
		await ctx.db.delete(row._id);
		return null;
	},
});

/** Re-materializes a Reading's Breakdown Text from its current stored Knowledge. */
export const resyncFromKnowledge = internalMutation({
	args: { ownerReadingKey: v.string() },
	returns: v.boolean(),
	handler: async (ctx, { ownerReadingKey }) => {
		const accumulated = await ctx.db
			.query("accumulatedKnowledge")
			.withIndex("by_owner_reading_key", (q) =>
				q.eq("ownerReadingKey", ownerReadingKey),
			)
			.unique();
		if (!accumulated) return false;
		return syncBreakdownText(ctx, ownerReadingKey, accumulated.knowledge);
	},
});

/** Backfills missing Breakdown Texts for existing phraseme Readings in bounded pages. */
export const backfillMissingBatch = internalMutation({
	args: { cursor: v.union(v.null(), v.string()) },
	returns: v.object({
		scanned: v.number(),
		created: v.number(),
		isDone: v.boolean(),
		continueCursor: v.string(),
	}),
	handler: async (ctx, { cursor }) => {
		const page = await ctx.db.query("accumulatedKnowledge").paginate({
			cursor,
			numItems: BACKFILL_BATCH_SIZE,
		});
		let created = 0;
		for (const row of page.page) {
			if (
				await syncBreakdownText(ctx, row.ownerReadingKey, row.knowledge)
			) {
				created += 1;
			}
		}
		return {
			scanned: page.page.length,
			created,
			isDone: page.isDone,
			continueCursor: page.continueCursor,
		};
	},
});
