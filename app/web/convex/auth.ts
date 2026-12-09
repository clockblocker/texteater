import { createClient, type GenericCtx } from "@convex-dev/better-auth";
import { convex, crossDomain } from "@convex-dev/better-auth/plugins";
import { betterAuth } from "better-auth/minimal";
import type { HttpRouter } from "convex/server";
import { components } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import { env } from "./_generated/server";
import authConfig from "./auth.config";

const DEFAULT_DEV_SITE_URL = "http://localhost:5173";

const authComponent = createClient<DataModel>(components.betterAuth);

/**
 * Constructs a request-scoped Better Auth instance backed by the Convex
 * component adapter. Configured with Google OAuth only (zero password hashes
 * to migrate when later switching to WorkOS or Clerk).
 */
function createAuth(ctx: GenericCtx<DataModel>) {
	const siteUrl = env.SITE_URL ?? DEFAULT_DEV_SITE_URL;
	const googleClientId = env.GOOGLE_CLIENT_ID;
	const googleClientSecret = env.GOOGLE_CLIENT_SECRET;
	const secret = env.BETTER_AUTH_SECRET;

	return betterAuth({
		baseURL: env.CONVEX_SITE_URL,
		...(secret ? { secret } : {}),
		trustedOrigins: [siteUrl],
		database: authComponent.adapter(ctx),
		...(googleClientId && googleClientSecret
			? {
					socialProviders: {
						google: {
							clientId: googleClientId,
							clientSecret: googleClientSecret,
						},
					},
				}
			: {}),
		plugins: [crossDomain({ siteUrl }), convex({ authConfig })],
	});
}

/** Mounts Better Auth's cross-domain HTTP endpoints on the Convex HTTP router. */
export function registerAuthRoutes(http: HttpRouter): void {
	authComponent.registerRoutes(http, createAuth, { cors: true });
}
