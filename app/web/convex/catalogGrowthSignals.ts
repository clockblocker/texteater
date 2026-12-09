import { canonicalJson } from "common-utils";
import { type Infer, v } from "convex/values";
import { assertIdentifier } from "../server/identifiers";
import type { CatalogMissSignal } from "../server/resolutionGrammar";
import { internalMutation, type MutationCtx } from "./_generated/server";
import {
	catalogMissValidator,
	knowledgeProductionEvidenceValidator,
	resolutionSessionGuardValidator,
} from "./model/coreValidators";
import {
	failKnowledgeRun,
	findKnowledgeAttempt,
	ownsKnowledgeRun,
} from "./model/knowledgeAttempts";
import { settleResolutionSession } from "./model/resolutionSessionEndings";
import { requireActiveResolutionSession } from "./model/resolutionSessions";

type CatalogMiss = CatalogMissSignal;
type ValidatedCatalogMiss = Infer<typeof catalogMissValidator>;

const MAX_CATALOG_MISS_JSON_LENGTH = 20_000;

function fnv1a64(value: string): string {
	let hash = 0xcbf29ce484222325n;
	for (let index = 0; index < value.length; index += 1) {
		hash ^= BigInt(value.charCodeAt(index));
		hash = BigInt.asUintN(64, hash * 0x100000001b3n);
	}
	return hash.toString(16).padStart(16, "0");
}

function assertBoundedMiss(miss: ValidatedCatalogMiss): void {
	assertIdentifier(miss.route, "Catalog route");
	assertIdentifier(miss.stage, "Catalog stage");
	if (miss.message.length > 2000)
		throw new Error("Catalog diagnostic is too long.");
}

/** Stable operational identity for aggregating equal catalog-growth signals. */
export function catalogGrowthSignalIdentity(miss: CatalogMiss): {
	signalKey: string;
	catalogMissJson: string;
} {
	const catalogMissJson = canonicalJson(miss);
	if (catalogMissJson.length > MAX_CATALOG_MISS_JSON_LENGTH) {
		throw new Error(
			"Catalog Miss exceeds the bounded persistence payload.",
		);
	}
	return {
		signalKey: `catalog-miss-v1:${fnv1a64(catalogMissJson)}`,
		catalogMissJson,
	};
}

/** What `safeFailureMessage` keeps of a stored failure message. */
const MAX_FAILURE_MESSAGE_LENGTH = 240;

/**
 * The failure a Catalog Miss settles with: the general sentence and
 * Dumgen's own reason, cut to what a stored failure message keeps, so
 * `resolution_inspector` shows why no member matched.
 */
function catalogMissMessage(miss: Pick<CatalogMiss, "message">): string {
	const message = `No reviewed catalog member matches this encounter: ${miss.message.trim()}`;
	return message.length <= MAX_FAILURE_MESSAGE_LENGTH
		? message
		: `${message.slice(0, MAX_FAILURE_MESSAGE_LENGTH - 1)}…`;
}

async function recordCatalogGrowthSignal(
	ctx: MutationCtx,
	miss: ValidatedCatalogMiss,
	requestId: string,
): Promise<void> {
	assertBoundedMiss(miss);
	assertIdentifier(requestId, "Catalog Growth Signal requestId");
	const { signalKey, catalogMissJson } = catalogGrowthSignalIdentity(
		miss as CatalogMiss,
	);
	const existing = await ctx.db
		.query("catalogGrowthSignals")
		.withIndex("by_signal_key", (q) => q.eq("signalKey", signalKey))
		.unique();
	if (existing && existing.catalogMissJson !== catalogMissJson) {
		throw new Error("Catalog Growth Signal identity collision.");
	}
	const now = Date.now();
	if (existing) {
		await ctx.db.patch(existing._id, {
			occurrences: existing.occurrences + 1,
			lastSeenAt: now,
			lastRequestId: requestId,
		});
	} else {
		await ctx.db.insert("catalogGrowthSignals", {
			signalKey,
			route: miss.route,
			stage: miss.stage,
			catalogMissJson,
			occurrences: 1,
			firstSeenAt: now,
			lastSeenAt: now,
			lastRequestId: requestId,
		});
	}
}

export const recordAndSettleCatalogMiss = internalMutation({
	args: {
		guard: resolutionSessionGuardValidator,
		miss: catalogMissValidator,
	},
	returns: v.null(),
	handler: async (ctx, { guard, miss }) => {
		const session = await requireActiveResolutionSession(ctx, guard);
		await recordCatalogGrowthSignal(ctx, miss, guard.requestId);
		await settleResolutionSession(ctx, session, {
			kind: "PermanentFailure",
			message: catalogMissMessage(miss),
			failureCode: "CatalogMiss",
		});
		return null;
	},
});

export const recordKnowledgeCatalogMiss = internalMutation({
	args: {
		attemptKey: v.string(),
		runNumber: v.number(),
		miss: catalogMissValidator,
		productionEvidence: v.optional(knowledgeProductionEvidenceValidator),
	},
	returns: v.null(),
	handler: async (
		ctx,
		{ attemptKey, runNumber, miss, productionEvidence },
	) => {
		const attempt = await findKnowledgeAttempt(ctx, attemptKey);
		if (!attempt || !ownsKnowledgeRun(attempt, runNumber)) return null;
		await recordCatalogGrowthSignal(ctx, miss, attemptKey);
		await failKnowledgeRun(
			ctx,
			attempt,
			runNumber,
			{
				failureCode: "catalogMiss",
				failureMessage: catalogMissMessage(miss),
			},
			productionEvidence,
		);
		return null;
	},
});
