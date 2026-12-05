import { type Infer, v } from "convex/values";
import { cutFolios } from "../server/folios";
import { assertIdentifier } from "../server/identifiers";
import {
	buildYoutubeTranscriptScroll,
	MAX_YOUTUBE_RAW_CUES,
} from "../server/youtubeTranscript";
import {
	isSupportedTargetLanguage,
	SCROLL_TARGET_LANGUAGE,
} from "../shared/supported-target-language";
import { isValidYoutubeVideoId, youtubeWatchUrl } from "../shared/youtube";
import { mutation } from "./_generated/server";
import { requestFolio } from "./model/folios";
import { languageValidator } from "./model/validators";
import { consumeRateLimit } from "./rateLimits";

const UNSUPPORTED_LANGUAGE_MESSAGE =
	"Textfresser reads German and Dutch transcripts only for now.";

const youtubeCueValidator = v.object({
	startMs: v.number(),
	endMs: v.number(),
	text: v.string(),
});

const submitYoutubeTranscriptResultValidator = v.union(
	v.object({
		status: v.literal("Accepted"),
		scrollId: v.id("scrolls"),
		title: v.string(),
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

/**
 * Stores a clipped YouTube video's timed transcript as a private, Folio-backed
 * Scroll carrying `media` (`videoId`) and per-Sentence `timeSpan`s (#1183).
 *
 * Uses the same Folio pipeline as books and the starter Shelf so long videos
 * (up to 2,000 Sentences) open instantaneously and segment on demand, while
 * automatically starting Folio 0 so the opening minutes become clickable right
 * away.
 */
export const submitYoutubeTranscript = mutation({
	args: {
		visitorId: v.string(),
		videoId: v.string(),
		title: v.optional(v.string()),
		channelTitle: v.optional(v.string()),
		captionTrack: v.optional(v.string()),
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
					"This video transcript is too long to import into one text.",
			};
		}

		const submissionKey = `yt:v1:${args.visitorId}:${language}:${videoId}`;
		const existing = await ctx.db
			.query("scrolls")
			.withIndex("by_submission_key", (q) =>
				q.eq("submissionKey", submissionKey),
			)
			.unique();
		if (existing) {
			const existingSentences = await ctx.db
				.query("sentences")
				.withIndex("by_scroll_id_and_position", (q) =>
					q.eq("scrollId", existing._id),
				)
				.collect();
			return {
				status: "Accepted",
				scrollId: existing._id,
				title: existing.title ?? `YouTube (${videoId})`,
				sentenceCount: existingSentences.length,
				deduplicated: true,
			};
		}

		const built = buildYoutubeTranscriptScroll({
			videoId,
			title: args.title,
			cues: args.cues,
		});
		if (!built.ok) {
			return { status: "Rejected", message: built.message };
		}

		const channelTitle = args.channelTitle?.trim() || undefined;
		const captionTrack = args.captionTrack?.trim() || undefined;
		const scrollId = await ctx.db.insert("scrolls", {
			title: built.title,
			language,
			submissionKey,
			sourceText: youtubeWatchUrl(videoId),
			owner: args.visitorId,
			media: {
				kind: "youtube",
				videoId,
				...(channelTitle ? { channelTitle } : {}),
				...(captionTrack ? { captionTrack } : {}),
			},
			extractedText: built.extractedText,
		});

		await Promise.all(
			built.sentences.map((sentence) =>
				ctx.db.insert("sentences", {
					segmentedSentenceId: `${submissionKey}#${sentence.position}`,
					scrollId,
					position: sentence.position,
					paragraph: sentence.paragraph,
					stitchedText: sentence.stitchedText,
					timeSpan: sentence.timeSpan,
				}),
			),
		);

		const folioIds = await Promise.all(
			cutFolios(built.sentences).map((folio) =>
				ctx.db.insert("folios", { scrollId, ...folio }),
			),
		);

		// Kick off Folio 0 automatically so the opening passage becomes
		// clickable while the learner watches; if rate-limited, keep the Scroll
		// open as plain text so the learner can trigger it later.
		const firstFolioId = folioIds[0];
		if (args.autoStartFirstFolio !== false && firstFolioId) {
			const limit = await consumeRateLimit(
				ctx,
				"folioRequest",
				args.visitorId,
			);
			if (limit.ok) {
				const firstFolio = await ctx.db.get(firstFolioId);
				if (firstFolio) {
					await requestFolio(ctx, firstFolio);
				}
			}
		}

		return {
			status: "Accepted",
			scrollId,
			title: built.title,
			sentenceCount: built.sentences.length,
			deduplicated: false,
		};
	},
});
