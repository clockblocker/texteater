import { v } from "convex/values";
import { assertIdentifier } from "../server/identifiers";
import { internalMutation, mutation } from "./_generated/server";
import { inspectionEnabled } from "./deploymentFlags";
import { requireMutationActorId } from "./model/actor";
import { isScrollVisibleToVisitor } from "./model/codex";
import {
	supportedTargetLanguageValidator,
	visitorError,
} from "./model/coreValidators";
import {
	failFolioRun,
	nextFolioWindow,
	recoverStaleFolioRun,
	requestFolio,
	requestStartsRun,
	savedShareValidator,
	storeFolioSave,
} from "./model/folios";
import { consumeRateLimit } from "./rateLimits";

/*
 * A book's Folio processed on request (#1216): `request` is the Learner's
 * ask, and the rest is the storage side of `folioProcessing.run`.
 */

/**
 * The Learner asks for one Folio of a book Scroll they may read to be
 * processed. A Folio processing or processed already is left as it is, at
 * no cost; a request that starts paid jev work is rate limited, as a paste
 * and a click are.
 */
export const request = mutation({
	args: {
		folioId: v.string(),
		visitorId: v.optional(v.string()),
		requestId: v.optional(v.string()),
		inspect: v.optional(v.boolean()),
	},
	returns: v.null(),
	handler: async (ctx, { folioId, visitorId, requestId, inspect }) => {
		const actorId = await requireMutationActorId(ctx, visitorId);
		if (requestId !== undefined) assertIdentifier(requestId, "requestId");
		const id = ctx.db.normalizeId("folios", folioId);
		const folio = id ? await ctx.db.get(id) : null;
		const scroll = folio ? await ctx.db.get(folio.scrollId) : null;
		if (!folio || !isScrollVisibleToVisitor(scroll, actorId))
			throw visitorError("InvalidInput", "This text does not exist.");
		if (!requestStartsRun(folio)) return null;
		const limit = await consumeRateLimit(ctx, "folioRequest", actorId);
		if (!limit.ok) throw visitorError("RateLimited", limit.message);
		const inspectRequestId =
			inspect === true && inspectionEnabled()
				? (requestId ?? crypto.randomUUID())
				: undefined;
		await requestFolio(
			ctx,
			folio,
			inspectRequestId === undefined
				? undefined
				: {
						requestId: inspectRequestId,
						visitorId: actorId,
						...(scroll?.title ? { scrollTitle: scroll.title } : {}),
					},
		);
		return null;
	},
});

const runArgs = { folioId: v.id("folios"), run: v.number() };
const inspectedRunArgs = {
	...runArgs,
	inspectRequestId: v.optional(v.string()),
};

export const nextWindow = internalMutation({
	args: inspectedRunArgs,
	returns: v.union(
		v.null(),
		v.object({
			language: supportedTargetLanguageValidator,
			isLastWindow: v.optional(v.boolean()),
			sentences: v.array(
				v.object({
					sentenceId: v.id("sentences"),
					paragraph: v.number(),
					stitchedText: v.string(),
				}),
			),
		}),
	),
	handler: (ctx, { folioId, run, inspectRequestId }) =>
		nextFolioWindow(ctx, folioId, run, inspectRequestId),
});

/** Stores one save of a processed window; see `storeFolioSave`. */
export const storeSave = internalMutation({
	args: {
		...runArgs,
		shares: v.array(savedShareValidator),
		complete: v.optional(v.boolean()),
		inspectRequestId: v.optional(v.string()),
	},
	returns: v.null(),
	handler: async (
		ctx,
		{ folioId, run, shares, complete, inspectRequestId },
	) => {
		await storeFolioSave(ctx, folioId, run, shares, {
			...(complete === undefined ? {} : { complete }),
			...(inspectRequestId === undefined ? {} : { inspectRequestId }),
		});
		return null;
	},
});

/** The run failed: the Learner may ask for the Folio again. */
export const failRun = internalMutation({
	args: inspectedRunArgs,
	returns: v.null(),
	handler: async (ctx, { folioId, run, inspectRequestId }) => {
		await failFolioRun(ctx, folioId, run, inspectRequestId);
		return null;
	},
});

export const recoverStaleRun = internalMutation({
	args: inspectedRunArgs,
	returns: v.null(),
	handler: async (ctx, { folioId, run, inspectRequestId }) => {
		await recoverStaleFolioRun(ctx, folioId, run, inspectRequestId);
		return null;
	},
});
