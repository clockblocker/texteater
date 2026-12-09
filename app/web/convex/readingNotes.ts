import { v } from "convex/values";

import { query } from "./_generated/server";
import { requireQueryActorId } from "./model/actor";
import {
	loadReadingSourceContexts,
	loadUnitReadingNote,
	readingNoteValidator,
	sourceContextPageValidator,
} from "./modules/notes/readingNote";

export const get = query({
	args: {
		readingId: v.string(),
		visitorId: v.optional(v.string()),
		/** Active Deck Surface/Attestation context for Click-1 Guide evaluation (ADR 0058). */
		activeSurfaceId: v.optional(v.id("surfaces")),
		activeAttestationId: v.optional(v.id("attestations")),
	},
	returns: v.union(v.null(), readingNoteValidator),
	handler: async (
		ctx,
		{ readingId, visitorId, activeSurfaceId, activeAttestationId },
	) =>
		loadUnitReadingNote(
			ctx,
			readingId,
			await requireQueryActorId(ctx, visitorId),
			{
				...(activeSurfaceId ? { activeSurfaceId } : {}),
				...(activeAttestationId ? { activeAttestationId } : {}),
			},
		),
});

/** "Load more" for a Reading Note: the next Source Contexts, without the body. */
export const sourceContexts = query({
	args: {
		readingId: v.string(),
		visitorId: v.optional(v.string()),
		cursor: v.string(),
	},
	returns: v.union(v.null(), sourceContextPageValidator),
	handler: async (ctx, { readingId, visitorId, cursor }) =>
		loadReadingSourceContexts(
			ctx,
			readingId,
			await requireQueryActorId(ctx, visitorId),
			cursor,
		),
});
