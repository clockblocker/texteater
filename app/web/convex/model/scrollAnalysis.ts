"use node";

import { type Infer, v } from "convex/values";
import { operations, type Scroll } from "dumgen";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import { annotateInspectionStep } from "../../server/inspectionCapture";
import { createIntake, sourceSentencesOf } from "../../server/intake";
import {
	createIntakeRunRecorder,
	failureTagOf,
	type IntakeRun,
	recordIntakeRun,
} from "../../server/intakeRun";
import { textSubmissionLimitViolation } from "../../server/textSubmissionLimits";
import { saveTrace } from "../../server/traceWrite";
import type { ScrollLanguage } from "../../shared/supported-target-language";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
import { inspectionEnabled } from "../deploymentFlags";
import { runConvexEffect } from "./convexEffect";
import { intakeDumgen, requireJev } from "./deploymentDumgen";
import { inspectionFor } from "./inspectionAction";
import { convexId } from "./resolutionSessionLifecycle";

export const submitTextResultValidator = v.union(
	v.object({
		status: v.literal("Accepted"),
		scrollId: v.id("scrolls"),
	}),
	v.object({
		status: v.literal("Rejected"),
		message: v.string(),
	}),
);

export type SubmitTextActionResult = Infer<typeof submitTextResultValidator>;

/** A Scroll from a link, storing its Original lazily once analysis succeeds. */
type LinkedScroll = {
	readonly title?: string;
	readonly url: string;
	readonly storeOriginal: () => Promise<Id<"_storage">>;
	readonly owner: string;
};

/** One Scroll's way through intake, from its Extracted Text. */
type ScrollSubmission = {
	readonly submissionKey: string;
	readonly sourceText: string;
	readonly visitorId: string;
	readonly inspectionVisitorId?: string;
	readonly language: ScrollLanguage;
	/** The stored Extracted Text when it was submitted before, else Extraction's. */
	readonly extractedText: Scroll;
	/** Owner of a private Scroll (paste or link). */
	readonly owner?: string;
	/** A new Scroll from a link. */
	readonly link?: LinkedScroll;
};

const analyzeSubmittedText = Effect.fn("Analyze submitted text", {
	root: true,
})(function* (
	intake: ReturnType<typeof createIntake>,
	submission: ScrollSubmission,
) {
	yield* annotateInspectionStep("app/web · intake", {
		sourceText: submission.sourceText,
	});
	// Without a TypeSafe key, intake fails here with the typed VisitorActionError.
	yield* requireJev;
	return yield* intake.submitText({
		submissionKey: submission.submissionKey,
		sourceText: submission.sourceText,
		extractedText: submission.extractedText,
		language: submission.language,
	});
});

/**
 * Splits, detects, segments and stores one Scroll. Only the text and rate
 * limit violations become Rejected, checked before any model work; every
 * other failure throws.
 */
export async function analyzeScroll(
	ctx: ActionCtx,
	submission: ScrollSubmission,
): Promise<SubmitTextActionResult> {
	const { extractedText, link } = submission;
	const sentences = sourceSentencesOf(extractedText);
	const limitViolation = textSubmissionLimitViolation(
		submission.sourceText,
		sentences,
	);
	if (limitViolation !== undefined)
		return { status: "Rejected", message: limitViolation };
	// Intake is not deterministic, so re-segmenting a stored Scroll would
	// pay for every jev call and then often disagree with it.
	const analyzed = await ctx.runQuery(
		internal.persistence.analyzedSubmission,
		{
			submissionKey: submission.submissionKey,
			sourceText: submission.sourceText,
			language: submission.language,
		},
	);
	if (analyzed) return { status: "Accepted", scrollId: analyzed };
	const limit = await ctx.runMutation(
		internal.rateLimits.consumeTextSubmission,
		{ visitorId: submission.visitorId },
	);
	if (!limit.ok) return { status: "Rejected", message: limit.message };
	const inspectionVisitorId = inspectionEnabled()
		? submission.inspectionVisitorId
		: undefined;
	const requestId = crypto.randomUUID();
	if (inspectionVisitorId) {
		await saveTrace(`The analysis trace of ${requestId}`, () =>
			ctx.runMutation(internal.resolutionInspection.beginAnalysis, {
				requestId,
				visitorId: inspectionVisitorId,
				sourceText: submission.sourceText,
			}),
		);
	}
	const inspection = inspectionFor(
		ctx,
		requestId,
		Boolean(inspectionVisitorId),
	);
	const run = createIntakeRunRecorder(sentences.length);
	const createdAt = Date.now();
	const start = performance.now();
	let state: "Complete" | "PermanentFailure" = "PermanentFailure";
	let attempt: Pick<IntakeRun, "outcome" | "failureTag" | "scrollId"> = {
		outcome: "Accepted",
	};
	try {
		const intake = createIntake({
			dumgen: operations,
			observer: run.observer,
			persistence: {
				persistSubmittedScroll: async (input) => {
					const original = link
						? await link.storeOriginal()
						: undefined;
					try {
						const persisted = await ctx.runMutation(
							internal.persistence.persistSubmittedScroll,
							{
								...input,
								...(submission.owner === undefined
									? {}
									: { owner: submission.owner }),
								...(link === undefined || original === undefined
									? {}
									: {
											link: {
												...(link.title === undefined
													? {}
													: { title: link.title }),
												url: link.url,
												original,
												owner: link.owner,
											},
										}),
								sentences: input.sentences.map((sentence) => ({
									...sentence,
									segments: sentence.segments.map(
										(segment) => ({
											...segment,
										}),
									),
									units: sentence.units.map((unit) => ({
										...unit,
										segments: [...unit.segments],
										...(unit.variants
											? { variants: [...unit.variants] }
											: {}),
									})),
								})),
							},
						);
						if (original !== undefined && persisted.deduplicated) {
							await ctx.storage.delete(original);
						}
						return persisted;
					} catch (error) {
						if (original !== undefined) {
							await ctx.storage.delete(original);
						}
						throw error;
					}
				},
			},
		});
		const result = await runConvexEffect(
			ctx,
			analyzeSubmittedText(intake, submission).pipe(
				Effect.provide(intakeDumgen),
			),
			{ inspection, traceSink: run.operation },
		);
		state = "Complete";
		const scrollId = convexId<"scrolls">(result.persisted.scrollId);
		attempt = { outcome: "Accepted", scrollId };
		return { status: "Accepted", scrollId };
	} catch (error) {
		const cause = Cause.isCause(error) ? error : Cause.die(error);
		attempt = { outcome: "Failed", failureTag: failureTagOf(cause) };
		throw error;
	} finally {
		// The trace's writes come after the outcome is settled: a refused
		// one is logged, never thrown over the Visitor's result.
		if (inspectionVisitorId)
			await saveTrace(`The analysis outcome of ${requestId}`, () =>
				ctx.runMutation(internal.resolutionInspection.finishAnalysis, {
					requestId,
					state,
				}),
			);
		await recordIntakeRun(
			(record) => ctx.runMutation(internal.intakeRuns.record, record),
			run.summary({
				runId: requestId,
				submissionKey: submission.submissionKey,
				...attempt,
				durationMs: performance.now() - start,
				createdAt,
			}),
		);
	}
}
