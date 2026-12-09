import { defineTable } from "convex/server";
import { v } from "convex/values";

/**
 * Application-owned user accounts, keyed independently of the auth provider.
 *
 * Every per-user row (`visitorEncounters`, `scrollProgress`, `scrolls.owner`,
 * `sections.owner`, etc.) stores this table's `_id` as its actor key. Switching
 * from Better Auth to WorkOS or Clerk later links the new `tokenIdentifier` by
 * verified `email` without migrating a single domain row.
 */
export const userTables = {
	users: defineTable({
		/** Convex `identity.tokenIdentifier` for the currently linked auth provider. */
		tokenIdentifier: v.string(),
		/** Normalized lowercase email address when provided by the identity provider. */
		email: v.optional(v.string()),
		name: v.optional(v.string()),
		image: v.optional(v.string()),
		createdAt: v.number(),
		updatedAt: v.number(),
	})
		.index("by_token_identifier", ["tokenIdentifier"])
		.index("by_email", ["email"]),
};
