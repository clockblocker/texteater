import { v } from "convex/values";
import { assertIdentifier } from "../server/identifiers";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation } from "./_generated/server";
import { requireMutationActorId } from "./model/actor";
import { visitorError } from "./model/coreValidators";

const MAX_PERSONAL_ANNOTATION_LENGTH = 20_000;

function assertPersonalAnnotation(text: string): void {
	if (text.length > MAX_PERSONAL_ANNOTATION_LENGTH) {
		throw visitorError(
			"InvalidInput",
			"Personal Annotation must contain at most 20,000 characters.",
		);
	}
}

type PersonalAnnotationCtx = QueryCtx | MutationCtx;

export async function findPersonalAnnotation(
	ctx: PersonalAnnotationCtx,
	visitorId: string,
	readingId: Id<"readings">,
) {
	return ctx.db
		.query("personalAnnotations")
		.withIndex("by_visitor_id_and_reading_id", (q) =>
			q.eq("visitorId", visitorId).eq("readingId", readingId),
		)
		.unique();
}

export async function loadPersonalAnnotation(
	ctx: QueryCtx,
	visitorId: string,
	readingId: Id<"readings">,
): Promise<string> {
	assertIdentifier(visitorId, "visitorId");
	return (
		(await findPersonalAnnotation(ctx, visitorId, readingId))?.text ?? ""
	);
}

export const update = mutation({
	args: {
		visitorId: v.optional(v.string()),
		readingId: v.id("readings"),
		text: v.string(),
	},
	returns: v.string(),
	handler: async (ctx, { visitorId, readingId, text }) => {
		const actorId = await requireMutationActorId(ctx, visitorId);
		assertPersonalAnnotation(text);
		const [reading, existing] = await Promise.all([
			ctx.db.get(readingId),
			findPersonalAnnotation(ctx, actorId, readingId),
		]);
		if (!reading) {
			throw new Error("Reading does not exist.");
		}
		if (text.trim().length === 0) {
			if (existing) await ctx.db.delete(existing._id);
			return "";
		}
		const value = {
			visitorId: actorId,
			readingId,
			text,
			updatedAt: Date.now(),
		};
		if (existing) await ctx.db.replace(existing._id, value);
		else await ctx.db.insert("personalAnnotations", value);
		return text;
	},
});
