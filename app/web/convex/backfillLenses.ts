import { v } from "convex/values";
import { internalMutation } from "./_generated/server";
import { syncGovernmentEdges } from "./model/governmentEdges";

const BACKFILL_BATCH_SIZE = 100;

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
