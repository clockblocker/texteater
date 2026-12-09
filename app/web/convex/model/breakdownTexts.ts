import {
	type BreakdownSentence,
	breakdownConstituentsKey,
	breakdownConstituentsOf,
	buildBreakdownSentence,
	fusionLookupsNeeded,
	isPhrasemeFamily,
} from "../../server/breakdownSentence";
import {
	assertSentenceUnits,
	MAX_SEGMENTS_PER_SENTENCE,
} from "../../server/storedSegments";
import {
	isScrollLanguage,
	type ScrollLanguage,
} from "../../shared/supported-target-language";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { deleteHiddenTextScrollRows } from "./hiddenTexts";

/** Longer than a Convex action may run, so an older in-flight claim is stale. */
export const STALE_BREAKDOWN_SYNC_MS = 11 * 60 * 1_000;

export function findBreakdownText(
	ctx: QueryCtx | MutationCtx,
	ownerReadingKey: string,
): Promise<Doc<"breakdownTexts"> | null> {
	return ctx.db
		.query("breakdownTexts")
		.withIndex("by_owner_reading_key", (q) =>
			q.eq("ownerReadingKey", ownerReadingKey),
		)
		.unique();
}

async function loadFusions(
	ctx: QueryCtx | MutationCtx,
	language: ScrollLanguage,
	forms: readonly string[],
): Promise<Map<string, readonly string[]>> {
	const map = new Map<string, readonly string[]>();
	if (forms.length === 0) return map;
	const rowsByForm = await Promise.all(
		forms.map((form) =>
			ctx.db
				.query("authoredCatalogFusions")
				.withIndex("by_language_form", (q) =>
					q.eq("language", language).eq("form", form),
				)
				.first(),
		),
	);
	forms.forEach((form, index) => {
		const row = rowsByForm[index];
		if (row) map.set(form, row.components);
	});
	return map;
}

/**
 * Writes one phraseme Reading's Breakdown Sentence as a hidden Breakdown Text
 * Scroll (origin `Breakdown`), its single Sentence with routed units, its
 * Segments, and its `breakdownTexts` pointer row.
 */
async function writeBreakdownText(
	ctx: MutationCtx,
	input: {
		readonly ownerReadingKey: string;
		readonly constituentsKey: string;
		readonly language: ScrollLanguage;
		readonly sentence: BreakdownSentence;
	},
): Promise<{ scrollId: Id<"scrolls">; sentenceId: Id<"sentences"> }> {
	const { segments, units } = input.sentence;
	if (segments.length === 0 || segments.length > MAX_SEGMENTS_PER_SENTENCE) {
		throw new Error(
			`A Breakdown Sentence must contain 1-${MAX_SEGMENTS_PER_SENTENCE} Segments.`,
		);
	}
	assertSentenceUnits({ segments, units });
	const stitchedText = segments.map(({ text }) => text).join("");
	const now = Date.now();
	const segmentedSentenceId = `breakdown:${input.ownerReadingKey}#${now}`;
	const scrollId = await ctx.db.insert("scrolls", {
		language: input.language,
		submissionKey: `breakdown:${input.ownerReadingKey}:${now}`,
		sourceText: stitchedText,
		origin: { kind: "Breakdown", readingKey: input.ownerReadingKey },
	});
	const sentenceId = await ctx.db.insert("sentences", {
		segmentedSentenceId,
		scrollId,
		position: 0,
		paragraph: 0,
		language: input.language,
		stitchedText,
		units: units.map((unit) => ({ ...unit, segments: [...unit.segments] })),
	});
	await Promise.all(
		segments.map((segment, index) =>
			ctx.db.insert("segments", { sentenceId, index, ...segment }),
		),
	);
	await ctx.db.insert("breakdownTexts", {
		ownerReadingKey: input.ownerReadingKey,
		constituentsKey: input.constituentsKey,
		scrollId,
		sentenceId,
		updatedAt: now,
	});
	return { scrollId, sentenceId };
}

function shouldScheduleSync(existing: Doc<"breakdownTexts">, now: number) {
	return (
		existing.syncStartedAt === undefined ||
		now - existing.syncStartedAt >= STALE_BREAKDOWN_SYNC_MS
	);
}

/**
 * Keeps at most one live Breakdown Text per phraseme Reading (Locution or
 * Saying) in step with its stored Constituents. First-time creation runs
 * synchronously in the committing transaction with zero model calls because
 * `segment.inConstituents` already determined the units and routes; Shadow ->
 * Lemma link movement leaves `constituentsKey` unchanged and is a no-op.
 * Replacing or retracting an existing Breakdown Text schedules stripping of
 * its old hidden Scroll first so committed Attestations are never orphaned.
 */
export async function syncBreakdownText(
	ctx: MutationCtx,
	ownerReadingKey: string,
	knowledge: unknown,
): Promise<boolean> {
	const constituents = breakdownConstituentsOf(knowledge);
	const existing = await findBreakdownText(ctx, ownerReadingKey);
	if (!constituents && !existing) return false;

	const reading = await ctx.db
		.query("readings")
		.withIndex("by_reading_key", (q) => q.eq("readingKey", ownerReadingKey))
		.unique();
	const lemma = reading ? await ctx.db.get(reading.lemmaId) : null;
	const eligible =
		constituents !== null &&
		lemma !== null &&
		isPhrasemeFamily(lemma.family) &&
		isScrollLanguage(lemma.language);

	const now = Date.now();
	if (!eligible) {
		if (!existing) return false;
		if (existing.pendingConstituentsKey !== "") {
			await ctx.db.patch(existing._id, {
				pendingConstituentsKey: "",
				updatedAt: now,
			});
			if (shouldScheduleSync(existing, now)) {
				await ctx.scheduler.runAfter(
					0,
					internal.breakdownTextActions.sync,
					{ ownerReadingKey },
				);
			}
		}
		return false;
	}

	const language = lemma.language as ScrollLanguage;
	const constituentsKey = breakdownConstituentsKey(constituents);
	if (existing) {
		if (
			existing.constituentsKey === constituentsKey &&
			existing.pendingConstituentsKey === undefined
		) {
			return false;
		}
		if (existing.pendingConstituentsKey === constituentsKey) return false;
		await ctx.db.patch(existing._id, {
			pendingConstituentsKey: constituentsKey,
			updatedAt: now,
		});
		if (shouldScheduleSync(existing, now)) {
			await ctx.scheduler.runAfter(
				0,
				internal.breakdownTextActions.sync,
				{
					ownerReadingKey,
				},
			);
		}
		return false;
	}

	const fusions = await loadFusions(
		ctx,
		language,
		fusionLookupsNeeded(language, constituents),
	);
	const sentence = buildBreakdownSentence({
		language,
		constituents,
		fusions,
	});
	if (!sentence) return false;
	await writeBreakdownText(ctx, {
		ownerReadingKey,
		constituentsKey,
		language,
		sentence,
	});
	return true;
}

/** Deletes a Breakdown Text's Sentence, Segments, and Scroll once stripped. */
export function deleteBreakdownTextRows(
	ctx: MutationCtx,
	scrollId: Id<"scrolls">,
): Promise<void> {
	return deleteHiddenTextScrollRows(ctx, scrollId, "Breakdown");
}
