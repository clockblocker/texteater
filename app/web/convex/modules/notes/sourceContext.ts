/**
 * Source Context: one occurrence quoted in its source Sentence, with where
 * that Sentence lives and how to open it in place. Every server-side Note
 * that quotes an occurrence projects it here; which occurrences a Note
 * quotes stays with the Note.
 */
import { type Infer, v } from "convex/values";

import type { SourceScrollTarget } from "../../../shared/navigation";
import type { ReflexiveSlot } from "../../../shared/reflexive-slot";
import { scrollTitle } from "../../../shared/scroll-title";
import { SCROLL_TARGET_LANGUAGE } from "../../../shared/supported-target-language";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { loadStoredSegments } from "../../model/storedSegments";
import { segmentKindValidator } from "../../model/validators";
import {
	grammaticalGenderValidator,
	projectSentenceView,
} from "../scroll/sentenceView";
import { loadReflexiveSlot, reflexiveSlotValidator } from "./readingReflexive";
import { unitReadingEmojiDescription } from "./unitReadingFamilies";

/** Where a source Sentence lives: a Visitor-submitted Scroll or one Reading's Definition. */
const sourceOriginValidator = v.union(
	v.object({ kind: v.literal("Scroll") }),
	v.object({
		kind: v.literal("Definition"),
		readingId: v.id("readings"),
		emojiDescription: v.string(),
		canonicalForm: v.string(),
		/** The defined Reading's Reflexive Slot, for its Citation (ADR 0052). */
		reflexive: reflexiveSlotValidator,
	}),
);

/**
 * The Scroll that shows the occurrence in place: a Visitor-submitted Scroll or a
 * Definition Text alike (tf-demo ADR 0005).
 */
const sourceTargetValidator = v.object({
	kind: v.literal("Scroll"),
	scrollId: v.id("scrolls"),
	focusAttestationId: v.id("attestations"),
	title: v.string(),
});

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
			readonly kind: "Definition";
			readonly readingId: Id<"readings">;
			readonly emojiDescription: string;
			readonly canonicalForm: string;
			readonly reflexive: ReflexiveSlot | null;
	  };

export type SourceTarget = SourceScrollTarget & {
	readonly scrollId: Id<"scrolls">;
	readonly focusAttestationId: Id<"attestations">;
};

/**
 * Names the Reading a Definition Text defines. Returns null when the Scroll is
 * a Definition Text whose Reading no longer exists, so the caller drops it.
 */
async function projectSourceOrigin(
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
	const lemma = await ctx.db.get(reading.lemmaId);
	if (!lemma) return null;
	return {
		kind: "Definition",
		readingId: reading._id,
		emojiDescription: unitReadingEmojiDescription(reading),
		canonicalForm: lemma.canonicalForm,
		reflexive: await loadReflexiveSlot(
			ctx,
			reading.readingKey,
			lemma.language,
		),
	};
}

/**
 * The workspace destination that shows this occurrence in place: its Scroll,
 * pushed as a Cover scrolled to the Sentence and titled as the Library
 * titles it, whether a Visitor submitted it or it holds a definition.
 */
function sourceTargetFor(
	scroll: Doc<"scrolls">,
	attestationId: Id<"attestations">,
): SourceTarget {
	return {
		kind: "Scroll",
		scrollId: scroll._id,
		focusAttestationId: attestationId,
		title: scrollTitle(scroll),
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
	const { attestationId, sentence, scroll } = occurrence;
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
	return {
		scrollId: scroll._id,
		...optionalSentenceId(sentence._id),
		sentencePosition: sentence.position,
		sentenceSnippet: sentence.stitchedText,
		segments: segments.map(
			(segment): Infer<typeof sourceSegmentValidator> => ({
				kind: segment.kind,
				text: segment.text,
				...("gender" in segment && segment.gender
					? { gender: segment.gender }
					: {}),
				...("fusionGroup" in segment &&
				segment.fusionGroup !== undefined
					? { fusionGroup: segment.fusionGroup }
					: {}),
			}),
		),
		memberSegmentIndices: [...occurrence.memberSegmentIndices],
		origin,
		target: sourceTargetFor(scroll, attestationId),
	};
}
