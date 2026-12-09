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

type StrippedScrollAnalysis = StripScrollAnalysisResult & {
	/** The Readings pruned because they lost their last source. */
	readonly prunedReadingKeys: readonly string[];
};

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
	const candidates = await ctx.runQuery(
		internal.analysisStripping.getScrollAnalysisCandidates,
		{ scrollId },
	);
	if (!candidates) {
		return {
			removed: 0,
			deletedReadings: 0,
			deletedLemmas: 0,
			prunedReadingKeys: [],
		};
	}
	let removed = 0;
	let fromPosition = 0;
	for (let batch = 0; batch < MAX_BATCHES; batch += 1) {
		const result = await ctx.runMutation(
			internal.analysisStripping.stripScrollAnalysisGraphBatch,
			{ scrollId, fromPosition },
		);
		removed += result.deleted;
		fromPosition = result.nextPosition;
		if (!result.hasMore) break;
		if (batch === MAX_BATCHES - 1) {
			throw new Error(
				"Analysis stripping exceeded its graph batch limit.",
			);
		}
	}

	const descriptorPages = Array.from(
		{
			length: Math.ceil(
				candidates.readingIds.length / DESCRIPTOR_PAGE_SIZE,
			),
		},
		(_value, pageIndex) =>
			candidates.readingIds.slice(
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
	if (options.removeDefinitionTexts ?? true) {
		for (const readingKey of doomedReadingKeys) {
			await removeOwnedHiddenTexts(ctx, readingKey);
		}
	}
	let deletedReadings = 0;
	let readingCursor: ReadingCleanupCursor = cleanupStart(
		READING_CLEANUP_PHASES,
	);
	for (let batch = 0; batch < MAX_BATCHES; batch += 1) {
		const result = await ctx.runMutation(
			internal.analysisStripping.clearReadingDataBatch,
			{ readingKeys: doomedReadingKeys, cursor: readingCursor },
		);
		removed += result.deleted;
		deletedReadings += result.deletedReadings;
		if (!result.nextCursor) break;
		readingCursor = result.nextCursor;
		if (batch === MAX_BATCHES - 1) {
			throw new Error(
				"Analysis stripping exceeded its Reading cleanup batch limit.",
			);
		}
	}

	const lemmaIds = [...new Set(doomed.map(({ lemmaId }) => lemmaId))];
	let deletedLemmas = 0;
	let lemmaCursor: LemmaCleanupCursor = cleanupStart(LEMMA_CLEANUP_PHASES);
	for (let batch = 0; batch < MAX_BATCHES; batch += 1) {
		const result = await ctx.runMutation(
			internal.analysisStripping.clearLemmaDataBatch,
			{ lemmaIds, cursor: lemmaCursor },
		);
		removed += result.deleted;
		deletedLemmas += result.deletedLemmas;
		if (!result.nextCursor) break;
		lemmaCursor = result.nextCursor;
		if (batch === MAX_BATCHES - 1) {
			throw new Error(
				"Analysis stripping exceeded its Lemma cleanup batch limit.",
			);
		}
	}
	return {
		removed,
		deletedReadings,
		deletedLemmas,
		prunedReadingKeys: doomedReadingKeys,
	};
}

/**
 * Strips and deletes one Reading's owned hidden Texts (its Definition Text and
 * its Breakdown Text) together with their state rows. Readings that lose their
 * last source inside either hidden Text are pruned, and their own hidden Texts
 * are removed after it the same way, one at a time, until none remain.
 */
async function removeOwnedHiddenTexts(
	ctx: ActionCtx,
	ownerReadingKey: string,
): Promise<void> {
	const pending = [ownerReadingKey];
	const removed = new Set<string>();
	for (
		let readingKey = pending.pop();
		readingKey;
		readingKey = pending.pop()
	) {
		if (removed.has(readingKey)) continue;
		removed.add(readingKey);
		pending.push(...(await removeOneDefinitionText(ctx, readingKey)));
		pending.push(...(await removeOneBreakdownText(ctx, readingKey)));
	}
}

/** Removes one Definition Text and returns the Readings its stripping pruned. */
async function removeOneDefinitionText(
	ctx: ActionCtx,
	ownerReadingKey: string,
): Promise<readonly string[]> {
	const sync = await ctx.runQuery(internal.definitionTexts.loadSync, {
		ownerReadingKey,
	});
	if (!sync) return [];
	const stripped = sync.scrollId
		? await stripScrollAnalysisGraph(ctx, sync.scrollId, {
				protectedReadingKeys: [ownerReadingKey],
				removeDefinitionTexts: false,
			})
		: null;
	await ctx.runMutation(internal.definitionTexts.deleteRows, {
		ownerReadingKey,
	});
	return stripped?.prunedReadingKeys ?? [];
}

/** Removes one Breakdown Text and returns the Readings its stripping pruned. */
async function removeOneBreakdownText(
	ctx: ActionCtx,
	ownerReadingKey: string,
): Promise<readonly string[]> {
	const sync = await ctx.runQuery(internal.breakdownTexts.loadSync, {
		ownerReadingKey,
	});
	if (!sync) return [];
	const stripped = await stripScrollAnalysisGraph(ctx, sync.scrollId, {
		protectedReadingKeys: [ownerReadingKey],
		removeDefinitionTexts: false,
	});
	await ctx.runMutation(internal.breakdownTexts.deleteRows, {
		ownerReadingKey,
	});
	return stripped.prunedReadingKeys;
}
