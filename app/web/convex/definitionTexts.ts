import { v } from "convex/values";

import { isScrollLanguage } from "../shared/supported-target-language";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
	internalMutation,
	internalQuery,
	type MutationCtx,
	type QueryCtx,
} from "./_generated/server";
import {
	definitionTextStateValidator,
	languageValidator,
	storedSegmentInputValidator,
	storedUnitValidator,
} from "./model/coreValidators";
import {
	DEFINITION_FAILED_MESSAGE,
	findDefinitionText,
	MAX_INTERRUPTED_DEFINITION_TEXT_RUNS,
	ownsDefinitionTextRun,
	STALE_DEFINITION_TEXT_RUN_AFTER_MS,
	scheduleDefinitionTextRun,
	writeDefinitionText,
} from "./model/definitionTexts";
import { loadStoredSegments } from "./model/storedSegments";

const MAX_SENTENCES_PER_DEFINITION = 8;

const syncSnapshotValidator = v.object({
	state: definitionTextStateValidator,
	definition: v.optional(v.string()),
	materializedDefinition: v.optional(v.string()),
	scrollId: v.optional(v.id("scrolls")),
	language: v.union(v.null(), languageValidator),
});

async function readSyncSnapshot(
	ctx: QueryCtx | MutationCtx,
	ownerReadingKey: string,
	row: Doc<"definitionTexts">,
) {
	const reading = await ctx.db
		.query("readings")
		.withIndex("by_reading_key", (q) => q.eq("readingKey", ownerReadingKey))
		.unique();
	const lemma = reading ? await ctx.db.get(reading.lemmaId) : null;
	const language = lemma?.language;
	return {
		state: row.state,
		...(row.definition !== undefined ? { definition: row.definition } : {}),
		...(row.materializedDefinition !== undefined
			? { materializedDefinition: row.materializedDefinition }
			: {}),
		...(row.scrollId ? { scrollId: row.scrollId } : {}),
		language: isScrollLanguage(language) ? language : null,
	};
}

export const loadSync = internalQuery({
	args: { ownerReadingKey: v.string() },
	returns: v.union(v.null(), syncSnapshotValidator),
	handler: async (ctx, { ownerReadingKey }) => {
		const row = await findDefinitionText(ctx, ownerReadingKey);
		if (!row) return null;
		return readSyncSnapshot(ctx, ownerReadingKey, row);
	},
});

/**
 * Claims the Scheduled row for a new run and returns its sync snapshot in one
 * transaction, saving a separate query hop. Any other state means the action
 * is late or a duplicate and must not run.
 */
export const begin = internalMutation({
	args: { ownerReadingKey: v.string() },
	returns: v.union(
		v.null(),
		v.object({
			runNumber: v.number(),
			sync: syncSnapshotValidator,
		}),
	),
	handler: async (ctx, { ownerReadingKey }) => {
		const row = await findDefinitionText(ctx, ownerReadingKey);
		if (row?.state !== "Scheduled") return null;
		const runNumber = (row.runNumber ?? 0) + 1;
		await ctx.db.patch(row._id, {
			state: "Running",
			runNumber,
			failureMessage: undefined,
			updatedAt: Date.now(),
		});
		const sync = await readSyncSnapshot(ctx, ownerReadingKey, {
			...row,
			state: "Running",
			runNumber,
			failureMessage: undefined,
		});
		return { runNumber, sync };
	},
});

/**
 * Claims the Scheduled row for a new run and returns its number. Any other
 * state means the action is late or a duplicate and must not run.
 */
export const markRunning = internalMutation({
	args: { ownerReadingKey: v.string() },
	returns: v.union(v.number(), v.null()),
	handler: async (ctx, { ownerReadingKey }) => {
		const row = await findDefinitionText(ctx, ownerReadingKey);
		if (row?.state !== "Scheduled") return null;
		const runNumber = (row.runNumber ?? 0) + 1;
		await ctx.db.patch(row._id, {
			state: "Running",
			runNumber,
			failureMessage: undefined,
			updatedAt: Date.now(),
		});
		return runNumber;
	},
});

/**
 * The watchdog every scheduled run carries. A run that stayed Scheduled or
 * Running longer than an action may live lost its action, so the row goes
 * back to Scheduled and materializes again for the latest definition. After
 * MAX_INTERRUPTED_DEFINITION_TEXT_RUNS dead runs in a row it fails instead.
 */
export const recoverStaleRun = internalMutation({
	args: { ownerReadingKey: v.string(), runNumber: v.number() },
	returns: v.boolean(),
	handler: async (ctx, args) => {
		const row = await findDefinitionText(ctx, args.ownerReadingKey);
		if (!row || !ownsDefinitionTextRun(row, args.runNumber)) return false;
		const age = Date.now() - row.updatedAt;
		if (age < STALE_DEFINITION_TEXT_RUN_AFTER_MS) {
			await ctx.scheduler.runAfter(
				STALE_DEFINITION_TEXT_RUN_AFTER_MS - age,
				internal.definitionTexts.recoverStaleRun,
				args,
			);
			return false;
		}
		const interruptedRuns = (row.interruptedRuns ?? 0) + 1;
		if (interruptedRuns >= MAX_INTERRUPTED_DEFINITION_TEXT_RUNS) {
			await ctx.db.patch(row._id, {
				state: "Failed",
				interruptedRuns,
				failureMessage: DEFINITION_FAILED_MESSAGE,
				updatedAt: Date.now(),
			});
			return true;
		}
		await ctx.db.patch(row._id, {
			state: "Scheduled",
			interruptedRuns,
			updatedAt: Date.now(),
		});
		await scheduleDefinitionTextRun(ctx, row);
		return true;
	},
});

/**
 * Removes the Definition Text's Sentence and Scroll rows after Analysis
 * Stripping emptied them, and forgets the live pointer. The state row stays
 * so a replacement definition can be written next.
 */
export const deleteScrollRows = internalMutation({
	args: { ownerReadingKey: v.string(), scrollId: v.id("scrolls") },
	returns: v.null(),
	handler: async (ctx, { ownerReadingKey, scrollId }) => {
		await deleteDefinitionTextRows(ctx, scrollId);
		const row = await findDefinitionText(ctx, ownerReadingKey);
		if (row?.scrollId === scrollId) {
			await ctx.db.patch(row._id, {
				scrollId: undefined,
				sentenceId: undefined,
				materializedDefinition: undefined,
				updatedAt: Date.now(),
			});
		}
		return null;
	},
});

/** Deletes the state row and any Scroll rows it still points at. */
export const deleteRows = internalMutation({
	args: { ownerReadingKey: v.string() },
	returns: v.null(),
	handler: async (ctx, { ownerReadingKey }) => {
		const row = await findDefinitionText(ctx, ownerReadingKey);
		if (!row) return null;
		if (row.scrollId) await deleteDefinitionTextRows(ctx, row.scrollId);
		await ctx.db.delete(row._id);
		return null;
	},
});

export const persistSegmented = internalMutation({
	args: {
		ownerReadingKey: v.string(),
		runNumber: v.number(),
		definition: v.string(),
		language: languageValidator,
		stitchedText: v.string(),
		segments: v.array(storedSegmentInputValidator),
		units: v.array(storedUnitValidator),
		/** The definition's segmentation failed: no units, shown not segmented. */
		segmentationFailed: v.optional(v.literal(true)),
	},
	returns: v.union(v.literal("Ready"), v.literal("Stale")),
	handler: async (ctx, { runNumber, ...args }) => {
		const row = await findDefinitionText(ctx, args.ownerReadingKey);
		if (
			row?.state !== "Running" ||
			row.runNumber !== runNumber ||
			row.definition !== args.definition
		)
			return "Stale";
		if (row.scrollId) {
			throw new Error(
				"A live Definition Text must be removed before its replacement is written.",
			);
		}
		await writeDefinitionText(ctx, {
			...args,
			segmentedSentenceId: `definition:${args.ownerReadingKey}#${runNumber}`,
		});
		return "Ready";
	},
});

/**
 * Ends `runNumber`. A definition that changed while it ran is scheduled again
 * in this transaction, so no dying action can leave the row without a run. A
 * run that no longer owns the row, being late or replaced, changes nothing.
 */
export const settle = internalMutation({
	args: {
		ownerReadingKey: v.string(),
		runNumber: v.number(),
		outcome: v.union(
			v.object({ kind: v.literal("Ready") }),
			v.object({ kind: v.literal("Retracted") }),
			v.object({ kind: v.literal("Failed") }),
		),
		inspectRequestId: v.optional(v.string()),
	},
	returns: v.union(
		v.literal("Settled"),
		v.literal("Rescheduled"),
		v.literal("Ignored"),
	),
	handler: async (
		ctx,
		{ ownerReadingKey, runNumber, outcome, inspectRequestId },
	) => {
		const row = await findDefinitionText(ctx, ownerReadingKey);
		// A run that persisted its Scroll already left the row Ready.
		if (
			!row ||
			row.runNumber !== runNumber ||
			(row.state !== "Running" && row.state !== "Ready")
		)
			return "Ignored";
		if (outcome.kind === "Retracted") {
			if (row.definition === undefined) {
				await ctx.db.delete(row._id);
				return "Settled";
			}
			await ctx.db.patch(row._id, {
				state: "Scheduled",
				interruptedRuns: undefined,
				updatedAt: Date.now(),
			});
			await scheduleDefinitionTextRun(ctx, row, inspectRequestId);
			return "Rescheduled";
		}
		if (outcome.kind === "Failed") {
			await ctx.db.patch(row._id, {
				state: "Failed",
				// The internal error stays in the log; the learner sees this.
				failureMessage: DEFINITION_FAILED_MESSAGE,
				interruptedRuns: undefined,
				updatedAt: Date.now(),
			});
			return "Settled";
		}
		if (row.definition !== row.materializedDefinition) {
			await ctx.db.patch(row._id, {
				state: "Scheduled",
				interruptedRuns: undefined,
				updatedAt: Date.now(),
			});
			await scheduleDefinitionTextRun(ctx, row, inspectRequestId);
			return "Rescheduled";
		}
		if (row.state !== "Ready") {
			await ctx.db.patch(row._id, {
				state: "Ready",
				interruptedRuns: undefined,
				updatedAt: Date.now(),
			});
		}
		return "Settled";
	},
});

async function deleteDefinitionTextRows(
	ctx: MutationCtx,
	scrollId: Id<"scrolls">,
) {
	const sentences = await ctx.db
		.query("sentences")
		.withIndex("by_scroll_id_and_position", (q) =>
			q.eq("scrollId", scrollId),
		)
		.take(MAX_SENTENCES_PER_DEFINITION + 1);
	if (sentences.length > MAX_SENTENCES_PER_DEFINITION) {
		throw new Error("A Definition Text holds at most one Sentence.");
	}
	for (const sentence of sentences) {
		const segments = await loadStoredSegments(ctx, sentence._id);
		if (
			segments.some(
				(segment) =>
					segment.attestationMembership !== undefined ||
					segment.resolutionState !== undefined,
			)
		) {
			throw new Error(
				"Strip the Definition Text's analysis before deleting its rows.",
			);
		}
		await Promise.all(
			segments.map((segment) => ctx.db.delete(segment._id)),
		);
		await ctx.db.delete(sentence._id);
	}
	if (await ctx.db.get(scrollId)) await ctx.db.delete(scrollId);
}
