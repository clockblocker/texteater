import { v } from "convex/values";
import { cutFolios } from "../server/folios";
import { assertNonEmpty } from "../server/identifiers";
import type { Id } from "./_generated/dataModel";
import {
	internalMutation,
	type MutationCtx,
	mutation,
} from "./_generated/server";
import { insertSection, placeScroll } from "./model/codex";
import {
	STARTER_SHELF_ITEMS,
	STARTER_SHELF_KEY_PREFIX,
	type StarterShelfItem,
	type StarterShelfScroll,
} from "./starterShelfData";

/**
 * Idempotent, isolate-light seeding of the curated German and Dutch starter
 * Shelf (#1378).
 *
 * Pre-split canonical Sentences and Extracted Text live in
 * `starterShelfData.ts` so this V8 isolate mutation stays tiny (~25 KB) with
 * zero Dumgen/Effect/parser imports, while `tests/starter-shelf.test.ts`
 * verifies exact parity with `planTextFile` / `extractTextFile` + `splitScroll`.
 * Every Folio starts plain with zero paid model calls at seed time.
 */

export type StarterShelfRun = {
	readonly kind: "Run";
	readonly text: string;
};

export type StarterShelfParagraphBlock = {
	readonly kind: "Paragraph";
	readonly inlines: readonly [StarterShelfRun];
};

export type StarterShelfExtractedScroll = {
	readonly kind: "Scroll";
	readonly heading?: { readonly runs: readonly [StarterShelfRun] };
	readonly blocks: readonly StarterShelfParagraphBlock[];
};

export type StarterShelfSentence = {
	readonly position: number;
	readonly paragraph: number;
	readonly stitchedText: string;
};

export type BuiltStarterScroll = {
	readonly title?: string;
	readonly sourceText: string;
	readonly extractedText: StarterShelfExtractedScroll;
	readonly sentences: readonly StarterShelfSentence[];
};

const starterShelfResultValidator = v.object({
	seeded: v.number(),
	total: v.number(),
});

export function shelfDisplayTitle(item: StarterShelfItem): string {
	return `${item.title} — ${item.author}`;
}

export function buildStarterScroll(
	scroll: StarterShelfScroll,
): BuiltStarterScroll {
	const paragraphTexts = scroll.paragraphs.map((parts) => parts.join(" "));
	const blocks: StarterShelfParagraphBlock[] = paragraphTexts.map((text) => ({
		kind: "Paragraph",
		inlines: [{ kind: "Run", text }],
	}));
	const extractedText: StarterShelfExtractedScroll = scroll.heading
		? {
				kind: "Scroll",
				heading: { runs: [{ kind: "Run", text: scroll.heading }] },
				blocks,
			}
		: { kind: "Scroll", blocks };
	const sentences: StarterShelfSentence[] = [];
	let paragraphIndex = 0;
	if (scroll.heading) {
		sentences.push({
			position: 0,
			paragraph: 0,
			stitchedText: scroll.heading,
		});
		paragraphIndex = 1;
	}
	for (const paragraph of scroll.paragraphs) {
		for (const stitchedText of paragraph) {
			sentences.push({
				position: sentences.length,
				paragraph: paragraphIndex,
				stitchedText,
			});
		}
		paragraphIndex += 1;
	}
	const sourceText = scroll.heading
		? [scroll.heading, ...paragraphTexts].join("\n\n")
		: paragraphTexts.join("\n\n");
	return {
		...(scroll.heading ? { title: scroll.heading } : {}),
		sourceText,
		extractedText,
		sentences,
	};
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
	sentences: readonly StarterShelfSentence[],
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
	for (const folio of cutFolios(sentences)) {
		await ctx.db.insert("folios", { scrollId, ...folio });
	}
}

async function seedStarterItem(
	ctx: MutationCtx,
	item: StarterShelfItem,
): Promise<void> {
	if (!item.submissionKey.startsWith(STARTER_SHELF_KEY_PREFIX)) {
		throw new Error(
			`Starter Shelf key "${item.submissionKey}" must start with "${STARTER_SHELF_KEY_PREFIX}".`,
		);
	}
	const displayTitle = shelfDisplayTitle(item);
	assertNonEmpty(displayTitle, "displayTitle");

	if (item.scrolls.length === 1) {
		const [onlyScroll] = item.scrolls;
		const built = buildStarterScroll(onlyScroll);
		const scrollId = await ctx.db.insert("scrolls", {
			language: item.language,
			submissionKey: item.submissionKey,
			title: displayTitle,
			sourceText: built.sourceText,
			extractedText: built.extractedText,
		});
		await writeScrollBody(
			ctx,
			scrollId,
			item.submissionKey,
			built.sentences,
		);
		return;
	}

	const sectionId = await insertSection(ctx, {
		title: displayTitle,
		language: item.language,
		submissionKey: item.submissionKey,
	});

	for (const [order, rawScroll] of item.scrolls.entries()) {
		const built = buildStarterScroll(rawScroll);
		const scrollSubmissionKey = `${item.submissionKey}#${order}`;
		const scrollId = await ctx.db.insert("scrolls", {
			language: item.language,
			submissionKey: scrollSubmissionKey,
			sourceText: built.sourceText,
			extractedText: built.extractedText,
			...(built.title ? { title: built.title } : {}),
		});
		await placeScroll(ctx, scrollId, {
			sectionId,
			order,
		});
		await writeScrollBody(
			ctx,
			scrollId,
			scrollSubmissionKey,
			built.sentences,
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
