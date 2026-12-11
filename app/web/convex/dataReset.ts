import {
	paginationOptsValidator,
	paginationResultValidator,
} from "convex/server";
import { v } from "convex/values";
import { assertIdentifier } from "../server/identifiers";
import { internal } from "./_generated/api";
import type { Id, TableNames } from "./_generated/dataModel";
import {
	type ActionCtx,
	action,
	internalAction,
	internalMutation,
	internalQuery,
	type MutationCtx,
} from "./_generated/server";
import { requireAdmin } from "./deploymentFlags";
import { requireActionActorId } from "./model/actor";
import { deleteKnowledgeAttempts } from "./model/knowledgeAttempts";
import {
	cleanupPhase,
	deleteOwnedRows,
	firstPhase,
	phaseAfter,
	VISITOR_CLEANUP_PHASES,
	type VisitorCleanupPhase,
	visitorCleanupPhaseValidator,
} from "./model/ownedRowCleanup";
import { deleteResolutionSessions } from "./model/resolutionSessions";
import {
	type StripScrollAnalysisResult,
	stripScrollAnalysisGraph,
} from "./model/scrollAnalysisStripping";

const BATCH_SIZE = 400;
/**
 * Bytes one table-clearing page may read before it stops. The page may run
 * one document, at most 1 MiB, past it, and deleting a row reads it again,
 * so a batch reads at most 10 MiB of Convex's 16 MiB per-transaction limit.
 */
const TABLE_BATCH_MAX_BYTES = 4 * 1024 * 1024;
const MAX_BATCHES = 1_000;
const SCROLL_PAGE_SIZE = 20;

const resolutionInspectionTableNames = [
	"inspectionPayloads",
	"inspectionSteps",
	"inspectionClicks",
] as const satisfies readonly TableNames[];

/** Every application-owned table removed by the bounded full reset. */
export const resetTableNames = [
	"resolutionSessions",
	"resolutionRuns",
	"inspectionPayloads",
	"inspectionSteps",
	"inspectionClicks",
	"catalogGrowthSignals",
	"generatedRelationProposals",
	"generatedRelationRuns",
	"knowledgeProductionRuns",
	"intakeRuns",
	"lunaAheadAnswers",
	"lunaAheadBatches",
	"knowledgeGenerationAttempts",
	"relationPublicationControls",
	"knowledgeSettings",
	"personalAnnotations",
	"conceptAnnotations",
	"readingLanguageLayouts",
	"readingFamilyKindLayouts",
	"structuralShadowReferences",
	"knowledgeChanges",
	"definitionTexts",
	"breakdownTexts",
	"accumulatedKnowledge",
	"pendingSemanticRelations",
	"shadows",
	"attestations",
	"visitorEncounters",
	"visitorEncounterFacets",
	"visitorMorphemeFormations",
	"visitorGuideStates",
	"visitorSentenceStyles",
	"ownedSurfaces",
	"readingEntries",
	"semanticRelationEdges",
	"governmentEdges",
	"readings",
	"dictionaryLemmas",
	"surfaces",
	"lemmas",
	"pronounExplanations",
	"contrastExplanations",
	"explanationDemandSignals",
	"ttsAudio",
	"scrollProgress",
	"sectionProgress",
	"segments",
	"sentences",
	"folios",
	"scrollPayloads",
	"scrolls",
	"sections",
	"users",
] as const satisfies readonly TableNames[];

const tableResetResultValidator = v.object({
	deleted: v.number(),
	hasMore: v.boolean(),
	nextTableIndex: v.number(),
});

const HEAVY_ROW_TABLES = new Set<TableNames>([
	"inspectionPayloads",
	"scrollPayloads",
	"scrolls",
	"resolutionRuns",
	"lunaAheadAnswers",
	"knowledgeProductionRuns",
]);

async function clearTableBatch(
	ctx: MutationCtx,
	tableNames: readonly TableNames[],
	tableIndexValue: number | undefined,
	invalidIndexMessage: string,
) {
	let tableIndex = tableIndexValue ?? 0;
	if (
		!Number.isSafeInteger(tableIndex) ||
		tableIndex < 0 ||
		tableIndex > tableNames.length
	) {
		throw new Error(invalidIndexMessage);
	}
	let deleted = 0;
	while (tableIndex < tableNames.length && deleted < BATCH_SIZE) {
		const tableName = tableNames[tableIndex];
		if (!tableName) throw new Error(invalidIndexMessage);
		const remaining = BATCH_SIZE - deleted;
		const { deleted: removed, cleared } = await deleteTableBatch(
			ctx,
			tableName,
			remaining,
		);
		deleted += removed;
		if (!cleared) break;
		tableIndex += 1;
		// Keep a fresh 4 MiB read budget after clearing a non-empty heavy table.
		if (removed > 0 && HEAVY_ROW_TABLES.has(tableName)) break;
	}
	return {
		deleted,
		hasMore: tableIndex < tableNames.length,
		nextTableIndex: tableIndex,
	};
}

function storageDeletesFor(
	ctx: MutationCtx,
	tableName: TableNames,
	page: readonly Record<string, unknown>[],
): Promise<void>[] {
	if (tableName === "scrolls") {
		return page.flatMap((doc) => {
			const link = doc.link as
				| { originalId?: Id<"_storage"> }
				| undefined;
			return link?.originalId
				? [ctx.storage.delete(link.originalId)]
				: [];
		});
	}
	if (tableName === "sections") {
		return page.flatMap((doc) =>
			doc.originalId
				? [ctx.storage.delete(doc.originalId as Id<"_storage">)]
				: [],
		);
	}
	if (tableName === "ttsAudio") {
		return page.flatMap((doc) =>
			doc.storageId
				? [ctx.storage.delete(doc.storageId as Id<"_storage">)]
				: [],
		);
	}
	return [];
}

/**
 * Deletes up to `numItems` rows of one table. Heavy-row tables (whose rows can
 * be tens to hundreds of KiB) use a single `.paginate({ maximumBytesRead })`
 * after a `.first()` check so empty tables burn zero paginate slots and the
 * mutation never issues more than one `.paginate()` call (Convex requirement).
 */
async function deleteTableBatch(
	ctx: MutationCtx,
	tableName: TableNames,
	numItems: number = BATCH_SIZE,
) {
	let page: { readonly _id: Id<TableNames> }[];
	let isDone: boolean;
	if (HEAVY_ROW_TABLES.has(tableName)) {
		const oldest = await ctx.db.query(tableName).first();
		if (!oldest) return { deleted: 0, cleared: true };
		const result = await ctx.db.query(tableName).paginate({
			cursor: null,
			numItems,
			maximumBytesRead: TABLE_BATCH_MAX_BYTES,
		});
		page = result.page;
		isDone = result.isDone;
	} else {
		const fetched = await ctx.db.query(tableName).take(numItems + 1);
		isDone = fetched.length <= numItems;
		page = isDone ? fetched : fetched.slice(0, numItems);
	}
	if (page.length > 0) {
		await Promise.all([
			...page.map((document) => ctx.db.delete(document._id)),
			...storageDeletesFor(
				ctx,
				tableName,
				page as unknown as readonly Record<string, unknown>[],
			),
		]);
	}
	return { deleted: page.length, cleared: isDone };
}

/**
 * Runs table-clearing batches until they report no more work. Every batch
 * deletes rows or moves to the next table, so the run ends after about as
 * many batches as the rows need, with no fixed cap on the rows cleared.
 */
async function clearTablesInBatches(
	runBatch: (tableIndex: number) => Promise<{
		deleted: number;
		hasMore: boolean;
		nextTableIndex: number;
	}>,
): Promise<number> {
	let deleted = 0;
	let tableIndex = 0;
	for (;;) {
		const result = await runBatch(tableIndex);
		if (
			result.hasMore &&
			result.deleted === 0 &&
			result.nextTableIndex === tableIndex
		) {
			throw new Error("A table-clearing batch made no progress.");
		}
		deleted += result.deleted;
		tableIndex = result.nextTableIndex;
		if (!result.hasMore) return deleted;
	}
}

export const clearSharedDataBatch = internalMutation({
	args: { tableIndex: v.optional(v.number()) },
	returns: tableResetResultValidator,
	handler: (ctx, { tableIndex }) =>
		clearTableBatch(
			ctx,
			resetTableNames,
			tableIndex,
			"Reset table index is invalid.",
		),
});

const visitorResetResultValidator = v.object({
	deleted: v.number(),
	hasMore: v.boolean(),
	nextPhase: v.union(v.null(), visitorCleanupPhaseValidator),
});

async function clearVisitorPhase(
	ctx: MutationCtx,
	visitorId: string,
	phaseName: VisitorCleanupPhase,
	remaining: number,
): Promise<{ deleted: number; complete: boolean }> {
	const phase = cleanupPhase(VISITOR_CLEANUP_PHASES, phaseName);
	if ("table" in phase) {
		const deleted = await deleteOwnedRows(ctx, phase, visitorId, remaining);
		return { deleted, complete: deleted < remaining };
	}
	switch (phase.phase) {
		case "ResolutionSessions": {
			const rows = await ctx.db
				.query("resolutionSessions")
				.withIndex("by_visitor_id_and_segment_id", (q) =>
					q.eq("visitorId", visitorId),
				)
				.take(remaining);
			await deleteResolutionSessions(ctx, rows);
			return { deleted: rows.length, complete: rows.length < remaining };
		}
		case "GenerationAttempts": {
			const attempts = await ctx.db
				.query("knowledgeGenerationAttempts")
				.withIndex("by_visitor_id", (q) => q.eq("visitorId", visitorId))
				.take(remaining);
			const removed = await deleteKnowledgeAttempts(
				ctx,
				attempts,
				remaining,
			);
			return {
				deleted: removed.deleted,
				complete: removed.complete && attempts.length < remaining,
			};
		}
		case "KnowledgeSettings": {
			const row = await ctx.db
				.query("knowledgeSettings")
				.withIndex("by_visitor_id", (q) => q.eq("visitorId", visitorId))
				.unique();
			if (row) {
				await ctx.db.delete(row._id);
				return { deleted: 1, complete: true };
			}
			return { deleted: 0, complete: true };
		}
	}
}

/**
 * Clears one bounded batch of `visitorId`'s rows, advancing across empty or
 * small phases of `VISITOR_CLEANUP_PHASES` until `BATCH_SIZE` is reached.
 */
export const clearVisitorDataBatch = internalMutation({
	args: {
		visitorId: v.string(),
		phase: v.optional(visitorCleanupPhaseValidator),
	},
	returns: visitorResetResultValidator,
	handler: async (ctx, { visitorId, phase: phaseValue }) => {
		assertIdentifier(visitorId, "visitorId");
		let phase: VisitorCleanupPhase | null =
			phaseValue ?? firstPhase(VISITOR_CLEANUP_PHASES);
		let deleted = 0;
		while (phase !== null && deleted < BATCH_SIZE) {
			const step = await clearVisitorPhase(
				ctx,
				visitorId,
				phase,
				BATCH_SIZE - deleted,
			);
			deleted += step.deleted;
			if (!step.complete) break;
			phase = phaseAfter(VISITOR_CLEANUP_PHASES, phase);
		}
		return { deleted, hasMore: phase !== null, nextPhase: phase };
	},
});

/**
 * Visitor Scrolls only. A Definition Text is stripped with its Reading when
 * that Reading is pruned, so a surviving Reading keeps a clickable definition.
 */
export const listScrollIds = internalQuery({
	args: { paginationOpts: paginationOptsValidator },
	returns: paginationResultValidator(v.id("scrolls")),
	handler: async (ctx, { paginationOpts }) => {
		const result = await ctx.db
			.query("scrolls")
			.withIndex("by_origin_kind_and_placement_and_owner", (q) =>
				q.eq("origin.kind", undefined),
			)
			.paginate(paginationOpts);
		return { ...result, page: result.page.map((scroll) => scroll._id) };
	},
});

export const clearResolutionInspectionBatch = internalMutation({
	args: { tableIndex: v.optional(v.number()) },
	returns: tableResetResultValidator,
	handler: (ctx, { tableIndex }) =>
		clearTableBatch(
			ctx,
			resolutionInspectionTableNames,
			tableIndex,
			"Resolution inspection reset table index is invalid.",
		),
});

/** Clears every application table, processed in bounded mutation batches. */
async function clearAllTables(ctx: ActionCtx): Promise<{ deleted: number }> {
	return {
		deleted: await clearTablesInBatches((tableIndex) =>
			ctx.runMutation(internal.dataReset.clearSharedDataBatch, {
				tableIndex,
			}),
		),
	};
}

/** Full reset for `bun run reset`. */
export const resetAllData = internalAction({
	args: {},
	returns: v.object({ deleted: v.number() }),
	handler: clearAllTables,
});

/** Strips one Scroll's analysis graph for targeted local re-testing (`bun run playtest strip`). */
export const stripScrollAnalysis = internalAction({
	args: { scrollId: v.id("scrolls") },
	returns: v.object({
		removed: v.number(),
		deletedReadings: v.number(),
		deletedLemmas: v.number(),
	}),
	handler: (ctx, { scrollId }): Promise<StripScrollAnalysisResult> =>
		stripScrollAnalysisGraph(ctx, scrollId),
});

export const clearSharedData = action({
	args: {},
	returns: v.object({ deleted: v.number() }),
	handler: (ctx) => {
		requireAdmin();
		return clearAllTables(ctx);
	},
});

export type StripAnalysesResult = StripScrollAnalysisResult & {
	strippedScrolls: number;
	removedInspectionRecords: number;
};

export async function stripAllAnalyses(
	ctx: ActionCtx,
): Promise<StripAnalysesResult> {
	let cursor: string | null = null;
	let strippedScrolls = 0;
	let removed = 0;
	let deletedReadings = 0;
	let deletedLemmas = 0;
	for (let pageIndex = 0; pageIndex < MAX_BATCHES; pageIndex += 1) {
		const page: {
			page: Id<"scrolls">[];
			isDone: boolean;
			continueCursor: string;
		} = await ctx.runQuery(internal.dataReset.listScrollIds, {
			paginationOpts: { cursor, numItems: SCROLL_PAGE_SIZE },
		});
		for (const scrollId of page.page) {
			const result = await stripScrollAnalysisGraph(ctx, scrollId);
			strippedScrolls += 1;
			removed += result.removed;
			deletedReadings += result.deletedReadings;
			deletedLemmas += result.deletedLemmas;
		}
		if (page.isDone) break;
		cursor = page.continueCursor;
		if (pageIndex === MAX_BATCHES - 1) {
			throw new Error(
				"Analysis stripping exceeded its Scroll page limit.",
			);
		}
	}

	const removedInspectionRecords = await clearTablesInBatches((tableIndex) =>
		ctx.runMutation(internal.dataReset.clearResolutionInspectionBatch, {
			tableIndex,
		}),
	);
	return {
		strippedScrolls,
		removed,
		deletedReadings,
		deletedLemmas,
		removedInspectionRecords,
	};
}

/** Strips every Scroll and clears the Resolution Inspector's retained records. */
export const stripAnalyses = action({
	args: {},
	returns: v.object({
		strippedScrolls: v.number(),
		removed: v.number(),
		deletedReadings: v.number(),
		deletedLemmas: v.number(),
		removedInspectionRecords: v.number(),
	}),
	handler: (ctx): Promise<StripAnalysesResult> => {
		requireAdmin();
		return stripAllAnalyses(ctx);
	},
});

export const clearVisitorData = action({
	args: { visitorId: v.optional(v.string()) },
	returns: v.object({ deleted: v.number() }),
	handler: async (ctx, { visitorId }): Promise<{ deleted: number }> => {
		const actorId = await requireActionActorId(ctx, visitorId);
		let deleted = 0;
		let phase: VisitorCleanupPhase | null = firstPhase(
			VISITOR_CLEANUP_PHASES,
		);
		for (let batch = 0; batch < MAX_BATCHES; batch += 1) {
			const result: {
				deleted: number;
				nextPhase: VisitorCleanupPhase | null;
			} = await ctx.runMutation(
				internal.dataReset.clearVisitorDataBatch,
				{ visitorId: actorId, phase },
			);
			deleted += result.deleted;
			phase = result.nextPhase;
			if (phase === null) return { deleted };
		}
		throw new Error("Visitor-data reset exceeded its batch limit.");
	},
});
