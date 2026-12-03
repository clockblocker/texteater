import { v } from "convex/values";
import { assertNonEmpty } from "../server/identifiers";
import { type PlannedScroll, planTextFile } from "../server/textFileIntake";
import type { Id } from "./_generated/dataModel";
import {
	internalMutation,
	type MutationCtx,
	mutation,
} from "./_generated/server";
import { insertSection, placeScroll } from "./model/codex";
import { writeFolios } from "./model/folios";
import {
	SHELF_SUBMISSION_KEY_PREFIX,
	STARTER_SHELF_ITEMS,
	type StarterShelfItem,
} from "./starterShelfData";

/**
 * Idempotent, intake-faithful seeding of the curated German and Dutch starter
 * Shelf (#1378).
 *
 * Every Shelf work goes through the exact same `planTextFile` intake pipeline
 * and database write model (`sections`, `scrolls`, unprocessed `sentences`,
 * `folios`) as a `.txt` book submission: zero paid model calls at seed time,
 * and every Folio starts plain with on-demand processing.
 */

const encoder = new TextEncoder();

const starterShelfResultValidator = v.object({
	seeded: v.number(),
	total: v.number(),
});

function shelfDisplayTitle(item: StarterShelfItem): string {
	return `${item.title} — ${item.author}`;
}

async function isStarterItemStored(
	ctx: MutationCtx,
	submissionKey: string,
): Promise<boolean> {
	const [section, scroll] = await Promise.all([
		ctx.db
			.query("sections")
			.withIndex("by_submission_key", (q) =>
				q.eq("submissionKey", submissionKey),
			)
			.first(),
		ctx.db
			.query("scrolls")
			.withIndex("by_submission_key", (q) =>
				q.eq("submissionKey", submissionKey),
			)
			.first(),
	]);
	return section !== null || scroll !== null;
}

async function writeScrollBody(
	ctx: MutationCtx,
	scrollId: Id<"scrolls">,
	scrollSubmissionKey: string,
	sentences: PlannedScroll["sentences"],
): Promise<void> {
	for (const sentence of sentences) {
		assertNonEmpty(sentence.stitchedText, "stitchedText");
		await ctx.db.insert("sentences", {
			segmentedSentenceId: `${scrollSubmissionKey}#${sentence.position}`,
			scrollId,
			position: sentence.position,
			paragraph: sentence.paragraph,
			stitchedText: sentence.stitchedText,
		});
	}
	await writeFolios(ctx, scrollId, sentences);
}

async function seedStarterItem(
	ctx: MutationCtx,
	item: StarterShelfItem,
): Promise<void> {
	if (!item.submissionKey.startsWith(SHELF_SUBMISSION_KEY_PREFIX)) {
		throw new Error(
			`Starter Shelf key "${item.submissionKey}" must start with "${SHELF_SUBMISSION_KEY_PREFIX}".`,
		);
	}
	const displayTitle = shelfDisplayTitle(item);
	const planned = planTextFile({
		name: `${displayTitle}.txt`,
		bytes: encoder.encode(item.sourceText),
		mimeType: "text/plain",
	});
	if (planned.kind === "Rejected") {
		throw new Error(
			`Starter Shelf item "${item.submissionKey}" was rejected by intake: ${planned.message}`,
		);
	}
	const { plan } = planned;
	const [onlyScroll] = plan.scrolls;
	if (plan.sections.length === 1 && plan.scrolls.length === 1 && onlyScroll) {
		const scrollId = await ctx.db.insert("scrolls", {
			language: item.language,
			submissionKey: item.submissionKey,
			title: displayTitle,
			sourceText: onlyScroll.sourceText,
			extractedText: onlyScroll.extractedText,
			...(onlyScroll.sceneBreaks.length > 0
				? { sceneBreaks: [...onlyScroll.sceneBreaks] }
				: {}),
		});
		await writeScrollBody(
			ctx,
			scrollId,
			item.submissionKey,
			onlyScroll.sentences,
		);
		return;
	}

	const sectionIds: Id<"sections">[] = [];
	for (const [index, section] of plan.sections.entries()) {
		assertNonEmpty(section.title, "section.title");
		if ((index === 0) !== (section.parent === null)) {
			throw new Error("Only the first Section is the top one.");
		}
		const parentId =
			section.parent === null ? undefined : sectionIds[section.parent];
		if (section.parent !== null && parentId === undefined) {
			throw new Error("A Section's parent is written before it.");
		}
		sectionIds.push(
			await insertSection(
				ctx,
				parentId === undefined
					? {
							title: section.title,
							language: item.language,
							submissionKey: item.submissionKey,
						}
					: {
							title: section.title,
							language: item.language,
							placement: {
								sectionId: parentId,
								order: section.order,
							},
						},
			),
		);
	}

	for (const [scrollIndex, scroll] of plan.scrolls.entries()) {
		const sectionId = sectionIds[scroll.section];
		if (sectionId === undefined) {
			throw new Error("A Scroll's Section is written first.");
		}
		const scrollSubmissionKey = `${item.submissionKey}#${scrollIndex}`;
		const scrollId = await ctx.db.insert("scrolls", {
			language: item.language,
			submissionKey: scrollSubmissionKey,
			sourceText: scroll.sourceText,
			extractedText: scroll.extractedText,
			...(scroll.title ? { title: scroll.title } : {}),
			...(scroll.sceneBreaks.length > 0
				? { sceneBreaks: [...scroll.sceneBreaks] }
				: {}),
		});
		await placeScroll(ctx, scrollId, {
			sectionId,
			order: scroll.order,
		});
		await writeScrollBody(
			ctx,
			scrollId,
			scrollSubmissionKey,
			scroll.sentences,
		);
	}
}

async function seedMissingStarterShelf(
	ctx: MutationCtx,
): Promise<{ readonly seeded: number; readonly total: number }> {
	let seeded = 0;
	for (const item of STARTER_SHELF_ITEMS) {
		if (await isStarterItemStored(ctx, item.submissionKey)) continue;
		await seedStarterItem(ctx, item);
		seeded += 1;
	}
	return { seeded, total: STARTER_SHELF_ITEMS.length };
}

/**
 * Ensures every curated starter Shelf work exists in the Library. Fast
 * early-return when all starter items are already present; inserts only
 * missing items idempotently with zero paid model calls.
 */
export const ensureStarterShelf = mutation({
	args: {},
	returns: starterShelfResultValidator,
	handler: (ctx) => seedMissingStarterShelf(ctx),
});

/** Admin/CLI helper for idempotent starter Shelf seeding. */
export const seedStarterShelf = internalMutation({
	args: {},
	returns: starterShelfResultValidator,
	handler: (ctx) => seedMissingStarterShelf(ctx),
});
