import { scrollTitle, untitledScrollLabel } from "../../shared/scroll-title";
import {
	SCROLL_TARGET_LANGUAGE,
	type ScrollLanguage,
} from "../../shared/supported-target-language";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

/**
 * Sections, their Codex order, and a Visitor's status in them (#1192). A
 * Codex lists the Sections and Scrolls placed in a Section by
 * `placement.order`, which is unique within that Section. Status lives on
 * Scrolls; a Section counts the Scrolls under it (`scrollCount`) and each
 * Visitor's done ones (`sectionProgress.doneScrolls`), so neither the Library
 * nor a Codex walks a book to say whether a Section is done.
 */

/** Deeper than any book nests; a longer chain is a broken placement. */
const MAX_SECTION_DEPTH = 32;
/** Codex steps `nextScrollAfter` may take past empty Sections. */
const MAX_NEXT_STEPS = 1_000;

type CodexPlacement = NonNullable<Doc<"sections">["placement"]>;

export type ReadingStatus = "NotStarted" | "InProgress" | "Done";

/** One Section or Scroll in a Codex, before it is projected. */
export type CodexItem =
	| { readonly kind: "Section"; readonly doc: Doc<"sections"> }
	| { readonly kind: "Scroll"; readonly doc: Doc<"scrolls"> };

const titleCollator = new Intl.Collator(undefined, {
	numeric: true,
	sensitivity: "base",
});
const defaultCollator = new Intl.Collator();

/** Whether a Visitor may read `scroll`: shared, or their own private one. */
export function isScrollVisibleToVisitor(
	scroll: Doc<"scrolls"> | null,
	visitorId: string,
): scroll is Doc<"scrolls"> {
	return (
		scroll !== null &&
		(scroll.owner === undefined || scroll.owner === visitorId)
	);
}

/** Titles in reading order: "Kapitel 2" before "Kapitel 10". */
export function compareTitles(left: string, right: string): number {
	return (
		titleCollator.compare(left, right) ||
		defaultCollator.compare(left, right)
	);
}

/** The Sections above a placement, nearest first, stopping before `stopBefore`. */
export async function sectionsAbove(
	ctx: QueryCtx,
	placement: CodexPlacement | undefined,
	stopBefore?: Id<"sections"> | null,
): Promise<Doc<"sections">[]> {
	const chain: Doc<"sections">[] = [];
	let sectionId = placement?.sectionId;
	while (sectionId && sectionId !== stopBefore) {
		if (chain.length >= MAX_SECTION_DEPTH)
			throw new Error("Sections nest deeper than a Codex allows.");
		const section = await ctx.db.get(sectionId);
		if (!section) break;
		chain.push(section);
		sectionId = section.placement?.sectionId;
	}
	return chain;
}

/**
 * Writes a Section at the top of the Library or into a Section's Codex.
 * Write a Section before what goes in it.
 */
export async function insertSection(
	ctx: MutationCtx,
	section: {
		readonly title: string;
		readonly language?: ScrollLanguage;
		readonly placement?: CodexPlacement;
		readonly submissionKey?: string;
		readonly owner?: string;
		readonly originalId?: Id<"_storage">;
		readonly media?: Doc<"sections">["media"];
	},
): Promise<Id<"sections">> {
	if (section.placement && !(await ctx.db.get(section.placement.sectionId)))
		throw new Error("A Section can only be placed in a stored Section.");
	return ctx.db.insert("sections", {
		...section,
		language: section.language ?? SCROLL_TARGET_LANGUAGE,
		scrollCount: 0,
	});
}

/** Places a loose Visitor Scroll in a Codex; every Section above counts it. */
export async function placeScroll(
	ctx: MutationCtx,
	scrollId: Id<"scrolls">,
	placement: CodexPlacement,
): Promise<void> {
	const scroll = await ctx.db.get(scrollId);
	if (!scroll || scroll.origin || scroll.placement)
		throw new Error(
			"Only a loose Visitor Scroll can be placed in a Codex.",
		);
	const chain = await sectionsAbove(ctx, placement);
	if (chain[0]?._id !== placement.sectionId)
		throw new Error("A Scroll can only be placed in a stored Section.");
	await ctx.db.patch(scrollId, { placement });
	for (const section of chain)
		await ctx.db.patch(section._id, {
			scrollCount: section.scrollCount + 1,
		});
}

/** A Section's Codex in order, up to `limit` Sections and `limit` Scrolls. */
export async function codexItems(
	ctx: QueryCtx,
	sectionId: Id<"sections">,
	limit: number,
): Promise<CodexItem[]> {
	const [sections, scrolls] = await Promise.all([
		ctx.db
			.query("sections")
			.withIndex("by_placement", (q) =>
				q.eq("placement.sectionId", sectionId),
			)
			.take(limit),
		ctx.db
			.query("scrolls")
			.withIndex("by_placement", (q) =>
				q.eq("placement.sectionId", sectionId),
			)
			.take(limit),
	]);
	return [
		...sections.map((doc) => ({ kind: "Section" as const, doc })),
		...scrolls.map((doc) => ({ kind: "Scroll" as const, doc })),
	].sort(compareCodexItems);
}

function compareCodexItems(left: CodexItem, right: CodexItem): number {
	return (
		(left.doc.placement?.order ?? 0) - (right.doc.placement?.order ?? 0) ||
		compareTitles(left.doc.title ?? "", right.doc.title ?? "")
	);
}

/** The first Codex item in a Section after `order`, or its first with none. */
async function itemAfter(
	ctx: QueryCtx,
	sectionId: Id<"sections">,
	order: number | null,
): Promise<CodexItem | null> {
	const [section, scroll] = await Promise.all([
		ctx.db
			.query("sections")
			.withIndex("by_placement", (q) => {
				const inSection = q.eq("placement.sectionId", sectionId);
				return order === null
					? inSection
					: inSection.gt("placement.order", order);
			})
			.first(),
		ctx.db
			.query("scrolls")
			.withIndex("by_placement", (q) => {
				const inSection = q.eq("placement.sectionId", sectionId);
				return order === null
					? inSection
					: inSection.gt("placement.order", order);
			})
			.first(),
	]);
	const items: CodexItem[] = [
		...(section ? [{ kind: "Section" as const, doc: section }] : []),
		...(scroll ? [{ kind: "Scroll" as const, doc: scroll }] : []),
	];
	return items.sort(compareCodexItems)[0] ?? null;
}

/**
 * What a Scroll is called wherever it is named: its title; for an untitled
 * one in a Codex, "Front matter" when it opens a Section whose next entry
 * has a title, else its number; a loose one goes by its first line.
 */
export async function scrollLabel(
	ctx: QueryCtx,
	scroll: Doc<"scrolls">,
	nextSibling?: CodexItem | null,
): Promise<string> {
	if (scroll.title || !scroll.placement) return scrollTitle(scroll);
	const { sectionId, order } = scroll.placement;
	const after =
		order === 0
			? nextSibling !== undefined
				? nextSibling
				: await itemAfter(ctx, sectionId, order)
			: null;
	const frontMatter =
		after !== null &&
		(after.kind === "Section" || Boolean(after.doc.title));
	return untitledScrollLabel(order, frontMatter);
}

/**
 * The Scroll after one in Codex order, depth-first across Section
 * boundaries, as the Librarian's `getNextPage` walks its tree. It stays in
 * the Scroll's top-level Section: the Library itself has no reading order,
 * so a loose Scroll, or the last Scroll of a book, has no next.
 */
export async function nextScrollAfter(
	ctx: QueryCtx,
	scroll: Doc<"scrolls">,
): Promise<Doc<"scrolls"> | null> {
	let cursor: { sectionId: Id<"sections">; order: number | null } | null =
		scroll.placement ?? null;
	for (let step = 0; cursor; step += 1) {
		if (step >= MAX_NEXT_STEPS)
			throw new Error("A Codex walk found no next Scroll in time.");
		const item = await itemAfter(ctx, cursor.sectionId, cursor.order);
		if (item?.kind === "Scroll") return item.doc;
		if (item) {
			/* into the Section; an empty one hands back to its own Codex */
			cursor = { sectionId: item.doc._id, order: null };
			continue;
		}
		const section = await ctx.db.get(cursor.sectionId);
		cursor = section?.placement ?? null;
	}
	return null;
}

export async function findScrollProgress(
	ctx: QueryCtx,
	visitorId: string,
	scrollId: Id<"scrolls">,
) {
	return ctx.db
		.query("scrollProgress")
		.withIndex("by_visitor_id_and_scroll_id", (q) =>
			q.eq("visitorId", visitorId).eq("scrollId", scrollId),
		)
		.unique();
}

export async function findSectionProgress(
	ctx: QueryCtx,
	visitorId: string,
	sectionId: Id<"sections">,
) {
	return ctx.db
		.query("sectionProgress")
		.withIndex("by_visitor_id_and_section_id", (q) =>
			q.eq("visitorId", visitorId).eq("sectionId", sectionId),
		)
		.unique();
}

export async function scrollStatus(
	ctx: QueryCtx,
	visitorId: string,
	scrollId: Id<"scrolls">,
): Promise<ReadingStatus> {
	const progress = await findScrollProgress(ctx, visitorId, scrollId);
	return progress?.status ?? "NotStarted";
}

/** Done when every Scroll under it is; in progress once one was opened. */
export function sectionStatusFromProgress(
	section: Pick<Doc<"sections">, "scrollCount">,
	progress: Pick<Doc<"sectionProgress">, "doneScrolls"> | null,
): ReadingStatus {
	if (!progress) return "NotStarted";
	return section.scrollCount > 0 &&
		progress.doneScrolls >= section.scrollCount
		? "Done"
		: "InProgress";
}

/** Done when every Scroll under it is; in progress once one was opened. */
export async function sectionStatus(
	ctx: QueryCtx,
	visitorId: string,
	section: Doc<"sections">,
): Promise<ReadingStatus> {
	return sectionStatusFromProgress(
		section,
		await findSectionProgress(ctx, visitorId, section._id),
	);
}

type OpenedProgress = {
	readonly scrollProgress: {
		readonly _id: Id<"scrollProgress">;
		readonly status: "InProgress" | "Done";
		readonly position: number;
	};
	readonly ancestorProgress: readonly {
		readonly _id: Id<"sectionProgress">;
		readonly doneScrolls: number;
	}[];
};

async function ensureOpened(
	ctx: MutationCtx,
	visitorId: string,
	scroll: Doc<"scrolls">,
	existingScroll: Doc<"scrollProgress"> | null,
	initialPosition: number,
): Promise<OpenedProgress> {
	const ancestors = await sectionsAbove(ctx, scroll.placement);
	const [scrollProgress, existingAncestors] = await Promise.all([
		existingScroll
			? Promise.resolve(existingScroll)
			: ctx.db
					.insert("scrollProgress", {
						visitorId,
						scrollId: scroll._id,
						status: "InProgress",
						position: initialPosition,
					})
					.then((_id) => ({
						_id,
						status: "InProgress" as const,
						position: initialPosition,
					})),
		Promise.all(
			ancestors.map((section) =>
				findSectionProgress(ctx, visitorId, section._id),
			),
		),
	]);
	const ancestorProgress = await Promise.all(
		ancestors.map(async (section, index) => {
			const progress = existingAncestors[index];
			if (!progress) {
				const _id = await ctx.db.insert("sectionProgress", {
					visitorId,
					sectionId: section._id,
					lastScrollId: scroll._id,
					doneScrolls: 0,
				});
				return { _id, doneScrolls: 0 };
			}
			if (progress.lastScrollId !== scroll._id)
				await ctx.db.patch(progress._id, { lastScrollId: scroll._id });
			return { _id: progress._id, doneScrolls: progress.doneScrolls };
		}),
	);
	return { scrollProgress, ancestorProgress };
}

/**
 * A Visitor opened a Scroll: it is in progress unless already done, and
 * each Section above it remembers it as the last Scroll read there.
 */
export async function recordOpened(
	ctx: MutationCtx,
	visitorId: string,
	scroll: Doc<"scrolls">,
): Promise<OpenedProgress> {
	const existingScroll = await findScrollProgress(ctx, visitorId, scroll._id);
	return ensureOpened(ctx, visitorId, scroll, existingScroll, 0);
}

/** Marks a Scroll done or back in progress; the Sections above count it. */
export async function recordDone(
	ctx: MutationCtx,
	visitorId: string,
	scroll: Doc<"scrolls">,
	done: boolean,
): Promise<void> {
	const { scrollProgress, ancestorProgress } = await recordOpened(
		ctx,
		visitorId,
		scroll,
	);
	if ((scrollProgress.status === "Done") === done) return;
	await Promise.all([
		ctx.db.patch(scrollProgress._id, {
			status: done ? "Done" : "InProgress",
		}),
		...ancestorProgress.map((sectionProgress) =>
			ctx.db.patch(sectionProgress._id, {
				doneScrolls: Math.max(
					0,
					sectionProgress.doneScrolls + (done ? 1 : -1),
				),
			}),
		),
	]);
}

/** Where the reader was in a Scroll, by Sentence position. */
export async function recordPosition(
	ctx: MutationCtx,
	visitorId: string,
	scroll: Doc<"scrolls">,
	position: number,
): Promise<void> {
	const existing = await findScrollProgress(ctx, visitorId, scroll._id);
	if (existing) {
		if (existing.position !== position)
			await ctx.db.patch(existing._id, { position });
		return;
	}
	await ensureOpened(ctx, visitorId, scroll, null, position);
}
