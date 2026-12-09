import { v } from "convex/values";
import { PAGE_SENTENCES, readerPages } from "../server/folios";
import { MAX_SENTENCES_PER_SCROLL } from "../server/textSubmissionLimits";
import { SCROLL_TARGET_LANGUAGE } from "../shared/supported-target-language";
import { youtubeWatchUrl } from "../shared/youtube";
import type { Id } from "./_generated/dataModel";
import { type QueryCtx, query } from "./_generated/server";
import { requireQueryActorId, requireSignedInOrAnonymous } from "./model/actor";
import { isScrollVisibleToVisitor } from "./model/codex";
import { languageValidator } from "./model/coreValidators";
import { loadCompleteOccurrenceMembers } from "./model/occurrenceAttestations";
import { scrollMediaValidator } from "./model/tables/scrolls";
import {
	projectSentenceViews,
	sentenceViewValidator,
} from "./modules/scroll/sentenceView";

/** Where one occurrence sits in a Scroll, so the reader can land on it. */
const occurrenceFocusValidator = v.union(
	v.object({
		kind: v.literal("Missing"),
		requestedAttestationId: v.string(),
	}),
	v.object({
		kind: v.literal("Occurrence"),
		attestationId: v.id("attestations"),
		sentenceId: v.id("sentences"),
		/** The Sentence's position, so a book's reader loads its page first. */
		position: v.number(),
		memberSegmentIndices: v.array(v.number()),
	}),
);

const sentenceRangeValidator = v.object({
	start: v.number(),
	end: v.number(),
});

const pageTimeSpanValidator = v.object({
	start: v.number(),
	end: v.number(),
	startMs: v.number(),
	endMs: v.number(),
});

const siblingPartValidator = v.object({
	scrollId: v.id("scrolls"),
	title: v.string(),
	startMs: v.number(),
	endMs: v.number(),
});

/** Maximum sibling chapters indexed for cross-chapter video scrubbing. */
const MAX_SIBLING_PARTS = 120;

/** A book Scroll's Folio as the reader offers it for processing (#1216). */
const folioViewValidator = v.object({
	folioId: v.id("folios"),
	start: v.number(),
	end: v.number(),
	state: v.union(
		v.literal("Unprocessed"),
		v.literal("Processing"),
		v.literal("Processed"),
		v.literal("Failed"),
	),
});

const scrollViewValidator = v.object({
	kind: v.literal("Scroll"),
	target: v.object({
		kind: v.literal("Scroll"),
		scrollId: v.id("scrolls"),
	}),
	scrollId: v.id("scrolls"),
	language: languageValidator,
	submissionKey: v.string(),
	/** The page a Scroll from a link came from, for the way back to it. */
	originalUrl: v.optional(v.string()),
	/** Synced media source for video/audio-backed Scrolls (e.g. YouTube). */
	media: v.optional(scrollMediaValidator),
	sourceText: v.string(),
	createdAt: v.number(),
	/** Every Sentence, for a Scroll with no `pages`; else none. */
	sentences: v.array(sentenceViewValidator),
	/**
	 * A book Scroll's pages in order (#1212): the reader loads their
	 * Sentences a page at a time with `page`.
	 */
	pages: v.optional(v.array(sentenceRangeValidator)),
	/** Time ranges for each page of a media-backed Scroll, enabling seek-to-page. */
	pageTimeSpans: v.optional(v.array(pageTimeSpanValidator)),
	/** Sibling chapter Scrolls in the same video book Section, in reading order. */
	siblingParts: v.optional(v.array(siblingPartValidator)),
	/** A book Scroll's Folios in order, each processed when asked for. */
	folios: v.optional(v.array(folioViewValidator)),
	/** The paragraphs a Scene Break stands before. */
	sceneBreaks: v.array(v.number()),
});

/** A Scroll this Visitor may read: shared, or their own private one. */
export async function readableScroll(
	ctx: QueryCtx,
	scrollIdValue: string,
	visitorId: string,
) {
	const scrollId = ctx.db.normalizeId("scrolls", scrollIdValue);
	const scroll = scrollId ? await ctx.db.get(scrollId) : null;
	// A private Scroll, one from a link, opens only for its own Visitor.
	return isScrollVisibleToVisitor(scroll, visitorId) ? scroll : null;
}

export const get = query({
	args: {
		scrollId: v.string(),
		visitorId: v.optional(v.string()),
	},
	returns: v.union(v.null(), scrollViewValidator),
	handler: async (ctx, { scrollId, visitorId }) => {
		const actorId = await requireQueryActorId(ctx, visitorId);
		const scroll = await readableScroll(ctx, scrollId, actorId);
		if (!scroll) return null;
		const scrollLanguage = scroll.language ?? SCROLL_TARGET_LANGUAGE;
		// A book Scroll's reader loads it by page; load sibling YouTube parts alongside folios.
		const [folios, siblingParts] = await Promise.all([
			ctx.db
				.query("folios")
				.withIndex("by_scroll_id_and_start", (q) =>
					q.eq("scrollId", scroll._id),
				)
				.take(MAX_SENTENCES_PER_SCROLL),
			scroll.media?.kind === "youtube" && scroll.placement
				? loadSiblingYoutubeParts(
						ctx,
						scroll.placement.sectionId,
						scroll.media.videoId,
					)
				: Promise.resolve(undefined),
		]);
		const pages = folios.length > 0 ? readerPages(folios) : undefined;
		let sentenceViews: Awaited<ReturnType<typeof projectSentenceViews>> =
			[];
		let pageTimeSpans:
			| Awaited<ReturnType<typeof loadPageTimeSpans>>
			| undefined;
		if (folios.length > 0) {
			if (scroll.media?.kind === "youtube" && pages && pages.length > 0) {
				pageTimeSpans = await loadPageTimeSpans(ctx, scroll._id, pages);
			}
		} else {
			const sentences = await ctx.db
				.query("sentences")
				.withIndex("by_scroll_id_and_position", (q) =>
					q.eq("scrollId", scroll._id),
				)
				.take(MAX_SENTENCES_PER_SCROLL);
			sentenceViews = await projectSentenceViews(
				ctx,
				sentences,
				actorId,
				scrollLanguage,
			);
		}

		return {
			kind: "Scroll" as const,
			target: {
				kind: "Scroll" as const,
				scrollId: scroll._id,
			},
			scrollId: scroll._id,
			language: scrollLanguage,
			submissionKey: scroll.submissionKey,
			...(scroll.link
				? { originalUrl: scroll.link.url }
				: scroll.media?.kind === "youtube"
					? {
							originalUrl: youtubeWatchUrl(
								scroll.media.videoId,
								scroll.media.partStartMs,
							),
						}
					: {}),
			...(scroll.media ? { media: scroll.media } : {}),
			sourceText: folios.length > 0 ? "" : scroll.sourceText,
			createdAt: scroll._creationTime,
			sentences: sentenceViews,
			...(pages && folios.length > 0
				? {
						pages,
						...(pageTimeSpans && pageTimeSpans.length > 0
							? { pageTimeSpans }
							: {}),
						folios: folios.map(({ _id, start, end, state }) => ({
							folioId: _id,
							start,
							end,
							state: state ?? ("Unprocessed" as const),
						})),
					}
				: {}),
			...(siblingParts && siblingParts.length > 1
				? { siblingParts }
				: {}),
			sceneBreaks: scroll.sceneBreaks ?? [],
		};
	},
});

async function loadPageTimeSpans(
	ctx: QueryCtx,
	scrollId: Id<"scrolls">,
	pages: readonly { readonly start: number; readonly end: number }[],
) {
	const spans = await Promise.all(
		pages.map(async ({ start, end }) => {
			const [first, last] = await Promise.all([
				ctx.db
					.query("sentences")
					.withIndex("by_scroll_id_and_position", (q) =>
						q.eq("scrollId", scrollId).eq("position", start),
					)
					.unique(),
				end - 1 === start
					? Promise.resolve(null)
					: ctx.db
							.query("sentences")
							.withIndex("by_scroll_id_and_position", (q) =>
								q
									.eq("scrollId", scrollId)
									.eq("position", end - 1),
							)
							.unique(),
			]);
			const firstSpan = first?.timeSpan;
			const lastSpan = (last ?? first)?.timeSpan;
			if (!firstSpan || !lastSpan) return null;
			return {
				start,
				end,
				startMs: firstSpan.startMs,
				endMs: Math.max(firstSpan.startMs, lastSpan.endMs),
			};
		}),
	);
	return spans.filter(
		(span): span is NonNullable<typeof span> => span !== null,
	);
}

async function loadSiblingYoutubeParts(
	ctx: QueryCtx,
	sectionId: Id<"sections">,
	videoId: string,
) {
	const siblings = await ctx.db
		.query("scrolls")
		.withIndex("by_placement", (q) =>
			q.eq("placement.sectionId", sectionId),
		)
		.take(MAX_SIBLING_PARTS);
	return siblings
		.filter(
			(
				doc,
			): doc is typeof doc & {
				media: NonNullable<typeof doc.media> & {
					partStartMs: number;
					partEndMs: number;
				};
			} =>
				doc.media?.kind === "youtube" &&
				doc.media.videoId === videoId &&
				doc.media.partStartMs !== undefined &&
				doc.media.partEndMs !== undefined,
		)
		.sort((a, b) => (a.placement?.order ?? 0) - (b.placement?.order ?? 0))
		.map((doc) => ({
			scrollId: doc._id,
			title: doc.title ?? `Part ${(doc.placement?.order ?? 0) + 1}`,
			startMs: doc.media.partStartMs,
			endMs: doc.media.partEndMs,
		}));
}

/**
 * One page of a book Scroll, as `get` lists them: its Sentences as the
 * Visitor sees them. Null when the Scroll cannot be read.
 */
export const page = query({
	args: {
		scrollId: v.string(),
		visitorId: v.optional(v.string()),
		start: v.number(),
		end: v.number(),
	},
	returns: v.union(v.null(), v.array(sentenceViewValidator)),
	handler: async (ctx, { scrollId, visitorId, start, end }) => {
		const actorId = await requireQueryActorId(ctx, visitorId);
		if (
			!Number.isSafeInteger(start) ||
			!Number.isSafeInteger(end) ||
			start < 0 ||
			end <= start ||
			end - start > PAGE_SENTENCES
		)
			throw new Error(
				`A page is a run of 1 to ${PAGE_SENTENCES} Sentence positions.`,
			);
		const scroll = await readableScroll(ctx, scrollId, actorId);
		if (!scroll) return null;
		const sentences = await ctx.db
			.query("sentences")
			.withIndex("by_scroll_id_and_position", (q) =>
				q
					.eq("scrollId", scroll._id)
					.gte("position", start)
					.lt("position", end),
			)
			.take(PAGE_SENTENCES);
		return projectSentenceViews(
			ctx,
			sentences,
			actorId,
			scroll.language ?? SCROLL_TARGET_LANGUAGE,
		);
	},
});

/**
 * Locates one occurrence inside a Scroll for a Source Context arrival. It is
 * separate from `get` so landing on an occurrence never changes the Scroll
 * query's identity.
 */
export const occurrenceFocus = query({
	args: {
		scrollId: v.string(),
		attestationId: v.string(),
		visitorId: v.optional(v.string()),
	},
	returns: occurrenceFocusValidator,
	handler: async (
		ctx,
		{ scrollId: scrollIdValue, attestationId, visitorId },
	) => {
		await requireSignedInOrAnonymous(ctx);
		const actorId =
			visitorId !== undefined ||
			(await ctx.auth.getUserIdentity()) !== null
				? await requireQueryActorId(ctx, visitorId)
				: undefined;
		const scroll =
			actorId !== undefined
				? await readableScroll(ctx, scrollIdValue, actorId)
				: await (async () => {
						const id = ctx.db.normalizeId("scrolls", scrollIdValue);
						const doc = id ? await ctx.db.get(id) : null;
						return doc && doc.owner === undefined ? doc : null;
					})();
		if (!scroll) {
			return {
				kind: "Missing" as const,
				requestedAttestationId: attestationId,
			};
		}
		return loadScrollFocus(ctx, scroll._id, attestationId);
	},
});

export async function loadScrollFocus(
	ctx: QueryCtx,
	scrollId: Id<"scrolls">,
	requestedAttestationId: string,
) {
	const attestationId = ctx.db.normalizeId(
		"attestations",
		requestedAttestationId,
	);
	if (!attestationId) {
		return { kind: "Missing" as const, requestedAttestationId };
	}
	const [attestation, members] = await Promise.all([
		ctx.db.get(attestationId),
		loadCompleteOccurrenceMembers(ctx, attestationId),
	]);
	if (!attestation || !members) {
		return { kind: "Missing" as const, requestedAttestationId };
	}
	const sentence = await ctx.db.get(members.sentenceId);
	if (!sentence || sentence.scrollId !== scrollId) {
		return { kind: "Missing" as const, requestedAttestationId };
	}
	return {
		kind: "Occurrence" as const,
		attestationId,
		sentenceId: sentence._id,
		position: sentence.position,
		memberSegmentIndices: members.memberSegmentIndices,
	};
}
