import { defineTable } from "convex/server";
import { v } from "convex/values";
import { explanationLanguageValidator } from "../coreValidators";

/** A noun unit a pronoun refers to: its Sentence and its Segments there. */
export const antecedentValidator = v.object({
	sentenceId: v.id("sentences"),
	segments: v.array(v.number()),
});

/**
 * Where one explanation is: asked once, by the run that may settle it;
 * answered with its Antecedents, none for an expletive `es`; or failed
 * until someone asks again.
 */
const pronounExplanationStateValidator = v.union(
	v.object({
		kind: v.literal("Pending"),
		run: v.number(),
		startedAt: v.number(),
	}),
	v.object({
		kind: v.literal("Resolved"),
		antecedents: v.array(antecedentValidator),
	}),
	v.object({
		kind: v.literal("Failed"),
		run: v.number(),
		message: v.string(),
	}),
);

/** The explainer's stored answers, shared by every Visitor. */
export const explanationTables = {
	/**
	 * A Pronoun Explanation: what one pronoun unit of a Sentence refers to,
	 * asked once for everyone. The row is the single in-flight marker, so a
	 * second click finds it Pending and asks nothing.
	 */
	pronounExplanations: defineTable({
		scrollId: v.id("scrolls"),
		sentenceId: v.id("sentences"),
		/** The pronoun's Segments, `pronounKey` of them: `"4"`, `"4,6"`. */
		pronounKey: v.string(),
		pronoun: v.array(v.number()),
		state: pronounExplanationStateValidator,
	})
		.index("by_sentence_id_and_pronoun_key", ["sentenceId", "pronounKey"])
		.index("by_scroll_id", ["scrollId"]),
	/**
	 * Demand telemetry logged when Tier-2b `explain.usage` runs on a pattern
	 * (ADR 0058). High-frequency uncovered patterns guide future Authored Guide
	 * authoring; rows are shared (not visitor-owned).
	 */
	explanationDemandSignals: defineTable({
		language: v.string(),
		routeKey: v.optional(v.string()),
		canonicalForm: v.optional(v.string()),
		surfacePattern: v.string(),
		explanationLanguage: explanationLanguageValidator,
		hitGuideId: v.optional(v.string()),
		createdAt: v.number(),
	})
		.index("by_language_and_created_at", ["language", "createdAt"])
		.index("by_language_and_surface_pattern", [
			"language",
			"surfacePattern",
		]),
	/**
	 * Globally cached `explain.contrast` Lexicon Comparator results (ADR 0059),
	 * keyed by `(sorted readingKeys, explanationLanguage, knowledgeFingerprint)`.
	 */
	contrastExplanations: defineTable({
		cacheKey: v.string(),
		language: v.string(),
		explanationLanguage: explanationLanguageValidator,
		readingKeys: v.array(v.string()),
		knowledgeFingerprint: v.string(),
		resultJson: v.string(),
		createdAt: v.number(),
		updatedAt: v.number(),
	}).index("by_cache_key", ["cacheKey"]),
};
