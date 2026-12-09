import { v } from "convex/values";
import { assertIdentifier } from "../server/identifiers";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation } from "./_generated/server";
import { requireMutationActorId } from "./model/actor";
import { visitorError } from "./model/coreValidators";

const MAX_CONCEPT_ANNOTATION_LENGTH = 20_000;

function assertConceptAnnotation(text: string): void {
	if (text.length > MAX_CONCEPT_ANNOTATION_LENGTH) {
		throw visitorError(
			"InvalidInput",
			"Personal note must contain at most 20,000 characters.",
		);
	}
}

type ConceptAnnotationCtx = QueryCtx | MutationCtx;

export async function findConceptAnnotation(
	ctx: ConceptAnnotationCtx,
	visitorId: string,
	guideId: string,
) {
	return ctx.db
		.query("conceptAnnotations")
		.withIndex("by_visitor_id_and_guide_id", (q) =>
			q.eq("visitorId", visitorId).eq("guideId", guideId),
		)
		.unique();
}

export async function loadConceptAnnotation(
	ctx: QueryCtx,
	visitorId: string | undefined,
	guideId: string,
): Promise<string> {
	if (!visitorId) return "";
	assertIdentifier(visitorId, "visitorId");
	return (await findConceptAnnotation(ctx, visitorId, guideId))?.text ?? "";
}

/**
 * Saves or clears one Visitor's personal note on an Authored Guide or Grammar
 * Reference Category Hub (ADR 0060). Blank text deletes the row.
 */
export const update = mutation({
	args: {
		visitorId: v.optional(v.string()),
		guideId: v.string(),
		text: v.string(),
	},
	returns: v.string(),
	handler: async (ctx, { visitorId, guideId, text }) => {
		const actorId = await requireMutationActorId(ctx, visitorId);
		assertConceptAnnotation(text);
		const existing = await findConceptAnnotation(ctx, actorId, guideId);
		if (text.trim().length === 0) {
			if (existing) await ctx.db.delete(existing._id);
			return "";
		}
		const value = {
			visitorId: actorId,
			guideId,
			text,
			updatedAt: Date.now(),
		};
		if (existing) await ctx.db.replace(existing._id, value);
		else await ctx.db.insert("conceptAnnotations", value);
		return text;
	},
});
