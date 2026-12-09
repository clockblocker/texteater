import { v } from "convex/values";
import { assertIdentifier } from "../server/identifiers";
import { SHELF_SUBMISSION_KEY_PREFIX } from "../shared/shelf-prefix";
import { SCROLL_TARGET_LANGUAGE } from "../shared/supported-target-language";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, type QueryCtx, query } from "./_generated/server";
import {
	requireMutationActorId,
	requireQueryActorId,
	requireSignedInOrAnonymous,
} from "./model/actor";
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
	root: Doc<"sections">,
): Promise<Doc<"sections">["language"]> {
	if (root.language) return root.language;
	const visited = new Set<Id<"sections">>([root._id]);
	let frontier: Doc<"sections">[] = [root];
	for (
		let depth = 0;
		depth < MAX_SECTION_LANGUAGE_DEPTH && frontier.length > 0;
		depth += 1
	) {
		const canDescend =
			depth + 1 < MAX_SECTION_LANGUAGE_DEPTH &&
			visited.size < MAX_SECTION_LANGUAGE_VISITS;
		const remaining = MAX_SECTION_LANGUAGE_VISITS - visited.size;
		const level = await Promise.all(
			frontier.map(async (section) => {
				const [firstScroll, childSections] = await Promise.all([
					ctx.db
						.query("scrolls")
						.withIndex("by_placement", (q) =>
							q.eq("placement.sectionId", section._id),
						)
						.first(),
					canDescend
						? ctx.db
								.query("sections")
								.withIndex("by_placement", (q) =>
									q.eq("placement.sectionId", section._id),
								)
								.take(remaining)
						: Promise.resolve([] as Doc<"sections">[]),
				]);
				return { firstScroll, childSections };
			}),
		);
		for (const { firstScroll } of level) {
			if (firstScroll?.language) return firstScroll.language;
		}
		const nextFrontier: Doc<"sections">[] = [];
		for (const { childSections } of level) {
			for (const child of childSections) {
				if (child.language) return child.language;
				if (
					visited.has(child._id) ||
					visited.size >= MAX_SECTION_LANGUAGE_VISITS
				) {
					continue;
				}
				visited.add(child._id);
				nextFrontier.push(child);
			}
		}
		frontier = nextFrontier;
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
		const [progress, language] = await Promise.all([
			findSectionProgress(ctx, visitorId, item.doc._id),
			sectionLanguage(ctx, item.doc),
		]);
		const status = sectionStatusFromProgress(item.doc, progress);
		const doneScrolls = progress?.doneScrolls ?? 0;
		return {
			kind: "Section" as const,
			sectionId: item.doc._id,
			...(language ? { language } : {}),
			title: item.doc.title,
			status,
			...(doneScrolls > 0 ? { doneScrolls } : {}),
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
	const chain = await sectionsAbove(ctx, scroll.placement, below);
	return chain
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

/** Top-level Sections owned by `owner`, or shared ones when undefined. */
function topLevelSections(ctx: QueryCtx, owner: string | undefined) {
	return ctx.db
		.query("sections")
		.withIndex("by_placement_and_owner", (q) =>
			q.eq("placement.sectionId", undefined).eq("owner", owner),
		)
		.take(MAX_LIBRARY_SECTIONS);
}

/** A Section this Visitor may read: shared, or their own private one. */
async function readableSection(
	ctx: QueryCtx,
	sectionIdValue: string,
	visitorId: string,
): Promise<Doc<"sections"> | null> {
	const sectionId = ctx.db.normalizeId("sections", sectionIdValue);
	const section = sectionId ? await ctx.db.get(sectionId) : null;
	if (
		!section ||
		(section.owner !== undefined && section.owner !== visitorId)
	) {
		return null;
	}
	return section;
}

/**
 * The Library: top-level Sections by title, numbers in order, then loose
 * Scrolls, shared ones and the Visitor's private ones, newest first. Curated
 * Shelf entries are always retained alongside the newest non-Shelf entries.
 * Hidden Definition Texts are never listed.
 */
export async function listLibrary(ctx: QueryCtx, visitorId: string) {
	assertIdentifier(visitorId, "visitorId");
	const [sharedSections, ownSections, shared, own] = await Promise.all([
		topLevelSections(ctx, undefined),
		topLevelSections(ctx, visitorId),
		looseScrolls(ctx, undefined),
		looseScrolls(ctx, visitorId),
	]);
	const topSections = [...sharedSections, ...ownSections];
	// Only fall back to the submissionKey range when the top-level / shared
	// index ranges saturate; below the cap those ranges already include every
	// curated Shelf item without adding an extra read.
	const [curatedSections, curatedScrolls] = await Promise.all([
		sharedSections.length === MAX_LIBRARY_SECTIONS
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
	args: { visitorId: v.optional(v.string()) },
	returns: v.array(codexEntryValidator),
	handler: async (ctx, { visitorId }) => {
		const actorId = await requireQueryActorId(ctx, visitorId);
		return listLibrary(ctx, actorId);
	},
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
		visitorId: v.optional(v.string()),
	},
	returns: v.union(v.null(), v.string()),
	handler: async (ctx, { kind, id, visitorId }) => {
		const actorId = await requireQueryActorId(ctx, visitorId);
		if (kind === "Section") {
			const section = await readableSection(ctx, id, actorId);
			return section ? section.title : null;
		}
		const scroll = await readableScroll(ctx, id, actorId);
		return scroll ? scrollLabel(ctx, scroll) : null;
	},
});

/** Next Codex sibling with `placement.order > 0` after `index`, or null. */
function nextSiblingAfterOrderZero(
	items: readonly CodexItem[],
	index: number,
): CodexItem | null {
	for (let cursor = index + 1; cursor < items.length; cursor += 1) {
		const candidate = items[cursor];
		if (candidate && (candidate.doc.placement?.order ?? 0) > 0) {
			return candidate;
		}
	}
	return null;
}

/** Finds the first leaf Scroll inside `rootSectionId` in Codex order (for Start / Read again CTA). */
async function firstScrollInSection(
	ctx: QueryCtx,
	rootSectionId: Id<"sections">,
	rootItems?: readonly CodexItem[],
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
		const children: readonly CodexItem[] =
			depth === 0 && rootItems !== undefined
				? rootItems
				: await codexItems(ctx, currentSectionId, 16);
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
	args: { sectionId: v.string(), visitorId: v.optional(v.string()) },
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
		const actorId = await requireQueryActorId(ctx, visitorId);
		const section = await readableSection(ctx, sectionIdValue, actorId);
		if (!section) return null;
		const [items, progress] = await Promise.all([
			codexItems(ctx, section._id, MAX_CODEX_ITEMS),
			findSectionProgress(ctx, actorId, section._id),
		]);
		const status = sectionStatusFromProgress(section, progress);
		const itemIndexByScrollId = new Map<Id<"scrolls">, number>();
		for (const [index, item] of items.entries()) {
			if (item.kind === "Scroll")
				itemIndexByScrollId.set(item.doc._id, index);
		}
		const projectPlace = async (scroll: Doc<"scrolls">) => {
			const directIndex = itemIndexByScrollId.get(scroll._id);
			if (directIndex !== undefined) {
				const nextSibling =
					scroll.placement?.order === 0
						? nextSiblingAfterOrderZero(items, directIndex)
						: undefined;
				return {
					scrollId: scroll._id,
					title: await scrollLabel(ctx, scroll, nextSibling),
					sections: [],
				};
			}
			const [title, sections] = await Promise.all([
				scrollLabel(ctx, scroll),
				sectionsDownTo(ctx, scroll, section._id),
			]);
			return { scrollId: scroll._id, title, sections };
		};
		const loadLastRead = async () => {
			if (!progress) return null;
			const directIndex = itemIndexByScrollId.get(progress.lastScrollId);
			const directItem =
				directIndex !== undefined ? items[directIndex] : undefined;
			const last =
				directItem?.kind === "Scroll"
					? directItem.doc
					: await ctx.db.get(progress.lastScrollId);
			return last ? projectPlace(last) : null;
		};
		const loadFirstScroll = async () => {
			if (progress && status !== "Done") return null;
			const first = await firstScrollInSection(ctx, section._id, items);
			return first ? projectPlace(first) : null;
		};
		const [lastRead, firstScroll, entries] = await Promise.all([
			loadLastRead(),
			loadFirstScroll(),
			Promise.all(
				items.map((item, index) => {
					const nextSibling =
						item.kind === "Scroll" &&
						item.doc.placement?.order === 0
							? nextSiblingAfterOrderZero(items, index)
							: undefined;
					return projectItem(ctx, actorId, item, nextSibling);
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
	args: { scrollId: v.string(), visitorId: v.optional(v.string()) },
	returns: v.union(v.null(), scrollPlaceValidator),
	handler: async (ctx, { scrollId: scrollIdValue, visitorId }) => {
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
						const scrollId = ctx.db.normalizeId(
							"scrolls",
							scrollIdValue,
						);
						const doc = scrollId
							? await ctx.db.get(scrollId)
							: null;
						return doc && doc.owner === undefined ? doc : null;
					})();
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
	args: { scrollId: v.string(), visitorId: v.optional(v.string()) },
	returns: v.object({ status: readingStatusValidator, position: v.number() }),
	handler: async (ctx, { scrollId: scrollIdValue, visitorId }) => {
		const actorId = await requireQueryActorId(ctx, visitorId);
		const scrollId = ctx.db.normalizeId("scrolls", scrollIdValue);
		const progress = scrollId
			? await findScrollProgress(ctx, actorId, scrollId)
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
	const scroll = await readableScroll(ctx, scrollIdValue, visitorId);
	if (!scroll || scroll.origin)
		throw visitorError("InvalidInput", "This text does not exist.");
	return scroll;
}

/** The reader opened a Scroll on a Ground: it is in progress now. */
export const open = mutation({
	args: { scrollId: v.string(), visitorId: v.optional(v.string()) },
	returns: v.null(),
	handler: async (ctx, { scrollId, visitorId }) => {
		const actorId = await requireMutationActorId(ctx, visitorId);
		const scroll = await visitorScroll(ctx, scrollId, actorId);
		await recordOpened(ctx, actorId, scroll);
		return null;
	},
});

/** Marks a Scroll done, or back in progress. */
export const setDone = mutation({
	args: {
		scrollId: v.string(),
		visitorId: v.optional(v.string()),
		done: v.boolean(),
	},
	returns: v.null(),
	handler: async (ctx, { scrollId, visitorId, done }) => {
		const actorId = await requireMutationActorId(ctx, visitorId);
		await recordDone(
			ctx,
			actorId,
			await visitorScroll(ctx, scrollId, actorId),
			done,
		);
		return null;
	},
});

/** Where the reader is in a Scroll, by Sentence position. */
export const savePosition = mutation({
	args: {
		scrollId: v.string(),
		visitorId: v.optional(v.string()),
		position: v.number(),
	},
	returns: v.null(),
	handler: async (ctx, { scrollId, visitorId, position }) => {
		const actorId = await requireMutationActorId(ctx, visitorId);
		if (!Number.isSafeInteger(position) || position < 0)
			throw visitorError(
				"InvalidInput",
				"A reading position is a Sentence position.",
			);
		const scroll = await visitorScroll(ctx, scrollId, actorId);
		await recordPosition(ctx, actorId, scroll, position);
		return null;
	},
});
