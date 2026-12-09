import { v } from "convex/values";
import { env, query } from "./_generated/server";

/**
 * Deployment env flags, declared in convex.config.ts, that open anonymous
 * entry points. Local dev sets them (tooling/sync-convex-env.sh); a hosted
 * deployment leaves them unset so every public entry point requires a
 * verified signed-in user.
 */

/** Global wipes run only where `TF_ADMIN=1`. */
export function adminEnabled(): boolean {
	return env.TF_ADMIN === "1";
}

/** Inspection capture is honoured only where `TF_INSPECTION=1`. */
export function inspectionEnabled(): boolean {
	return env.TF_INSPECTION === "1";
}

/** Luna ahead precomputation runs unless `TF_LUNA_AHEAD=0`. */
export function lunaAheadEnabled(): boolean {
	return env.TF_LUNA_AHEAD !== "0";
}

/**
 * Unauthenticated `visitorId` calls are allowed only where
 * `TF_ALLOW_ANONYMOUS=1` (local dev, offline desktop, unit tests).
 */
export function anonymousAllowed(): boolean {
	return env.TF_ALLOW_ANONYMOUS === "1";
}

/** Hosted deployments require Better Auth (or a later OIDC provider) sign-in. */
export function authRequired(): boolean {
	return !anonymousAllowed();
}

export function requireAdmin(): void {
	if (!adminEnabled())
		throw new Error("Global wipes are disabled on this deployment.");
}

export const get = query({
	args: {},
	returns: v.object({
		admin: v.boolean(),
		inspection: v.boolean(),
		authRequired: v.boolean(),
	}),
	handler: () => ({
		admin: adminEnabled(),
		inspection: inspectionEnabled(),
		authRequired: authRequired(),
	}),
});
