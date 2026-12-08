import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";

const CLEAR_BATCH_SIZE = 250;

const catalogDataTableValidator = v.union(
	v.literal("authoredCatalogReadings"),
	v.literal("authoredCatalogFusions"),
	v.literal("authoredCatalogComponents"),
	v.literal("authoredCatalogAlternatives"),
);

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
		rows: v.array(
			v.object({
				readingKey: v.string(),
				lemmaKey: v.string(),
				language: v.string(),
				isArticle: v.boolean(),
				readingJson: v.string(),
				lemmaJson: v.string(),
				knowledgeJson: v.string(),
			}),
		),
	},
	returns: v.null(),
	handler: async (ctx, { rows }) => {
		await Promise.all(
			rows.map((row) => ctx.db.insert("authoredCatalogReadings", row)),
		);
		return null;
	},
});

export const insertFusionsBatch = internalMutation({
	args: {
		rows: v.array(
			v.object({
				language: v.string(),
				form: v.string(),
				components: v.array(v.string()),
				oneLiner: v.string(),
			}),
		),
	},
	returns: v.null(),
	handler: async (ctx, { rows }) => {
		await Promise.all(
			rows.map((row) => ctx.db.insert("authoredCatalogFusions", row)),
		);
		return null;
	},
});

export const insertComponentsBatch = internalMutation({
	args: {
		rows: v.array(
			v.object({
				componentKey: v.string(),
				language: v.string(),
				readingJson: v.string(),
				surfaceJson: v.string(),
			}),
		),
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
		rows: v.array(
			v.object({
				lemmaKey: v.string(),
				language: v.string(),
				alternatives: v.array(
					v.object({
						feature: v.union(
							v.literal("case"),
							v.literal("person"),
							v.literal("number"),
							v.literal("gender"),
						),
						readingKey: v.string(),
						canonicalForm: v.string(),
						readingJson: v.string(),
					}),
				),
			}),
		),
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
