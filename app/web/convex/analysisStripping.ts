import { v } from "convex/values";
import type * as Dumling from "dumling/types";

import {
	isSupportedTargetLanguage,
	type SupportedTargetLanguage,
} from "../shared/supported-target-language";
import type { Doc, Id } from "./_generated/dataModel";
import {
	internalMutation,
	internalQuery,
	type MutationCtx,
	type QueryCtx,
} from "./_generated/server";
import { findBreakdownText } from "./model/breakdownTexts";
import { findDefinitionText } from "./model/definitionTexts";
import {
	createDumdictTransaction,
	DICTIONARY_REVISION,
	MAX_PLANNED_CHANGES,
} from "./model/dumdictTransaction";
import { hiddenTextScrollHasAnalysis } from "./model/hiddenTexts";
import { deleteKnowledgeAttempts } from "./model/knowledgeAttempts";
import { lemmaValue } from "./model/occurrenceAttestations";
import {
	cleanupPhase,
	cleanupStart,
	deleteOwnedRows,
	LEMMA_CLEANUP_PHASES,
	type LemmaCleanupCursor,
	lemmaCleanupCursorValidator,
	nextItem,
	nextPhase,
	READING_CLEANUP_PHASES,
	type ReadingCleanupCursor,
	readingCleanupCursorValidator,
} from "./model/ownedRowCleanup";
import { DESCRIPTOR_PAGE_SIZE } from "./model/scrollAnalysisStripping";
import {
	STRIP_DELETE_BUDGET,
	STRIP_SEGMENT_BATCH,
	stripSentenceAnalysisBatch,
} from "./model/sentenceStripping";
import { warnMalformedStoredRow } from "./model/shadows";
import { loadStoredSegments } from "./model/storedSegments";

export { STRIP_DELETE_BUDGET, STRIP_SEGMENT_BATCH };

/** Rows one Reading or Lemma cleanup step may delete. */
const CLEANUP_DELETE_BUDGET = 399;
const MAX_CLEANUP_PHASE_STEPS = 64;
const CANDIDATE_SENTENCE_WAVE = 16;
const CANDIDATE_DOC_BUDGET = 2_000;
const STRIP_SENTENCE_SCAN_BUDGET = 128;

const scrollAnalysisCandidatesValidator = v.object({
	readingIds: v.array(v.id("readings")),
	nextPosition: v.union(v.null(), v.number()),
});

const readingDescriptorValidator = v.object({
	readingId: v.id("readings"),
	readingKey: v.string(),
	lemmaId: v.id("lemmas"),
	lemmaKey: v.string(),
	hasRemainingSource: v.boolean(),
	definitionText: v.optional(
		v.object({
			scrollId: v.optional(v.id("scrolls")),
			hasAnalysis: v.boolean(),
		}),
	),
	breakdownText: v.optional(
		v.object({
			scrollId: v.id("scrolls"),
			hasAnalysis: v.boolean(),
		}),
	),
});

export const getScrollAnalysisCandidates = internalQuery({
	args: {
		scrollId: v.id("scrolls"),
		fromPosition: v.optional(v.number()),
	},
	returns: v.union(v.null(), scrollAnalysisCandidatesValidator),
	handler: async (ctx, { scrollId, fromPosition = 0 }) => {
		if (fromPosition === 0 && !(await ctx.db.get(scrollId))) return null;
		const attestationIds = new Set<Id<"attestations">>();
		let cursorPosition = fromPosition;
		let docsRead = fromPosition === 0 ? 1 : 0;
		let nextPosition: number | null = null;
		for (;;) {
			const wave = await ctx.db
				.query("sentences")
				.withIndex("by_scroll_id_and_position", (q) =>
					q.eq("scrollId", scrollId).gte("position", cursorPosition),
				)
				.take(CANDIDATE_SENTENCE_WAVE);
			if (wave.length === 0) {
				nextPosition = null;
				break;
			}
			const segmentsBySentence = await Promise.all(
				wave.map((sentence) => loadStoredSegments(ctx, sentence._id)),
			);
			let waveSegments = 0;
			for (const segments of segmentsBySentence) {
				waveSegments += segments.length;
				for (const segment of segments) {
					if (segment.attestationMembership) {
						attestationIds.add(
							segment.attestationMembership.attestationId,
						);
					}
				}
			}
			docsRead += wave.length + waveSegments;
			const last = wave.at(-1);
			cursorPosition = (last ? last.position : cursorPosition) + 1;
			if (wave.length < CANDIDATE_SENTENCE_WAVE) {
				nextPosition = null;
				break;
			}
			if (docsRead + attestationIds.size >= CANDIDATE_DOC_BUDGET) {
				nextPosition = cursorPosition;
				break;
			}
		}
		const attestations = await Promise.all(
			[...attestationIds].map((id) => ctx.db.get(id)),
		);
		return {
			readingIds: [
				...new Set(
					attestations.flatMap((row) => (row ? [row.readingId] : [])),
				),
			],
			nextPosition,
		};
	},
});

/**
 * One bounded step of stripping a Scroll: advances across Sentences from
 * `fromPosition` up to `STRIP_DELETE_BUDGET` deletions per transaction.
 */
export const stripScrollAnalysisGraphBatch = internalMutation({
	args: { scrollId: v.id("scrolls"), fromPosition: v.optional(v.number()) },
	returns: v.object({
		deleted: v.number(),
		hasMore: v.boolean(),
		nextPosition: v.number(),
	}),
	handler: async (ctx, { scrollId, fromPosition = 0 }) => {
		if (!(await ctx.db.get(scrollId))) {
			return { deleted: 0, hasMore: false, nextPosition: fromPosition };
		}
		const sentences = ctx.db
			.query("sentences")
			.withIndex("by_scroll_id_and_position", (q) =>
				q.eq("scrollId", scrollId).gte("position", fromPosition),
			);
		let totalDeleted = 0;
		let scanned = 0;
		let nextPosition = fromPosition;
		for await (const sentence of sentences) {
			scanned += 1;
			const step = await stripSentenceAnalysisBatch(
				ctx,
				sentence,
				STRIP_DELETE_BUDGET - totalDeleted,
			);
			totalDeleted += step.deleted;
			if (!step.complete) {
				return {
					deleted: totalDeleted,
					hasMore: true,
					nextPosition: sentence.position,
				};
			}
			nextPosition = sentence.position + 1;
			if (
				totalDeleted >= STRIP_DELETE_BUDGET ||
				scanned >= STRIP_SENTENCE_SCAN_BUDGET
			) {
				return { deleted: totalDeleted, hasMore: true, nextPosition };
			}
		}
		const remainingFacets = await ctx.db
			.query("visitorEncounterFacets")
			.withIndex("by_scroll_id", (q) => q.eq("scrollId", scrollId))
			.take(Math.max(1, STRIP_DELETE_BUDGET - totalDeleted));
		if (remainingFacets.length > 0) {
			await Promise.all(
				remainingFacets.map((row) => ctx.db.delete(row._id)),
			);
			totalDeleted += remainingFacets.length;
			if (totalDeleted >= STRIP_DELETE_BUDGET) {
				return { deleted: totalDeleted, hasMore: true, nextPosition };
			}
		}
		return { deleted: totalDeleted, hasMore: false, nextPosition };
	},
});

async function describeReadingHiddenTexts(ctx: QueryCtx, readingKey: string) {
	const [defRow, brkRow] = await Promise.all([
		findDefinitionText(ctx, readingKey),
		findBreakdownText(ctx, readingKey),
	]);
	const [defAnalysis, brkAnalysis] = await Promise.all([
		defRow?.scrollId
			? hiddenTextScrollHasAnalysis(ctx, defRow.scrollId)
			: Promise.resolve(false),
		brkRow
			? hiddenTextScrollHasAnalysis(ctx, brkRow.scrollId)
			: Promise.resolve(false),
	]);
	return {
		...(defRow
			? {
					definitionText: {
						...(defRow.scrollId
							? { scrollId: defRow.scrollId }
							: {}),
						hasAnalysis: defAnalysis,
					},
				}
			: {}),
		...(brkRow
			? {
					breakdownText: {
						scrollId: brkRow.scrollId,
						hasAnalysis: brkAnalysis,
					},
				}
			: {}),
	};
}

export const describeReadingCleanupCandidates = internalQuery({
	args: { readingIds: v.array(v.id("readings")) },
	returns: v.array(readingDescriptorValidator),
	handler: async (ctx, { readingIds }) => {
		if (readingIds.length > DESCRIPTOR_PAGE_SIZE) {
			throw new Error(
				`Describe at most ${DESCRIPTOR_PAGE_SIZE} Readings per call.`,
			);
		}
		const descriptors = await Promise.all(
			readingIds.map(async (readingId) => {
				const reading = await ctx.db.get(readingId);
				if (!reading) return null;
				const [lemma, attestation] = await Promise.all([
					ctx.db.get(reading.lemmaId),
					ctx.db
						.query("attestations")
						.withIndex("by_reading_id", (q) =>
							q.eq("readingId", readingId),
						)
						.first(),
				]);
				if (!lemma) return null;
				const hasRemainingSource = Boolean(attestation);
				const hiddenTexts = hasRemainingSource
					? {}
					: await describeReadingHiddenTexts(ctx, reading.readingKey);
				return {
					readingId,
					readingKey: reading.readingKey,
					lemmaId: lemma._id,
					lemmaKey: lemma.lemmaKey,
					hasRemainingSource,
					...hiddenTexts,
				};
			}),
		);
		return descriptors.flatMap((descriptor) =>
			descriptor ? [descriptor] : [],
		);
	},
});

function findReading(ctx: MutationCtx, readingKey: string) {
	return ctx.db
		.query("readings")
		.withIndex("by_reading_key", (q) => q.eq("readingKey", readingKey))
		.unique();
}

export const clearReadingDataBatch = internalMutation({
	args: {
		readingKeys: v.array(v.string()),
		cursor: v.optional(readingCleanupCursorValidator),
	},
	returns: v.object({
		deleted: v.number(),
		deletedReadings: v.number(),
		hasMore: v.boolean(),
		nextCursor: v.union(v.null(), readingCleanupCursorValidator),
	}),
	// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: complexity baseline (#994): decompose to remove
	handler: async (ctx, { readingKeys, cursor: cursorValue }) => {
		let cursor: ReadingCleanupCursor =
			cursorValue ?? cleanupStart(READING_CLEANUP_PHASES);
		if (
			!Number.isSafeInteger(cursor.itemIndex) ||
			cursor.itemIndex < 0 ||
			cursor.itemIndex > readingKeys.length
		) {
			throw new Error("Reading cleanup cursor is invalid.");
		}
		let deleted = 0;
		let deletedReadings = 0;
		let steps = 0;
		let cachedKey: string | undefined;
		let cachedReading: Doc<"readings"> | null = null;
		const getReading = async (key: string) => {
			if (key !== cachedKey) {
				cachedKey = key;
				cachedReading = await findReading(ctx, key);
			}
			return cachedReading;
		};
		while (
			cursor.itemIndex < readingKeys.length &&
			deleted < CLEANUP_DELETE_BUDGET &&
			steps < MAX_CLEANUP_PHASE_STEPS
		) {
			steps += 1;
			const readingKey = readingKeys[cursor.itemIndex];
			if (!readingKey) break;
			const remaining = CLEANUP_DELETE_BUDGET - deleted;
			let phaseComplete = true;
			const phase = cleanupPhase(READING_CLEANUP_PHASES, cursor.phase);
			if ("table" in phase) {
				const key =
					phase.keyedBy === "readingKey"
						? readingKey
						: (await getReading(readingKey))?._id;
				if (key) {
					const removed = await deleteOwnedRows(
						ctx,
						phase,
						key,
						remaining,
					);
					deleted += removed;
					phaseComplete = removed < remaining;
				}
			} else {
				switch (phase.phase) {
					case "GenerationAttempts": {
						// Attempts are keyed by the Reading's identity key, so a
						// leftover one would block the next Reading with this key.
						const attempts = await ctx.db
							.query("knowledgeGenerationAttempts")
							.withIndex(
								"by_owner_reading_key_and_updated_at",
								(q) => q.eq("ownerReadingKey", readingKey),
							)
							.take(remaining);
						const removed = await deleteKnowledgeAttempts(
							ctx,
							attempts,
							remaining,
						);
						deleted += removed.deleted;
						phaseComplete =
							removed.complete && attempts.length < remaining;
						break;
					}
					case "AccumulatedKnowledge": {
						const row = await ctx.db
							.query("accumulatedKnowledge")
							.withIndex("by_owner_reading_key", (q) =>
								q.eq("ownerReadingKey", readingKey),
							)
							.unique();
						if (row) {
							await ctx.db.delete(row._id);
							deleted += 1;
						}
						break;
					}
					case "Reading": {
						const reading = await getReading(readingKey);
						if (!reading) break;
						const entry = await ctx.db
							.query("readingEntries")
							.withIndex("by_reading_id", (q) =>
								q.eq("readingId", reading._id),
							)
							.unique();
						const required = entry ? 2 : 1;
						if (required > remaining) {
							phaseComplete = false;
							break;
						}
						await Promise.all([
							...(entry ? [ctx.db.delete(entry._id)] : []),
							ctx.db.delete(reading._id),
						]);
						cachedReading = null;
						deleted += required;
						deletedReadings += 1;
						break;
					}
				}
			}
			if (!phaseComplete) break;
			cursor = nextPhase(READING_CLEANUP_PHASES, cursor);
		}
		const nextCursor =
			cursor.itemIndex >= readingKeys.length ? null : cursor;
		return {
			deleted,
			deletedReadings,
			hasMore: nextCursor !== null,
			nextCursor,
		};
	},
});

export const clearLemmaDataBatch = internalMutation({
	args: {
		lemmaIds: v.array(v.id("lemmas")),
		cursor: v.optional(lemmaCleanupCursorValidator),
	},
	returns: v.object({
		deleted: v.number(),
		deletedLemmas: v.number(),
		hasMore: v.boolean(),
		nextCursor: v.union(v.null(), lemmaCleanupCursorValidator),
	}),
	// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: complexity baseline (#994): decompose to remove
	handler: async (ctx, { lemmaIds, cursor: cursorValue }) => {
		let cursor: LemmaCleanupCursor =
			cursorValue ?? cleanupStart(LEMMA_CLEANUP_PHASES);
		if (
			!Number.isSafeInteger(cursor.itemIndex) ||
			cursor.itemIndex < 0 ||
			cursor.itemIndex > lemmaIds.length
		) {
			throw new Error("Lemma cleanup cursor is invalid.");
		}
		let deleted = 0;
		let deletedLemmas = 0;
		let steps = 0;
		let cachedLemmaId: Id<"lemmas"> | undefined;
		let cachedLemma: Doc<"lemmas"> | null = null;
		let cachedHasReading = false;
		while (
			cursor.itemIndex < lemmaIds.length &&
			deleted < CLEANUP_DELETE_BUDGET &&
			steps < MAX_CLEANUP_PHASE_STEPS
		) {
			steps += 1;
			const lemmaId = lemmaIds[cursor.itemIndex];
			if (!lemmaId) break;
			if (lemmaId !== cachedLemmaId) {
				cachedLemmaId = lemmaId;
				const [loadedLemma, existingReading] = await Promise.all([
					ctx.db.get(lemmaId),
					ctx.db
						.query("readings")
						.withIndex("by_lemma_id", (q) =>
							q.eq("lemmaId", lemmaId),
						)
						.first(),
				]);
				cachedLemma = loadedLemma;
				cachedHasReading = Boolean(existingReading);
			}
			const lemma = cachedLemma;
			if (!lemma || cachedHasReading) {
				cursor = nextItem(LEMMA_CLEANUP_PHASES, cursor);
				continue;
			}
			const remaining = CLEANUP_DELETE_BUDGET - deleted;
			let phaseComplete = true;
			let skipLemma = false;
			const phase = cleanupPhase(LEMMA_CLEANUP_PHASES, cursor.phase);
			if ("table" in phase) {
				const removed = await deleteOwnedRows(
					ctx,
					phase,
					lemmaId,
					remaining,
				);
				deleted += removed;
				phaseComplete = removed < remaining;
			} else {
				switch (phase.phase) {
					case "Surfaces": {
						const limit = Math.min(100, Math.floor(remaining / 2));
						if (limit === 0) {
							phaseComplete = false;
							break;
						}
						const surfaces = await ctx.db
							.query("surfaces")
							.withIndex("by_lemma_id", (q) =>
								q.eq("lemmaId", lemmaId),
							)
							.take(limit);
						const surfaceState = await Promise.all(
							surfaces.map(async (surface) => {
								const [attestation, entry] = await Promise.all([
									ctx.db
										.query("attestations")
										.withIndex("by_surface_id", (q) =>
											q.eq("surfaceId", surface._id),
										)
										.first(),
									ctx.db
										.query("ownedSurfaces")
										.withIndex("by_surface_id", (q) =>
											q.eq("surfaceId", surface._id),
										)
										.unique(),
								]);
								return { surface, attestation, entry };
							}),
						);
						const protectedIndex = surfaceState.findIndex(
							({ attestation }) => Boolean(attestation),
						);
						skipLemma = protectedIndex !== -1;
						const deletable =
							protectedIndex === -1
								? surfaceState
								: surfaceState.slice(0, protectedIndex);
						await Promise.all(
							deletable.flatMap(({ surface, entry }) => [
								...(entry ? [ctx.db.delete(entry._id)] : []),
								ctx.db.delete(surface._id),
							]),
						);
						deleted += deletable.reduce(
							(count, { entry }) => count + (entry ? 2 : 1),
							0,
						);
						phaseComplete = !skipLemma && surfaces.length < limit;
						break;
					}
					case "ShadowReevaluation": {
						// One plan may write up to a commit's worth of changes.
						if (remaining < MAX_PLANNED_CHANGES) {
							phaseComplete = false;
							break;
						}
						deleted += await reevaluateShadowsWithout(ctx, lemma);
						break;
					}
					case "Lemma": {
						const dictionaryLemma = await ctx.db
							.query("dictionaryLemmas")
							.withIndex("by_lemma_id", (q) =>
								q.eq("lemmaId", lemmaId),
							)
							.unique();
						const required = dictionaryLemma ? 2 : 1;
						if (required > remaining) {
							phaseComplete = false;
							break;
						}
						await Promise.all([
							...(dictionaryLemma
								? [ctx.db.delete(dictionaryLemma._id)]
								: []),
							ctx.db.delete(lemmaId),
						]);
						cachedLemma = null;
						deleted += required;
						deletedLemmas += 1;
						break;
					}
				}
			}
			if (skipLemma) {
				cursor = nextItem(LEMMA_CLEANUP_PHASES, cursor);
				continue;
			}
			if (!phaseComplete) break;
			cursor = nextPhase(LEMMA_CLEANUP_PHASES, cursor);
		}
		const nextCursor = cursor.itemIndex >= lemmaIds.length ? null : cursor;
		return {
			deleted,
			deletedLemmas,
			hasMore: nextCursor !== null,
			nextCursor,
		};
	},
});

/**
 * Re-evaluates every stored Shadow a pruned Lemma matches, as if it were
 * already gone, and turns the exact claims on it into its Shadow relations
 * (system ADR 0011); returns the changes written. A plan that can't commit
 * leaves the Shadows as they are, to be re-evaluated by the next change to a
 * Lemma they match, and the Lemma's incoming-edge phase drops the claims.
 */
async function reevaluateShadowsWithout(
	ctx: MutationCtx,
	lemma: Doc<"lemmas">,
): Promise<number> {
	if (!isSupportedTargetLanguage(lemma.language)) return 0;
	const outcome = await createDumdictTransaction(ctx, {
		language: lemma.language,
	}).reevaluateShadows({
		baseRevision: DICTIONARY_REVISION,
		removedLemmas: [
			lemmaValue(lemma) as Dumling.Lemma<SupportedTargetLanguage>,
		],
	});
	if (outcome.status === "committed") return outcome.plan.changes.length;
	warnMalformedStoredRow(
		"lemmas",
		lemma._id,
		`Shadows matching the pruned Lemma stay as they are: ${outcome.status}.`,
	);
	return 0;
}
