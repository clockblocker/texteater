"use node";

import { messageOf } from "common-utils";
import { type Infer, v } from "convex/values";
import { operations } from "dumgen";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import { internal } from "./_generated/api";
import { action } from "./_generated/server";
import { requireActionActorId } from "./model/actor";
import { ConvexActionCtx, runConvexEffect } from "./model/convexEffect";
import {
	explanationLanguageValidator,
	supportedTargetLanguageValidator,
} from "./model/coreValidators";
import {
	clickCallDeadlineMs,
	deploymentDumgen,
	modelTransports,
} from "./model/deploymentDumgen";

const usageExplanationResultValidator = v.union(
	v.object({
		kind: v.literal("ResurfacedGuide"),
		guideId: v.string(),
	}),
	v.object({
		kind: v.literal("Explained"),
		language: explanationLanguageValidator,
		headline: v.string(),
		body: v.string(),
		linkedGuideId: v.optional(v.string()),
	}),
	v.object({
		kind: v.literal("Rejected"),
		message: v.string(),
	}),
);

type UsageExplanationResult = Infer<typeof usageExplanationResultValidator>;

const runUsageExplanation = Effect.fn("Explain usage", { root: true })(
	function* (args: {
		readonly visitorId: string;
		readonly language: "de" | "nl";
		readonly markedPassage: string;
		readonly surfacePattern: string;
		readonly attestationId?: string;
		readonly canonicalForm?: string;
		readonly family?: string;
		readonly kind?: string;
		readonly before?: string;
		readonly after?: string;
	}): Effect.fn.Return<UsageExplanationResult, never, ConvexActionCtx> {
		const prep = yield* ConvexActionCtx.use((ctx) =>
			ctx.runQuery(internal.guides.loadUsageExplainContext, {
				visitorId: args.visitorId,
				language: args.language,
				surfacePattern: args.surfacePattern,
				...(args.attestationId
					? { attestationId: args.attestationId }
					: {}),
			}),
		).pipe(
			Effect.catchCause((cause) => {
				if (Cause.hasInterruptsOnly(cause)) return Effect.interrupt;
				return Effect.succeed({
					kind: "Rejected" as const,
					message: messageOf(Cause.squash(cause)),
				});
			}),
		);
		if ("kind" in prep) return prep;

		// $0 dismissed-Guide resurfacing requires no API key and no LLM call.
		if (
			prep.dismissedMatchingGuideIds.length === 0 &&
			!modelTransports().luna
		) {
			return {
				kind: "Rejected" as const,
				message:
					"Usage explanation is unavailable because no OpenAI API key is configured.",
			};
		}

		const routeKey =
			args.family && args.kind
				? `${args.family}:${args.kind}`
				: undefined;
		const explanation = yield* operations.explain
			.usage({
				language: args.language,
				markedPassage: args.markedPassage,
				into: prep.explanationLanguage,
				...(args.canonicalForm || args.family || args.kind
					? {
							targetUnit: {
								...(args.canonicalForm
									? { canonicalForm: args.canonicalForm }
									: {}),
								...(args.family ? { family: args.family } : {}),
								...(args.kind ? { kind: args.kind } : {}),
							},
						}
					: {}),
				...(prep.dismissedMatchingGuideIds.length > 0
					? {
							dismissedMatchingGuideIds:
								prep.dismissedMatchingGuideIds,
						}
					: {}),
				...(prep.catalogGuides.length > 0
					? { catalogGuides: prep.catalogGuides }
					: {}),
				...(args.before || args.after
					? {
							neighbours: {
								...(args.before ? { before: args.before } : {}),
								...(args.after ? { after: args.after } : {}),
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
				Effect.catchCause((cause) => {
					if (Cause.hasInterruptsOnly(cause)) return Effect.interrupt;
					console.warn(
						`Usage explanation failed: ${messageOf(Cause.squash(cause))}`,
					);
					return Effect.succeed({
						kind: "Rejected" as const,
						message:
							"Usage explanation could not be completed right now.",
					});
				}),
			);

		if (explanation.kind === "Rejected") return explanation;

		const hitGuideId =
			explanation.kind === "ResurfacedGuide"
				? explanation.guideId
				: explanation.linkedGuideId;

		yield* ConvexActionCtx.use((ctx) =>
			ctx.runMutation(internal.guides.recordDemandSignal, {
				language: args.language,
				surfacePattern: args.surfacePattern,
				explanationLanguage: prep.explanationLanguage,
				...(routeKey ? { routeKey } : {}),
				...(args.canonicalForm
					? { canonicalForm: args.canonicalForm }
					: {}),
				...(hitGuideId ? { hitGuideId } : {}),
			}),
		).pipe(Effect.catchCause(() => Effect.void));

		if (explanation.kind === "ResurfacedGuide") {
			return explanation;
		}
		return {
			kind: "Explained",
			language: prep.explanationLanguage,
			headline: explanation.headline,
			body: explanation.body,
			...(explanation.linkedGuideId
				? { linkedGuideId: explanation.linkedGuideId }
				: {}),
		};
	},
);

/**
 * Tier-2b learner usage explanation (ADR 0058): resurfaces dismissed curated
 * Guides at $0, explains uncovered patterns with verified catalog Guide
 * deep-links, and logs demand telemetry into `explanationDemandSignals`.
 */
export const explainUsage = action({
	args: {
		visitorId: v.optional(v.string()),
		language: supportedTargetLanguageValidator,
		markedPassage: v.string(),
		surfacePattern: v.string(),
		attestationId: v.optional(v.string()),
		canonicalForm: v.optional(v.string()),
		family: v.optional(v.string()),
		kind: v.optional(v.string()),
		before: v.optional(v.string()),
		after: v.optional(v.string()),
	},
	returns: usageExplanationResultValidator,
	handler: async (ctx, args): Promise<UsageExplanationResult> => {
		const visitorId = await requireActionActorId(ctx, args.visitorId);
		return runConvexEffect(
			ctx,
			runUsageExplanation({ ...args, visitorId }),
		);
	},
});
