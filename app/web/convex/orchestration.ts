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
import { submittedLink } from "../shared/submitted-link";
import {
	isSupportedTargetLanguage,
	SCROLL_TARGET_LANGUAGE,
} from "../shared/supported-target-language";
import {
	extractYoutubeVideoId,
	YOUTUBE_CLIPPER_REQUIRED_MESSAGE,
} from "../shared/youtube";
import { internal } from "./_generated/api";
import { action, internalAction } from "./_generated/server";
import { lunaAheadEnabled } from "./deploymentFlags";
import { requireActionActorId } from "./model/actor";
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

const submitLinkResultValidator = v.union(
	v.object({
		status: v.literal("Accepted"),
		scrollId: v.id("scrolls"),
		/** What the Scroll is called: the article's title, else the link. */
		title: v.string(),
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
		visitorId: v.optional(v.string()),
		/**
		 * The Scroll's target language; German when absent, and only German is
		 * read for now. Sentences in other languages become Plain Sentences.
		 */
		language: v.optional(languageValidator),
		inspectionVisitorId: v.optional(v.string()),
	},
	returns: submitTextResultValidator,
	handler: async (ctx, args): Promise<SubmitTextActionResult> => {
		const actorId = await requireActionActorId(ctx, args.visitorId);
		const language = args.language ?? SCROLL_TARGET_LANGUAGE;
		const unsupported = unsupportedLanguageMessage(language);
		if (unsupported !== undefined)
			return { status: "Rejected", message: unsupported };
		const scopedSubmissionKey = `paste:v1:${actorId}:${args.submissionKey}`;
		// A Scroll submitted before re-runs from its stored Extracted Text.
		const stored = await ctx.runQuery(
			internal.persistence.storedExtractedText,
			{
				submissionKey: scopedSubmissionKey,
				sourceText: args.sourceText,
				language,
			},
		);
		return analyzeScroll(ctx, {
			...args,
			submissionKey: scopedSubmissionKey,
			visitorId: actorId,
			owner: actorId,
			...(args.inspectionVisitorId !== undefined
				? { inspectionVisitorId: actorId }
				: {}),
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

/**
 * A link Submission (#1196): web pages are fetched and read into one private
 * Scroll with their URL and Original. YouTube URLs are rejected here because
 * captions are extracted client-side by Textfresser Clipper (`youtubeIntake`).
 */
export const submitLink = action({
	args: {
		link: v.string(),
		visitorId: v.optional(v.string()),
		language: v.optional(languageValidator),
		inspectionVisitorId: v.optional(v.string()),
	},
	returns: submitLinkResultValidator,
	handler: async (ctx, args): Promise<SubmitLinkActionResult> => {
		const actorId = await requireActionActorId(ctx, args.visitorId);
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
		if (extractYoutubeVideoId(link) !== null) {
			return {
				status: "Rejected",
				message: YOUTUBE_CLIPPER_REQUIRED_MESSAGE,
			};
		}
		const submission = {
			submissionKey: `link:v1:${actorId}:${language}:${link}`,
			sourceText: link,
			visitorId: actorId,
			...(args.inspectionVisitorId === undefined
				? {}
				: { inspectionVisitorId: actorId }),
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
				owner: actorId,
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
