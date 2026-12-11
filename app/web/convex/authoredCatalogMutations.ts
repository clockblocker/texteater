import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import { literalUnion } from "./model/coreValidators";
import {
	authoredCatalogAlternativeRowValidator,
	authoredCatalogComponentRowValidator,
	authoredCatalogDataTableNames,
	authoredCatalogFusionRowValidator,
	authoredCatalogGuideMorphemeBandRowValidator,
	authoredCatalogGuideRowValidator,
	authoredCatalogGuideTriggerRowValidator,
	authoredCatalogMorphemeRowValidator,
	authoredCatalogReadingRowValidator,
	authoredCatalogShorthandRowValidator,
} from "./model/tables/authoredCatalog";

const CLEAR_BATCH_SIZE = 250;

const catalogDataTableValidator = literalUnion(authoredCatalogDataTableNames);

export const getCatalogMeta = internalQuery({
	args: {},
	returns: v.union(
		v.null(),
		v.object({
			contentHash: v.string(),
			syncedAt: v.number(),
		}),
	),
	handler: async (ctx) => {
		const row = await ctx.db
			.query("authoredCatalogMeta")
			.withIndex("by_key", (q) => q.eq("key", "catalog"))
			.unique();
		return row
			? { contentHash: row.contentHash, syncedAt: row.syncedAt }
			: null;
	},
});

export const clearCatalogTableBatch = internalMutation({
	args: { table: catalogDataTableValidator },
	returns: v.object({ deleted: v.number(), hasMore: v.boolean() }),
	handler: async (ctx, { table }) => {
		const rows = await ctx.db.query(table).take(CLEAR_BATCH_SIZE + 1);
		const batch = rows.slice(0, CLEAR_BATCH_SIZE);
		await Promise.all(batch.map((row) => ctx.db.delete(row._id)));
		return {
			deleted: batch.length,
			hasMore: rows.length > CLEAR_BATCH_SIZE,
		};
	},
});

export const insertReadingsBatch = internalMutation({
	args: {
		rows: v.array(authoredCatalogReadingRowValidator),
	},
	returns: v.null(),
	handler: async (ctx, { rows }) => {
		await Promise.all(
			rows.map((row) => ctx.db.insert("authoredCatalogReadings", row)),
		);
		return null;
	},
});

export const insertMorphemesBatch = internalMutation({
	args: {
		rows: v.array(authoredCatalogMorphemeRowValidator),
	},
	returns: v.null(),
	handler: async (ctx, { rows }) => {
		await Promise.all(
			rows.map((row) => ctx.db.insert("authoredCatalogMorphemes", row)),
		);
		return null;
	},
});

export const insertFusionsBatch = internalMutation({
	args: {
		rows: v.array(authoredCatalogFusionRowValidator),
	},
	returns: v.null(),
	handler: async (ctx, { rows }) => {
		await Promise.all(
			rows.map((row) => ctx.db.insert("authoredCatalogFusions", row)),
		);
		return null;
	},
});

export const insertShorthandsBatch = internalMutation({
	args: {
		rows: v.array(authoredCatalogShorthandRowValidator),
	},
	returns: v.null(),
	handler: async (ctx, { rows }) => {
		await Promise.all(
			rows.map((row) => ctx.db.insert("authoredCatalogShorthands", row)),
		);
		return null;
	},
});

export const insertComponentsBatch = internalMutation({
	args: {
		rows: v.array(authoredCatalogComponentRowValidator),
	},
	returns: v.null(),
	handler: async (ctx, { rows }) => {
		await Promise.all(
			rows.map((row) => ctx.db.insert("authoredCatalogComponents", row)),
		);
		return null;
	},
});

export const insertAlternativesBatch = internalMutation({
	args: {
		rows: v.array(authoredCatalogAlternativeRowValidator),
	},
	returns: v.null(),
	handler: async (ctx, { rows }) => {
		await Promise.all(
			rows.map((row) =>
				ctx.db.insert("authoredCatalogAlternatives", row),
			),
		);
		return null;
	},
});

export const insertGuidesBatch = internalMutation({
	args: {
		rows: v.array(authoredCatalogGuideRowValidator),
	},
	returns: v.null(),
	handler: async (ctx, { rows }) => {
		await Promise.all(
			rows.map((row) => ctx.db.insert("authoredCatalogGuides", row)),
		);
		return null;
	},
});

export const insertGuideTriggersBatch = internalMutation({
	args: {
		rows: v.array(authoredCatalogGuideTriggerRowValidator),
	},
	returns: v.null(),
	handler: async (ctx, { rows }) => {
		await Promise.all(
			rows.map((row) =>
				ctx.db.insert("authoredCatalogGuideTriggers", row),
			),
		);
		return null;
	},
});

export const insertGuideMorphemeBandsBatch = internalMutation({
	args: {
		rows: v.array(authoredCatalogGuideMorphemeBandRowValidator),
	},
	returns: v.null(),
	handler: async (ctx, { rows }) => {
		await Promise.all(
			rows.map((row) =>
				ctx.db.insert("authoredCatalogGuideMorphemeBands", row),
			),
		);
		return null;
	},
});

export const commitCatalogMeta = internalMutation({
	args: {
		contentHash: v.string(),
		closedRoutes: v.array(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, { contentHash, closedRoutes }) => {
		const existing = await ctx.db
			.query("authoredCatalogMeta")
			.withIndex("by_key", (q) => q.eq("key", "catalog"))
			.unique();
		const syncedAt = Date.now();
		if (existing) {
			await ctx.db.patch(existing._id, {
				contentHash,
				syncedAt,
				closedRoutes,
			});
		} else {
			await ctx.db.insert("authoredCatalogMeta", {
				key: "catalog",
				contentHash,
				syncedAt,
				closedRoutes,
			});
		}
		return null;
	},
});
