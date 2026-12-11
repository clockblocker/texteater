import { v } from "convex/values";
import { internalMutation } from "./_generated/server";
import {
	loadFacetOccurrenceContext,
	syncEncounterFacets,
} from "./model/encounterFacets";
import { recomputeVisitorReadingFormations } from "./model/visitorMorphemeFormations";

const BACKFILL_BATCH_SIZE = 64;

/**
 * Scheduled async facet indexer triggered from both `ensureVisitorEncounter`
 * and `advanceMemberEncounters` (ADR 0060). Keeping extraction in its own
 * isolated mutation keeps hot click-commit transactions light and within write
 * budgets.
 */
export const syncForEncounters = internalMutation({
	args: {
		encounterIds: v.array(v.id("visitorEncounters")),
		attestationId: v.id("attestations"),
	},
	returns: v.number(),
	handler: async (ctx, { encounterIds, attestationId }) => {
		if (encounterIds.length === 0) return 0;
		const facetCtx = await loadFacetOccurrenceContext(ctx, attestationId);
		if (!facetCtx) return 0;
		const knowledgeRow = await ctx.db
			.query("accumulatedKnowledge")
			.withIndex("by_owner_reading_key", (q) =>
				q.eq("ownerReadingKey", facetCtx.reading.readingKey),
			)
			.unique();
		const syncedVisitors = new Set<string>();
		let written = 0;
		for (const encounterId of encounterIds) {
			const encounter = await ctx.db.get(encounterId);
			if (!encounter || encounter.attestationId !== attestationId) {
				continue;
			}
			written += await syncEncounterFacets(ctx, encounter, facetCtx);
			if (!syncedVisitors.has(encounter.visitorId)) {
				syncedVisitors.add(encounter.visitorId);
				await recomputeVisitorReadingFormations(
					ctx,
					encounter.visitorId,
					facetCtx.reading._id,
					{
						reading: facetCtx.reading,
						lemma: facetCtx.lemma,
						knowledge: knowledgeRow?.knowledge,
					},
				);
			}
		}
		return written;
	},
});

/**
 * Idempotent paginated backfill populating `visitorEncounters.surfaceId` and
 * bounded `visitorEncounterFacets` rows for existing Visitor Encounters
 * (ADR 0060).
 */
export const backfillEncounterFacets = internalMutation({
	args: {
		cursor: v.optional(v.union(v.null(), v.string())),
		limit: v.optional(v.number()),
	},
	returns: v.object({
		processed: v.number(),
		patchedSurfaces: v.number(),
		writtenFacets: v.number(),
		isDone: v.boolean(),
		continueCursor: v.string(),
	}),
	handler: async (ctx, { cursor, limit }) => {
		const pageSize = Math.min(
			Math.max(1, limit ?? BACKFILL_BATCH_SIZE),
			BACKFILL_BATCH_SIZE,
		);
		const page = await ctx.db.query("visitorEncounters").paginate({
			cursor: cursor ?? null,
			numItems: pageSize,
		});

		let patchedSurfaces = 0;
		let writtenFacets = 0;
		const contextCache = new Map<
			string,
			Awaited<ReturnType<typeof loadFacetOccurrenceContext>>
		>();

		for (const encounter of page.page) {
			if (!encounter.attestationId) continue;
			const attKey = String(encounter.attestationId);
			let facetCtx = contextCache.get(attKey);
			if (facetCtx === undefined) {
				facetCtx = await loadFacetOccurrenceContext(
					ctx,
					encounter.attestationId,
				);
				contextCache.set(attKey, facetCtx);
			}
			if (!facetCtx) continue;
			if (encounter.surfaceId === undefined) {
				await ctx.db.patch(encounter._id, {
					surfaceId: facetCtx.surface._id,
				});
				patchedSurfaces += 1;
			}
			writtenFacets += await syncEncounterFacets(
				ctx,
				encounter,
				facetCtx,
			);
		}

		return {
			processed: page.page.length,
			patchedSurfaces,
			writtenFacets,
			isDone: page.isDone,
			continueCursor: page.continueCursor,
		};
	},
});
