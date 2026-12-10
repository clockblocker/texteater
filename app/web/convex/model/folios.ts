import { type Infer, v } from "convex/values";
import type { ProcessedSentence } from "../../server/folioIntake";
import { cutFolios, savesOf, windowsOf } from "../../server/folios";
import { inspectionJson } from "../../server/inspectionPayload";
import {
	isSupportedTargetLanguage,
	SCROLL_TARGET_LANGUAGE,
	type SupportedTargetLanguage,
} from "../../shared/supported-target-language";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { ActionCtx, MutationCtx } from "../_generated/server";
import { scheduleLunaAheadBatch } from "../lunaAheadBatches";
import { assertAnalyzedSentence } from "../modules/scroll/submission";
import { sentenceInputValidator } from "./coreValidators";
import { saveInspectionStep } from "./inspection";

/*
 * A book's Folios in storage: written with its Scrolls, unprocessed, and
 * processed one at a time when a Learner asks (#1216). A request starts a
 * run of `folioProcessing.run` and the watchdog that guards it.
 */

/** Longer than a Convex action may run, so a quiet run is a dead one. */
export const STALE_FOLIO_RUN_AFTER_MS = 11 * 60 * 1_000;

/** Writes a book Scroll's Folios, all of them unprocessed. */
export async function writeFolios(
	ctx: MutationCtx,
	scrollId: Id<"scrolls">,
	sentences: readonly {
		readonly position: number;
		readonly paragraph: number;
		readonly stitchedText: string;
	}[],
): Promise<void> {
	await Promise.all(
		cutFolios(sentences).map((folio) =>
			ctx.db.insert("folios", { scrollId, ...folio }),
		),
	);
}

/** Whether a request for the Folio starts a run: unless it is processing or processed. */
export function requestStartsRun(folio: Doc<"folios">): boolean {
	return folio.state !== "Processing" && folio.state !== "Processed";
}

export type FolioInspectionRequest = {
	readonly requestId: string;
	readonly visitorId: string;
	readonly scrollTitle?: string;
};

async function finishFolioInspection(
	ctx: MutationCtx,
	inspectRequestId: string | undefined,
	state: "Complete" | "PermanentFailure",
): Promise<void> {
	if (inspectRequestId === undefined) return;
	const click = await ctx.db
		.query("inspectionClicks")
		.withIndex("by_request_id", (q) => q.eq("requestId", inspectRequestId))
		.unique();
	if (click?.selectionKind === "FolioProcessing") {
		await ctx.db.patch(click._id, {
			resolutionState: state,
			finishedAt: Date.now(),
		});
	}
}

/**
 * A Learner asked for a Folio: unless it is processing or processed, a
 * new run starts on it, with its watchdog.
 */
export async function requestFolio(
	ctx: MutationCtx,
	folio: Doc<"folios">,
	inspection?: FolioInspectionRequest,
): Promise<void> {
	if (!requestStartsRun(folio)) return;
	const run = (folio.run ?? 0) + 1;
	const now = Date.now();
	await ctx.db.patch(folio._id, {
		state: "Processing",
		run,
		updatedAt: now,
	});
	if (inspection) {
		const firstSentence = await ctx.db
			.query("sentences")
			.withIndex("by_scroll_id_and_position", (q) =>
				q
					.eq("scrollId", folio.scrollId)
					.gte("position", folio.start)
					.lt("position", folio.end),
			)
			.first();
		const range =
			folio.end - folio.start <= 1
				? `${folio.start + 1}`
				: `${folio.start + 1}–${folio.end}`;
		const selectedSegment = inspection.scrollTitle
			? `${inspection.scrollTitle} · sentences ${range}`
			: `Folio · sentences ${range}`;
		await ctx.db.insert("inspectionClicks", {
			requestId: inspection.requestId,
			visitorId: inspection.visitorId,
			...(firstSentence ? { sentenceId: firstSentence._id } : {}),
			selectedSegment,
			sentence:
				firstSentence?.stitchedText ??
				inspection.scrollTitle ??
				"Book folio",
			startedAt: now,
			selectionKind: "FolioProcessing",
			resolutionState: "Running",
		});
		await saveInspectionStep(ctx, inspection.requestId, {
			id: `${inspection.requestId}:selection`,
			name: "Make folio clickable · schedule run",
			kind: "Code",
			owner: "app/web · folios.request",
			startedAt: now,
			durationMs: 0,
			timing: "Unmeasured",
			status: "Success",
			payloadJson: inspectionJson({
				input: {
					visitorId: inspection.visitorId,
					folioId: folio._id,
				},
				output: {
					folioId: folio._id,
					scrollId: folio.scrollId,
					start: folio.start,
					end: folio.end,
					run,
				},
				timing: "Convex mutation clock is transaction-frozen; duration is not measured.",
			}),
		});
	}
	const args = {
		folioId: folio._id,
		run,
		...(inspection ? { inspectRequestId: inspection.requestId } : {}),
	};
	await ctx.scheduler.runAfter(0, internal.folioProcessing.run, args);
	await ctx.scheduler.runAfter(
		STALE_FOLIO_RUN_AFTER_MS,
		internal.folios.recoverStaleRun,
		args,
	);
}

/** The Folio, while this run still holds it. */
async function heldFolio(
	ctx: MutationCtx,
	folioId: Id<"folios">,
	run: number,
): Promise<Doc<"folios"> | null> {
	const folio = await ctx.db.get(folioId);
	return folio?.state === "Processing" && folio.run === run ? folio : null;
}

async function markFolioProcessed(
	ctx: MutationCtx,
	folio: Doc<"folios">,
	inspectRequestId?: string,
): Promise<void> {
	await ctx.db.patch(folio._id, {
		state: "Processed",
		updatedAt: Date.now(),
	});
	// The Luna requests the Folio's clicks send before jev answers are
	// asked ahead (#1351).
	await scheduleLunaAheadBatch(ctx, {
		scrollId: folio.scrollId,
		folioId: folio._id,
	});
	await finishFolioInspection(ctx, inspectRequestId, "Complete");
}

/**
 * The next window of the Folio's unprocessed Sentences. Null once none is
 * left, which marks the Folio processed in the same transaction, or once
 * this run no longer holds it.
 */
export async function nextFolioWindow(
	ctx: MutationCtx,
	folioId: Id<"folios">,
	run: number,
	inspectRequestId?: string,
) {
	const folio = await heldFolio(ctx, folioId, run);
	if (!folio) return null;
	const [sentences, scroll] = await Promise.all([
		ctx.db
			.query("sentences")
			.withIndex("by_scroll_id_and_position", (q) =>
				q
					.eq("scrollId", folio.scrollId)
					.gte("position", folio.start)
					.lt("position", folio.end),
			)
			.collect(),
		ctx.db.get(folio.scrollId),
	]);
	const windows = windowsOf(
		sentences.filter(({ units }) => units === undefined),
	);
	const [window] = windows;
	if (!window) {
		await markFolioProcessed(ctx, folio, inspectRequestId);
		return null;
	}
	await ctx.db.patch(folio._id, { updatedAt: Date.now() });
	const language = scroll?.language ?? SCROLL_TARGET_LANGUAGE;
	if (!isSupportedTargetLanguage(language)) {
		throw new Error(
			`Folio processing is not enabled for language "${language}".`,
		);
	}
	return {
		language,
		isLastWindow: windows.length === 1,
		sentences: window.map((sentence) => ({
			sentenceId: sentence._id,
			paragraph: sentence.paragraph,
			stitchedText: sentence.stitchedText,
		})),
	};
}

/**
 * One Sentence's share of a save (`savesOf`): its Segments from index
 * `from`, and on its last share the rest of what intake found.
 */
export const savedShareValidator = v.object({
	sentenceId: v.id("sentences"),
	from: v.number(),
	segments: sentenceInputValidator.fields.segments,
	analysis: v.optional(
		sentenceInputValidator.omit(
			"segmentedSentenceId",
			"position",
			"paragraph",
			"segments",
		),
	),
});

/**
 * Stores one save of a processed window in place, so the Sentences keep
 * their IDs: each share's Segments, replacing any a failed run left at
 * those indices, and, on a Sentence's last share, the rest of its analysis,
 * which marks it processed. A run that no longer holds the Folio stores
 * nothing.
 */
export async function storeFolioSave(
	ctx: MutationCtx,
	folioId: Id<"folios">,
	run: number,
	shares: readonly Infer<typeof savedShareValidator>[],
	options?: {
		readonly complete?: boolean;
		readonly inspectRequestId?: string;
	},
): Promise<void> {
	const folio = await heldFolio(ctx, folioId, run);
	if (!folio) return;
	if (shares.length > 0) {
		const uniqueSentenceIds = [
			...new Set(shares.map(({ sentenceId }) => sentenceId)),
		];
		const loaded = await Promise.all(
			uniqueSentenceIds.map((sentenceId) => ctx.db.get(sentenceId)),
		);
		const sentenceById = new Map(
			uniqueSentenceIds.map((id, index) => [id, loaded[index]]),
		);
		const activeShares = shares.filter(({ sentenceId }) => {
			const sentence = sentenceById.get(sentenceId);
			if (
				!sentence ||
				sentence.scrollId !== folio.scrollId ||
				sentence.position < folio.start ||
				sentence.position >= folio.end
			)
				throw new Error("A save's Sentences are its Folio's.");
			return sentence.units === undefined;
		});
		if (activeShares.length > 0) {
			// A fresh first run storing whole single-share sentences has no
			// leftover segments from an earlier failed run to delete.
			const mayHaveLeftovers =
				run > 1 ||
				activeShares.some(
					({ from, analysis }) => from > 0 || analysis === undefined,
				);
			if (mayHaveLeftovers) {
				const leftGroups = await Promise.all(
					activeShares.map(
						({ sentenceId, from, segments, analysis }) => {
							const end = analysis
								? Number.POSITIVE_INFINITY
								: from + segments.length;
							return ctx.db
								.query("segments")
								.withIndex("by_sentence_id_and_index", (q) =>
									q
										.eq("sentenceId", sentenceId)
										.gte("index", from)
										.lt("index", end),
								)
								.collect();
						},
					),
				);
				const toDelete = new Set<Id<"segments">>();
				for (const group of leftGroups) {
					for (const segment of group) toDelete.add(segment._id);
				}
				if (toDelete.size > 0) {
					await Promise.all(
						[...toDelete].map((id) => ctx.db.delete(id)),
					);
				}
			}
			await Promise.all(
				activeShares.flatMap(
					({ sentenceId, from, segments, analysis }) => [
						...segments.map((segment, offset) =>
							ctx.db.insert("segments", {
								sentenceId,
								index: from + offset,
								...segment,
							}),
						),
						...(analysis
							? [
									ctx.db.patch(sentenceId, {
										language: analysis.language,
										stitchedText: analysis.stitchedText,
										units: analysis.units,
										segmentationFailed:
											analysis.segmentationFailed,
									}),
								]
							: []),
					],
				),
			);
		}
	}
	if (options?.complete) {
		await markFolioProcessed(ctx, folio, options.inspectRequestId);
	}
}

/** The run failed: the Folio says so, and may be asked for again. */
export async function failFolioRun(
	ctx: MutationCtx,
	folioId: Id<"folios">,
	run: number,
	inspectRequestId?: string,
): Promise<void> {
	const folio = await heldFolio(ctx, folioId, run);
	if (folio) {
		await ctx.db.patch(folio._id, {
			state: "Failed",
			updatedAt: Date.now(),
		});
		await finishFolioInspection(ctx, inspectRequestId, "PermanentFailure");
	}
}

/**
 * The watchdog every request schedules. A run quiet for longer than an
 * action may live lost its action, so the Folio fails; one still checking
 * in is looked at again later.
 */
export async function recoverStaleFolioRun(
	ctx: MutationCtx,
	folioId: Id<"folios">,
	run: number,
	inspectRequestId?: string,
): Promise<void> {
	const folio = await heldFolio(ctx, folioId, run);
	if (!folio) return;
	const age = Date.now() - (folio.updatedAt ?? 0);
	if (age < STALE_FOLIO_RUN_AFTER_MS) {
		await ctx.scheduler.runAfter(
			STALE_FOLIO_RUN_AFTER_MS - age,
			internal.folios.recoverStaleRun,
			{
				folioId,
				run,
				...(inspectRequestId === undefined ? {} : { inspectRequestId }),
			},
		);
		return;
	}
	await failFolioRun(ctx, folioId, run, inspectRequestId);
}

/**
 * Groups `savesOf` batches into parallel waves: disjoint saves run together
 * in one wave, while a long Sentence spread across multiple saves has its
 * earlier segment shares commit before the final share that sets `units`.
 */
function saveWaves<T extends readonly { readonly sentenceId: string }[]>(
	saves: readonly T[],
): T[][] {
	const waves: T[][] = [];
	let current: T[] = [];
	let seen = new Set<string>();
	for (const save of saves) {
		const overlaps = save.some(({ sentenceId }) => seen.has(sentenceId));
		if (overlaps && current.length > 0) {
			waves.push(current);
			current = [];
			seen = new Set();
		}
		current.push(save);
		for (const { sentenceId } of save) seen.add(sentenceId);
	}
	if (current.length > 0) waves.push(current);
	return waves;
}

async function runWaveInParallel(tasks: readonly (() => Promise<unknown>)[]) {
	const settled = await Promise.allSettled(tasks.map((run) => run()));
	for (const result of settled) {
		if (result.status === "rejected") throw result.reason;
	}
}

/**
 * The storage one run of `folioProcessing.run` processes a Folio through:
 * the `folios` mutations, from an action. A processed window is checked
 * Sentence by Sentence, then stored in saves of at most `SAVE_SEGMENTS`
 * Segments, with disjoint saves running in parallel (#1214).
 */
export function folioProcessingPort(
	ctx: Pick<ActionCtx, "runMutation">,
	folioId: Id<"folios">,
	run: number,
	inspectRequestId?: string,
) {
	const inspect = inspectRequestId === undefined ? {} : { inspectRequestId };
	return {
		nextWindow: () =>
			ctx.runMutation(internal.folios.nextWindow, {
				folioId,
				run,
				...inspect,
			}),
		storeWindow: async (
			processed: readonly ProcessedSentence<Id<"sentences">>[],
			language: SupportedTargetLanguage,
			options?: { readonly isLastWindow?: boolean },
		) => {
			const sentences = processed.map((sentence) => ({
				...sentence,
				segments: [...sentence.segments],
				units: [...sentence.units],
			}));
			for (const sentence of sentences)
				assertAnalyzedSentence(sentence, language);
			const saves = savesOf(sentences);
			const finalizeInline =
				options?.isLastWindow === true && saves.length === 1;
			for (const wave of saveWaves(saves)) {
				await runWaveInParallel(
					wave.map(
						(save) => () =>
							ctx.runMutation(internal.folios.storeSave, {
								folioId,
								run,
								shares: save.map((share) => ({
									...share,
									segments: [...share.segments],
								})),
								...(finalizeInline
									? { complete: true, ...inspect }
									: {}),
							}),
					),
				);
			}
			if (options?.isLastWindow === true && !finalizeInline) {
				await ctx.runMutation(internal.folios.storeSave, {
					folioId,
					run,
					shares: [],
					complete: true,
					...inspect,
				});
			}
		},
		failed: () =>
			ctx.runMutation(internal.folios.failRun, {
				folioId,
				run,
				...inspect,
			}),
	};
}
