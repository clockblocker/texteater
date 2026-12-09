"use node";

import { type Infer, v } from "convex/values";
import { parseScroll, type Scroll } from "dumgen";
import { assertIdentifier } from "../server/identifiers";
import { unsupportedLanguageMessage } from "../server/intake";
import { readPage } from "../server/linkIntake";
import { submittedLink } from "../shared/submitted-link";
import { SCROLL_TARGET_LANGUAGE } from "../shared/supported-target-language";
import { internal } from "./_generated/api";
import { action } from "./_generated/server";
import { languageValidator } from "./model/coreValidators";
import { analyzeScroll } from "./model/scrollAnalysis";

/** Maximum UTF-8 byte size accepted for clipped HTML from the browser clipper. */
export const MAX_CLIPPED_HTML_BYTES = 5 * 1024 * 1024;

const CLIP_URL_REJECTED_MESSAGE =
	"Only http:// and https:// pages can be clipped.";

const CLIP_TOO_LARGE_MESSAGE =
	"This page is larger than the 5 MB clipping limit. Copy the article text and paste it instead.";

const encoder = new TextEncoder();

const submitClippedHtmlResultValidator = v.union(
	v.object({
		status: v.literal("Accepted"),
		scrollId: v.id("scrolls"),
		/** What the Scroll is called: the article's title, else the clipped title or link. */
		title: v.string(),
	}),
	v.object({
		status: v.literal("Rejected"),
		message: v.string(),
	}),
);

type SubmitClippedHtmlResult = Infer<typeof submitClippedHtmlResultValidator>;

/** The title a Scroll's own Heading gives it, if any. */
function headingTitle(scroll: Scroll): string | undefined {
	return scroll.heading?.runs.map(({ text }) => text).join("") || undefined;
}

/**
 * Direct HTML intake for the browser clipper (#1375): accepts rendered DOM
 * HTML from the Learner's active browser tab, extracts one article Scroll
 * through `readPage` (Defuddle + linkedom + `scrollFromHtml`, enforcing
 * `MIN_ARTICLE_WORDS` before any model work), stores the HTML as its
 * Original, and persists a private Scroll keyed per Visitor, language, and
 * normalized URL.
 */
export const submitClippedHtml = action({
	args: {
		visitorId: v.string(),
		html: v.string(),
		url: v.string(),
		title: v.optional(v.string()),
		language: v.optional(languageValidator),
		inspectionVisitorId: v.optional(v.string()),
	},
	returns: submitClippedHtmlResultValidator,
	handler: async (ctx, args): Promise<SubmitClippedHtmlResult> => {
		assertIdentifier(args.visitorId, "visitorId");
		const language = args.language ?? SCROLL_TARGET_LANGUAGE;
		const unsupported = unsupportedLanguageMessage(language);
		if (unsupported !== undefined) {
			return { status: "Rejected", message: unsupported };
		}
		const link = submittedLink(args.url);
		if (link === undefined) {
			return { status: "Rejected", message: CLIP_URL_REJECTED_MESSAGE };
		}
		if (Buffer.byteLength(args.html, "utf8") > MAX_CLIPPED_HTML_BYTES) {
			return { status: "Rejected", message: CLIP_TOO_LARGE_MESSAGE };
		}
		const fallbackTitle = args.title?.trim() || undefined;
		const submission = {
			submissionKey: `clip:v1:${args.visitorId}:${language}:${link}`,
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
				? {
						...result,
						title:
							headingTitle(extractedText) ??
							fallbackTitle ??
							link,
					}
				: result;
		}
		const body = encoder.encode(args.html);
		const read = readPage({
			contentType: "text/html; charset=utf-8",
			received: {
				mimeType: "text/html",
				url: link,
				body,
				charset: "utf-8",
			},
		});
		if (read.status === "Rejected") return read;
		const original = await ctx.storage.store(
			new Blob([body], { type: "text/html; charset=utf-8" }),
		);
		const title = read.title ?? fallbackTitle;
		try {
			const result = await analyzeScroll(ctx, {
				...submission,
				extractedText: read.scroll,
				link: {
					...(title === undefined ? {} : { title }),
					url: link,
					original,
					owner: args.visitorId,
				},
			});
			if (result.status === "Rejected") {
				await ctx.storage.delete(original);
			}
			return result.status === "Accepted"
				? { ...result, title: title ?? link }
				: result;
		} catch (error) {
			await ctx.storage.delete(original);
			throw error;
		}
	},
});
