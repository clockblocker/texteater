import { type Infer, v } from "convex/values";
import { cutFolios } from "../server/folios";
import { assertIdentifier } from "../server/identifiers";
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
import {
	internalMutation,
	internalQuery,
	type MutationCtx,
	mutation,
	type QueryCtx,
} from "./_generated/server";
import { insertSection, placeScroll } from "./model/codex";
import { languageValidator } from "./model/coreValidators";
import { requestFolio } from "./model/folios";
import {
	type scrollMediaValidator,
	sectionMediaValidator,
	sentenceTimeSpanValidator,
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

const timedSentenceInputValidator = v.object({
	position: v.number(),
	paragraph: v.number(),
	stitchedText: v.string(),
	timeSpan: sentenceTimeSpanValidator,
});

const plannedPartInputValidator = v.object({
	order: v.number(),
	title: v.string(),
	sourceText: v.string(),
	extractedText: v.any(),
	sceneBreaks: v.array(v.number()),
	sentences: v.array(timedSentenceInputValidator),
	partStartMs: v.number(),
	partEndMs: v.number(),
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

const storedYoutubeResultValidator = v.union(
	v.null(),
	v.object({
		kind: v.literal("Section"),
		sectionId: v.id("sections"),
		firstScrollId: v.id("scrolls"),
		title: v.string(),
		partCount: v.number(),
	}),
	v.object({
		kind: v.literal("Scroll"),
		scrollId: v.id("scrolls"),
		title: v.string(),
	}),
);

export function youtubeBookSubmissionKey(
	language: SupportedTargetLanguage,
	videoId: string,
): string {
	return `yt-book:v1:${language}:${videoId}`;
}

export function youtubeScrollSubmissionKey(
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
	const bookKey = youtubeBookSubmissionKey(args.language, args.videoId);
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

/** Checks whether this video has already been stored as a Book or Scroll. */
export const findStoredYoutube = internalQuery({
	args: {
		visitorId: v.string(),
		language: languageValidator,
		videoId: v.string(),
	},
	returns: storedYoutubeResultValidator,
	handler: async (ctx, args) => {
		if (!isSupportedTargetLanguage(args.language)) return null;
		return lookupStoredYoutube(ctx, {
			visitorId: args.visitorId,
			language: args.language,
			videoId: args.videoId,
		});
	},
});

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

/** Creates the top-level Book Section for a multi-part YouTube video. */
export const writeYoutubeBookSection = internalMutation({
	args: {
		title: v.string(),
		language: languageValidator,
		submissionKey: v.optional(v.string()),
		media: sectionMediaValidator,
	},
	returns: v.id("sections"),
	handler: async (ctx, args) => {
		return insertSection(ctx, {
			title: args.title,
			language: args.language,
			...(args.submissionKey
				? { submissionKey: args.submissionKey }
				: {}),
			media: args.media,
		});
	},
});

/** Writes one bounded batch of chapter Scrolls into a YouTube Book Section. */
export const writeYoutubeBookScrollBatch = internalMutation({
	args: {
		visitorId: v.string(),
		sectionId: v.id("sections"),
		bookSubmissionKey: v.string(),
		language: languageValidator,
		media: sectionMediaValidator,
		parts: v.array(plannedPartInputValidator),
		autoStartFirstFolio: v.optional(v.boolean()),
		finalizeSubmissionKey: v.optional(v.string()),
	},
	returns: v.array(v.id("scrolls")),
	handler: async (ctx, args) => {
		if (!isSupportedTargetLanguage(args.language)) {
			throw new Error(UNSUPPORTED_LANGUAGE_MESSAGE);
		}
		const scrollIds: Id<"scrolls">[] = [];
		let startedFirstFolio = false;
		for (const part of args.parts) {
			const { scrollId, firstFolio } = await insertTimedScrollPart(ctx, {
				submissionKey: `${args.bookSubmissionKey}/${args.sectionId}#${part.order}`,
				language: args.language,
				sectionId: args.sectionId,
				part,
				media: {
					...args.media,
					partStartMs: part.partStartMs,
					partEndMs: part.partEndMs,
				},
			});
			scrollIds.push(scrollId);
			if (part.order === 0 && args.autoStartFirstFolio !== false) {
				await startFirstFolioIfAllowed(
					ctx,
					args.visitorId,
					firstFolio,
					true,
				);
				startedFirstFolio = true;
			}
		}
		if (args.finalizeSubmissionKey) {
			await ctx.db.patch(args.sectionId, {
				submissionKey: args.finalizeSubmissionKey,
			});
			if (!startedFirstFolio && args.autoStartFirstFolio !== false) {
				const firstScroll = await ctx.db
					.query("scrolls")
					.withIndex("by_placement", (q) =>
						q.eq("placement.sectionId", args.sectionId),
					)
					.first();
				const firstFolio = firstScroll
					? await ctx.db
							.query("folios")
							.withIndex("by_scroll_id_and_start", (q) =>
								q.eq("scrollId", firstScroll._id),
							)
							.first()
					: null;
				if (firstFolio) {
					await startFirstFolioIfAllowed(
						ctx,
						args.visitorId,
						firstFolio,
						true,
					);
				}
			}
		}
		return scrollIds;
	},
});

/** Writes a short single-Scroll YouTube video from the Node `submitLink` action. */
export const writeYoutubeSingleScroll = internalMutation({
	args: {
		visitorId: v.string(),
		language: languageValidator,
		media: sectionMediaValidator,
		part: plannedPartInputValidator,
		autoStartFirstFolio: v.optional(v.boolean()),
	},
	returns: v.id("scrolls"),
	handler: async (ctx, args) => {
		if (!isSupportedTargetLanguage(args.language)) {
			throw new Error(UNSUPPORTED_LANGUAGE_MESSAGE);
		}
		const submissionKey = youtubeScrollSubmissionKey(
			args.visitorId,
			args.language,
			args.media.videoId,
		);
		const { scrollId, firstFolio } = await insertTimedScrollPart(ctx, {
			submissionKey,
			language: args.language,
			owner: args.visitorId,
			part: {
				...args.part,
				sourceText: youtubeWatchUrl(args.media.videoId),
			},
			media: {
				...args.media,
				partStartMs: args.part.partStartMs,
				partEndMs: args.part.partEndMs,
			},
		});
		await startFirstFolioIfAllowed(
			ctx,
			args.visitorId,
			firstFolio,
			args.autoStartFirstFolio !== false,
		);
		return scrollId;
	},
});

/**
 * Stores a clipped YouTube video's timed transcript (Browser Clipper handoff).
 * Long or chaptered videos become a multi-part Book Section with a Codex;
 * short videos open directly as a single Folio-backed Scroll.
 */
export const submitYoutubeTranscript = mutation({
	args: {
		visitorId: v.string(),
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
		assertIdentifier(args.visitorId, "visitorId");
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
			visitorId: args.visitorId,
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
					"This video is over 6,000 sentences; paste its YouTube URL directly in the Library to import it in batches.",
			};
		}

		const limit = await consumeRateLimit(
			ctx,
			"textSubmission",
			args.visitorId,
		);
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
				args.visitorId,
				language,
				videoId,
			);
			const { scrollId, firstFolio } = await insertTimedScrollPart(ctx, {
				submissionKey,
				language,
				owner: args.visitorId,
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
				args.visitorId,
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

		const bookSubmissionKey = youtubeBookSubmissionKey(language, videoId);
		const sectionId = await insertSection(ctx, {
			title: planned.title,
			language,
			submissionKey: bookSubmissionKey,
			media: baseMedia,
		});

		let firstScrollId: Id<"scrolls"> | undefined;
		let firstFolio: Doc<"folios"> | undefined;
		for (const part of planned.parts) {
			const inserted = await insertTimedScrollPart(ctx, {
				submissionKey: `${bookSubmissionKey}/${sectionId}#${part.order}`,
				language,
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
			args.visitorId,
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
