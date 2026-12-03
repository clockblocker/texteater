import { initializeTheme } from "lego";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { initializeMotionPreference } from "@/lib/motion-preference-storage";

import "./index.css";

if (import.meta.env.DEV && import.meta.env.VITE_TF_MOUSE_TRACE === "1") {
	const { startMouseTrace } = await import("./devtools/mouse-trace");
	const stopMouseTrace = startMouseTrace();
	import.meta.hot?.dispose(stopMouseTrace);
}

const rootElement = document.getElementById("root");

if (!rootElement) {
	throw new Error("The #root element is required to mount tf-demo.");
}

initializeTheme({ defaultTheme: "dark", storageKey: "tf-demo-theme" });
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

// The path is the workspace's Address (tf-demo ADR 0015), or in development
// a Playground page; the workspace reads it once the app loads, and spells
// its own back into it. Nothing lives in the query or the hash. Scroll
// positions belong to the Sheets, never to an entry.
window.history.scrollRestoration = "manual";
if (window.location.search !== "" || window.location.hash !== "") {
	window.history.replaceState(
		window.history.state,
		"",
		window.location.pathname,
	);
}

const root = createRoot(rootElement);
void Promise.all([import("./App"), import("@/components/app-provider")]).then(
	([{ default: App }, { AppProvider }]) => {
		root.render(
			<StrictMode>
				<AppProvider>
					<App />
				</AppProvider>
			</StrictMode>,
		);
	},
);
