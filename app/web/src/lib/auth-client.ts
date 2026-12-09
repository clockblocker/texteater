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

export const DESKTOP_CONVEX_URL = readDesktopConvexUrl();

function readDesktopConvexUrl(): string | undefined {
	if (typeof window === "undefined") return undefined;
	const bridge = (window as { tfDesktop?: { convexUrl?: string } }).tfDesktop;
	return typeof bridge?.convexUrl === "string" && bridge.convexUrl.length > 0
		? bridge.convexUrl
		: undefined;
}

/**
 * Better Auth client configured for cross-domain SPA authentication against
 * Convex's HTTP site origin (`VITE_CONVEX_SITE_URL`, e.g. `https://auth.example.com`).
 *
 * Desktop and unconfigured anonymous dev use plain ConvexProvider. Do not
 * construct a web auth client for Electron's custom origin.
 */
const authSiteUrl = DESKTOP_CONVEX_URL ? undefined : readAuthSiteUrl();
export const authClient = authSiteUrl
	? createAuthClient({
			baseURL: authSiteUrl,
			plugins: [convexClient(), crossDomainClient()],
		})
	: null;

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
