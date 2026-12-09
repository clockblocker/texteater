import {
	convexClient,
	crossDomainClient,
} from "@convex-dev/better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

function readAuthSiteUrl(): string | undefined {
	const raw = import.meta.env.VITE_CONVEX_SITE_URL;
	if (typeof raw !== "string") return undefined;
	const trimmed = raw.trim();
	return trimmed.length > 0 ? trimmed : undefined;
}

export const AUTH_SITE_URL = readAuthSiteUrl();

/**
 * Better Auth client configured for cross-domain SPA authentication against
 * Convex's HTTP site origin (`VITE_CONVEX_SITE_URL`, e.g. `https://auth.example.com`).
 *
 * When `VITE_CONVEX_SITE_URL` is unset (local offline desktop / anonymous dev),
 * `AppProvider` stays on plain `ConvexProvider` and never invokes this client.
 */
export const authClient = createAuthClient({
	baseURL:
		AUTH_SITE_URL ??
		(typeof window !== "undefined"
			? window.location.origin
			: "http://localhost:3211"),
	plugins: [convexClient(), crossDomainClient()],
});

/**
 * Returns true when the current URL carries a Better Auth cross-domain
 * callback query parameter (`ott`, `code`, `state`, or `error`) that must not
 * be stripped before `crossDomainClient()` exchanges it for a session.
 */
export function hasAuthCallbackParams(search: string): boolean {
	if (search === "") return false;
	const params = new URLSearchParams(search);
	return (
		params.has("ott") ||
		params.has("code") ||
		params.has("state") ||
		params.has("error")
	);
}
