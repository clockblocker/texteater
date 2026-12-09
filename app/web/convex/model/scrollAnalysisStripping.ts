import { messageOf } from "common-utils";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
import {
	cleanupStart,
	LEMMA_CLEANUP_PHASES,
	type LemmaCleanupCursor,
	READING_CLEANUP_PHASES,
	type ReadingCleanupCursor,
} from "./ownedRowCleanup";

const MAX_BATCHES = 1_000;
/** Readings one descriptor call may describe. */
export const DESCRIPTOR_PAGE_SIZE = 20;

export type StripScrollAnalysisResult = {
	removed: number;
	deletedReadings: number;
	deletedLemmas: number;
};

type OwnedHiddenTextRef = {
	readonly kind: "Definition" | "Breakdown";
	readonly ownerReadingKey: string;
	readonly scrollId?: Id<"scrolls">;
	readonly hasAnalysis: boolean;
};

type StrippedScrollAnalysis = StripScrollAnalysisResult & {
	/** The Readings pruned because they lost their last source. */
	readonly prunedReadingKeys: readonly string[];
	/** Hidden Texts owned by pruned Readings so nested strips cascade without re-querying. */
	readonly prunedHiddenTexts: readonly OwnedHiddenTextRef[];
};

async function collectScrollCandidateReadingIds(
	ctx: ActionCtx,
	scrollId: Id<"scrolls">,
): Promise<Id<"readings">[] | null> {
	const readingIds = new Set<Id<"readings">>();
	let fromPosition = 0;
	for (let page = 0; page < MAX_BATCHES; page += 1) {
		const chunk = await ctx.runQuery(
			internal.analysisStripping.getScrollAnalysisCandidates,
			{ scrollId, fromPosition },
		);
		if (!chunk) return page === 0 ? null : [...readingIds];
		for (const id of chunk.readingIds) readingIds.add(id);
		if (chunk.nextPosition === null) return [...readingIds];
		fromPosition = chunk.nextPosition;
	}
	throw new Error("Analysis stripping exceeded its candidate page limit.");
}

async function stripScrollGraphRows(
	ctx: ActionCtx,
	scrollId: Id<"scrolls">,
): Promise<number> {
	let removed = 0;
	let fromPosition = 0;
	for (let batch = 0; batch < MAX_BATCHES; batch += 1) {
		const result = await ctx.runMutation(
			internal.analysisStripping.stripScrollAnalysisGraphBatch,
			{ scrollId, fromPosition },
		);
		removed += result.deleted;
		fromPosition = result.nextPosition;
		if (!result.hasMore) return removed;
	}
	throw new Error("Analysis stripping exceeded its graph batch limit.");
}

async function clearOrphanedReadings(
	ctx: ActionCtx,
	readingKeys: readonly string[],
): Promise<{ deleted: number; deletedReadings: number }> {
	if (readingKeys.length === 0) return { deleted: 0, deletedReadings: 0 };
	let deleted = 0;
	let deletedReadings = 0;
	let cursor: ReadingCleanupCursor = cleanupStart(READING_CLEANUP_PHASES);
	for (let batch = 0; batch < MAX_BATCHES; batch += 1) {
		const result = await ctx.runMutation(
			internal.analysisStripping.clearReadingDataBatch,
			{ readingKeys: [...readingKeys], cursor },
		);
		deleted += result.deleted;
		deletedReadings += result.deletedReadings;
		if (!result.nextCursor) return { deleted, deletedReadings };
		cursor = result.nextCursor;
	}
	throw new Error(
		"Analysis stripping exceeded its Reading cleanup batch limit.",
	);
}

async function clearOrphanedLemmas(
	ctx: ActionCtx,
	lemmaIds: readonly Id<"lemmas">[],
): Promise<{ deleted: number; deletedLemmas: number }> {
	if (lemmaIds.length === 0) return { deleted: 0, deletedLemmas: 0 };
	let deleted = 0;
	let deletedLemmas = 0;
	let cursor: LemmaCleanupCursor = cleanupStart(LEMMA_CLEANUP_PHASES);
	for (let batch = 0; batch < MAX_BATCHES; batch += 1) {
		const result = await ctx.runMutation(
			internal.analysisStripping.clearLemmaDataBatch,
			{ lemmaIds: [...lemmaIds], cursor },
		);
		deleted += result.deleted;
		deletedLemmas += result.deletedLemmas;
		if (!result.nextCursor) return { deleted, deletedLemmas };
		cursor = result.nextCursor;
	}
	throw new Error(
		"Analysis stripping exceeded its Lemma cleanup batch limit.",
	);
}

function ownedHiddenTextsOf(
	doomed: readonly {
		readonly readingKey: string;
		readonly definitionText?: {
			readonly scrollId?: Id<"scrolls">;
			readonly hasAnalysis: boolean;
		};
		readonly breakdownText?: {
			readonly scrollId: Id<"scrolls">;
			readonly hasAnalysis: boolean;
		};
	}[],
): OwnedHiddenTextRef[] {
	const refs: OwnedHiddenTextRef[] = [];
	for (const item of doomed) {
		if (item.definitionText) {
			refs.push({
				kind: "Definition",
				ownerReadingKey: item.readingKey,
				...(item.definitionText.scrollId
					? { scrollId: item.definitionText.scrollId }
					: {}),
				hasAnalysis: item.definitionText.hasAnalysis,
			});
		}
		if (item.breakdownText) {
			refs.push({
				kind: "Breakdown",
				ownerReadingKey: item.readingKey,
				scrollId: item.breakdownText.scrollId,
				hasAnalysis: item.breakdownText.hasAnalysis,
			});
		}
	}
	return refs;
}

/**
 * Removes one Scroll's derived graph while preserving the Scroll and Sentences.
 * Shared Readings, Lemmas, and Surfaces survive when another occurrence still
 * uses them; source-owned Knowledge and relation data are pruned with orphans.
 * Protected Readings are never pruned even when they lose their last source,
 * so a Reading whose own Definition Text is being replaced keeps its Knowledge.
 */
export async function stripScrollAnalysisGraph(
	ctx: ActionCtx,
	scrollId: Id<"scrolls">,
	options: {
		readonly protectedReadingKeys?: readonly string[];
		/**
		 * A pruned Reading takes its own Definition Text with it. The nested
		 * removal runs without this cascade and reports what it pruned, so
		 * its caller removes those Definition Texts in turn.
		 */
		readonly removeDefinitionTexts?: boolean;
	} = {},
): Promise<StrippedScrollAnalysis> {
	const candidateReadingIds = await collectScrollCandidateReadingIds(
		ctx,
		scrollId,
	);
	if (candidateReadingIds === null) {
		return {
			removed: 0,
			deletedReadings: 0,
			deletedLemmas: 0,
			prunedReadingKeys: [],
			prunedHiddenTexts: [],
		};
	}
	let removed = await stripScrollGraphRows(ctx, scrollId);
	if (candidateReadingIds.length === 0) {
		return {
			removed,
			deletedReadings: 0,
			deletedLemmas: 0,
			prunedReadingKeys: [],
			prunedHiddenTexts: [],
		};
	}

	const descriptorPages = Array.from(
		{
			length: Math.ceil(
				candidateReadingIds.length / DESCRIPTOR_PAGE_SIZE,
			),
		},
		(_value, pageIndex) =>
			candidateReadingIds.slice(
				pageIndex * DESCRIPTOR_PAGE_SIZE,
				(pageIndex + 1) * DESCRIPTOR_PAGE_SIZE,
			),
	);
	const descriptors = (
		await Promise.all(
			descriptorPages.map((readingIds) =>
				ctx.runQuery(
					internal.analysisStripping.describeReadingCleanupCandidates,
					{ readingIds },
				),
			),
		)
	).flat();
	const protectedKeys = new Set(options.protectedReadingKeys ?? []);
	const doomed = descriptors.filter(
		({ hasRemainingSource, readingKey }) =>
			!hasRemainingSource && !protectedKeys.has(readingKey),
	);
	const doomedReadingKeys = doomed.map(({ readingKey }) => readingKey);
	const prunedHiddenTexts = ownedHiddenTextsOf(doomed);
	if (
		(options.removeDefinitionTexts ?? true) &&
		prunedHiddenTexts.length > 0
	) {
		await removeOwnedHiddenTexts(ctx, prunedHiddenTexts);
	}
	const readingResult = await clearOrphanedReadings(ctx, doomedReadingKeys);
	removed += readingResult.deleted;
	const lemmaIds = [...new Set(doomed.map(({ lemmaId }) => lemmaId))];
	const lemmaResult = await clearOrphanedLemmas(ctx, lemmaIds);
	removed += lemmaResult.deleted;
	return {
		removed,
		deletedReadings: readingResult.deletedReadings,
		deletedLemmas: lemmaResult.deletedLemmas,
		prunedReadingKeys: doomedReadingKeys,
		prunedHiddenTexts,
	};
}

/**
 * Strips and deletes pruned Readings' owned hidden Texts (Definition Texts
 * and Breakdown Texts), skipping full Scroll stripping when a hidden Text
 * holds no analysis and cascading any newly pruned Readings' hidden Texts.
 */
async function removeOwnedHiddenTexts(
	ctx: ActionCtx,
	initial: readonly OwnedHiddenTextRef[],
): Promise<void> {
	const pending = [...initial];
	const removed = new Set<string>();
	for (let item = pending.pop(); item; item = pending.pop()) {
		const dedupeKey = `${item.kind}:${item.ownerReadingKey}`;
		if (removed.has(dedupeKey)) continue;
		removed.add(dedupeKey);
		pending.push(...(await removeHiddenText(ctx, item)));
	}
}

async function removeHiddenText(
	ctx: ActionCtx,
	item: OwnedHiddenTextRef,
): Promise<readonly OwnedHiddenTextRef[]> {
	const deleteMutation =
		item.kind === "Definition"
			? internal.definitionTexts.deleteRows
			: internal.breakdownTexts.deleteRows;
	let stripped: StrippedScrollAnalysis | null = null;
	if (item.scrollId && item.hasAnalysis) {
		stripped = await stripScrollAnalysisGraph(ctx, item.scrollId, {
			protectedReadingKeys: [item.ownerReadingKey],
			removeDefinitionTexts: false,
		});
	}
	try {
		await ctx.runMutation(deleteMutation, {
			ownerReadingKey: item.ownerReadingKey,
		});
	} catch (error) {
		// Race safety: if a click landed (or a pending Definition Text finished
		// materializing and was clicked) between candidate check and deletion,
		// resolve the current Scroll, strip it, and retry deletion once.
		if (!messageOf(error).includes("Strip the")) {
			throw error;
		}
		const liveScrollId =
			item.scrollId ??
			(item.kind === "Definition"
				? (
						await ctx.runQuery(internal.definitionTexts.loadSync, {
							ownerReadingKey: item.ownerReadingKey,
						})
					)?.scrollId
				: undefined);
		if (!liveScrollId) throw error;
		stripped = await stripScrollAnalysisGraph(ctx, liveScrollId, {
			protectedReadingKeys: [item.ownerReadingKey],
			removeDefinitionTexts: false,
		});
		await ctx.runMutation(deleteMutation, {
			ownerReadingKey: item.ownerReadingKey,
		});
	}
	return stripped?.prunedHiddenTexts ?? [];
}
