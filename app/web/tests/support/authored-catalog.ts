import { buildAuthoredCatalogSnapshot } from "../../server/authoredCatalogSnapshot";
import type { TestConvexDb } from "./convex";

/**
 * Seeds the indexed `authoredCatalog*` tables in a test Convex instance from
 * the cached `dumcorpus/inventories` snapshot (#1385). Idempotent.
 */
export async function seedAuthoredCatalog(t: TestConvexDb): Promise<void> {
	const snapshot = buildAuthoredCatalogSnapshot();
	await t.run(async (ctx) => {
		const existing = await ctx.db
			.query("authoredCatalogMeta")
			.withIndex("by_key", (q) => q.eq("key", "catalog"))
			.unique();
		if (existing?.contentHash === snapshot.contentHash) return;
		for (const row of snapshot.readings) {
			await ctx.db.insert("authoredCatalogReadings", {
				readingKey: row.readingKey,
				lemmaKey: row.lemmaKey,
				language: row.language,
				isArticle: row.isArticle,
				readingJson: JSON.stringify(row.reading),
				lemmaJson: JSON.stringify(row.lemma),
				knowledgeJson: JSON.stringify(row.knowledge),
			});
		}
		for (const row of snapshot.fusions) {
			await ctx.db.insert("authoredCatalogFusions", {
				...row,
				components: [...row.components],
			});
		}
		for (const row of snapshot.components) {
			await ctx.db.insert("authoredCatalogComponents", {
				componentKey: row.componentKey,
				language: row.language,
				readingJson: JSON.stringify(row.reading),
				surfaceJson: JSON.stringify(row.surface),
			});
		}
		for (const row of snapshot.alternatives) {
			await ctx.db.insert("authoredCatalogAlternatives", {
				lemmaKey: row.lemmaKey,
				language: row.language,
				alternatives: row.alternatives.map((alt) => ({
					feature: alt.feature,
					readingKey: alt.readingKey,
					canonicalForm: alt.canonicalForm,
					readingJson: JSON.stringify(alt.reading),
				})),
			});
		}
		await ctx.db.insert("authoredCatalogMeta", {
			key: "catalog",
			contentHash: snapshot.contentHash,
			syncedAt: Date.now(),
			closedRoutes: [...snapshot.closedRoutes],
		});
	});
}
