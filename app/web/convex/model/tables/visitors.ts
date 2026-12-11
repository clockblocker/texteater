import { defineTable } from "convex/server";
import { v } from "convex/values";
import {
	knowledgeSettingsValidator,
	readingBlockKindValidator,
	supportedTargetLanguageValidator,
} from "../coreValidators";

/**
 * Per-Visitor state: settings, annotations, layouts, progress and encounters.
 */
export const visitorTables = {
	knowledgeSettings: defineTable({
		visitorId: v.string(),
		settings: knowledgeSettingsValidator,
		updatedAt: v.number(),
	}).index("by_visitor_id", ["visitorId"]),

	personalAnnotations: defineTable({
		visitorId: v.string(),
		readingId: v.id("readings"),
		text: v.string(),
		updatedAt: v.number(),
	})
		.index("by_visitor_id_and_reading_id", ["visitorId", "readingId"])
		.index("by_reading_id", ["readingId"]),

	/**
	 * Per-Visitor freeform personal notes on Authored Guides and Grammar
	 * Reference Category Hubs (ADR 0060). Kept in a sibling table so Reading
	 * deletion cascades stay untouched.
	 */
	conceptAnnotations: defineTable({
		visitorId: v.string(),
		guideId: v.string(),
		text: v.string(),
		updatedAt: v.number(),
	})
		.index("by_visitor_id_and_guide_id", ["visitorId", "guideId"])
		.index("by_visitor_id", ["visitorId"]),

	readingLanguageLayouts: defineTable({
		visitorId: v.string(),
		targetLanguage: supportedTargetLanguageValidator,
		order: v.array(readingBlockKindValidator),
		hidden: v.array(readingBlockKindValidator),
		updatedAt: v.number(),
	}).index("by_visitor_id_and_target_language", [
		"visitorId",
		"targetLanguage",
	]),

	readingFamilyKindLayouts: defineTable({
		visitorId: v.string(),
		targetLanguage: supportedTargetLanguageValidator,
		family: v.string(),
		kind: v.string(),
		order: v.array(readingBlockKindValidator),
		hidden: v.array(readingBlockKindValidator),
		updatedAt: v.number(),
	}).index("by_visitor_id_and_target_language_and_family_and_kind", [
		"visitorId",
		"targetLanguage",
		"family",
		"kind",
	]),

	/**
	 * One Visitor's place in one Scroll (#1192): opened is in progress, and
	 * done once marked or left by next. No row means not started.
	 */
	scrollProgress: defineTable({
		visitorId: v.string(),
		scrollId: v.id("scrolls"),
		status: v.union(v.literal("InProgress"), v.literal("Done")),
		/** The Sentence position the reader was at; reopening resumes there. */
		position: v.number(),
	}).index("by_visitor_id_and_scroll_id", ["visitorId", "scrollId"]),

	/**
	 * One Visitor's place in one Section, written when a Scroll under it is
	 * opened: the last Scroll read there, and how many under it are done.
	 */
	sectionProgress: defineTable({
		visitorId: v.string(),
		sectionId: v.id("sections"),
		lastScrollId: v.id("scrolls"),
		doneScrolls: v.number(),
	}).index("by_visitor_id_and_section_id", ["visitorId", "sectionId"]),

	visitorEncounters: defineTable({
		requestId: v.string(),
		visitorId: v.string(),
		scrollId: v.id("scrolls"),
		sentenceId: v.id("sentences"),
		segmentId: v.id("segments"),
		attestationId: v.optional(v.id("attestations")),
		/** The Reading of `attestationId`, copied beside it; an Attestation never changes Reading. */
		readingId: v.optional(v.id("readings")),
		/** The Surface of `attestationId`, copied beside it for O(k) Surface Note Source Contexts (ADR 0060). */
		surfaceId: v.optional(v.id("surfaces")),
		encounteredAt: v.number(),
	})
		.index("by_request_id", ["requestId"])
		.index("by_segment_id_and_attestation_id", [
			"segmentId",
			"attestationId",
		])
		.index("by_visitor_id_and_attestation_id", [
			"visitorId",
			"attestationId",
		])
		.index("by_visitor_id_and_sentence_id_and_segment_id", [
			"visitorId",
			"sentenceId",
			"segmentId",
		])
		.index("by_visitor_id_and_reading_id", ["visitorId", "readingId"])
		.index("by_visitor_id_and_surface_id", ["visitorId", "surfaceId"])
		.index("by_reading_id", ["readingId"]),

	/**
	 * Bounded inverse index (`<= 8` facets per Visitor Encounter) powering
	 * salient-first `"Your encounters"` on Grammar Reference & Category Sheets
	 * without scanning opaque `v.any()` feature blobs (ADR 0060).
	 */
	visitorEncounterFacets: defineTable({
		visitorId: v.string(),
		language: v.string(),
		facetKey: v.string(),
		salient: v.boolean(),
		encounteredAt: v.number(),
		encounterId: v.id("visitorEncounters"),
		attestationId: v.id("attestations"),
		sentenceId: v.id("sentences"),
		scrollId: v.id("scrolls"),
		readingId: v.id("readings"),
		readingKey: v.string(),
		surfaceId: v.id("surfaces"),
	})
		.index("by_visitor_lang_facet_salient_time", [
			"visitorId",
			"language",
			"facetKey",
			"salient",
			"encounteredAt",
		])
		.index("by_encounter_id", ["encounterId"])
		.index("by_scroll_id", ["scrollId"])
		.index("by_visitor_id", ["visitorId"]),

	/**
	 * Visitor-scoped denormalized morpheme formations projection (ADR 0061).
	 * Maintained on Visitor Encounter commit and async Breakdown publish so
	 * Grammar Guide Accumulators and Morpheme Hubs read each Visitor's own
	 * discovered words in O(M) parallel zero-join index reads.
	 */
	visitorMorphemeFormations: defineTable({
		visitorId: v.string(),
		language: v.string(),
		morphemeKey: v.string(),
		readingId: v.id("readings"),
		readingKey: v.string(),
		lemmaId: v.id("lemmas"),
		canonicalForm: v.string(),
		lemmaKind: v.string(),
		emojiDescription: v.string(),
		glossEn: v.optional(v.string()),
		glossRu: v.optional(v.string()),
		gender: v.optional(v.string()),
		hasSepPrefix: v.optional(v.boolean()),
		stratum: v.optional(v.string()),
		/** True when this morpheme is the outermost/head-governing formant for the word. */
		isOutermost: v.boolean(),
		encounterCount: v.number(),
		lastEncounteredAt: v.number(),
	})
		.index("by_visitor_morpheme_time", [
			"visitorId",
			"morphemeKey",
			"lastEncounteredAt",
		])
		.index("by_visitor_reading_morpheme", [
			"visitorId",
			"readingId",
			"morphemeKey",
		])
		.index("by_visitor_reading", ["visitorId", "readingId"])
		.index("by_reading_id", ["readingId"])
		.index("by_visitor_id", ["visitorId"]),

	/**
	 * Per-Visitor Authored Guide mastery state (ADR 0058): tracks seen count
	 * (Same-Scroll-Burn-proof via `lastSeenScrollId`) and explicit "Got it ✓"
	 * dismissal or reopening.
	 */
	visitorGuideStates: defineTable({
		visitorId: v.string(),
		guideId: v.string(),
		status: v.union(
			v.literal("Seen"),
			v.literal("Dismissed"),
			v.literal("Reopened"),
		),
		seenCount: v.number(),
		firstSeenAt: v.number(),
		lastSeenAt: v.number(),
		dismissedAt: v.optional(v.number()),
		lastSeenScrollId: v.optional(v.id("scrolls")),
	})
		.index("by_visitor_id_and_guide_id", ["visitorId", "guideId"])
		.index("by_visitor_id", ["visitorId"]),

	/**
	 * Per-Visitor inline text decorations (`bold` via Cmd+B, `italic` via Cmd+I)
	 * stored as grapheme-snapped UTF-16 character intervals over `sentence.stitchedText`
	 * so markings survive Analysis Stripping and drive syntax-mirroring translations.
	 */
	visitorSentenceStyles: defineTable({
		visitorId: v.string(),
		scrollId: v.id("scrolls"),
		sentenceId: v.id("sentences"),
		spans: v.array(
			v.object({
				start: v.number(),
				end: v.number(),
				style: v.union(v.literal("bold"), v.literal("italic")),
			}),
		),
		updatedAt: v.number(),
	})
		.index("by_visitor_id_and_scroll_id", ["visitorId", "scrollId"])
		.index("by_visitor_id_and_sentence_id", ["visitorId", "sentenceId"]),
};
