import { v } from "convex/values";
import { MAX_SENTENCES_PER_SCROLL } from "../server/textSubmissionLimits";
import {
	normalizeStyleSpans,
	type SentenceStyleSpan,
} from "../shared/sentence-decorations";
import type { Id } from "./_generated/dataModel";
import { mutation, type QueryCtx, query } from "./_generated/server";
import { requireMutationActorId, requireQueryActorId } from "./model/actor";
import { visitorError } from "./model/coreValidators";
import { readableScroll } from "./scrollViews";

const MAX_UPDATED_SENTENCES_PER_CALL = 24;

export const sentenceStyleSpanValidator = v.object({
	start: v.number(),
	end: v.number(),
	style: v.union(v.literal("bold"), v.literal("italic")),
});

const sentenceStylesRowValidator = v.object({
	sentenceId: v.id("sentences"),
	spans: v.array(sentenceStyleSpanValidator),
});

/** Loads stored style spans for a bounded set of Sentences for one Visitor. */
export async function loadVisitorSentenceStylesMap(
	ctx: QueryCtx,
	visitorId: string,
	sentenceIds: readonly Id<"sentences">[],
): Promise<Map<Id<"sentences">, readonly SentenceStyleSpan[]>> {
	const unique = [...new Set(sentenceIds)];
	const rows = await Promise.all(
		unique.map((sentenceId) =>
			ctx.db
				.query("visitorSentenceStyles")
				.withIndex("by_visitor_id_and_sentence_id", (q) =>
					q.eq("visitorId", visitorId).eq("sentenceId", sentenceId),
				)
				.unique(),
		),
	);
	const map = new Map<Id<"sentences">, readonly SentenceStyleSpan[]>();
	for (let index = 0; index < unique.length; index += 1) {
		const id = unique[index];
		const row = rows[index];
		if (id && row && row.spans.length > 0) {
			map.set(id, row.spans);
		}
	}
	return map;
}

/** Loads all inline style decorations saved by this Visitor on one Scroll. */
export const forScroll = query({
	args: {
		scrollId: v.string(),
		visitorId: v.optional(v.string()),
	},
	returns: v.array(sentenceStylesRowValidator),
	handler: async (ctx, { scrollId, visitorId }) => {
		const actorId = await requireQueryActorId(ctx, visitorId);
		const scroll = await readableScroll(ctx, scrollId, actorId);
		if (!scroll) return [];
		const rows = await ctx.db
			.query("visitorSentenceStyles")
			.withIndex("by_visitor_id_and_scroll_id", (q) =>
				q.eq("visitorId", actorId).eq("scrollId", scroll._id),
			)
			.take(MAX_SENTENCES_PER_SCROLL);
		return rows
			.filter((row) => row.spans.length > 0)
			.map((row) => ({
				sentenceId: row.sentenceId,
				spans: row.spans,
			}));
	},
});

/**
 * Replaces the normalized inline style spans (`bold` / `italic`) for one or
 * more Sentences in one atomic mutation (supporting multi-sentence Cmd+B / Cmd+I).
 * An empty span list removes the row cleanly.
 */
export const setForSentences = mutation({
	args: {
		visitorId: v.optional(v.string()),
		updates: v.array(
			v.object({
				sentenceId: v.string(),
				spans: v.array(sentenceStyleSpanValidator),
			}),
		),
	},
	returns: v.array(sentenceStylesRowValidator),
	handler: async (ctx, { visitorId, updates }) => {
		const actorId = await requireMutationActorId(ctx, visitorId);
		if (updates.length === 0) return [];
		if (updates.length > MAX_UPDATED_SENTENCES_PER_CALL) {
			throw visitorError(
				"InvalidInput",
				`Style updates may cover at most ${MAX_UPDATED_SENTENCES_PER_CALL} sentences at once.`,
			);
		}

		// Deduplicate updates by sentenceId (last write wins if repeated in one call).
		const latestByRawId = new Map<string, readonly SentenceStyleSpan[]>();
		for (const update of updates) {
			latestByRawId.set(update.sentenceId, update.spans);
		}

		const scrollVisibilityCache = new Map<string, boolean>();
		const now = Date.now();
		const results: {
			sentenceId: Id<"sentences">;
			spans: { start: number; end: number; style: "bold" | "italic" }[];
		}[] = [];

		for (const [rawId, rawSpans] of latestByRawId) {
			const sentenceId = ctx.db.normalizeId("sentences", rawId);
			if (!sentenceId) continue;
			const sentence = await ctx.db.get(sentenceId);
			if (!sentence) continue;
			const scrollKey = String(sentence.scrollId);
			let readable = scrollVisibilityCache.get(scrollKey);
			if (readable === undefined) {
				readable =
					(await readableScroll(ctx, scrollKey, actorId)) !== null;
				scrollVisibilityCache.set(scrollKey, readable);
			}
			if (!readable) continue;

			const normalized = normalizeStyleSpans(
				rawSpans,
				sentence.stitchedText,
				sentence.language,
			).map((span) => ({
				start: span.start,
				end: span.end,
				style: span.style,
			}));

			const existing = await ctx.db
				.query("visitorSentenceStyles")
				.withIndex("by_visitor_id_and_sentence_id", (q) =>
					q.eq("visitorId", actorId).eq("sentenceId", sentence._id),
				)
				.unique();

			if (normalized.length === 0) {
				if (existing) await ctx.db.delete(existing._id);
			} else if (existing) {
				await ctx.db.replace(existing._id, {
					visitorId: actorId,
					scrollId: sentence.scrollId,
					sentenceId: sentence._id,
					spans: normalized,
					updatedAt: now,
				});
			} else {
				await ctx.db.insert("visitorSentenceStyles", {
					visitorId: actorId,
					scrollId: sentence.scrollId,
					sentenceId: sentence._id,
					spans: normalized,
					updatedAt: now,
				});
			}
			results.push({ sentenceId: sentence._id, spans: normalized });
		}

		return results;
	},
});
