import { initializeTheme } from "lego";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { hasAuthCallbackParams } from "@/lib/auth-client";
import { initializeMotionPreference } from "@/lib/motion-preference-storage";
import { migrateLegacyLocalStorageKey } from "@/lib/storage-migration";

import "./index.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
	throw new Error("The #root element is required to mount Textfresser.");
}

migrateLegacyLocalStorageKey("tf-demo-theme", "textfresser-theme");
initializeTheme({ defaultTheme: "dark", storageKey: "textfresser-theme" });
initializeMotionPreference();

function collectBuiltAssetUrls(): string[] {
	const origin = window.location.origin;
	const urls = new Set<string>();
	const addIfAsset = (raw: string | null | undefined) => {
		if (!raw) return;
		try {
			const parsed = new URL(raw, window.location.href);
			if (
				parsed.origin === origin &&
				parsed.pathname.startsWith("/assets/")
			) {
				urls.add(parsed.href);
			}
		} catch {
			// Ignore malformed URLs.
		}
	};
	for (const element of document.querySelectorAll<HTMLScriptElement>(
		"script[src]",
	)) {
		addIfAsset(element.src);
	}
	for (const element of document.querySelectorAll<HTMLLinkElement>(
		'link[rel="stylesheet"][href], link[rel="modulepreload"][href]',
	)) {
		addIfAsset(element.href);
	}
	if (typeof performance !== "undefined" && performance.getEntriesByType) {
		for (const entry of performance.getEntriesByType("resource")) {
			addIfAsset(entry.name);
		}
	}
	return [...urls];
}

if (import.meta.env.PROD && "serviceWorker" in navigator) {
	const warmActiveServiceWorker = (
		registration: ServiceWorkerRegistration,
	) => {
		const urls = collectBuiltAssetUrls();
		if (urls.length === 0) return;
		registration.active?.postMessage({
			type: "tf-sw:warm-assets",
			urls,
		});
	};
	const registerServiceWorker = () => {
		void navigator.serviceWorker
			.register("/sw.js")
			.then(() => navigator.serviceWorker.ready)
			.then(warmActiveServiceWorker)
			.catch(() => {
				// Progressive enhancement: ignore environments where SW registration is blocked.
			});
	};
	if (document.readyState === "complete") {
		registerServiceWorker();
	} else {
		window.addEventListener("load", registerServiceWorker, { once: true });
	}
}

// DEV-only Motion Workbench stage (`/__motion/<scene>`): zero production
// bundle bytes, zero Convex/Auth bootstrap, full app styles & tokens.
if (import.meta.env.DEV && window.location.pathname.startsWith("/__motion")) {
	const root = createRoot(rootElement);
	void import("@/devtools/motion-workbench/workbench-app").then(
		({ MotionWorkbenchApp }) => {
			root.render(
				<StrictMode>
					<MotionWorkbenchApp />
				</StrictMode>,
			);
		},
	);
} else {
	// The path is the workspace's Address (ADR 0015); the workspace reads it once
	// the app loads, and spells its own back into it. Nothing lives in the query
	// or the hash, except transient Better Auth OAuth callback parameters which
	// `crossDomainClient()` exchanges and removes during bootstrap.
	window.history.scrollRestoration = "manual";
	if (
		(window.location.search !== "" &&
			!hasAuthCallbackParams(window.location.search)) ||
		window.location.hash !== ""
	) {
		window.history.replaceState(
			window.history.state,
			"",
			hasAuthCallbackParams(window.location.search)
				? `${window.location.pathname}${window.location.search}`
				: window.location.pathname,
		);
	}

	const root = createRoot(rootElement);
	void Promise.all([
		import("./App"),
		import("@/components/app-provider"),
	]).then(([{ default: App }, { AppProvider }]) => {
		root.render(
			<StrictMode>
				<AppProvider>
					<App />
				</AppProvider>
			</StrictMode>,
		);
	});
}
