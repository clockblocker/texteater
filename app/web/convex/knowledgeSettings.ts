import { v } from "convex/values";
import { assertIdentifier } from "../server/identifiers";
import type { KnowledgePreferences } from "../shared/knowledge-preferences";
import { DEFAULT_KNOWLEDGE_SETTINGS } from "../shared/knowledge-preferences";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { internalQuery, mutation, query } from "./_generated/server";
import { requireMutationActorId, requireQueryActorId } from "./model/actor";
import { knowledgeSettingsValidator } from "./model/coreValidators";
import {
	loadRelationPublicationAuthorization,
	publicationAuthorizationValidator,
} from "./relationPublication";

export function defaultKnowledgeSettings(): KnowledgePreferences {
	return {
		...DEFAULT_KNOWLEDGE_SETTINGS,
		translations: { ...DEFAULT_KNOWLEDGE_SETTINGS.translations },
		semanticRelations: { ...DEFAULT_KNOWLEDGE_SETTINGS.semanticRelations },
	};
}

export async function loadKnowledgeSettings(
	ctx: QueryCtx | MutationCtx,
	visitorId: string,
): Promise<KnowledgePreferences> {
	assertIdentifier(visitorId, "visitorId");
	const stored = await ctx.db
		.query("knowledgeSettings")
		.withIndex("by_visitor_id", (q) => q.eq("visitorId", visitorId))
		.unique();
	return stored ? stored.settings : defaultKnowledgeSettings();
}

export const get = query({
	args: { visitorId: v.optional(v.string()) },
	returns: knowledgeSettingsValidator,
	handler: async (ctx, { visitorId }) =>
		loadKnowledgeSettings(ctx, await requireQueryActorId(ctx, visitorId)),
});

/**
 * What an action needs to draft Knowledge for one Visitor: their settings and
 * the relation-publication authorization, read as one snapshot in one hop.
 */
export const getDraftContext = internalQuery({
	args: { visitorId: v.string() },
	returns: v.object({
		settings: knowledgeSettingsValidator,
		authorization: publicationAuthorizationValidator,
	}),
	handler: async (ctx, { visitorId }) => {
		const [settings, authorization] = await Promise.all([
			loadKnowledgeSettings(ctx, visitorId),
			loadRelationPublicationAuthorization(ctx),
		]);
		return { settings, authorization };
	},
});

export const update = mutation({
	args: {
		visitorId: v.optional(v.string()),
		settings: knowledgeSettingsValidator,
	},
	returns: knowledgeSettingsValidator,
	handler: async (ctx, { visitorId, settings }) => {
		const actorId = await requireMutationActorId(ctx, visitorId);
		const existing = await ctx.db
			.query("knowledgeSettings")
			.withIndex("by_visitor_id", (q) => q.eq("visitorId", actorId))
			.unique();
		const value = {
			visitorId: actorId,
			settings,
			updatedAt: Date.now(),
		};
		if (existing) await ctx.db.replace(existing._id, value);
		else await ctx.db.insert("knowledgeSettings", value);
		return settings;
	},
});
