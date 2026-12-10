"use node";

import { v } from "convex/values";
import { operations } from "dumgen";
import * as Effect from "effect/Effect";
import { type FolioRunEnd, processFolio } from "../server/folioIntake";
import {
	annotateInspectionStep,
	inspectionStep,
	markSpanFailed,
	recordFailedStep,
} from "../server/inspectionCapture";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { type ActionCtx, internalAction } from "./_generated/server";
import { runConvexEffect } from "./model/convexEffect";
import { intakeDumgen, requireJev } from "./model/deploymentDumgen";
import { folioProcessingPort } from "./model/folios";
import { inspectionFor } from "./model/inspectionAction";

const OWNER = "app/web · folioProcessing";

/** A run hands over to a fresh action after this long, inside Convex's 10 minutes. */
const RUN_BUDGET_MS = 4 * 60_000;

const runFolioWindow = Effect.fn("Make folio clickable", { root: true })(
	function* (
		ctx: ActionCtx,
		folioId: Id<"folios">,
		run: number,
		inspectRequestId: string | undefined,
	) {
		yield* annotateInspectionStep(OWNER, { folioId, run });
		const startedAt = Date.now();
		const port = folioProcessingPort(ctx, folioId, run, inspectRequestId);
		const end = yield* Effect.gen(function* () {
			yield* requireJev;
			return yield* processFolio({
				dumgen: operations,
				hasTime: () => Date.now() - startedAt < RUN_BUDGET_MS,
				port,
			}).pipe(Effect.provide(intakeDumgen));
		}).pipe(
			Effect.catchTags({
				VisitorActionError: (error) =>
					recordFailedStep(
						"Check TypeSafe availability",
						OWNER,
						{ folioId, run },
						error,
					).pipe(
						Effect.andThen(
							Effect.promise(() => port.failed()).pipe(
								Effect.withSpan(
									"Mark folio failed",
									inspectionStep(OWNER, { folioId, run }),
								),
							),
						),
						Effect.as<FolioRunEnd>({ kind: "Failed" }),
					),
			}),
		);
		if (end.kind === "Failed") yield* markSpanFailed;
		return end;
	},
);

/**
 * Processes the one Folio a Learner asked for (#1216), window by window.
 * Anything that fails, a deployment without a TypeSafe key included,
 * fails the Folio, and the Learner may ask again.
 */
export const run = internalAction({
	args: {
		folioId: v.id("folios"),
		run: v.number(),
		inspectRequestId: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (ctx, { folioId, run, inspectRequestId }) => {
		const inspection = inspectRequestId
			? inspectionFor(ctx, inspectRequestId, true)
			: undefined;
		const end = await runConvexEffect(
			ctx,
			runFolioWindow(ctx, folioId, run, inspectRequestId),
			{ inspection },
		);
		if (end.kind === "Continue")
			await ctx.scheduler.runAfter(0, internal.folioProcessing.run, {
				folioId,
				run,
				...(inspectRequestId === undefined ? {} : { inspectRequestId }),
			});
		return null;
	},
});
