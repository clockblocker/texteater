import { v } from "convex/values";

import { internalMutation } from "./_generated/server";
import {
	deleteBreakdownTextRows,
	findBreakdownText,
	STALE_BREAKDOWN_SYNC_MS,
	syncBreakdownText,
} from "./model/breakdownTexts";
import { hiddenTextScrollHasAnalysis } from "./model/hiddenTexts";

const BACKFILL_BATCH_SIZE = 100;

/**
 * Claims a pending Breakdown Text replacement/retraction. If the existing
 * hidden Scroll holds no analysis, replaces or removes it atomically in one
 * hop; otherwise records a run claim and returns `{ kind: "Strip", ... }`.
 */
export const beginSync = internalMutation({
	args: { ownerReadingKey: v.string() },
	returns: v.union(
		v.null(),
		v.object({ kind: v.literal("Done") }),
		v.object({
			kind: v.literal("Strip"),
			scrollId: v.id("scrolls"),
			runNumber: v.number(),
		}),
	),
	handler: async (ctx, { ownerReadingKey }) => {
		const row = await findBreakdownText(ctx, ownerReadingKey);
		if (!row || row.pendingConstituentsKey === undefined) return null;
		const now = Date.now();
		if (
			row.syncStartedAt !== undefined &&
			now - row.syncStartedAt < STALE_BREAKDOWN_SYNC_MS
		) {
			return null;
		}
		const hasAnalysis = await hiddenTextScrollHasAnalysis(
			ctx,
			row.scrollId,
		);
		if (!hasAnalysis) {
			await deleteBreakdownTextRows(ctx, row.scrollId);
			await ctx.db.delete(row._id);
			const accumulated = await ctx.db
				.query("accumulatedKnowledge")
				.withIndex("by_owner_reading_key", (q) =>
					q.eq("ownerReadingKey", ownerReadingKey),
				)
				.unique();
			if (accumulated) {
				await syncBreakdownText(
					ctx,
					ownerReadingKey,
					accumulated.knowledge,
				);
			}
			return { kind: "Done" as const };
		}
		const runNumber = (row.syncRunNumber ?? 0) + 1;
		await ctx.db.patch(row._id, {
			syncRunNumber: runNumber,
			syncStartedAt: now,
			updatedAt: now,
		});
		return {
			kind: "Strip" as const,
			scrollId: row.scrollId,
			runNumber,
		};
	},
});

/**
 * Finishes a claimed Breakdown Text replacement/retraction after stripping its
 * old hidden Scroll: verifies the run claim, deletes the stripped rows, and
 * re-materializes from the latest stored Knowledge in one transaction.
 */
export const finishSync = internalMutation({
	args: {
		ownerReadingKey: v.string(),
		expectedScrollId: v.id("scrolls"),
		runNumber: v.number(),
	},
	returns: v.boolean(),
	handler: async (ctx, { ownerReadingKey, expectedScrollId, runNumber }) => {
		const row = await findBreakdownText(ctx, ownerReadingKey);
		if (
			!row ||
			row.scrollId !== expectedScrollId ||
			row.syncRunNumber !== runNumber
		) {
			return false;
		}
		await deleteBreakdownTextRows(ctx, row.scrollId);
		await ctx.db.delete(row._id);
		const accumulated = await ctx.db
			.query("accumulatedKnowledge")
			.withIndex("by_owner_reading_key", (q) =>
				q.eq("ownerReadingKey", ownerReadingKey),
			)
			.unique();
		if (accumulated) {
			await syncBreakdownText(
				ctx,
				ownerReadingKey,
				accumulated.knowledge,
			);
		}
		return true;
	},
});

/** Deletes the state row and its stripped Scroll rows (used when pruning a Reading). */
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
