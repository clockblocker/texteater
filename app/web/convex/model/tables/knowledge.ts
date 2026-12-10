import { defineTable } from "convex/server";
import { v } from "convex/values";
import {
	directSemanticRelationValidator,
	knowledgeGenerationAttemptStateValidator,
	knowledgeProductionEvidenceValidator,
	knowledgeStatusValidator,
	translationLanguageValidator,
} from "../validators";

/**
 * Knowledge: its changes, what has accumulated, and the runs and attempts
 * producing it.
 */
export const knowledgeTables = {
	knowledgeChanges: defineTable({
		knowledgeChangeKey: v.string(),
		ownerReadingKey: v.string(),
		change: v.any(),
		createdAt: v.number(),
	})
		.index("by_knowledge_change_key", ["knowledgeChangeKey"])
		.index("by_owner_reading_key", ["ownerReadingKey"]),

	accumulatedKnowledge: defineTable({
		ownerReadingKey: v.string(),
		knowledge: v.any(),
		status: knowledgeStatusValidator,
		coveredTranslationLanguages: v.optional(
			v.array(translationLanguageValidator),
		),
		/** Relation kinds a committed run answered; edges cannot show an empty answer. */
		checkedRelationKinds: v.optional(
			v.array(directSemanticRelationValidator),
		),
		/**
		 * The stored Source's Lemma key when it targets a Lemma, so the Lemma
		 * finds the Readings built on it (a verb, its participial adjectives).
		 */
		sourceLemmaKey: v.optional(v.string()),
		/**
		 * True when Knowledge was produced in Citation mode (without a Scroll
		 * Attestation) for a valent route so the first real Scroll encounter
		 * automatically populates `valency` (ADR 0034, ADR 0050).
		 */
		pendingOccurrenceValency: v.optional(v.boolean()),
		updatedAt: v.number(),
	})
		.index("by_owner_reading_key", ["ownerReadingKey"])
		.index("by_source_lemma_key", ["sourceLemmaKey"]),

	knowledgeProductionRuns: defineTable({
		attemptKey: v.string(),
		runNumber: v.number(),
		evidence: knowledgeProductionEvidenceValidator,
		outcome: v.union(
			v.literal("Success"),
			v.literal("Partial"),
			v.literal("Failure"),
			v.literal("Interrupted"),
		),
		createdAt: v.number(),
	}).index("by_attempt_key_and_run", ["attemptKey", "runNumber"]),
	knowledgeGenerationAttempts: defineTable({
		attemptKey: v.string(),
		visitorId: v.string(),
		ownerReadingKey: v.string(),
		readingId: v.id("readings"),
		/** Present in Occurrence mode; absent in Citation mode (ADR 0050). */
		attestationId: v.optional(v.id("attestations")),
		/** Optional framing hint for Citation-mode Knowledge Production. */
		contextHint: v.optional(v.string()),
		translationLanguages: v.optional(v.array(translationLanguageValidator)),
		state: knowledgeGenerationAttemptStateValidator,
		runNumber: v.optional(v.number()),
		publicationSequence: v.optional(v.number()),
		failureCode: v.optional(v.string()),
		failureMessage: v.optional(v.string()),
		createdAt: v.number(),
		updatedAt: v.number(),
	})
		.index("by_attempt_key", ["attemptKey"])
		.index("by_visitor_id", ["visitorId"])
		.index("by_owner_reading_key_and_updated_at", [
			"ownerReadingKey",
			"updatedAt",
		])
		.index("by_owner_reading_key_and_state_and_updated_at", [
			"ownerReadingKey",
			"state",
			"updatedAt",
		]),

	/**
	 * Inverse Valency / Government Index (ADR 0059): maps governed facets
	 * (`auf + Acc`, `+ Dat`, `zu + Inf`, etc.) back to the Readings that take
	 * them, enabling O(k) Valency / Rektio Structural Lenses and verb pivots.
	 */
	governmentEdges: defineTable({
		language: v.string(),
		facetKey: v.string(),
		facetKind: v.union(
			v.literal("PrepositionCase"),
			v.literal("Preposition"),
			v.literal("Case"),
			v.literal("Reflexive"),
			v.literal("Clause"),
		),
		prepositionForm: v.optional(v.string()),
		governedCase: v.optional(v.string()),
		clauseForm: v.optional(v.string()),
		label: v.string(),
		ownerReadingKey: v.string(),
		ownerLemmaKey: v.string(),
		ownerCanonicalForm: v.string(),
		ownerKind: v.string(),
		patternCount: v.number(),
	})
		.index("by_language_and_facet_key", ["language", "facetKey"])
		.index("by_language", ["language"])
		.index("by_owner_reading_key", ["ownerReadingKey"])
		.index("by_owner_lemma_key", ["ownerLemmaKey"]),
};
