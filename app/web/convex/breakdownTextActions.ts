import { v } from "convex/values";

import { internal } from "./_generated/api";
import { internalAction } from "./_generated/server";
import { stripScrollAnalysisGraph } from "./model/scrollAnalysisStripping";

const MAX_BACKFILL_BATCHES = 500;

/**
 * Replaces or removes a Reading's live Breakdown Text after safely stripping
 * its hidden Scroll's analysis graph (protecting the owning Reading itself).
 */
export const sync = internalAction({
	args: { ownerReadingKey: v.string() },
	returns: v.null(),
	handler: async (ctx, { ownerReadingKey }) => {
		const current = await ctx.runQuery(internal.breakdownTexts.loadSync, {
			ownerReadingKey,
		});
		if (!current || current.pendingConstituentsKey === undefined) {
			return null;
		}
		await stripScrollAnalysisGraph(ctx, current.scrollId, {
			protectedReadingKeys: [ownerReadingKey],
		});
		await ctx.runMutation(internal.breakdownTexts.deleteRows, {
			ownerReadingKey,
		});
		await ctx.runMutation(internal.breakdownTexts.resyncFromKnowledge, {
			ownerReadingKey,
		});
		return null;
	},
});

/** Backfills Breakdown Texts for all already-stored phraseme Readings. */
export const backfillAll = internalAction({
	args: {},
	returns: v.object({ scanned: v.number(), created: v.number() }),
	handler: async (ctx) => {
		let cursor: string | null = null;
		let scanned = 0;
		let created = 0;
		for (let batch = 0; batch < MAX_BACKFILL_BATCHES; batch += 1) {
			const page: {
				scanned: number;
				created: number;
				isDone: boolean;
				continueCursor: string;
			} = await ctx.runMutation(
				internal.breakdownTexts.backfillMissingBatch,
				{ cursor },
			);
			scanned += page.scanned;
			created += page.created;
			if (page.isDone) return { scanned, created };
			cursor = page.continueCursor;
		}
		throw new Error("Breakdown Text backfill exceeded its batch limit.");
	},
});
