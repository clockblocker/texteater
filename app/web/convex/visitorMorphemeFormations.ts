import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { internalMutation } from "./_generated/server";
import {
	recomputeVisitorReadingFormations,
	syncVisitorMorphemeFormationsForReading,
} from "./model/visitorMorphemeFormations";

const BACKFILL_BATCH_SIZE = 64;
const MAX_ENCOUNTERS_PER_READING_SCAN = 2048;

/**
 * Scheduled async sync triggered from `replaceAccumulatedKnowledge` whenever a
 * Reading's Breakdown publishes or updates (closing the Beat 1 Encounter ->
 * Beat 2/3 Breakdown async race, ADR 0061).
 */
export const syncForReading = internalMutation({
	args: {
		ownerReadingKey: v.string(),
	},
	returns: v.number(),
	handler: async (ctx, { ownerReadingKey }) => {
		const [reading, knowledgeRow] = await Promise.all([
			ctx.db
				.query("readings")
				.withIndex("by_reading_key", (q) =>
					q.eq("readingKey", ownerReadingKey),
				)
				.unique(),
			ctx.db
				.query("accumulatedKnowledge")
				.withIndex("by_owner_reading_key", (q) =>
					q.eq("ownerReadingKey", ownerReadingKey),
				)
				.unique(),
		]);
		if (!reading) return 0;
		const lemma = await ctx.db.get(reading.lemmaId);
		if (!lemma) return 0;

		const encounters = await ctx.db
			.query("visitorEncounters")
			.withIndex("by_reading_id", (q) => q.eq("readingId", reading._id))
			.take(MAX_ENCOUNTERS_PER_READING_SCAN);
		if (encounters.length === 0) return 0;

		const byVisitor = new Map<
			string,
			{ count: number; lastEncounteredAt: number }
		>();
		for (const encounter of encounters) {
			const prev = byVisitor.get(encounter.visitorId);
			if (!prev) {
				byVisitor.set(encounter.visitorId, {
					count: 1,
					lastEncounteredAt: encounter.encounteredAt,
				});
			} else {
				prev.count += 1;
				if (encounter.encounteredAt > prev.lastEncounteredAt) {
					prev.lastEncounteredAt = encounter.encounteredAt;
				}
			}
		}

		let written = 0;
		for (const [visitorId, stats] of byVisitor) {
			written += await syncVisitorMorphemeFormationsForReading(ctx, {
				visitorId,
				reading,
				lemma,
				knowledge: knowledgeRow?.knowledge,
				encounterCount: stats.count,
				lastEncounteredAt: stats.lastEncounteredAt,
			});
		}
		return written;
	},
});

/**
 * Recomputes `visitorMorphemeFormations` after Scroll/Sentence analysis
 * stripping removes Visitor Encounters so deleted scrolls don't leave stale
 * words behind in Grammar Guide Accumulators (ADR 0061).
 */
export const recomputeForVisitorReadings = internalMutation({
	args: {
		pairs: v.array(
			v.object({
				visitorId: v.string(),
				readingId: v.id("readings"),
			}),
		),
	},
	returns: v.number(),
	handler: async (ctx, { pairs }) => {
		const seen = new Set<string>();
		let written = 0;
		for (const pair of pairs) {
			const key = `${pair.visitorId}:${String(pair.readingId)}`;
			if (seen.has(key)) continue;
			seen.add(key);
			written += await recomputeVisitorReadingFormations(
				ctx,
				pair.visitorId,
				pair.readingId,
			);
		}
		return written;
	},
});

/**
 * Idempotent paginated backfill populating `visitorMorphemeFormations` across
 * every stored `accumulatedKnowledge` row that has Visitor Encounters (ADR 0061).
 */
export const backfill = internalMutation({
	args: {
		cursor: v.optional(v.union(v.null(), v.string())),
		limit: v.optional(v.number()),
	},
	returns: v.object({
		processed: v.number(),
		writtenFormations: v.number(),
		isDone: v.boolean(),
		continueCursor: v.string(),
	}),
	handler: async (ctx, { cursor, limit }) => {
		const pageSize = Math.min(
			Math.max(1, limit ?? BACKFILL_BATCH_SIZE),
			BACKFILL_BATCH_SIZE,
		);
		const page = await ctx.db.query("accumulatedKnowledge").paginate({
			cursor: cursor ?? null,
			numItems: pageSize,
		});

		let writtenFormations = 0;
		for (const knowledgeRow of page.page) {
			const reading = await ctx.db
				.query("readings")
				.withIndex("by_reading_key", (q) =>
					q.eq("readingKey", knowledgeRow.ownerReadingKey),
				)
				.unique();
			if (!reading) continue;
			const lemma = await ctx.db.get(reading.lemmaId);
			if (!lemma) continue;

			const encounters = await ctx.db
				.query("visitorEncounters")
				.withIndex("by_reading_id", (q) =>
					q.eq("readingId", reading._id),
				)
				.take(MAX_ENCOUNTERS_PER_READING_SCAN);
			if (encounters.length === 0) continue;

			const byVisitor = new Map<
				string,
				{
					count: number;
					lastEncounteredAt: number;
					readingId: Id<"readings">;
				}
			>();
			for (const encounter of encounters) {
				const prev = byVisitor.get(encounter.visitorId);
				if (!prev) {
					byVisitor.set(encounter.visitorId, {
						count: 1,
						lastEncounteredAt: encounter.encounteredAt,
						readingId: reading._id,
					});
				} else {
					prev.count += 1;
					if (encounter.encounteredAt > prev.lastEncounteredAt) {
						prev.lastEncounteredAt = encounter.encounteredAt;
					}
				}
			}

			for (const [visitorId, stats] of byVisitor) {
				writtenFormations +=
					await syncVisitorMorphemeFormationsForReading(ctx, {
						visitorId,
						reading,
						lemma,
						knowledge: knowledgeRow.knowledge,
						encounterCount: stats.count,
						lastEncounteredAt: stats.lastEncounteredAt,
					});
			}
		}

		return {
			processed: page.page.length,
			writtenFormations,
			isDone: page.isDone,
			continueCursor: page.continueCursor,
		};
	},
});
