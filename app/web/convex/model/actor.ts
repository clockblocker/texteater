import type { UserIdentity } from "convex/server";
import { assertIdentifier } from "../../server/identifiers";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx, MutationCtx, QueryCtx } from "../_generated/server";
import { anonymousAllowed } from "../deploymentFlags";
import { visitorError } from "./coreValidators";

export const AUTH_REQUIRED_MESSAGE = "Sign in to continue.";

function normalizeEmail(email: string | undefined): string | undefined {
	if (!email) return undefined;
	const trimmed = email.trim().toLowerCase();
	return trimmed.length > 0 ? trimmed : undefined;
}

type UserProfileFields = {
	readonly email?: string;
	readonly name?: string;
	readonly image?: string;
};

function profilePatchFor(
	existing: UserProfileFields,
	incoming: UserProfileFields,
	updatedAt: number,
): (UserProfileFields & { readonly updatedAt: number }) | null {
	const emailChanged =
		incoming.email !== undefined && existing.email !== incoming.email;
	const nameChanged =
		incoming.name !== undefined && existing.name !== incoming.name;
	const imageChanged =
		incoming.image !== undefined && existing.image !== incoming.image;
	if (!emailChanged && !nameChanged && !imageChanged) return null;
	return {
		...(emailChanged ? { email: incoming.email } : {}),
		...(nameChanged ? { name: incoming.name } : {}),
		...(imageChanged ? { image: incoming.image } : {}),
		updatedAt,
	};
}

/**
 * Ensures an application-owned `users` row exists for the verified JWT
 * identity and returns its stable `_id`.
 *
 * When migrating from Better Auth to WorkOS or Clerk later, a user signing in
 * with the same verified email is automatically linked to their existing
 * `users` row so all owned books, pastes, progress, and encounters stay intact.
 */
export async function upsertUserForIdentity(
	ctx: MutationCtx,
	identity: UserIdentity,
): Promise<Id<"users">> {
	const now = Date.now();
	const email = normalizeEmail(identity.email);
	const name = identity.name?.trim() || undefined;
	const image = identity.pictureUrl?.trim() || undefined;
	const profile: UserProfileFields = {
		...(email !== undefined ? { email } : {}),
		...(name !== undefined ? { name } : {}),
		...(image !== undefined ? { image } : {}),
	};

	const existingByToken = await ctx.db
		.query("users")
		.withIndex("by_token_identifier", (q) =>
			q.eq("tokenIdentifier", identity.tokenIdentifier),
		)
		.unique();
	if (existingByToken) {
		const patch = profilePatchFor(existingByToken, profile, now);
		if (patch) await ctx.db.patch(existingByToken._id, patch);
		return existingByToken._id;
	}

	if (email && identity.emailVerified) {
		const existingByEmail = await ctx.db
			.query("users")
			.withIndex("by_email", (q) => q.eq("email", email))
			.unique();
		if (existingByEmail) {
			await ctx.db.patch(existingByEmail._id, {
				tokenIdentifier: identity.tokenIdentifier,
				...profile,
				updatedAt: now,
			});
			return existingByEmail._id;
		}
	}

	return ctx.db.insert("users", {
		tokenIdentifier: identity.tokenIdentifier,
		...profile,
		createdAt: now,
		updatedAt: now,
	});
}

/**
 * Looks up the application-owned actor ID for a verified JWT identity inside a
 * read-only query. Returns `null` only if the user signed in and
 * `users.ensureCurrentUser` has not run yet.
 */
export async function findActorIdForIdentity(
	ctx: QueryCtx,
	tokenIdentifier: string,
): Promise<string | null> {
	const user = await ctx.db
		.query("users")
		.withIndex("by_token_identifier", (q) =>
			q.eq("tokenIdentifier", tokenIdentifier),
		)
		.unique();
	return user ? user._id : null;
}

/**
 * Resolves the canonical server-verified actor ID inside a query.
 *
 * - Authenticated callers ALWAYS use their own `users._id` (any client-supplied
 *   `visitorId` is ignored, preventing spoofing).
 * - Unauthenticated callers are rejected unless `TF_ALLOW_ANONYMOUS=1` is set
 *   (local dev / offline desktop / unit tests), in which case a validated
 *   `visitorId` is accepted.
 */
export async function requireQueryActorId(
	ctx: QueryCtx,
	clientVisitorId?: string,
): Promise<string> {
	const identity = await ctx.auth.getUserIdentity();
	if (identity) {
		const userId = await findActorIdForIdentity(
			ctx,
			identity.tokenIdentifier,
		);
		if (userId) return userId;
		// Account is authenticated but `users.ensureCurrentUser` has not
		// committed yet; fall back to `tokenIdentifier` only until the first
		// mutation creates the `users` row, or callers gate on `ensureCurrentUser`.
		return identity.tokenIdentifier;
	}
	if (anonymousAllowed() && clientVisitorId !== undefined) {
		assertIdentifier(clientVisitorId, "visitorId");
		return clientVisitorId;
	}
	throw visitorError("Unauthenticated", AUTH_REQUIRED_MESSAGE);
}

/**
 * Resolves the canonical server-verified actor ID inside a mutation,
 * provisioning the `users` row on first write if needed.
 */
export async function requireMutationActorId(
	ctx: MutationCtx,
	clientVisitorId?: string,
): Promise<string> {
	const identity = await ctx.auth.getUserIdentity();
	if (identity) {
		return upsertUserForIdentity(ctx, identity);
	}
	if (anonymousAllowed() && clientVisitorId !== undefined) {
		assertIdentifier(clientVisitorId, "visitorId");
		return clientVisitorId;
	}
	throw visitorError("Unauthenticated", AUTH_REQUIRED_MESSAGE);
}

/**
 * Resolves the canonical server-verified actor ID inside an action (`"use node"`
 * or isolate). Never trusts a client-supplied `visitorId` when authenticated,
 * and rejects unauthenticated calls unless `TF_ALLOW_ANONYMOUS=1`.
 */
export async function requireActionActorId(
	ctx: ActionCtx,
	clientVisitorId?: string,
): Promise<string> {
	const identity = await ctx.auth.getUserIdentity();
	if (identity) {
		const existing: string | null = await ctx.runQuery(
			internal.users.actorIdForTokenIdentifier,
			{ tokenIdentifier: identity.tokenIdentifier },
		);
		if (existing) return existing;
		return ctx.runMutation(internal.users.ensureUserForTokenIdentity, {
			tokenIdentifier: identity.tokenIdentifier,
			...(identity.email !== undefined ? { email: identity.email } : {}),
			...(identity.emailVerified !== undefined
				? { emailVerified: identity.emailVerified }
				: {}),
			...(identity.name !== undefined ? { name: identity.name } : {}),
			...(identity.pictureUrl !== undefined
				? { pictureUrl: identity.pictureUrl }
				: {}),
		});
	}
	if (anonymousAllowed() && clientVisitorId !== undefined) {
		assertIdentifier(clientVisitorId, "visitorId");
		return clientVisitorId;
	}
	throw visitorError("Unauthenticated", AUTH_REQUIRED_MESSAGE);
}

/**
 * Ensures the caller is authenticated (or in local anonymous mode) for public
 * read endpoints that return purely shared dictionary/note data.
 */
export async function requireSignedInOrAnonymous(
	ctx: QueryCtx | MutationCtx | ActionCtx,
): Promise<void> {
	if (anonymousAllowed()) return;
	const identity = await ctx.auth.getUserIdentity();
	if (!identity) {
		throw visitorError("Unauthenticated", AUTH_REQUIRED_MESSAGE);
	}
}
