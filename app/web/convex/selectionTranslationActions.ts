"use node";

import { messageOf } from "common-utils";
import { type Infer, v } from "convex/values";
import { operations } from "dumgen";
import type * as Dumrel from "dumrel/types";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import { internal } from "./_generated/api";
import { action } from "./_generated/server";
import { ConvexActionCtx, runConvexEffect } from "./model/convexEffect";
import {
	clickCallDeadlineMs,
	deploymentDumgen,
	modelTransports,
} from "./model/deploymentDumgen";
import { translationLanguageValidator } from "./model/validators";

const selectionTranslationResultValidator = v.union(
	v.object({
		kind: v.literal("Translated"),
		translations: v.array(
			v.object({
				language: translationLanguageValidator,
				translation: v.string(),
			}),
		),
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

const runSelectionTranslation = Effect.fn("Translate selection", {
	root: true,
})(function* (args: {
	readonly visitorId: string;
	readonly startSentenceId: string;
	readonly endSentenceId: string;
	readonly startOffset: number;
	readonly endOffset: number;
	readonly selectedText: string;
}): Effect.fn.Return<SelectionTranslationResult, never, ConvexActionCtx> {
	const context = yield* ConvexActionCtx.use((ctx) =>
		ctx.runQuery(internal.selectionTranslation.loadContext, args),
	).pipe(
		Effect.catchCause((cause) => {
			if (Cause.hasInterruptsOnly(cause)) return Effect.interrupt;
			return Effect.succeed({
				kind: "Rejected" as const,
				message: messageOf(Cause.squash(cause)),
			});
		}),
	);
	if (context.kind === "Rejected") return context;

	const [firstLanguage, ...restLanguages] = context.into;
	if (!firstLanguage)
		return {
			kind: "Rejected" as const,
			message: "No translation language is enabled.",
		};

	if (!modelTransports().luna)
		return {
			kind: "Rejected" as const,
			message: NOT_CONFIGURED_MESSAGE,
		};

	const limit = yield* ConvexActionCtx.use((ctx) =>
		ctx.runMutation(internal.rateLimits.consumeSelectionTranslation, {
			visitorId: args.visitorId,
		}),
	).pipe(
		Effect.catchCause((cause) => {
			if (Cause.hasInterruptsOnly(cause)) return Effect.interrupt;
			return Effect.succeed({
				ok: false as const,
				message: messageOf(Cause.squash(cause)),
			});
		}),
	);
	if (!limit.ok) return { kind: "Rejected" as const, message: limit.message };

	const into: readonly [
		Dumrel.TranslationLanguage,
		...Dumrel.TranslationLanguage[],
	] = [firstLanguage, ...restLanguages];

	return yield* operations.translate
		.selection({
			language: context.language,
			markedPassage: context.markedPassage,
			into,
			...(context.before !== undefined || context.after !== undefined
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
				: {}),
		})
		.pipe(
			Effect.provide(
				deploymentDumgen({
					timeoutMs: clickCallDeadlineMs(),
					promptCaching: true,
				}),
			),
			Effect.map(
				(translations): SelectionTranslationResult => ({
					kind: "Translated",
					translations: translations.map((entry) => ({
						language: entry.language,
						translation: entry.translation,
					})),
				}),
			),
			Effect.catchCause((cause) => {
				if (Cause.hasInterruptsOnly(cause)) return Effect.interrupt;
				const message = messageOf(Cause.squash(cause));
				console.warn(`Selection translation failed: ${message}`);
				return Effect.succeed({
					kind: "Rejected" as const,
					message: "Translation could not be completed right now.",
				});
			}),
		);
});

/**
 * Ephemeral contextual translation of a Learner's selected span in a Scroll:
 * resolves surrounding context on the server, respects enabled translation
 * languages, and asks Luna in one prompt-cached call without storing Knowledge.
 */
export const translate = action({
	args: {
		visitorId: v.string(),
		startSentenceId: v.string(),
		endSentenceId: v.string(),
		startOffset: v.number(),
		endOffset: v.number(),
		selectedText: v.string(),
	},
	returns: selectionTranslationResultValidator,
	handler: async (ctx, args): Promise<SelectionTranslationResult> =>
		runConvexEffect(ctx, runSelectionTranslation(args)),
});

const runSelectionContext = Effect.fn("Provide selection context", {
	root: true,
})(function* (args: {
	readonly visitorId: string;
	readonly startSentenceId: string;
	readonly endSentenceId: string;
	readonly startOffset: number;
	readonly endOffset: number;
	readonly selectedText: string;
	readonly language?: Dumrel.TranslationLanguage;
}): Effect.fn.Return<SelectionContextResult, never, ConvexActionCtx> {
	const { language: requestedLanguage, ...contextArgs } = args;
	const context = yield* ConvexActionCtx.use((ctx) =>
		ctx.runQuery(internal.selectionTranslation.loadContext, contextArgs),
	).pipe(
		Effect.catchCause((cause) => {
			if (Cause.hasInterruptsOnly(cause)) return Effect.interrupt;
			return Effect.succeed({
				kind: "Rejected" as const,
				message: messageOf(Cause.squash(cause)),
			});
		}),
	);
	if (context.kind === "Rejected") return context;

	const into: Dumrel.TranslationLanguage =
		requestedLanguage ?? context.into[0] ?? "en";

	const transports = modelTransports();
	if (!transports.luna)
		return {
			kind: "Rejected" as const,
			message: CONTEXT_NOT_CONFIGURED_MESSAGE,
		};
	if (!transports.jev)
		return {
			kind: "Rejected" as const,
			message: CONTEXT_JEV_NOT_CONFIGURED_MESSAGE,
		};

	const limit = yield* ConvexActionCtx.use((ctx) =>
		ctx.runMutation(internal.rateLimits.consumeSelectionContext, {
			visitorId: args.visitorId,
		}),
	).pipe(
		Effect.catchCause((cause) => {
			if (Cause.hasInterruptsOnly(cause)) return Effect.interrupt;
			return Effect.succeed({
				ok: false as const,
				message: messageOf(Cause.squash(cause)),
			});
		}),
	);
	if (!limit.ok) return { kind: "Rejected" as const, message: limit.message };

	return yield* operations.explain
		.context({
			language: context.language,
			markedPassage: context.markedPassage,
			into,
			...(context.scrollTitle === undefined
				? {}
				: { title: context.scrollTitle }),
			...(context.before !== undefined || context.after !== undefined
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
				: {}),
		})
		.pipe(
			Effect.provide(
				deploymentDumgen({
					timeoutMs: clickCallDeadlineMs(),
					promptCaching: true,
				}),
			),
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
				return Effect.succeed({
					kind: "Rejected" as const,
					message: "Context could not be retrieved right now.",
				});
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
		visitorId: v.string(),
		startSentenceId: v.string(),
		endSentenceId: v.string(),
		startOffset: v.number(),
		endOffset: v.number(),
		selectedText: v.string(),
		language: v.optional(translationLanguageValidator),
	},
	returns: selectionContextResultValidator,
	handler: async (ctx, args): Promise<SelectionContextResult> =>
		runConvexEffect(ctx, runSelectionContext(args)),
});
