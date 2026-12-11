import { defineTable } from "convex/server";
import { v } from "convex/values";

export const authoredCatalogReadingRowValidator = v.object({
	readingKey: v.string(),
	lemmaKey: v.string(),
	language: v.string(),
	shadowDescriptorKey: v.optional(v.string()),
	isArticle: v.boolean(),
	readingJson: v.string(),
	lemmaJson: v.string(),
	knowledgeJson: v.string(),
	functionalFacetsJson: v.optional(v.string()),
	usageTipJson: v.optional(v.string()),
	seeGuideId: v.optional(v.string()),
});

export const authoredCatalogMorphemeRowValidator = v.object({
	morphemeKey: v.string(),
	language: v.string(),
	canonicalForm: v.string(),
	kind: v.string(),
	separability: v.optional(v.string()),
	catalogTier: v.optional(v.union(v.literal("core"), v.literal("compound"))),
	showFormations: v.optional(v.boolean()),
	glossEn: v.string(),
	glossRu: v.string(),
	coreFunctionEn: v.string(),
	coreFunctionRu: v.string(),
	examples: v.array(v.string()),
	allomorphs: v.optional(v.array(v.string())),
	seeGuideId: v.optional(v.string()),
	entryJson: v.optional(v.string()),
});

export const authoredCatalogFusionRowValidator = v.object({
	language: v.string(),
	form: v.string(),
	components: v.array(v.string()),
	oneLiner: v.string(),
});

export const authoredCatalogShorthandRowValidator = v.object({
	language: v.string(),
	normalizedForm: v.string(),
	form: v.string(),
	kind: v.union(v.literal("Clitic"), v.literal("Abbreviation")),
	expansions: v.array(v.string()),
});

export const authoredCatalogComponentRowValidator = v.object({
	componentKey: v.string(),
	language: v.string(),
	readingJson: v.string(),
	surfaceJson: v.string(),
});

const authoredCatalogAlternativeFeatureValidator = v.union(
	v.literal("case"),
	v.literal("person"),
	v.literal("number"),
	v.literal("gender"),
);

export const authoredCatalogGuideRowValidator = v.object({
	guideId: v.string(),
	language: v.string(),
	scope: v.string(),
	level: v.optional(v.string()),
	guideJson: v.string(),
});

export const authoredCatalogGuideTriggerRowValidator = v.object({
	triggerKey: v.string(),
	guideId: v.string(),
	language: v.string(),
	noteScopes: v.array(
		v.union(
			v.literal("Reading"),
			v.literal("Surface"),
			v.literal("Attestation"),
			v.literal("Lemma"),
		),
	),
	surfaceOnFront: v.optional(v.boolean()),
	priority: v.optional(v.number()),
	whereJson: v.optional(v.string()),
});

export const authoredCatalogGuideMorphemeBandRowValidator = v.object({
	guideId: v.string(),
	bandId: v.string(),
	language: v.string(),
	morphemeKey: v.string(),
	canonicalForm: v.string(),
	kind: v.string(),
	senseIndex: v.number(),
	certainty: v.union(
		v.literal("always"),
		v.literal("usually"),
		v.literal("split"),
		v.literal("inherits"),
		v.literal("conditional"),
	),
	slotVisibility: v.union(v.literal("skeleton"), v.literal("earned")),
	catalogTier: v.union(v.literal("core"), v.literal("compound")),
	glossEn: v.string(),
	glossRu: v.string(),
	labelEn: v.optional(v.string()),
	labelRu: v.optional(v.string()),
	conditionEn: v.optional(v.string()),
	conditionRu: v.optional(v.string()),
	filterPos: v.optional(v.string()),
	filterSeparability: v.optional(
		v.union(v.literal("separable"), v.literal("inseparable")),
	),
	order: v.number(),
});

export const authoredCatalogAlternativeRowValidator = v.object({
	lemmaKey: v.string(),
	language: v.string(),
	alternatives: v.array(
		v.object({
			feature: authoredCatalogAlternativeFeatureValidator,
			readingKey: v.string(),
			canonicalForm: v.string(),
			readingJson: v.string(),
		}),
	),
});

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

	authoredCatalogReadings: defineTable(authoredCatalogReadingRowValidator)
		.index("by_reading_key", ["readingKey"])
		.index("by_language", ["language"])
		.index("by_shadow_descriptor", ["shadowDescriptorKey"]),

	authoredCatalogMorphemes: defineTable(authoredCatalogMorphemeRowValidator)
		.index("by_language", ["language"])
		.index("by_language_and_form", ["language", "canonicalForm"])
		.index("by_language_kind_form", ["language", "kind", "canonicalForm"])
		.index("by_morpheme_key", ["morphemeKey"]),

	authoredCatalogFusions: defineTable(
		authoredCatalogFusionRowValidator,
	).index("by_language_form", ["language", "form"]),

	authoredCatalogShorthands: defineTable(
		authoredCatalogShorthandRowValidator,
	).index("by_language_form", ["language", "normalizedForm"]),

	authoredCatalogComponents: defineTable(
		authoredCatalogComponentRowValidator,
	).index("by_component_key", ["componentKey"]),

	authoredCatalogAlternatives: defineTable(
		authoredCatalogAlternativeRowValidator,
	).index("by_lemma_key", ["lemmaKey"]),

	authoredCatalogGuides: defineTable(authoredCatalogGuideRowValidator)
		.index("by_guide_id", ["guideId"])
		.index("by_language", ["language"]),

	authoredCatalogGuideTriggers: defineTable(
		authoredCatalogGuideTriggerRowValidator,
	)
		.index("by_trigger_key", ["triggerKey"])
		.index("by_guide_id", ["guideId"]),

	authoredCatalogGuideMorphemeBands: defineTable(
		authoredCatalogGuideMorphemeBandRowValidator,
	)
		.index("by_guide_id", ["guideId"])
		.index("by_guide_and_band", ["guideId", "bandId"])
		.index("by_morpheme_key", ["morphemeKey"]),
};

/**
 * Reference catalog data tables wiped and reloaded during catalog sync.
 */
export const authoredCatalogDataTableNames = [
	"authoredCatalogReadings",
	"authoredCatalogMorphemes",
	"authoredCatalogFusions",
	"authoredCatalogShorthands",
	"authoredCatalogComponents",
	"authoredCatalogAlternatives",
	"authoredCatalogGuides",
	"authoredCatalogGuideTriggers",
	"authoredCatalogGuideMorphemeBands",
] as const;

/**
 * Reference catalog tables synced from `dumcorpus/inventories`. Preserved
 * across demo/user data resets so the authored catalog stays available.
 */
export const authoredCatalogTableNames = [
	"authoredCatalogMeta",
	...authoredCatalogDataTableNames,
] as const;
