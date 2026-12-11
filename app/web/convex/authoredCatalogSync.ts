"use node";

import { v } from "convex/values";
import { buildAuthoredCatalogSnapshot } from "../server/authoredCatalogSnapshot";
import { internal } from "./_generated/api";
import { internalAction } from "./_generated/server";
import { authoredCatalogDataTableNames } from "./model/tables/authoredCatalog";

const INSERT_BATCH_SIZE = 100;

function chunks<T>(items: readonly T[], size: number): T[][] {
	const result: T[][] = [];
	for (let index = 0; index < items.length; index += size) {
		result.push(items.slice(index, index + size));
	}
	return result;
}

type SyncAuthoredCatalogResult = {
	readonly synced: boolean;
	readonly contentHash: string;
	readonly counts: {
		readonly readings: number;
		readonly morphemes: number;
		readonly fusions: number;
		readonly shorthands: number;
		readonly components: number;
		readonly alternatives: number;
		readonly guides: number;
		readonly guideTriggers: number;
		readonly guideMorphemeBands: number;
	};
};

/**
 * Idempotent `"use node"` action that syncs the reviewed Authored Catalog
 * from `dumcorpus/inventories` and `dumcorpus/guides` into Convex's indexed
 * `authoredCatalog*` tables (#1385, #1417). Stamped with a SHA-256 content
 * hash so repeated runs are a single indexed metadata read and a no-op when
 * already current.
 */
export const syncAuthoredCatalog = internalAction({
	args: { force: v.optional(v.boolean()) },
	returns: v.object({
		synced: v.boolean(),
		contentHash: v.string(),
		counts: v.object({
			readings: v.number(),
			morphemes: v.number(),
			fusions: v.number(),
			shorthands: v.number(),
			components: v.number(),
			alternatives: v.number(),
			guides: v.number(),
			guideTriggers: v.number(),
			guideMorphemeBands: v.number(),
		}),
	}),
	handler: async (ctx, { force }): Promise<SyncAuthoredCatalogResult> => {
		const snapshot = buildAuthoredCatalogSnapshot();
		const counts = {
			readings: snapshot.readings.length,
			morphemes: snapshot.morphemes.length,
			fusions: snapshot.fusions.length,
			shorthands: snapshot.shorthands.length,
			components: snapshot.components.length,
			alternatives: snapshot.alternatives.length,
			guides: snapshot.guides.length,
			guideTriggers: snapshot.guideTriggers.length,
			guideMorphemeBands: snapshot.guideMorphemeBands.length,
		};
		const existing: { contentHash: string; syncedAt: number } | null =
			await ctx.runQuery(
				internal.authoredCatalogMutations.getCatalogMeta,
				{},
			);
		if (!force && existing?.contentHash === snapshot.contentHash) {
			return {
				synced: false,
				contentHash: snapshot.contentHash,
				counts,
			};
		}

		for (const table of authoredCatalogDataTableNames) {
			for (;;) {
				const { hasMore } = await ctx.runMutation(
					internal.authoredCatalogMutations.clearCatalogTableBatch,
					{ table },
				);
				if (!hasMore) break;
			}
		}

		for (const batch of chunks(snapshot.readings, INSERT_BATCH_SIZE)) {
			await ctx.runMutation(
				internal.authoredCatalogMutations.insertReadingsBatch,
				{
					rows: batch.map((row) => ({
						readingKey: row.readingKey,
						lemmaKey: row.lemmaKey,
						language: row.language,
						shadowDescriptorKey: row.shadowDescriptorKey,
						isArticle: row.isArticle,
						readingJson: JSON.stringify(row.reading),
						lemmaJson: JSON.stringify(row.lemma),
						knowledgeJson: JSON.stringify(row.knowledge),
						...(row.functionalFacets !== undefined
							? {
									functionalFacetsJson: JSON.stringify(
										row.functionalFacets,
									),
								}
							: {}),
						...(row.usageTip
							? { usageTipJson: JSON.stringify(row.usageTip) }
							: {}),
						...(row.seeGuideId
							? { seeGuideId: row.seeGuideId }
							: {}),
					})),
				},
			);
		}
		for (const batch of chunks(snapshot.morphemes, INSERT_BATCH_SIZE)) {
			await ctx.runMutation(
				internal.authoredCatalogMutations.insertMorphemesBatch,
				{
					rows: batch.map((row) => ({
						morphemeKey: row.morphemeKey,
						language: row.language,
						canonicalForm: row.canonicalForm,
						kind: row.kind,
						...(row.separability
							? { separability: row.separability }
							: {}),
						catalogTier: row.catalogTier,
						showFormations: row.showFormations,
						glossEn: row.glossEn,
						glossRu: row.glossRu,
						coreFunctionEn: row.coreFunctionEn,
						coreFunctionRu: row.coreFunctionRu,
						examples: [...row.examples],
						...(row.allomorphs && row.allomorphs.length > 0
							? { allomorphs: [...row.allomorphs] }
							: {}),
						...(row.seeGuideId
							? { seeGuideId: row.seeGuideId }
							: {}),
						entryJson: JSON.stringify({
							senses: row.senses,
							...(row.allomorphs
								? { allomorphs: row.allomorphs }
								: {}),
							...(row.parts ? { parts: row.parts } : {}),
						}),
					})),
				},
			);
		}
		for (const batch of chunks(snapshot.fusions, INSERT_BATCH_SIZE)) {
			await ctx.runMutation(
				internal.authoredCatalogMutations.insertFusionsBatch,
				{
					rows: batch.map((row) => ({
						...row,
						components: [...row.components],
					})),
				},
			);
		}
		for (const batch of chunks(snapshot.shorthands, INSERT_BATCH_SIZE)) {
			await ctx.runMutation(
				internal.authoredCatalogMutations.insertShorthandsBatch,
				{
					rows: batch.map((row) => ({
						...row,
						expansions: [...row.expansions],
					})),
				},
			);
		}
		for (const batch of chunks(snapshot.components, INSERT_BATCH_SIZE)) {
			await ctx.runMutation(
				internal.authoredCatalogMutations.insertComponentsBatch,
				{
					rows: batch.map((row) => ({
						componentKey: row.componentKey,
						language: row.language,
						readingJson: JSON.stringify(row.reading),
						surfaceJson: JSON.stringify(row.surface),
					})),
				},
			);
		}
		for (const batch of chunks(snapshot.alternatives, INSERT_BATCH_SIZE)) {
			await ctx.runMutation(
				internal.authoredCatalogMutations.insertAlternativesBatch,
				{
					rows: batch.map((row) => ({
						lemmaKey: row.lemmaKey,
						language: row.language,
						alternatives: row.alternatives.map((alt) => ({
							feature: alt.feature,
							readingKey: alt.readingKey,
							canonicalForm: alt.canonicalForm,
							readingJson: JSON.stringify(alt.reading),
						})),
					})),
				},
			);
		}
		for (const batch of chunks(snapshot.guides, INSERT_BATCH_SIZE)) {
			await ctx.runMutation(
				internal.authoredCatalogMutations.insertGuidesBatch,
				{
					rows: batch.map((guide) => ({
						guideId: guide.id,
						language: guide.language,
						scope: guide.scope,
						...(guide.level !== undefined
							? { level: guide.level }
							: {}),
						guideJson: JSON.stringify(guide),
					})),
				},
			);
		}
		for (const batch of chunks(snapshot.guideTriggers, INSERT_BATCH_SIZE)) {
			await ctx.runMutation(
				internal.authoredCatalogMutations.insertGuideTriggersBatch,
				{
					rows: batch.map((trigger) => ({
						triggerKey: trigger.triggerKey,
						guideId: trigger.guideId,
						language: trigger.language,
						noteScopes: [...trigger.noteScopes],
						...(trigger.surfaceOnFront
							? { surfaceOnFront: true }
							: {}),
						...(trigger.priority !== undefined
							? { priority: trigger.priority }
							: {}),
						...(trigger.where !== undefined
							? { whereJson: JSON.stringify(trigger.where) }
							: {}),
					})),
				},
			);
		}
		for (const batch of chunks(
			snapshot.guideMorphemeBands,
			INSERT_BATCH_SIZE,
		)) {
			await ctx.runMutation(
				internal.authoredCatalogMutations.insertGuideMorphemeBandsBatch,
				{
					rows: batch.map((row) => ({ ...row })),
				},
			);
		}

		await ctx.runMutation(
			internal.authoredCatalogMutations.commitCatalogMeta,
			{
				contentHash: snapshot.contentHash,
				closedRoutes: [...snapshot.closedRoutes],
			},
		);

		return {
			synced: true,
			contentHash: snapshot.contentHash,
			counts,
		};
	},
});
