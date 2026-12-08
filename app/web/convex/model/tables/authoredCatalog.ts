import { defineTable } from "convex/server";
import { v } from "convex/values";

/**
 * Indexed Convex tables holding the reviewed Authored Catalog synced from
 * `dumcorpus/inventories` via `authoredCatalogSync:syncAuthoredCatalog`
 * (#1385). Keeping authored data in Convex tables removes the 400+ KB
 * `dumcorpus/inventories` bundle from every V8 isolate query/mutation.
 * Structured linguistic payloads are stored as canonical JSON strings so the
 * Convex schema stays language-agnostic and `any`-free.
 */
export const authoredCatalogTables = {
	authoredCatalogMeta: defineTable({
		key: v.literal("catalog"),
		contentHash: v.string(),
		syncedAt: v.number(),
		/** Route keys `"<language>:<family>:<kind>"` that resolve only to authored members. */
		closedRoutes: v.array(v.string()),
	}).index("by_key", ["key"]),

	authoredCatalogReadings: defineTable({
		readingKey: v.string(),
		lemmaKey: v.string(),
		language: v.string(),
		isArticle: v.boolean(),
		readingJson: v.string(),
		lemmaJson: v.string(),
		knowledgeJson: v.string(),
	})
		.index("by_reading_key", ["readingKey"])
		.index("by_lemma_key", ["lemmaKey"])
		.index("by_language", ["language"]),

	authoredCatalogFusions: defineTable({
		language: v.string(),
		form: v.string(),
		components: v.array(v.string()),
		oneLiner: v.string(),
	}).index("by_language_form", ["language", "form"]),

	authoredCatalogComponents: defineTable({
		componentKey: v.string(),
		language: v.string(),
		readingJson: v.string(),
		surfaceJson: v.string(),
	}).index("by_component_key", ["componentKey"]),

	authoredCatalogAlternatives: defineTable({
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
	}).index("by_lemma_key", ["lemmaKey"]),
};

/**
 * Reference catalog tables synced from `dumcorpus/inventories`. Preserved
 * across demo/user data resets so the authored catalog stays available.
 */
export const authoredCatalogTableNames = [
	"authoredCatalogMeta",
	"authoredCatalogReadings",
	"authoredCatalogFusions",
	"authoredCatalogComponents",
	"authoredCatalogAlternatives",
] as const;
