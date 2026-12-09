/**
 * Source Context: one occurrence quoted in its source Sentence, with where
 * that Sentence lives and how to open it in place. Every server-side Note
 * that quotes an occurrence projects it here; which occurrences a Note
 * quotes stays with the Note.
 */
import { type Infer, v } from "convex/values";

import type { SourceScrollTarget } from "../../../shared/navigation";
import {
	type ReflexiveSlot,
	supportsLexicalReflexive,
} from "../../../shared/reflexive-slot";
import { scrollTitle } from "../../../shared/scroll-title";
import { SCROLL_TARGET_LANGUAGE } from "../../../shared/supported-target-language";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { segmentKindValidator } from "../../model/coreValidators";
import { findAccumulatedKnowledge } from "../../model/knowledgeCoverage";
import { loadStoredSegments } from "../../model/storedSegments";
import {
	grammaticalGenderValidator,
	projectSentenceView,
} from "../scroll/sentenceView";
import {
	reflexiveSlotValidator,
	storedReflexiveSlot,
} from "./readingReflexive";
import { unitReadingEmojiDescription } from "./unitReadingFamilies";

const readingOriginFields = {
	readingId: v.id("readings"),
	emojiDescription: v.string(),
	canonicalForm: v.string(),
	/** The owning Reading's Reflexive Slot, for its Citation (ADR 0052). */
	reflexive: reflexiveSlotValidator,
};

/** Where a source Sentence lives: a Visitor-submitted Scroll, a Reading's Definition, or a phraseme's Breakdown. */
const sourceOriginValidator = v.union(
	v.object({ kind: v.literal("Scroll") }),
	v.object({
		kind: v.literal("Definition"),
		...readingOriginFields,
	}),
	v.object({
		kind: v.literal("Breakdown"),
		...readingOriginFields,
	}),
);

/**
 * The workspace destination that shows the occurrence in place: its Scroll for
 * Visitor Scrolls and Definition Texts (tf-demo ADR 0005), or the owning
 * phraseme's Reading Note for a Breakdown Text.
 */
const sourceTargetValidator = v.union(
	v.object({
		kind: v.literal("Scroll"),
		scrollId: v.id("scrolls"),
		focusAttestationId: v.id("attestations"),
		title: v.string(),
	}),
	v.object({
		kind: v.literal("Reading"),
		readingId: v.id("readings"),
	}),
);

const sourceSegmentValidator = v.object({
	kind: segmentKindValidator,
	text: v.string(),
	gender: v.optional(grammaticalGenderValidator),
	fusionGroup: v.optional(v.number()),
});

/** Shared validator fields for every quoted occurrence source across Reading and Attestation Notes. */
export const occurrenceSourceFields = {
	scrollId: v.id("scrolls"),
	sentenceId: v.optional(v.id("sentences")),
	sentencePosition: v.number(),
	sentenceSnippet: v.string(),
	segments: v.array(sourceSegmentValidator),
	memberSegmentIndices: v.array(v.number()),
	origin: sourceOriginValidator,
	target: sourceTargetValidator,
};

/** Keeps `sentenceId` optional in inferred types for manual test fixtures while always populating it. */
function optionalSentenceId(sentenceId: Id<"sentences">): {
	sentenceId?: Id<"sentences">;
} {
	return { sentenceId };
}

export type SourceOrigin =
	| { readonly kind: "Scroll" }
	| {
			readonly kind: "Definition" | "Breakdown";
			readonly readingId: Id<"readings">;
			readonly emojiDescription: string;
			readonly canonicalForm: string;
			readonly reflexive: ReflexiveSlot | null;
	  };

export type SourceTarget =
	| (SourceScrollTarget & {
			readonly scrollId: Id<"scrolls">;
			readonly focusAttestationId: Id<"attestations">;
	  })
	| {
			readonly kind: "Reading";
			readonly readingId: Id<"readings">;
	  };

/**
 * Names the Reading a hidden Definition or Breakdown Text belongs to. Returns
 * null when the owning Reading no longer exists, so the caller drops it.
 */
export async function projectSourceOrigin(
	ctx: QueryCtx,
	scroll: Doc<"scrolls">,
): Promise<SourceOrigin | null> {
	if (!scroll.origin) return { kind: "Scroll" };
	const reading = await ctx.db
		.query("readings")
		.withIndex("by_reading_key", (q) =>
			q.eq("readingKey", scroll.origin?.readingKey ?? ""),
		)
		.unique();
	if (!reading) return null;
	const mayHaveReflexive =
		!scroll.language || supportsLexicalReflexive(scroll.language);
	const [lemma, accumulated] = await Promise.all([
		ctx.db.get(reading.lemmaId),
		mayHaveReflexive
			? findAccumulatedKnowledge(ctx, reading.readingKey)
			: Promise.resolve(null),
	]);
	if (!lemma) return null;
	return {
		kind: scroll.origin.kind,
		readingId: reading._id,
		emojiDescription: unitReadingEmojiDescription(reading),
		canonicalForm: lemma.canonicalForm,
		reflexive: storedReflexiveSlot(accumulated?.knowledge, lemma.language),
	};
}

/**
 * The workspace destination that shows this occurrence in place: its Scroll
 * for Visitor Scrolls and Definition Texts, or the owning phraseme Reading
 * Note for a Breakdown Text.
 */
function sourceTargetFor(
	scroll: Doc<"scrolls">,
	attestationId: Id<"attestations">,
	origin: SourceOrigin,
): SourceTarget {
	if (origin.kind === "Breakdown") {
		return { kind: "Reading", readingId: origin.readingId };
	}
	return {
		kind: "Scroll",
		scrollId: scroll._id,
		focusAttestationId: attestationId,
		title: scrollTitle(scroll),
	};
}

export function assembleOccurrenceSource(
	occurrence: {
		readonly attestationId: Id<"attestations">;
		readonly sentence: Doc<"sentences">;
		readonly scroll: Doc<"scrolls">;
		readonly memberSegmentIndices: readonly number[];
	},
	origin: SourceOrigin,
	segments: readonly {
		readonly kind: Infer<typeof segmentKindValidator>;
		readonly text: string;
		readonly gender?: Infer<typeof grammaticalGenderValidator>;
		readonly fusionGroup?: number;
	}[],
) {
	const { attestationId, sentence, scroll } = occurrence;
	return {
		scrollId: scroll._id,
		...optionalSentenceId(sentence._id),
		sentencePosition: sentence.position,
		sentenceSnippet: sentence.stitchedText,
		segments: segments.map(
			(segment): Infer<typeof sourceSegmentValidator> => ({
				kind: segment.kind,
				text: segment.text,
				...(segment.gender ? { gender: segment.gender } : {}),
				...(segment.fusionGroup !== undefined
					? { fusionGroup: segment.fusionGroup }
					: {}),
			}),
		),
		memberSegmentIndices: [...occurrence.memberSegmentIndices],
		origin,
		target: sourceTargetFor(scroll, attestationId, origin),
	};
}

/**
 * The quote every Source Context shares: the Sentence's Segments, with the
 * grammatical gender the Visitor has encountered when one is given, the
 * occurrence's members, its origin, and the target that opens it in place.
 * Null when the Sentence belongs to a Definition whose Reading is gone.
 */
export async function projectOccurrenceSource(
	ctx: QueryCtx,
	occurrence: {
		readonly attestationId: Id<"attestations">;
		readonly sentence: Doc<"sentences">;
		readonly scroll: Doc<"scrolls">;
		readonly memberSegmentIndices: readonly number[];
	},
	visitorId?: string,
) {
	const { sentence, scroll } = occurrence;
	const scrollLanguage = scroll.language ?? SCROLL_TARGET_LANGUAGE;
	const [origin, segments] = await Promise.all([
		projectSourceOrigin(ctx, scroll),
		visitorId
			? projectSentenceView(
					ctx,
					sentence,
					visitorId,
					scrollLanguage,
				).then((view) => view.segments)
			: loadStoredSegments(ctx, sentence._id),
	]);
	if (!origin) return null;
	return assembleOccurrenceSource(occurrence, origin, segments);
}
