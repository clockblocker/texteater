"use node";

import { v } from "convex/values";
import {
	operations,
	type ShadowPromotionDecision,
	type VerifyShadowPromotionsInput,
} from "dumgen";
import * as Effect from "effect/Effect";
import { isSupportedTargetLanguage } from "../shared/supported-target-language";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { type ActionCtx, action, env } from "./_generated/server";
import { requireActionActorId } from "./model/actor";
import { knowledgeDumgen, modelTransports } from "./model/deploymentDumgen";

export type ShadowPromotionVerifier = (
	input: VerifyShadowPromotionsInput,
) => Promise<readonly ShadowPromotionDecision[]>;

type ShadowPromotionActionCtx = {
	readonly runQuery: ActionCtx["runQuery"];
	readonly runMutation: ActionCtx["runMutation"];
};

async function defaultVerifyShadowPromotions(
	input: VerifyShadowPromotionsInput,
): Promise<readonly ShadowPromotionDecision[]> {
	if (env.TF_KNOWLEDGE_PRODUCTION !== "1") return [];
	const { jev } = modelTransports();
	if (!jev) return [];
	const dumgen = knowledgeDumgen;
	try {
		return await Effect.runPromise(
			operations.knowledge
				.verifyShadowPromotions(input)
				.pipe(Effect.provide(dumgen)),
		);
	} catch {
		return [];
	}
}

/**
 * Executes the 3-Step Bounded Shadow Promotion Funnel (ADR 0059) for a target
 * Reading. Idempotent and safe under concurrent calls:
 * - Step 1 (`$0`): Auto-promotes authored Fixed-Population exact matches.
 * - Step 2 (`$0`): Auto-rejects deterministic `coreFeaturesFilter` / display-form mismatches.
 * - Step 3 (`K <= 10`): Runs ONE batched `jev` verification call on open-route survivors,
 *   committing `Promote` edges and persisting `Reject` readingKeys so rejects never re-run.
 */
export async function runShadowPromotion(
	ctx: ShadowPromotionActionCtx,
	input: {
		readonly readingId: Id<"readings">;
		readonly visitorId?: string;
	},
	verify: ShadowPromotionVerifier = defaultVerifyShadowPromotions,
): Promise<{
	readonly promotedCount: number;
	readonly rejectedCount: number;
	readonly remainingCount: number;
}> {
	const batch = await ctx.runQuery(
		internal.shadowPromotion.preparePromotionBatch,
		{
			readingId: input.readingId,
			...(input.visitorId ? { visitorId: input.visitorId } : {}),
		},
	);
	if (!batch) {
		return { promotedCount: 0, rejectedCount: 0, remainingCount: 0 };
	}

	const promoteKeys = new Set<string>(batch.autoPromoteLocatorKeys);
	const rejectKeys = new Set<string>(batch.autoRejectLocatorKeys);

	if (
		batch.verifyPairs.length > 0 &&
		isSupportedTargetLanguage(batch.language)
	) {
		const decisions = await verify({
			language: batch.language,
			pairs: batch.verifyPairs,
		});
		for (const decision of decisions) {
			if (decision.decision === "Promote") {
				promoteKeys.add(decision.id);
			} else if (decision.decision === "Reject") {
				rejectKeys.add(decision.id);
			}
		}
	}

	if (promoteKeys.size === 0 && rejectKeys.size === 0) {
		return {
			promotedCount: 0,
			rejectedCount: 0,
			remainingCount: batch.remainingCount,
		};
	}

	const applied = await ctx.runMutation(
		internal.shadowPromotion.applyPromotionDecisions,
		{
			readingId: input.readingId,
			promoteLocatorKeys: [...promoteKeys],
			rejectLocatorKeys: [...rejectKeys],
		},
	);
	return {
		promotedCount: applied.promotedCount,
		rejectedCount: applied.rejectedCount,
		remainingCount: batch.remainingCount,
	};
}

/**
 * Client-triggered idempotent Shadow Promotion entrypoint (ADR 0059), called
 * when a Reading Note reports `unpromotedIncomingCount > 0`.
 */
export const ensureShadowPromotions = action({
	args: {
		readingId: v.id("readings"),
		visitorId: v.optional(v.string()),
	},
	returns: v.object({
		promotedCount: v.number(),
		rejectedCount: v.number(),
		remainingCount: v.number(),
	}),
	handler: async (ctx, { readingId, visitorId }) => {
		const actorId = await requireActionActorId(ctx, visitorId);
		return runShadowPromotion(ctx, { readingId, visitorId: actorId });
	},
});
