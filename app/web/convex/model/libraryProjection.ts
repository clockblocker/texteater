import { type Infer, v } from "convex/values";
import { SHELF_SUBMISSION_KEY_PREFIX } from "../../shared/shelf-prefix";
import type { Doc } from "../_generated/dataModel";
import { languageValidator } from "./coreValidators";

/**
 * The submissionKey prefix of what an e2e spec or a fixture seeded. The
 * Library shelves it in its own folder, apart from ordinary entries.
 */
const E2E_SUBMISSION_KEY_PREFIX = "e2e:";

export const readingStatusValidator = v.union(
	v.literal("NotStarted"),
	v.literal("InProgress"),
	v.literal("Done"),
);

export const codexEntryValidator = v.union(
	v.object({
		kind: v.literal("Section"),
		sectionId: v.id("sections"),
		language: v.optional(languageValidator),
		title: v.string(),
		status: readingStatusValidator,
		fixture: v.optional(v.literal(true)),
		shelf: v.optional(v.literal(true)),
		/** Set for video-backed book Sections (e.g. YouTube transcripts). */
		mediaKind: v.optional(v.literal("youtube")),
		videoId: v.optional(v.string()),
		channelTitle: v.optional(v.string()),
		durationMs: v.optional(v.number()),
		scrollCount: v.optional(v.number()),
		doneScrolls: v.optional(v.number()),
	}),
	v.object({
		kind: v.literal("Scroll"),
		scrollId: v.id("scrolls"),
		language: languageValidator,
		/** What the Scroll is called wherever it is named. */
		title: v.string(),
		/** Its title or label, or a loose one's start of its text. */
		preview: v.string(),
		/** Opening prose excerpt for chapter Scrolls inside a book Codex. */
		excerpt: v.optional(v.string()),
		/** Set for video-backed Scrolls (loose or book chapters). */
		mediaKind: v.optional(v.literal("youtube")),
		videoId: v.optional(v.string()),
		channelTitle: v.optional(v.string()),
		durationMs: v.optional(v.number()),
		/** Publisher hostname when imported from a web link. */
		sourceHost: v.optional(v.string()),
		/** Time span in ms when this Scroll represents a video chapter/part. */
		timeRange: v.optional(
			v.object({
				startMs: v.number(),
				endMs: v.number(),
			}),
		),
		createdAt: v.number(),
		status: readingStatusValidator,
		fixture: v.optional(v.literal(true)),
		shelf: v.optional(v.literal(true)),
	}),
);

export type CodexEntryDto = Infer<typeof codexEntryValidator>;

const sectionRefValidator = v.object({
	sectionId: v.id("sections"),
	title: v.string(),
});

/** A Scroll to open from elsewhere, with the Sections it sits in, top first. */
export const scrollPlaceValidator = v.object({
	scrollId: v.id("scrolls"),
	title: v.string(),
	sections: v.array(sectionRefValidator),
});

/** Word-boundary prose excerpt for Codex chapter rows, with clean ellipsis. */
function excerptText(sourceText: string, maxChars = 175): string | undefined {
	const collapsed = sourceText.replace(/\s+/gu, " ").trim();
	if (collapsed.length === 0) return undefined;
	if (collapsed.length <= maxChars) return collapsed;
	const slice = collapsed.slice(0, maxChars);
	const boundary = slice.lastIndexOf(" ");
	const cut =
		boundary >= Math.floor(maxChars * 0.55)
			? slice.slice(0, boundary)
			: slice;
	const cleaned = cut.replace(/[\p{P}\p{S}\s]+$/u, "").trim();
	return cleaned.length > 0 ? `${cleaned}…` : undefined;
}

/** Strips a duplicated chapter title line before creating a Codex excerpt. */
export function chapterExcerpt(scroll: Doc<"scrolls">): string | undefined {
	if (!scroll.placement) return undefined;
	let text = scroll.sourceText.trimStart();
	if (scroll.title) {
		const firstBreak = text.indexOf("\n");
		if (
			firstBreak !== -1 &&
			text.slice(0, firstBreak).trim() === scroll.title.trim()
		) {
			text = text.slice(firstBreak + 1);
		}
	}
	return excerptText(text);
}

function sourceHostOf(url: string | undefined): string | undefined {
	if (!url) return undefined;
	try {
		return new URL(url).hostname.replace(/^www\./u, "") || undefined;
	} catch {
		return undefined;
	}
}

export function fixtureFlag(submissionKey: string | undefined) {
	return submissionKey?.startsWith(E2E_SUBMISSION_KEY_PREFIX)
		? { fixture: true as const }
		: {};
}

export function shelfFlag(submissionKey: string | undefined) {
	return submissionKey?.startsWith(SHELF_SUBMISSION_KEY_PREFIX)
		? { shelf: true as const }
		: {};
}

export function sectionMediaProjection(section: Doc<"sections">) {
	const media = section.media;
	if (media?.kind !== "youtube") {
		return section.scrollCount > 0
			? { scrollCount: section.scrollCount }
			: {};
	}
	return {
		mediaKind: "youtube" as const,
		videoId: media.videoId,
		...(media.channelTitle ? { channelTitle: media.channelTitle } : {}),
		...(media.durationMs !== undefined
			? { durationMs: media.durationMs }
			: {}),
		scrollCount: section.scrollCount,
	};
}

export function scrollMediaProjection(scroll: Doc<"scrolls">) {
	const media = scroll.media;
	if (media?.kind !== "youtube") {
		const sourceHost = sourceHostOf(scroll.link?.url);
		return sourceHost ? { sourceHost } : {};
	}
	return {
		mediaKind: "youtube" as const,
		videoId: media.videoId,
		...(media.channelTitle ? { channelTitle: media.channelTitle } : {}),
		...(media.durationMs !== undefined
			? { durationMs: media.durationMs }
			: {}),
		...(media.partStartMs !== undefined && media.partEndMs !== undefined
			? {
					timeRange: {
						startMs: media.partStartMs,
						endMs: media.partEndMs,
					},
				}
			: {}),
	};
}
