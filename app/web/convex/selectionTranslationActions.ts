"use node";

import { messageOf } from "common-utils";
import { type Infer, v } from "convex/values";
import { operations } from "dumgen";
import type * as Dumrel from "dumrel/types";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import { assertIdentifier } from "../server/identifiers";
import {
	annotateInspectionStep,
	markSpanFailed,
} from "../server/inspectionCapture";
import { saveTrace } from "../server/traceWrite";
import { internal } from "./_generated/api";
import { type ActionCtx, action } from "./_generated/server";
import { inspectionEnabled } from "./deploymentFlags";
import { requireActionActorId } from "./model/actor";
import {
	type ConvexActionCtx,
	inspectedMutation,
	inspectedQuery,
	runConvexEffect,
} from "./model/convexEffect";
import {
	clickCallDeadlineMs,
	deploymentDumgen,
	modelTransports,
} from "./model/deploymentDumgen";
import { inspectionFor } from "./model/inspectionAction";
import { translationLanguageValidator } from "./model/validators";
import { selectionTranslationAnchorValidator } from "./selectionTranslation";

const OWNER = "app/web · selectionTranslationActions";

const selectionTranslationResultValidator = v.union(
	v.object({
		kind: v.literal("Translated"),
		translations: v.array(
			v.object({
				language: translationLanguageValidator,
				translation: v.string(),
			}),
		),
		anchors: v.optional(v.array(selectionTranslationAnchorValidator)),
	}),
	v.object({
		kind: v.literal("Rejected"),
		message: v.string(),
	}),
);

type SelectionTranslationResult = Infer<
	typeof selectionTranslationResultValidator
>;

const NOT_CONFIGURED_MESSAGE =
	"Translation is unavailable because no OpenAI API key is configured.";
const CONTEXT_NOT_CONFIGURED_MESSAGE =
	"Context is unavailable because no OpenAI API key is configured.";
const CONTEXT_JEV_NOT_CONFIGURED_MESSAGE =
	"Context is unavailable because no TypeSafe API key is configured.";

const contextDifficultyValidator = v.union(
	v.literal("Trivial"),
	v.literal("Easy"),
	v.literal("Medium"),
	v.literal("Challenging"),
	v.literal("Formidable"),
	v.literal("Legendary"),
);

const selectionContextResultValidator = v.union(
	v.object({
		kind: v.literal("Provided"),
		language: translationLanguageValidator,
		difficulty: contextDifficultyValidator,
		subject: v.string(),
		body: v.string(),
		aside: v.optional(v.string()),
		/** Set when Tier-1 Authored Guide matching short-circuited in 0 ms / $0 (ADR 0058). */
		guideId: v.optional(v.string()),
	}),
	v.object({
		kind: v.literal("Nothing"),
		language: translationLanguageValidator,
		note: v.optional(v.string()),
	}),
	v.object({
		kind: v.literal("Rejected"),
		message: v.string(),
	}),
);

type SelectionContextResult = Infer<typeof selectionContextResultValidator>;

const selectionArgsValidator = {
	visitorId: v.optional(v.string()),
	startSentenceId: v.string(),
	endSentenceId: v.string(),
	startOffset: v.number(),
	endOffset: v.number(),
	selectedText: v.string(),
	requestId: v.optional(v.string()),
	inspect: v.optional(v.boolean()),
};

type SelectionArgs = {
	readonly visitorId: string;
	readonly startSentenceId: string;
	readonly endSentenceId: string;
	readonly startOffset: number;
	readonly endOffset: number;
	readonly selectedText: string;
};

function neighboursOf(context: {
	readonly before?: string;
	readonly after?: string;
}) {
	return context.before !== undefined || context.after !== undefined
		? {
				neighbours: {
					...(context.before === undefined
						? {}
						: { before: context.before }),
					...(context.after === undefined
						? {}
						: { after: context.after }),
				},
			}
		: {};
}

const loadSelectionContext = (
	args: SelectionArgs & {
		readonly requestedLanguage?: Dumrel.TranslationLanguage;
		readonly skipGuideMatch?: boolean;
		readonly includeDecorations?: boolean;
	},
) =>
	inspectedQuery(
		"Load selection context",
		OWNER,
		args,
		internal.selectionTranslation.loadContext,
		args,
	).pipe(
		Effect.catchCause((cause) => {
			if (Cause.hasInterruptsOnly(cause)) return Effect.interrupt;
			return Effect.succeed({
				kind: "Rejected" as const,
				message: messageOf(Cause.squash(cause)),
			});
		}),
	);

const consumeSelectionLimit = (
	stepName: string,
	mutation:
		| typeof internal.rateLimits.consumeSelectionTranslation
		| typeof internal.rateLimits.consumeSelectionContext,
	visitorId: string,
) =>
	inspectedMutation(stepName, OWNER, { visitorId }, mutation, {
		visitorId,
	}).pipe(
		Effect.catchCause((cause) => {
			if (Cause.hasInterruptsOnly(cause)) return Effect.interrupt;
			return Effect.succeed({
				ok: false as const,
				message: messageOf(Cause.squash(cause)),
			});
		}),
	);

async function runInspectedSelectionAction<
	Result extends { readonly kind: string },
>(
	ctx: ActionCtx,
	input: {
		readonly selectionKind: "SelectionTranslation" | "SelectionContext";
		readonly visitorId: string;
		readonly startSentenceId: string;
		readonly selectedText: string;
		readonly inspect: boolean;
		readonly requestId?: string;
	},
	effect: Effect.Effect<Result, never, ConvexActionCtx>,
): Promise<Result> {
	const inspectRequestId =
		input.inspect && inspectionEnabled()
			? (input.requestId ?? crypto.randomUUID())
			: undefined;
	if (inspectRequestId !== undefined) {
		await saveTrace(
			`The ${input.selectionKind} trace of ${inspectRequestId}`,
			() =>
				ctx.runMutation(
					internal.resolutionInspection.beginSelectionInspection,
					{
						requestId: inspectRequestId,
						visitorId: input.visitorId,
						startSentenceId: input.startSentenceId,
						selectedText: input.selectedText,
						selectionKind: input.selectionKind,
					},
				),
		);
	}
	const inspection = inspectRequestId
		? inspectionFor(ctx, inspectRequestId, true)
		: undefined;
	let state: "Complete" | "PermanentFailure" = "PermanentFailure";
	try {
		const result = await runConvexEffect(ctx, effect, { inspection });
		state = result.kind === "Rejected" ? "PermanentFailure" : "Complete";
		return result;
	} finally {
		if (inspectRequestId !== undefined) {
			await saveTrace(
				`The ${input.selectionKind} outcome of ${inspectRequestId}`,
				() =>
					ctx.runMutation(
						internal.resolutionInspection.finishSelectionInspection,
						{
							requestId: inspectRequestId,
							state,
						},
					),
			);
		}
	}
}

const selectionDumgen = () =>
	deploymentDumgen({
		timeoutMs: clickCallDeadlineMs(),
		promptCaching: true,
	});

const runSelectionTranslation = Effect.fn("Translate selection", {
	root: true,
})(function* (
	args: SelectionArgs,
): Effect.fn.Return<SelectionTranslationResult, never, ConvexActionCtx> {
	yield* annotateInspectionStep(OWNER, args);
	if (!modelTransports().luna) {
		yield* markSpanFailed;
		return {
			kind: "Rejected" as const,
			message: NOT_CONFIGURED_MESSAGE,
		};
	}

	const context = yield* loadSelectionContext({
		...args,
		skipGuideMatch: true,
		includeDecorations: true,
	});
	if (context.kind === "Rejected") {
		yield* markSpanFailed;
		return context;
	}

	const [firstLanguage, ...restLanguages] = context.into;
	if (!firstLanguage) {
		yield* markSpanFailed;
		return {
			kind: "Rejected" as const,
			message: "No translation language is enabled.",
		};
	}

	const limit = yield* consumeSelectionLimit(
		"Check translation rate limit",
		internal.rateLimits.consumeSelectionTranslation,
		args.visitorId,
	);
	if (!limit.ok) {
		yield* markSpanFailed;
		return { kind: "Rejected" as const, message: limit.message };
	}

	const into: readonly [
		Dumrel.TranslationLanguage,
		...Dumrel.TranslationLanguage[],
	] = [firstLanguage, ...restLanguages];

	return yield* operations.translate
		.selection({
			language: context.language,
			markedPassage: context.markedPassage,
			into,
			...(context.resolved ? { resolved: context.resolved } : {}),
			...(context.senseHints ? { senseHints: context.senseHints } : {}),
			...neighboursOf(context),
		})
		.pipe(
			Effect.provide(selectionDumgen()),
			Effect.map(
				(translations): SelectionTranslationResult => ({
					kind: "Translated",
					translations: translations.map((entry) => ({
						language: entry.language,
						translation: entry.translation,
					})),
					...(context.anchors && context.anchors.length > 0
						? { anchors: context.anchors }
						: {}),
				}),
			),
			Effect.catchCause((cause) => {
				if (Cause.hasInterruptsOnly(cause)) return Effect.interrupt;
				const message = messageOf(Cause.squash(cause));
				console.warn(`Selection translation failed: ${message}`);
				return markSpanFailed.pipe(
					Effect.as({
						kind: "Rejected" as const,
						message:
							"Translation could not be completed right now.",
					}),
				);
			}),
		);
});

/**
 * Ephemeral contextual translation of a Learner's selected span in a Scroll:
 * resolves surrounding context on the server, respects enabled translation
 * languages, and asks Luna in one prompt-cached call without storing Knowledge.
 */
export const translate = action({
	args: selectionArgsValidator,
	returns: selectionTranslationResultValidator,
	handler: async (ctx, args): Promise<SelectionTranslationResult> => {
		const visitorId = await requireActionActorId(ctx, args.visitorId);
		if (args.requestId !== undefined)
			assertIdentifier(args.requestId, "requestId");
		return runInspectedSelectionAction(
			ctx,
			{
				selectionKind: "SelectionTranslation",
				visitorId,
				startSentenceId: args.startSentenceId,
				selectedText: args.selectedText,
				inspect: args.inspect === true,
				...(args.requestId === undefined
					? {}
					: { requestId: args.requestId }),
			},
			runSelectionTranslation({
				visitorId,
				startSentenceId: args.startSentenceId,
				endSentenceId: args.endSentenceId,
				startOffset: args.startOffset,
				endOffset: args.endOffset,
				selectedText: args.selectedText,
			}),
		);
	},
});

const runSelectionContext = Effect.fn("Provide selection context", {
	root: true,
})(function* (
	args: SelectionArgs & {
		readonly language?: Dumrel.TranslationLanguage;
		readonly bypassGuideShortCircuit?: boolean;
	},
): Effect.fn.Return<SelectionContextResult, never, ConvexActionCtx> {
	yield* annotateInspectionStep(OWNER, args);
	const {
		language: requestedLanguage,
		bypassGuideShortCircuit,
		...contextArgs
	} = args;
	const context = yield* loadSelectionContext({
		...contextArgs,
		...(requestedLanguage ? { requestedLanguage } : {}),
		...(bypassGuideShortCircuit ? { skipGuideMatch: true } : {}),
	});
	if (context.kind === "Rejected") {
		yield* markSpanFailed;
		return context;
	}

	// Tier-1 Authored Guide short-circuit (0 ms / $0, ADR 0058): returns the
	// curated Guide summary & deep-link without touching Jev, Luna, or rate limits.
	if (!bypassGuideShortCircuit && context.matchedGuide) {
		return {
			kind: "Provided" as const,
			language: context.matchedGuide.locale,
			difficulty: "Easy" as const,
			subject: context.matchedGuide.title,
			body: context.matchedGuide.body,
			guideId: context.matchedGuide.guideId,
		};
	}

	const transports = modelTransports();
	if (!transports.luna) {
		yield* markSpanFailed;
		return {
			kind: "Rejected" as const,
			message: CONTEXT_NOT_CONFIGURED_MESSAGE,
		};
	}
	if (!transports.jev) {
		yield* markSpanFailed;
		return {
			kind: "Rejected" as const,
			message: CONTEXT_JEV_NOT_CONFIGURED_MESSAGE,
		};
	}

	const into: Dumrel.TranslationLanguage =
		requestedLanguage ??
		context.explanationLanguage ??
		context.into[0] ??
		"en";

	const limit = yield* consumeSelectionLimit(
		"Check context rate limit",
		internal.rateLimits.consumeSelectionContext,
		args.visitorId,
	);
	if (!limit.ok) {
		yield* markSpanFailed;
		return { kind: "Rejected" as const, message: limit.message };
	}

	return yield* operations.explain
		.context({
			language: context.language,
			markedPassage: context.markedPassage,
			into,
			...(context.scrollTitle === undefined
				? {}
				: { title: context.scrollTitle }),
			...neighboursOf(context),
		})
		.pipe(
			Effect.provide(selectionDumgen()),
			Effect.map((entry): SelectionContextResult => {
				if (entry.kind === "Nothing") {
					return {
						kind: "Nothing",
						language: into,
						...(entry.note === undefined
							? {}
							: { note: entry.note }),
					};
				}
				return {
					kind: "Provided",
					language: into,
					difficulty: entry.difficulty,
					subject: entry.subject,
					body: entry.body,
					...(entry.aside === undefined
						? {}
						: { aside: entry.aside }),
				};
			}),
			Effect.catchCause((cause) => {
				if (Cause.hasInterruptsOnly(cause)) return Effect.interrupt;
				const message = messageOf(Cause.squash(cause));
				console.warn(`Selection context failed: ${message}`);
				return markSpanFailed.pipe(
					Effect.as({
						kind: "Rejected" as const,
						message: "Context could not be retrieved right now.",
					}),
				);
			}),
		);
});

/**
 * Ephemeral Encyclopedia-style contextual background for a Learner's selected
 * span or lifted Sentence in a Scroll: resolves surrounding context and Scroll
 * title on the server and asks Luna in one prompt-cached call without storing
 * Knowledge.
 */
export const provideContext = action({
	args: {
		...selectionArgsValidator,
		language: v.optional(translationLanguageValidator),
		/** Escape hatch to bypass Tier-1 Guide short-circuit and ask Encyclopedia for cultural context. */
		bypassGuideShortCircuit: v.optional(v.boolean()),
	},
	returns: selectionContextResultValidator,
	handler: async (ctx, args): Promise<SelectionContextResult> => {
		const visitorId = await requireActionActorId(ctx, args.visitorId);
		if (args.requestId !== undefined)
			assertIdentifier(args.requestId, "requestId");
		return runInspectedSelectionAction(
			ctx,
			{
				selectionKind: "SelectionContext",
				visitorId,
				startSentenceId: args.startSentenceId,
				selectedText: args.selectedText,
				inspect: args.inspect === true,
				...(args.requestId === undefined
					? {}
					: { requestId: args.requestId }),
			},
			runSelectionContext({
				visitorId,
				startSentenceId: args.startSentenceId,
				endSentenceId: args.endSentenceId,
				startOffset: args.startOffset,
				endOffset: args.endOffset,
				selectedText: args.selectedText,
				...(args.language === undefined
					? {}
					: { language: args.language }),
				...(args.bypassGuideShortCircuit === undefined
					? {}
					: {
							bypassGuideShortCircuit:
								args.bypassGuideShortCircuit,
						}),
			}),
		);
	},
});
