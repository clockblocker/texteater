import betterAuth from "@convex-dev/better-auth/convex.config.js";
import rateLimiter from "@convex-dev/rate-limiter/convex.config.js";
import { defineApp } from "convex/server";
import { v } from "convex/values";

const app = defineApp({
	env: {
		/** "1" allows the global wipes: clearing shared data, stripping analyses. */
		TF_ADMIN: v.optional(v.string()),
		/** "1" honours requests to capture Resolution Inspector records. */
		TF_INSPECTION: v.optional(v.string()),
		/**
		 * "1" permits unauthenticated anonymous `visitorId` calls (local dev,
		 * offline `tf-desktop`, and unit tests). Never set on a hosted
		 * deployment, where every public entry point requires a signed-in user.
		 */
		TF_ALLOW_ANONYMOUS: v.optional(v.string()),
		/** Better Auth signing secret (32+ random bytes, base64). */
		BETTER_AUTH_SECRET: v.optional(v.string()),
		/** Frontend origin allowed for Better Auth cross-domain callbacks (e.g. https://app.example.com). */
		SITE_URL: v.optional(v.string()),
		/** Google OAuth 2.0 Web Client ID for Better Auth social sign-in. */
		GOOGLE_CLIENT_ID: v.optional(v.string()),
		/** Google OAuth 2.0 Web Client Secret for Better Auth social sign-in. */
		GOOGLE_CLIENT_SECRET: v.optional(v.string()),
		/** The TypeSafe key that Dumgen asks jev with, at intake and on a click. */
		TYPESAFE_API_KEY: v.optional(v.string()),
		/** The OpenAI key that Dumgen's `resolve.grammar`, `resolve.reading` and `knowledge.produce` write with through Luna. */
		OPENAI_API_KEY: v.optional(v.string()),
		/**
		 * "1" runs Knowledge production with Dumgen's `knowledge.produce`
		 * (#887); unset, a Knowledge run fails and calls no model. The user
		 * turns it on once they rule on shipping it.
		 */
		TF_KNOWLEDGE_PRODUCTION: v.optional(v.string()),
		/**
		 * Each model call's deadline on a click, in milliseconds; 15 s
		 * when unset (#858, #1327).
		 */
		CLICK_CALL_DEADLINE_MS: v.optional(v.string()),
		/**
		 * Optional OpenAI model override for `segment.inUnits`'s syntactic
		 * proposer (Dumgen ADR 0010); uses Dumgen's default when unset.
		 */
		TF_SEGMENT_PROPOSER_MODEL: v.optional(v.string()),
		/**
		 * Optional reasoning effort override for `segment.inUnits`'s syntactic
		 * proposer (`none`, `low`, `medium`, `high`); uses Dumgen's default
		 * when unset.
		 */
		TF_SEGMENT_PROPOSER_EFFORT: v.optional(v.string()),
		/**
		 * `"0"` disables asking Luna requests ahead of clicks
		 * (`lunaAheadBatchActions.submit`), e.g. during offline bulk seeding;
		 * enabled when unset.
		 */
		TF_LUNA_AHEAD: v.optional(v.string()),
	},
});
app.use(betterAuth);
app.use(rateLimiter);

export default app;
