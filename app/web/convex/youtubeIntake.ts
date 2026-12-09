import { type Infer, v } from "convex/values";
import { cutFolios } from "../server/folios";
import {
	MAX_YOUTUBE_RAW_CUES,
	type PlannedYoutubeScrollPart,
	planYoutubeTranscript,
} from "../server/youtubeTranscript";
import {
	isSupportedTargetLanguage,
	SCROLL_TARGET_LANGUAGE,
	type SupportedTargetLanguage,
} from "../shared/supported-target-language";
import { isValidYoutubeVideoId, youtubeWatchUrl } from "../shared/youtube";
import type { Doc, Id } from "./_generated/dataModel";
import { type MutationCtx, mutation, type QueryCtx } from "./_generated/server";
import { requireMutationActorId } from "./model/actor";
import { insertSection, placeScroll } from "./model/codex";
import { languageValidator } from "./model/coreValidators";
import { requestFolio } from "./model/folios";
import type {
	scrollMediaValidator,
	sectionMediaValidator,
} from "./model/tables/scrolls";
import { consumeRateLimit } from "./rateLimits";

/**
 * YouTube video intake (#1183): turns timed captions (and optional chapters)
 * into either a multi-part Book (a top-level Section with a Codex of timed
 * chapter Scrolls) or a single Folio-backed Scroll for short clips.
 *
 * Uses the same Folio pipeline as `.txt`/`.epub` books so long videos open
 * immediately and segment on demand, while auto-starting Folio 0 of the
 * opening chapter so the first minutes become clickable right away.
 */

const UNSUPPORTED_LANGUAGE_MESSAGE =
	"Textfresser reads German and Dutch transcripts only for now.";

/** Maximum sentences written inside a single direct mutation (clipper path). */
const MAX_SINGLE_MUTATION_SENTENCES = 6_000;

const youtubeCueValidator = v.object({
	startMs: v.number(),
	endMs: v.number(),
	text: v.string(),
});

const youtubeChapterValidator = v.object({
	title: v.string(),
	startMs: v.number(),
});

const submitYoutubeTranscriptResultValidator = v.union(
	v.object({
		status: v.literal("Accepted"),
		kind: v.literal("Scroll"),
		scrollId: v.id("scrolls"),
		title: v.string(),
		sentenceCount: v.number(),
		deduplicated: v.boolean(),
	}),
	v.object({
		status: v.literal("Accepted"),
		kind: v.literal("Section"),
		sectionId: v.id("sections"),
		firstScrollId: v.id("scrolls"),
		title: v.string(),
		partCount: v.number(),
		sentenceCount: v.number(),
		deduplicated: v.boolean(),
	}),
	v.object({
		status: v.literal("Rejected"),
		message: v.string(),
	}),
);

type SubmitYoutubeTranscriptResult = Infer<
	typeof submitYoutubeTranscriptResultValidator
>;

function youtubeBookSubmissionKey(
	visitorId: string,
	language: SupportedTargetLanguage,
	videoId: string,
): string {
	return `yt-book:v1:${visitorId}:${language}:${videoId}`;
}

function youtubeScrollSubmissionKey(
	visitorId: string,
	language: SupportedTargetLanguage,
	videoId: string,
): string {
	return `yt:v1:${visitorId}:${language}:${videoId}`;
}

async function lookupStoredYoutube(
	ctx: QueryCtx,
	args: {
		readonly visitorId: string;
		readonly language: SupportedTargetLanguage;
		readonly videoId: string;
	},
) {
	const bookKey = youtubeBookSubmissionKey(
		args.visitorId,
		args.language,
		args.videoId,
	);
	const scrollKey = youtubeScrollSubmissionKey(
		args.visitorId,
		args.language,
		args.videoId,
	);
	const [bookSections, existingScroll] = await Promise.all([
		ctx.db
			.query("sections")
			.withIndex("by_submission_key", (q) =>
				q.eq("submissionKey", bookKey),
			)
			.take(10),
		ctx.db
			.query("scrolls")
			.withIndex("by_submission_key", (q) =>
				q.eq("submissionKey", scrollKey),
			)
			.unique(),
	]);
	const existingBook = bookSections.find(
		(section) =>
			section.placement === undefined &&
			section.scrollCount > 0 &&
			(section.language ?? SCROLL_TARGET_LANGUAGE) === args.language,
	);
	if (existingBook) {
		const firstScroll = await ctx.db
			.query("scrolls")
			.withIndex("by_placement", (q) =>
				q.eq("placement.sectionId", existingBook._id),
			)
			.first();
		if (firstScroll) {
			return {
				kind: "Section" as const,
				sectionId: existingBook._id,
				firstScrollId: firstScroll._id,
				title: existingBook.title,
				partCount: existingBook.scrollCount,
			};
		}
	}
	if (existingScroll) {
		return {
			kind: "Scroll" as const,
			scrollId: existingScroll._id,
			title: existingScroll.title ?? `YouTube (${args.videoId})`,
		};
	}
	return null;
}

async function startFirstFolioIfAllowed(
	ctx: MutationCtx,
	visitorId: string,
	firstFolio: Doc<"folios"> | undefined,
	autoStart: boolean,
): Promise<void> {
	if (!autoStart || !firstFolio) return;
	const limit = await consumeRateLimit(ctx, "folioRequest", visitorId);
	if (!limit.ok) return;
	await requestFolio(ctx, firstFolio);
}

async function insertTimedScrollPart(
	ctx: MutationCtx,
	input: {
		readonly submissionKey: string;
		readonly language: SupportedTargetLanguage;
		readonly owner?: string;
		readonly sectionId?: Id<"sections">;
		readonly part: PlannedYoutubeScrollPart;
		readonly media: Infer<typeof scrollMediaValidator>;
	},
): Promise<{
	readonly scrollId: Id<"scrolls">;
	readonly firstFolio: Doc<"folios"> | undefined;
}> {
	const scrollId = await ctx.db.insert("scrolls", {
		title: input.part.title,
		language: input.language,
		submissionKey: input.submissionKey,
		sourceText: input.part.sourceText,
		...(input.owner ? { owner: input.owner } : {}),
		media: input.media,
		...(input.part.sceneBreaks.length > 0
			? { sceneBreaks: [...input.part.sceneBreaks] }
			: {}),
	});

	const folioDefs = cutFolios(input.part.sentences);
	const [folioIds] = await Promise.all([
		Promise.all(
			folioDefs.map((folio) =>
				ctx.db.insert("folios", { scrollId, ...folio }),
			),
		),
		...(input.sectionId !== undefined
			? [
					placeScroll(ctx, scrollId, {
						sectionId: input.sectionId,
						order: input.part.order,
					}),
				]
			: []),
		...(input.part.extractedText === undefined
			? []
			: [
					ctx.db.insert("scrollPayloads", {
						scrollId,
						extractedText: input.part.extractedText,
					}),
				]),
		...input.part.sentences.map((sentence) =>
			ctx.db.insert("sentences", {
				segmentedSentenceId: `${input.submissionKey}#${sentence.position}`,
				scrollId,
				position: sentence.position,
				paragraph: sentence.paragraph,
				stitchedText: sentence.stitchedText,
				timeSpan: sentence.timeSpan,
			}),
		),
	]);

	const firstFolioId = folioIds[0];
	const firstFolioDef = folioDefs[0];
	const firstFolio: Doc<"folios"> | undefined =
		firstFolioId && firstFolioDef
			? {
					_id: firstFolioId,
					_creationTime: Date.now(),
					scrollId,
					...firstFolioDef,
				}
			: undefined;
	return { scrollId, firstFolio };
}

/**
 * Stores a clipped YouTube video's timed transcript (Browser Clipper handoff).
 * Long or chaptered videos become a multi-part Book Section with a Codex;
 * short videos open directly as a single Folio-backed Scroll.
 */
export const submitYoutubeTranscript = mutation({
	args: {
		visitorId: v.optional(v.string()),
		videoId: v.string(),
		title: v.optional(v.string()),
		channelTitle: v.optional(v.string()),
		captionTrack: v.optional(v.string()),
		durationMs: v.optional(v.number()),
		chapters: v.optional(v.array(youtubeChapterValidator)),
		language: v.optional(languageValidator),
		cues: v.array(youtubeCueValidator),
		/** Defaults to true; tests may pass false to inspect unprocessed Folios directly. */
		autoStartFirstFolio: v.optional(v.boolean()),
	},
	returns: submitYoutubeTranscriptResultValidator,
	handler: async (ctx, args): Promise<SubmitYoutubeTranscriptResult> => {
		const actorId = await requireMutationActorId(ctx, args.visitorId);
		const language = args.language ?? SCROLL_TARGET_LANGUAGE;
		if (!isSupportedTargetLanguage(language)) {
			return {
				status: "Rejected",
				message: UNSUPPORTED_LANGUAGE_MESSAGE,
			};
		}
		const videoId = args.videoId.trim();
		if (!isValidYoutubeVideoId(videoId)) {
			return {
				status: "Rejected",
				message: "Expected a valid 11-character YouTube video ID.",
			};
		}
		if (args.cues.length === 0) {
			return {
				status: "Rejected",
				message:
					"No captions were found for this YouTube video in the selected language.",
			};
		}
		if (args.cues.length > MAX_YOUTUBE_RAW_CUES) {
			return {
				status: "Rejected",
				message:
					"This video transcript is too long to import right now.",
			};
		}

		const existing = await lookupStoredYoutube(ctx, {
			visitorId: actorId,
			language,
			videoId,
		});
		if (existing?.kind === "Section") {
			return {
				status: "Accepted",
				kind: "Section",
				sectionId: existing.sectionId,
				firstScrollId: existing.firstScrollId,
				title: existing.title,
				partCount: existing.partCount,
				sentenceCount: 0,
				deduplicated: true,
			};
		}
		if (existing?.kind === "Scroll") {
			return {
				status: "Accepted",
				kind: "Scroll",
				scrollId: existing.scrollId,
				title: existing.title,
				sentenceCount: 0,
				deduplicated: true,
			};
		}

		const planned = planYoutubeTranscript({
			videoId,
			title: args.title,
			channelTitle: args.channelTitle,
			durationMs: args.durationMs,
			chapters: args.chapters,
			cues: args.cues,
		});
		if (!planned.ok) {
			return { status: "Rejected", message: planned.message };
		}
		if (planned.totalSentences > MAX_SINGLE_MUTATION_SENTENCES) {
			return {
				status: "Rejected",
				message:
					"This video transcript is over 6,000 sentences, which exceeds the current import limit.",
			};
		}

		const limit = await consumeRateLimit(ctx, "textSubmission", actorId);
		if (!limit.ok) {
			return { status: "Rejected", message: limit.message };
		}

		const channelTitle = args.channelTitle?.trim() || undefined;
		const captionTrack = args.captionTrack?.trim() || undefined;
		const baseMedia: Infer<typeof sectionMediaValidator> = {
			kind: "youtube",
			videoId,
			...(channelTitle ? { channelTitle } : {}),
			...(captionTrack ? { captionTrack } : {}),
			...(planned.durationMs > 0
				? { durationMs: planned.durationMs }
				: {}),
		};

		if (planned.kind === "Scroll") {
			const submissionKey = youtubeScrollSubmissionKey(
				actorId,
				language,
				videoId,
			);
			const { scrollId, firstFolio } = await insertTimedScrollPart(ctx, {
				submissionKey,
				language,
				owner: actorId,
				part: {
					...planned.part,
					sourceText: youtubeWatchUrl(videoId),
				},
				media: {
					...baseMedia,
					partStartMs: planned.part.partStartMs,
					partEndMs: planned.part.partEndMs,
				},
			});
			await startFirstFolioIfAllowed(
				ctx,
				actorId,
				firstFolio,
				args.autoStartFirstFolio !== false,
			);
			return {
				status: "Accepted",
				kind: "Scroll",
				scrollId,
				title: planned.title,
				sentenceCount: planned.totalSentences,
				deduplicated: false,
			};
		}

		const bookSubmissionKey = youtubeBookSubmissionKey(
			actorId,
			language,
			videoId,
		);
		const sectionId = await insertSection(ctx, {
			title: planned.title,
			language,
			submissionKey: bookSubmissionKey,
			owner: actorId,
			media: baseMedia,
		});

		let firstScrollId: Id<"scrolls"> | undefined;
		let firstFolio: Doc<"folios"> | undefined;
		for (const part of planned.parts) {
			const inserted = await insertTimedScrollPart(ctx, {
				submissionKey: `${bookSubmissionKey}/${sectionId}#${part.order}`,
				language,
				owner: actorId,
				sectionId,
				part,
				media: {
					...baseMedia,
					partStartMs: part.partStartMs,
					partEndMs: part.partEndMs,
				},
			});
			if (part.order === 0) {
				firstScrollId = inserted.scrollId;
				firstFolio = inserted.firstFolio;
			}
		}
		if (!firstScrollId) {
			throw new Error("A video book has at least one part.");
		}
		await startFirstFolioIfAllowed(
			ctx,
			actorId,
			firstFolio,
			args.autoStartFirstFolio !== false,
		);
		return {
			status: "Accepted",
			kind: "Section",
			sectionId,
			firstScrollId,
			title: planned.title,
			partCount: planned.parts.length,
			sentenceCount: planned.totalSentences,
			deduplicated: false,
		};
	},
});
