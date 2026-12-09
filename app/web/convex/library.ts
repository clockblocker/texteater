import { v } from "convex/values";
import { assertIdentifier } from "../server/identifiers";
import { SHELF_SUBMISSION_KEY_PREFIX } from "../shared/shelf-prefix";
import { SCROLL_TARGET_LANGUAGE } from "../shared/supported-target-language";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, type QueryCtx, query } from "./_generated/server";
import {
	type CodexItem,
	codexItems,
	compareTitles,
	findScrollProgress,
	findSectionProgress,
	nextScrollAfter,
	recordDone,
	recordOpened,
	recordPosition,
	scrollLabel,
	scrollStatus,
	sectionStatus,
	sectionStatusFromProgress,
	sectionsAbove,
} from "./model/codex";
import { languageValidator, visitorError } from "./model/coreValidators";
import {
	type CodexEntryDto,
	chapterExcerpt,
	codexEntryValidator,
	fixtureFlag,
	readingStatusValidator,
	scrollMediaProjection,
	scrollPlaceValidator,
	sectionMediaProjection,
	shelfFlag,
} from "./model/libraryProjection";
import { sectionMediaValidator } from "./model/tables/scrolls";
import { readableScroll } from "./scrollViews";

/**
 * The Library and the Codex of each Section, with a Visitor's status on every
 * Section and Scroll, the next Scroll at a Scroll's end, and where the reader
 * was (#1192). Learner-facing copy calls a Scroll a text.
 */

const MAX_LIBRARY_SECTIONS = 100;
const MAX_LIBRARY_SCROLLS = 100;
/** Per table: a Codex lists up to this many Sections and as many Scrolls. */
const MAX_CODEX_ITEMS = 500;
/** How much of an untitled Scroll the Library shows. */
const PREVIEW_LENGTH = 280;
/** Bounds legacy Section language lookup across nested child Sections. */
const MAX_SECTION_LANGUAGE_DEPTH = 32;
const MAX_SECTION_LANGUAGE_VISITS = 32;

/** Exclusive upper bound for `by_submission_key` range queries matching `SHELF_SUBMISSION_KEY_PREFIX`. */
const SHELF_SUBMISSION_KEY_UPPER_BOUND = `${SHELF_SUBMISSION_KEY_PREFIX.slice(0, -1)}${String.fromCharCode(
	SHELF_SUBMISSION_KEY_PREFIX.charCodeAt(
		SHELF_SUBMISSION_KEY_PREFIX.length - 1,
	) + 1,
)}`;

async function sectionLanguage(
	ctx: QueryCtx,
	section: Doc<"sections">,
	depth = 0,
	visited: Set<Id<"sections">> = new Set(),
): Promise<Doc<"sections">["language"]> {
	if (section.language) return section.language;
	if (
		depth >= MAX_SECTION_LANGUAGE_DEPTH ||
		visited.size >= MAX_SECTION_LANGUAGE_VISITS ||
		visited.has(section._id)
	) {
		return undefined;
	}
	visited.add(section._id);
	const firstScroll = await ctx.db
		.query("scrolls")
		.withIndex("by_placement", (q) =>
			q.eq("placement.sectionId", section._id),
		)
		.first();
	if (firstScroll?.language) return firstScroll.language;
	const remaining = MAX_SECTION_LANGUAGE_VISITS - visited.size;
	if (remaining <= 0) return undefined;
	const childSections = await ctx.db
		.query("sections")
		.withIndex("by_placement", (q) =>
			q.eq("placement.sectionId", section._id),
		)
		.take(remaining);
	for (const child of childSections) {
		const found = await sectionLanguage(ctx, child, depth + 1, visited);
		if (found) return found;
		if (visited.size >= MAX_SECTION_LANGUAGE_VISITS) break;
	}
	return undefined;
}

async function projectItem(
	ctx: QueryCtx,
	visitorId: string,
	item: CodexItem,
	nextSibling?: CodexItem | null,
): Promise<CodexEntryDto> {
	if (item.kind === "Section") {
		const [status, language] = await Promise.all([
			sectionStatus(ctx, visitorId, item.doc),
			sectionLanguage(ctx, item.doc),
		]);
		return {
			kind: "Section" as const,
			sectionId: item.doc._id,
			...(language ? { language } : {}),
			title: item.doc.title,
			status,
			...fixtureFlag(item.doc.submissionKey),
			...shelfFlag(item.doc.submissionKey),
			...sectionMediaProjection(item.doc),
		};
	}
	const scroll = item.doc;
	const [title, status] = await Promise.all([
		scrollLabel(ctx, scroll, nextSibling),
		scrollStatus(ctx, visitorId, scroll._id),
	]);
	const excerpt = chapterExcerpt(scroll);
	return {
		kind: "Scroll" as const,
		scrollId: scroll._id,
		language: scroll.language ?? SCROLL_TARGET_LANGUAGE,
		title,
		preview:
			scroll.title || scroll.placement
				? title
				: scroll.sourceText.slice(0, PREVIEW_LENGTH),
		...(excerpt ? { excerpt } : {}),
		...scrollMediaProjection(scroll),
		createdAt: scroll._creationTime,
		status,
		...fixtureFlag(scroll.submissionKey),
		...shelfFlag(scroll.submissionKey),
	};
}

/** The Sections a Scroll sits in, from `below` (exclusive) down to its own. */
async function sectionsDownTo(
	ctx: QueryCtx,
	scroll: Doc<"scrolls">,
	below: Id<"sections"> | null,
) {
	const chain = await sectionsAbove(ctx, scroll.placement);
	const end = below
		? chain.findIndex((section) => section._id === below)
		: chain.length;
	return chain
		.slice(0, end === -1 ? chain.length : end)
		.reverse()
		.map((section) => ({ sectionId: section._id, title: section.title }));
}

/**
 * Loose Visitor Scrolls owned by `owner`, or shared ones when it is
 * undefined, newest first: one index range, so Definition Texts, Scrolls
 * in a Codex and other Visitors' private Scrolls are neither scanned nor
 * in the read set.
 */
function looseScrolls(ctx: QueryCtx, owner: string | undefined) {
	return ctx.db
		.query("scrolls")
		.withIndex("by_origin_kind_and_placement_and_owner", (q) =>
			q
				.eq("origin.kind", undefined)
				.eq("placement.sectionId", undefined)
				.eq("owner", owner),
		)
		.order("desc")
		.take(MAX_LIBRARY_SCROLLS);
}

/**
 * Top-level curated Shelf Sections queried by `submissionKey` prefix so
 * ordinary Sections past `MAX_LIBRARY_SECTIONS` can never evict the Shelf.
 */
async function shelfSections(ctx: QueryCtx) {
	const docs = await ctx.db
		.query("sections")
		.withIndex("by_submission_key", (q) =>
			q
				.gte("submissionKey", SHELF_SUBMISSION_KEY_PREFIX)
				.lt("submissionKey", SHELF_SUBMISSION_KEY_UPPER_BOUND),
		)
		.take(MAX_LIBRARY_SECTIONS);
	return docs.filter((doc) => doc.placement === undefined);
}

/**
 * Loose curated Shelf Scrolls queried by `submissionKey` prefix so user
 * pastes and fixtures past `MAX_LIBRARY_SCROLLS` can never evict the Shelf.
 */
async function looseShelfScrolls(ctx: QueryCtx) {
	const docs = await ctx.db
		.query("scrolls")
		.withIndex("by_submission_key", (q) =>
			q
				.gte("submissionKey", SHELF_SUBMISSION_KEY_PREFIX)
				.lt("submissionKey", SHELF_SUBMISSION_KEY_UPPER_BOUND),
		)
		.take(MAX_CODEX_ITEMS);
	return docs.filter(
		(doc) =>
			doc.origin === undefined &&
			doc.placement === undefined &&
			doc.owner === undefined,
	);
}

/**
 * The Library: top-level Sections by title, numbers in order, then loose
 * Scrolls, shared ones and the Visitor's private ones, newest first. Curated
 * Shelf entries are always retained alongside the newest non-Shelf entries.
 * Hidden Definition Texts are never listed.
 */
export async function listLibrary(ctx: QueryCtx, visitorId: string) {
	assertIdentifier(visitorId, "visitorId");
	const [topSections, shared, own] = await Promise.all([
		ctx.db
			.query("sections")
			.withIndex("by_placement", (q) =>
				q.eq("placement.sectionId", undefined),
			)
			.take(MAX_LIBRARY_SECTIONS),
		looseScrolls(ctx, undefined),
		looseScrolls(ctx, visitorId),
	]);
	// Only fall back to the submissionKey range when the top-level / shared
	// index ranges saturate; below the cap those ranges already include every
	// curated Shelf item without adding an extra read.
	const [curatedSections, curatedScrolls] = await Promise.all([
		topSections.length === MAX_LIBRARY_SECTIONS
			? shelfSections(ctx)
			: Promise.resolve([]),
		shared.length === MAX_LIBRARY_SCROLLS
			? looseShelfScrolls(ctx)
			: Promise.resolve(
					shared.filter((doc) =>
						doc.submissionKey?.startsWith(
							SHELF_SUBMISSION_KEY_PREFIX,
						),
					),
				),
	]);

	const sectionsById = new Map<Id<"sections">, Doc<"sections">>();
	for (const doc of curatedSections) sectionsById.set(doc._id, doc);
	for (const doc of topSections) {
		if (!sectionsById.has(doc._id)) sectionsById.set(doc._id, doc);
	}
	const sections = [...sectionsById.values()];

	const curatedScrollIds = new Set(curatedScrolls.map((doc) => doc._id));
	const nonShelfScrollsById = new Map<Id<"scrolls">, Doc<"scrolls">>();
	for (const doc of [...shared, ...own]) {
		if (curatedScrollIds.has(doc._id)) continue;
		if (!nonShelfScrollsById.has(doc._id)) {
			nonShelfScrollsById.set(doc._id, doc);
		}
	}
	const nonShelfScrolls = [...nonShelfScrollsById.values()]
		.sort((left, right) => right._creationTime - left._creationTime)
		.slice(0, MAX_LIBRARY_SCROLLS);
	const scrolls = [...curatedScrolls, ...nonShelfScrolls].sort(
		(left, right) => right._creationTime - left._creationTime,
	);

	const items: CodexItem[] = [
		...sections
			.sort((left, right) => compareTitles(left.title, right.title))
			.map((doc) => ({ kind: "Section" as const, doc })),
		...scrolls.map((doc) => ({ kind: "Scroll" as const, doc })),
	];
	return Promise.all(items.map((item) => projectItem(ctx, visitorId, item)));
}

export const list = query({
	args: { visitorId: v.string() },
	returns: v.array(codexEntryValidator),
	handler: (ctx, { visitorId }) => listLibrary(ctx, visitorId),
});

/**
 * What a Section or Scroll is called in a heading or breadcrumb trail: reads
 * only that single document (plus one `itemAfter` lookup for an untitled
 * order-0 Scroll in a Codex).
 */
export const title = query({
	args: {
		kind: v.union(v.literal("Section"), v.literal("Scroll")),
		id: v.string(),
		visitorId: v.string(),
	},
	returns: v.union(v.null(), v.string()),
	handler: async (ctx, { kind, id, visitorId }) => {
		assertIdentifier(visitorId, "visitorId");
		if (kind === "Section") {
			const sectionId = ctx.db.normalizeId("sections", id);
			const section = sectionId ? await ctx.db.get(sectionId) : null;
			return section ? section.title : null;
		}
		const scroll = await readableScroll(ctx, id, visitorId);
		return scroll ? scrollLabel(ctx, scroll) : null;
	},
});

/** Finds the first leaf Scroll inside `rootSectionId` in Codex order (for Start / Read again CTA). */
async function firstScrollInSection(
	ctx: QueryCtx,
	rootSectionId: Id<"sections">,
): Promise<Doc<"scrolls"> | null> {
	let currentSectionId: Id<"sections"> | null = rootSectionId;
	const visited = new Set<Id<"sections">>();
	for (
		let depth = 0;
		depth < MAX_SECTION_LANGUAGE_DEPTH && currentSectionId;
		depth += 1
	) {
		if (visited.has(currentSectionId)) break;
		visited.add(currentSectionId);
		const children = await codexItems(ctx, currentSectionId, 16);
		let nextSection: Id<"sections"> | null = null;
		for (const child of children) {
			if (child.kind === "Scroll") return child.doc;
			if (nextSection === null) nextSection = child.doc._id;
		}
		currentSectionId = nextSection;
	}
	return null;
}

/**
 * A Section's Codex: its Sections and Scrolls in order, each with the
 * Visitor's status, and the last Scroll the Visitor read under it.
 */
export const codex = query({
	args: { sectionId: v.string(), visitorId: v.string() },
	returns: v.union(
		v.null(),
		v.object({
			sectionId: v.id("sections"),
			title: v.string(),
			language: v.optional(languageValidator),
			status: readingStatusValidator,
			scrollCount: v.number(),
			doneScrolls: v.number(),
			media: v.optional(sectionMediaValidator),
			lastRead: v.union(v.null(), scrollPlaceValidator),
			firstScroll: v.union(v.null(), scrollPlaceValidator),
			entries: v.array(codexEntryValidator),
		}),
	),
	handler: async (ctx, { sectionId: sectionIdValue, visitorId }) => {
		assertIdentifier(visitorId, "visitorId");
		const sectionId = ctx.db.normalizeId("sections", sectionIdValue);
		const section = sectionId ? await ctx.db.get(sectionId) : null;
		if (!section) return null;
		const [items, progress] = await Promise.all([
			codexItems(ctx, section._id, MAX_CODEX_ITEMS),
			findSectionProgress(ctx, visitorId, section._id),
		]);
		const status = sectionStatusFromProgress(section, progress);
		const loadLastRead = async () => {
			const last = progress
				? await ctx.db.get(progress.lastScrollId)
				: null;
			if (!last) return null;
			const [lastTitle, sections] = await Promise.all([
				scrollLabel(ctx, last),
				sectionsDownTo(ctx, last, section._id),
			]);
			return { scrollId: last._id, title: lastTitle, sections };
		};
		const loadFirstScroll = async () => {
			if (progress && status !== "Done") return null;
			const first = await firstScrollInSection(ctx, section._id);
			if (!first) return null;
			const [firstTitle, sections] = await Promise.all([
				scrollLabel(ctx, first),
				sectionsDownTo(ctx, first, section._id),
			]);
			return { scrollId: first._id, title: firstTitle, sections };
		};
		const [lastRead, firstScroll, entries] = await Promise.all([
			loadLastRead(),
			loadFirstScroll(),
			Promise.all(
				items.map((item, index) => {
					const nextSibling =
						item.kind === "Scroll" &&
						item.doc.placement?.order === 0
							? (items
									.slice(index + 1)
									.find(
										(candidate) =>
											(candidate.doc.placement?.order ??
												0) > 0,
									) ?? null)
							: undefined;
					return projectItem(ctx, visitorId, item, nextSibling);
				}),
			),
		]);
		const language =
			section.language ??
			entries.find((entry) => entry.language)?.language;
		return {
			sectionId: section._id,
			title: section.title,
			...(language ? { language } : {}),
			status,
			scrollCount: section.scrollCount,
			doneScrolls: progress?.doneScrolls ?? 0,
			...(section.media ? { media: section.media } : {}),
			lastRead,
			firstScroll,
			entries,
		};
	},
});

/**
 * The Scroll that follows one in Codex order, across Section boundaries,
 * with the Sections it sits in from the top-level Section down.
 */
export const next = query({
	args: { scrollId: v.string() },
	returns: v.union(v.null(), scrollPlaceValidator),
	handler: async (ctx, { scrollId: scrollIdValue }) => {
		const scrollId = ctx.db.normalizeId("scrolls", scrollIdValue);
		const scroll = scrollId ? await ctx.db.get(scrollId) : null;
		if (!scroll) return null;
		const following = await nextScrollAfter(ctx, scroll);
		if (!following) return null;
		const [followingTitle, sections] = await Promise.all([
			scrollLabel(ctx, following),
			sectionsDownTo(ctx, following, null),
		]);
		return {
			scrollId: following._id,
			title: followingTitle,
			sections,
		};
	},
});

/** A Visitor's status in one Scroll and the Sentence position to resume at. */
export const progress = query({
	args: { scrollId: v.string(), visitorId: v.string() },
	returns: v.object({ status: readingStatusValidator, position: v.number() }),
	handler: async (ctx, { scrollId: scrollIdValue, visitorId }) => {
		assertIdentifier(visitorId, "visitorId");
		const scrollId = ctx.db.normalizeId("scrolls", scrollIdValue);
		const progress = scrollId
			? await findScrollProgress(ctx, visitorId, scrollId)
			: null;
		return progress
			? { status: progress.status, position: progress.position }
			: { status: "NotStarted" as const, position: 0 };
	},
});

/** A Visitor Scroll this Visitor may read: shared, or their own private one. */
async function visitorScroll(
	ctx: QueryCtx,
	scrollIdValue: string,
	visitorId: string,
) {
	const scrollId = ctx.db.normalizeId("scrolls", scrollIdValue);
	const scroll = scrollId ? await ctx.db.get(scrollId) : null;
	if (
		!scroll ||
		scroll.origin ||
		(scroll.owner !== undefined && scroll.owner !== visitorId)
	)
		throw visitorError("InvalidInput", "This text does not exist.");
	return scroll;
}

/** The reader opened a Scroll on a Ground: it is in progress now. */
export const open = mutation({
	args: { scrollId: v.string(), visitorId: v.string() },
	returns: v.null(),
	handler: async (ctx, { scrollId, visitorId }) => {
		assertIdentifier(visitorId, "visitorId");
		const scroll = await visitorScroll(ctx, scrollId, visitorId);
		await recordOpened(ctx, visitorId, scroll);
		return null;
	},
});

/** Marks a Scroll done, or back in progress. */
export const setDone = mutation({
	args: {
		scrollId: v.string(),
		visitorId: v.string(),
		done: v.boolean(),
	},
	returns: v.null(),
	handler: async (ctx, { scrollId, visitorId, done }) => {
		assertIdentifier(visitorId, "visitorId");
		await recordDone(
			ctx,
			visitorId,
			await visitorScroll(ctx, scrollId, visitorId),
			done,
		);
		return null;
	},
});

/** Where the reader is in a Scroll, by Sentence position. */
export const savePosition = mutation({
	args: {
		scrollId: v.string(),
		visitorId: v.string(),
		position: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, { scrollId, visitorId, position }) => {
		assertIdentifier(visitorId, "visitorId");
		if (!Number.isSafeInteger(position) || position < 0)
			throw visitorError(
				"InvalidInput",
				"A reading position is a Sentence position.",
			);
		const scroll = await visitorScroll(ctx, scrollId, visitorId);
		await recordPosition(ctx, visitorId, scroll, position);
		return null;
	},
});
