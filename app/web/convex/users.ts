import { v } from "convex/values";
import {
	internalMutation,
	internalQuery,
	mutation,
	query,
} from "./_generated/server";
import {
	AUTH_REQUIRED_MESSAGE,
	findActorIdForIdentity,
	upsertUserForIdentity,
} from "./model/actor";
import { visitorError } from "./model/validators";

const currentUserValidator = v.object({
	userId: v.id("users"),
	email: v.optional(v.string()),
	name: v.optional(v.string()),
	image: v.optional(v.string()),
});

/**
 * Provisions or updates the authenticated caller's application-owned `users`
 * row and returns its stable `userId`. Called once by the frontend auth gate
 * right after sign-in so all subsequent queries resolve the canonical `userId`.
 */
export const ensureCurrentUser = mutation({
	args: {},
	returns: currentUserValidator,
	handler: async (ctx) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) {
			throw visitorError("Unauthenticated", AUTH_REQUIRED_MESSAGE);
		}
		const userId = await upsertUserForIdentity(ctx, identity);
		const user = await ctx.db.get(userId);
		return {
			userId,
			...(user?.email !== undefined ? { email: user.email } : {}),
			...(user?.name !== undefined ? { name: user.name } : {}),
			...(user?.image !== undefined ? { image: user.image } : {}),
		};
	},
});

/** Returns the signed-in caller's profile and canonical `userId`, or `null`. */
export const current = query({
	args: {},
	returns: v.union(v.null(), currentUserValidator),
	handler: async (ctx) => {
		const identity = await ctx.auth.getUserIdentity();
		if (!identity) return null;
		const user = await ctx.db
			.query("users")
			.withIndex("by_token_identifier", (q) =>
				q.eq("tokenIdentifier", identity.tokenIdentifier),
			)
			.unique();
		if (!user) return null;
		return {
			userId: user._id,
			...(user.email !== undefined ? { email: user.email } : {}),
			...(user.name !== undefined ? { name: user.name } : {}),
			...(user.image !== undefined ? { image: user.image } : {}),
		};
	},
});

export const actorIdForTokenIdentifier = internalQuery({
	args: { tokenIdentifier: v.string() },
	returns: v.union(v.null(), v.string()),
	handler: (ctx, { tokenIdentifier }) =>
		findActorIdForIdentity(ctx, tokenIdentifier),
});

export const ensureUserForTokenIdentity = internalMutation({
	args: {
		tokenIdentifier: v.string(),
		email: v.optional(v.string()),
		emailVerified: v.optional(v.boolean()),
		name: v.optional(v.string()),
		pictureUrl: v.optional(v.string()),
	},
	returns: v.string(),
	handler: (ctx, args) =>
		upsertUserForIdentity(ctx, {
			tokenIdentifier: args.tokenIdentifier,
			issuer: "",
			subject: "",
			...(args.email !== undefined ? { email: args.email } : {}),
			...(args.emailVerified !== undefined
				? { emailVerified: args.emailVerified }
				: {}),
			...(args.name !== undefined ? { name: args.name } : {}),
			...(args.pictureUrl !== undefined
				? { pictureUrl: args.pictureUrl }
				: {}),
		}),
});
