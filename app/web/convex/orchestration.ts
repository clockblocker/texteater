"use node";

import { type Infer, v } from "convex/values";
import { parseScroll, type Scroll } from "dumgen";
import * as Effect from "effect/Effect";
import { extractPaste } from "../server/extraction";
import { inspectionStep } from "../server/inspectionCapture";
import { unsupportedLanguageMessage } from "../server/intake";
import {
	fetchPage,
	LINK_REJECTED_MESSAGE,
	readPage,
} from "../server/linkIntake";
import { executeResolutionSession } from "../server/resolutionSessionExecution";
import { fetchYoutubeTranscript } from "../server/youtubeFetch";
import {
	type PlannedYoutubeScrollPart,
	planYoutubeTranscript,
} from "../server/youtubeTranscript";
import { submittedLink } from "../shared/submitted-link";
import {
	isSupportedTargetLanguage,
	SCROLL_TARGET_LANGUAGE,
} from "../shared/supported-target-language";
import { extractYoutubeVideoId } from "../shared/youtube";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { type ActionCtx, action, internalAction } from "./_generated/server";
import { lunaAheadEnabled } from "./deploymentFlags";
import { orchestratorFor } from "./model/clickOrchestrator";
import { runConvexEffect } from "./model/convexEffect";
import { clickDumgen } from "./model/deploymentDumgen";
import { inspectionFor } from "./model/inspectionAction";
import { createResolutionSessionLifecycle } from "./model/resolutionSessionLifecycle";
import {
	analyzeScroll,
	type SubmitTextActionResult,
	submitTextResultValidator,
} from "./model/scrollAnalysis";
import {
	languageValidator,
	resolutionSessionGuardValidator,
} from "./model/validators";
import { youtubeBookSubmissionKey } from "./youtubeIntake";

const submitLinkResultValidator = v.union(
	v.object({
		status: v.literal("Accepted"),
		scrollId: v.id("scrolls"),
		/** What the Scroll is called: the article's title, else the link. */
		title: v.string(),
	}),
	v.object({
		status: v.literal("Accepted"),
		sectionId: v.id("sections"),
		firstScrollId: v.id("scrolls"),
		title: v.string(),
		partCount: v.number(),
	}),
	v.object({
		status: v.literal("Rejected"),
		message: v.string(),
	}),
);

type SubmitLinkActionResult = Infer<typeof submitLinkResultValidator>;

export const submitText = action({
	args: {
		submissionKey: v.string(),
		sourceText: v.string(),
		visitorId: v.string(),
		/**
		 * The Scroll's target language; German when absent, and only German is
		 * read for now. Sentences in other languages become Plain Sentences.
		 */
		language: v.optional(languageValidator),
		inspectionVisitorId: v.optional(v.string()),
	},
	returns: submitTextResultValidator,
	handler: async (ctx, args): Promise<SubmitTextActionResult> => {
		const language = args.language ?? SCROLL_TARGET_LANGUAGE;
		const unsupported = unsupportedLanguageMessage(language);
		if (unsupported !== undefined)
			return { status: "Rejected", message: unsupported };
		// A Scroll submitted before re-runs from its stored Extracted Text.
		const stored = await ctx.runQuery(
			internal.persistence.storedExtractedText,
			{
				submissionKey: args.submissionKey,
				sourceText: args.sourceText,
				language,
			},
		);
		return analyzeScroll(ctx, {
			...args,
			language,
			extractedText:
				stored === null
					? extractPaste(args.sourceText)
					: parseScroll(stored),
		});
	},
});

/** The title a Scroll's own Heading gives it, if any. */
function headingTitle(scroll: Scroll): string | undefined {
	return scroll.heading?.runs.map(({ text }) => text).join("") || undefined;
}

/** Maximum sentences written in one YouTube book batch mutation. */
const YOUTUBE_BATCH_SENTENCE_LIMIT = 800;

function batchYoutubeParts(
	parts: readonly PlannedYoutubeScrollPart[],
): PlannedYoutubeScrollPart[][] {
	const batches: PlannedYoutubeScrollPart[][] = [];
	let current: PlannedYoutubeScrollPart[] = [];
	let sentences = 0;
	for (const part of parts) {
		if (
			current.length > 0 &&
			sentences + part.sentences.length > YOUTUBE_BATCH_SENTENCE_LIMIT
		) {
			batches.push(current);
			current = [];
			sentences = 0;
		}
		current.push(part);
		sentences += part.sentences.length;
	}
	if (current.length > 0) batches.push(current);
	return batches;
}

function serializePlannedPart(part: PlannedYoutubeScrollPart) {
	return {
		order: part.order,
		title: part.title,
		sourceText: part.sourceText,
		extractedText: part.extractedText,
		sceneBreaks: [...part.sceneBreaks],
		sentences: part.sentences.map((s) => ({
			position: s.position,
			paragraph: s.paragraph,
			stitchedText: s.stitchedText,
			timeSpan: { startMs: s.timeSpan.startMs, endMs: s.timeSpan.endMs },
		})),
		partStartMs: part.partStartMs,
		partEndMs: part.partEndMs,
	};
}

async function importYoutubeLink(
	ctx: ActionCtx,
	args: {
		readonly videoId: string;
		readonly visitorId: string;
		readonly language: "de" | "nl";
	},
): Promise<SubmitLinkActionResult> {
	const stored = await ctx.runQuery(
		internal.youtubeIntake.findStoredYoutube,
		{
			visitorId: args.visitorId,
			language: args.language,
			videoId: args.videoId,
		},
	);
	if (stored?.kind === "Section") {
		return {
			status: "Accepted",
			sectionId: stored.sectionId,
			firstScrollId: stored.firstScrollId,
			title: stored.title,
			partCount: stored.partCount,
		};
	}
	if (stored?.kind === "Scroll") {
		return {
			status: "Accepted",
			scrollId: stored.scrollId,
			title: stored.title,
		};
	}

	const fetched = await fetchYoutubeTranscript(args.videoId, args.language);
	if (!fetched.ok) {
		return { status: "Rejected", message: fetched.message };
	}

	const planned = planYoutubeTranscript({
		videoId: args.videoId,
		title: fetched.title,
		channelTitle: fetched.channelTitle,
		durationMs: fetched.durationMs,
		chapters: fetched.chapters,
		cues: fetched.cues,
	});
	if (!planned.ok) {
		return { status: "Rejected", message: planned.message };
	}

	const limit = await ctx.runMutation(
		internal.rateLimits.consumeTextSubmission,
		{ visitorId: args.visitorId },
	);
	if (!limit.ok) {
		return { status: "Rejected", message: limit.message };
	}

	const baseMedia = {
		kind: "youtube" as const,
		videoId: args.videoId,
		...(fetched.channelTitle ? { channelTitle: fetched.channelTitle } : {}),
		...(fetched.captionTrack ? { captionTrack: fetched.captionTrack } : {}),
		...(planned.durationMs > 0 ? { durationMs: planned.durationMs } : {}),
	};

	if (planned.kind === "Scroll") {
		const scrollId: Id<"scrolls"> = await ctx.runMutation(
			internal.youtubeIntake.writeYoutubeSingleScroll,
			{
				visitorId: args.visitorId,
				language: args.language,
				media: baseMedia,
				part: serializePlannedPart(planned.part),
			},
		);
		return { status: "Accepted", scrollId, title: planned.title };
	}

	const bookSubmissionKey = youtubeBookSubmissionKey(
		args.language,
		args.videoId,
	);
	const sectionId: Id<"sections"> = await ctx.runMutation(
		internal.youtubeIntake.writeYoutubeBookSection,
		{
			title: planned.title,
			language: args.language,
			media: baseMedia,
		},
	);

	let firstScrollId: Id<"scrolls"> | undefined;
	try {
		const batches = batchYoutubeParts(planned.parts);
		for (const [index, batch] of batches.entries()) {
			const isLast = index === batches.length - 1;
			const ids: Id<"scrolls">[] = await ctx.runMutation(
				internal.youtubeIntake.writeYoutubeBookScrollBatch,
				{
					visitorId: args.visitorId,
					sectionId,
					bookSubmissionKey,
					language: args.language,
					media: baseMedia,
					parts: batch.map(serializePlannedPart),
					...(!isLast ? { autoStartFirstFolio: false } : {}),
					...(isLast
						? { finalizeSubmissionKey: bookSubmissionKey }
						: {}),
				},
			);
			if (firstScrollId === undefined && ids[0] !== undefined) {
				firstScrollId = ids[0];
			}
		}
	} catch (error) {
		while (
			await ctx.runMutation(internal.textFiles.discardSectionBatch, {
				sectionId,
			})
		) {
			// Clean up partial book on write failure.
		}
		throw error;
	}

	if (firstScrollId === undefined) {
		throw new Error("A YouTube video book must contain at least one part.");
	}
	return {
		status: "Accepted",
		sectionId,
		firstScrollId,
		title: planned.title,
		partCount: planned.parts.length,
	};
}

/**
 * A link Submission (#1196, #1183): YouTube links are fetched into a timed
 * synced Book (Section of chapter Scrolls) or single Scroll; web pages are
 * fetched and read into one private Scroll with their URL and Original.
 */
export const submitLink = action({
	args: {
		link: v.string(),
		visitorId: v.string(),
		language: v.optional(languageValidator),
		inspectionVisitorId: v.optional(v.string()),
	},
	returns: submitLinkResultValidator,
	handler: async (ctx, args): Promise<SubmitLinkActionResult> => {
		const language = args.language ?? SCROLL_TARGET_LANGUAGE;
		const unsupported = unsupportedLanguageMessage(language);
		if (unsupported !== undefined || !isSupportedTargetLanguage(language))
			return {
				status: "Rejected",
				message: unsupported ?? "Unsupported language.",
			};
		const link = submittedLink(args.link);
		if (link === undefined)
			return { status: "Rejected", message: LINK_REJECTED_MESSAGE };
		const videoId = extractYoutubeVideoId(link);
		if (videoId !== null) {
			return importYoutubeLink(ctx, {
				videoId,
				visitorId: args.visitorId,
				language,
			});
		}
		const submission = {
			submissionKey: `link:v1:${args.visitorId}:${language}:${link}`,
			sourceText: link,
			visitorId: args.visitorId,
			...(args.inspectionVisitorId === undefined
				? {}
				: { inspectionVisitorId: args.inspectionVisitorId }),
			language,
		};
		const stored = await ctx.runQuery(
			internal.persistence.storedExtractedText,
			{
				submissionKey: submission.submissionKey,
				sourceText: link,
				language,
			},
		);
		if (stored !== null) {
			const extractedText = parseScroll(stored);
			const result = await analyzeScroll(ctx, {
				...submission,
				extractedText,
			});
			return result.status === "Accepted"
				? { ...result, title: headingTitle(extractedText) ?? link }
				: result;
		}
		const page = await fetchPage(link);
		if (page === undefined)
			return { status: "Rejected", message: LINK_REJECTED_MESSAGE };
		const read = readPage(page);
		if (read.status === "Rejected") return read;
		const result = await analyzeScroll(ctx, {
			...submission,
			extractedText: read.scroll,
			link: {
				...(read.title === undefined ? {} : { title: read.title }),
				url: page.received.url,
				storeOriginal: () =>
					ctx.storage.store(
						new Blob([page.received.body], {
							type: page.contentType,
						}),
					),
				owner: args.visitorId,
			},
		});
		return result.status === "Accepted"
			? { ...result, title: read.title ?? link }
			: result;
	},
});

export const runResolutionSession = internalAction({
	args: {
		...resolutionSessionGuardValidator.fields,
		inspect: v.optional(v.boolean()),
	},
	returns: v.null(),
	handler: async (ctx, { inspect, ...guard }): Promise<null> => {
		const inspection = inspectionFor(
			ctx,
			guard.requestId,
			inspect === true,
		);
		const session = executeResolutionSession({
			identity: guard,
			lifecycle: createResolutionSessionLifecycle(ctx, guard),
			// The click's Dumgen is built here, once, inside the run, so
			// a click that fails to build it is recorded as failed. Under
			// DEV inspection every Dumgen operation renders as inspection
			// rows, with payloads (#885).
			resolve: (selection, checkpoints, observer, context) =>
				orchestratorFor(ctx, guard, observer)
					.resolveSegment(selection, checkpoints, context)
					.pipe(
						Effect.withSpan(
							"Resolve selected segment",
							inspectionStep(
								"app/web · linguisticOrchestration",
								{ selection, checkpoints },
							),
						),
						Effect.provide(
							clickDumgen(
								lunaAheadEnabled()
									? async (requestKey) => {
											const answer = await ctx.runQuery(
												internal.lunaAheadBatches
													.storedAnswer,
												{ requestKey },
											);
											return answer ?? undefined;
										}
									: undefined,
							),
						),
					),
		}).pipe(
			Effect.withSpan("Resolution session", {
				...inspectionStep(
					"app/web · orchestration.runResolutionSession",
					guard,
				),
				root: true,
			}),
		);
		await runConvexEffect(ctx, session, { inspection });
		return null;
	},
});
