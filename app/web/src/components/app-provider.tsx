import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import { ConvexQueryClient } from "@convex-dev/react-query";
import { RegistryProvider } from "@effect/atom-react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import {
	type ThemePreset,
	ThemeProvider,
	TooltipProvider,
	useTheme,
} from "lego";
import { type ReactNode, useEffect } from "react";
import { AUTH_SITE_URL, authClient } from "@/lib/auth-client";
import { MotionPreferenceSync } from "@/lib/motion-preference";
import {
	connectOfflineReadingCache,
	createOfflineReadingCache,
} from "@/lib/offline-reading-cache";

const THEME_COLOR_BY_PRESET: Readonly<Record<ThemePreset, string>> = {
	crisp: "#fcfcfb",
	paper: "#f7f2e7",
	slate: "#1e2228",
	ink: "#171615",
};

function syncThemeColorMeta(
	theme: "dark" | "light" | "system",
	resolvedPreset: ThemePreset,
	lightPreset: ThemePreset,
	darkPreset: ThemePreset,
): void {
	if (typeof document === "undefined") return;
	const tags = Array.from(
		document.head.querySelectorAll<HTMLMetaElement>(
			'meta[name="theme-color"]',
		),
	);
	const activeColor = THEME_COLOR_BY_PRESET[resolvedPreset];

	if (tags.length === 0) {
		const meta = document.createElement("meta");
		meta.name = "theme-color";
		meta.content = activeColor;
		document.head.appendChild(meta);
		return;
	}

	if (theme === "system") {
		for (const tag of tags) {
			if (tag.media.includes("light")) {
				tag.content = THEME_COLOR_BY_PRESET[lightPreset];
			} else if (tag.media.includes("dark")) {
				tag.content = THEME_COLOR_BY_PRESET[darkPreset];
			} else {
				tag.content = activeColor;
			}
		}
		return;
	}

	for (const tag of tags) {
		tag.content = activeColor;
	}
}

function ThemeColorSync(): null {
	const { theme, resolvedPreset, lightPreset, darkPreset } = useTheme();
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- syncs document.head theme-color meta tags with the active ThemeProvider preset
	useEffect(() => {
		syncThemeColorMeta(theme, resolvedPreset, lightPreset, darkPreset);
	}, [theme, resolvedPreset, lightPreset, darkPreset]);
	return null;
}

type DesktopBridge = {
	readonly convexUrl?: string;
};

function readDesktopConvexUrl(): string | undefined {
	if (typeof window === "undefined") return undefined;
	const bridge = (window as { tfDesktop?: DesktopBridge }).tfDesktop;
	return typeof bridge?.convexUrl === "string" && bridge.convexUrl.length > 0
		? bridge.convexUrl
		: undefined;
}

function requireConvexUrl() {
	const convexUrl = readDesktopConvexUrl() ?? import.meta.env.VITE_CONVEX_URL;

	if (!convexUrl) {
		throw new Error(
			"VITE_CONVEX_URL is not set. Start the app with `bun run dev` so Convex can configure the local deployment.",
		);
	}

	return convexUrl;
}

const desktopConvexUrl = readDesktopConvexUrl();
const convexClient = new ConvexReactClient(requireConvexUrl());
const useBetterAuthProvider =
	desktopConvexUrl === undefined && AUTH_SITE_URL !== undefined;
type AdapterClient = ConstructorParameters<typeof ConvexQueryClient>[0];

// Bun 1.3.0 gives the adapter's Convex peer and the app's Convex install
// distinct private type identities. At runtime this is deliberately the one
// top-level client shared by the adapter, provider, queries, and actions.
const convexQueryClient = new ConvexQueryClient(
	convexClient as unknown as AdapterClient,
);
const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			queryKeyHashFn: convexQueryClient.hashFn(),
			queryFn: convexQueryClient.queryFn(),
			gcTime: 10_000,
		},
	},
});

const offlineReadingCache = createOfflineReadingCache();
convexQueryClient.connect(queryClient);
connectOfflineReadingCache(queryClient, offlineReadingCache);

/** Clears both in-memory TanStack Query cache and IndexedDB reading snapshots (e.g. on sign-out). */
export async function clearClientCachesOnSignOut(): Promise<void> {
	queryClient.clear();
	await offlineReadingCache.clear();
}

export function AppProvider({ children }: { children: ReactNode }) {
	const inner = (
		<QueryClientProvider client={queryClient}>
			<ThemeProvider defaultTheme="dark" storageKey="textfresser-theme">
				<ThemeColorSync />
				<TooltipProvider>{children}</TooltipProvider>
			</ThemeProvider>
		</QueryClientProvider>
	);

	// The atom registry is outermost so every subtree, Convex-backed or not,
	// shares one registry and its lifetime is the app's.
	return (
		<RegistryProvider>
			<MotionPreferenceSync />
			{useBetterAuthProvider ? (
				<ConvexBetterAuthProvider
					client={convexClient}
					authClient={authClient}
				>
					{inner}
				</ConvexBetterAuthProvider>
			) : (
				<ConvexProvider client={convexClient}>{inner}</ConvexProvider>
			)}
		</RegistryProvider>
	);
}
