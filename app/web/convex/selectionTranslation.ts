import { v } from "convex/values";
import { assertIdentifier } from "../server/identifiers";
import {
	assembleSelectionNeighbours,
	CONTEXT_AFTER_SENTENCES,
	CONTEXT_BEFORE_SENTENCES,
	enabledTranslationLanguages,
	MAX_CONTAINING_SENTENCES,
	MAX_SELECTION_CHARS,
	markSelectionInPassage,
} from "../server/selectionTranslation";
import {
	isSupportedTargetLanguage,
	SCROLL_TARGET_LANGUAGE,
} from "../shared/supported-target-language";
import { internalQuery, type QueryCtx } from "./_generated/server";
import { loadKnowledgeSettings } from "./knowledgeSettings";
import {
	supportedTargetLanguageValidator,
	translationLanguageValidator,
} from "./model/validators";
import { readableScroll } from "./scrollViews";

const selectionContextResultValidator = v.union(
	v.object({
		kind: v.literal("Ready"),
		language: supportedTargetLanguageValidator,
		markedPassage: v.string(),
		into: v.array(translationLanguageValidator),
		scrollTitle: v.optional(v.string()),
		before: v.optional(v.string()),
		after: v.optional(v.string()),
	}),
	v.object({
		kind: v.literal("Rejected"),
		message: v.string(),
	}),
);

async function loadEndpointSentences(
	ctx: QueryCtx,
	startRaw: string,
	endRaw: string,
) {
	const startId = ctx.db.normalizeId("sentences", startRaw);
	const endId = ctx.db.normalizeId("sentences", endRaw);
	if (startId && startId === endId) {
		const sentence = await ctx.db.get(startId);
		return [sentence, sentence] as const;
	}
	return Promise.all([
		startId ? ctx.db.get(startId) : null,
		endId ? ctx.db.get(endId) : null,
	]);
}

/**
 * Loads the containing Sentence(s), neighbouring context Sentences, and the
 * Visitor's enabled translation languages for one Reader text selection.
 */
export const loadContext = internalQuery({
	args: {
		visitorId: v.string(),
		startSentenceId: v.string(),
		endSentenceId: v.string(),
		startOffset: v.number(),
		endOffset: v.number(),
		selectedText: v.string(),
	},
	returns: selectionContextResultValidator,
	handler: async (
		ctx,
		{
			visitorId,
			startSentenceId: startRaw,
			endSentenceId: endRaw,
			startOffset,
			endOffset,
			selectedText,
		},
	) => {
		assertIdentifier(visitorId, "visitorId");
		const trimmed = selectedText.trim();
		if (trimmed.length === 0)
			return {
				kind: "Rejected" as const,
				message: "Select text to translate.",
			};
		if (trimmed.length > MAX_SELECTION_CHARS)
			return {
				kind: "Rejected" as const,
				message: `Select up to ${MAX_SELECTION_CHARS.toLocaleString("en-US")} characters to translate.`,
			};

		const [startSentence, endSentence] = await loadEndpointSentences(
			ctx,
			startRaw,
			endRaw,
		);
		if (
			!startSentence ||
			!endSentence ||
			startSentence.scrollId !== endSentence.scrollId
		)
			return {
				kind: "Rejected" as const,
				message: "This passage is no longer available.",
			};

		const scroll = await readableScroll(
			ctx,
			startSentence.scrollId,
			visitorId,
		);
		if (!scroll)
			return {
				kind: "Rejected" as const,
				message: "This text is no longer available.",
			};

		// Normalize backwards selections if start/end arrived inverted.
		const inverted = startSentence.position > endSentence.position;
		const firstSentence = inverted ? endSentence : startSentence;
		const lastSentence = inverted ? startSentence : endSentence;
		const resolvedStartOffset = inverted ? endOffset : startOffset;
		const resolvedEndOffset = inverted ? startOffset : endOffset;

		if (
			lastSentence.position - firstSentence.position + 1 >
			MAX_CONTAINING_SENTENCES
		)
			return {
				kind: "Rejected" as const,
				message: "Select a shorter passage to translate.",
			};

		const language =
			firstSentence.language && firstSentence.language !== "other"
				? firstSentence.language
				: (scroll.language ?? SCROLL_TARGET_LANGUAGE);
		if (!isSupportedTargetLanguage(language))
			return {
				kind: "Rejected" as const,
				message:
					"Selection translation is not enabled for this language yet.",
			};

		const [containing, precedingDesc, following, settings] =
			await Promise.all([
				firstSentence._id === lastSentence._id
					? Promise.resolve([firstSentence])
					: ctx.db
							.query("sentences")
							.withIndex("by_scroll_id_and_position", (q) =>
								q
									.eq("scrollId", scroll._id)
									.gte("position", firstSentence.position)
									.lte("position", lastSentence.position),
							)
							.collect(),
				ctx.db
					.query("sentences")
					.withIndex("by_scroll_id_and_position", (q) =>
						q
							.eq("scrollId", scroll._id)
							.lt("position", firstSentence.position),
					)
					.order("desc")
					.take(CONTEXT_BEFORE_SENTENCES),
				ctx.db
					.query("sentences")
					.withIndex("by_scroll_id_and_position", (q) =>
						q
							.eq("scrollId", scroll._id)
							.gt("position", lastSentence.position),
					)
					.order("asc")
					.take(CONTEXT_AFTER_SENTENCES),
				loadKnowledgeSettings(ctx, visitorId),
			]);

		const markedPassage = markSelectionInPassage({
			sentences: containing.map((sentence) => ({
				stitchedText: sentence.stitchedText,
				paragraph: sentence.paragraph,
			})),
			startOffset: resolvedStartOffset,
			endOffset: resolvedEndOffset,
			selectedText: trimmed,
		});
		if (markedPassage === null)
			return {
				kind: "Rejected" as const,
				message:
					"Could not locate that selection in the stored passage.",
			};

		const neighbours = assembleSelectionNeighbours({
			before: [...precedingDesc]
				.reverse()
				.map((sentence) => sentence.stitchedText),
			after: following.map((sentence) => sentence.stitchedText),
		});

		const into = [...enabledTranslationLanguages(settings.translations)];
		const scrollTitle = scroll.title?.trim() || undefined;
		return {
			kind: "Ready" as const,
			language,
			markedPassage,
			into,
			...(scrollTitle === undefined ? {} : { scrollTitle }),
			...(neighbours?.before === undefined
				? {}
				: { before: neighbours.before }),
			...(neighbours?.after === undefined
				? {}
				: { after: neighbours.after }),
		};
	},
});
