const CACHE_NAME = "textfresser-shell-v1";
const PRECACHE_URLS = [
	"/",
	"/manifest.webmanifest",
	"/icons/icon.svg",
	"/icons/icon-192.png",
	"/icons/icon-512.png",
	"/icons/apple-touch-icon.png",
];

function isCacheableStaticAsset(pathname) {
	return (
		pathname.startsWith("/assets/") ||
		pathname.startsWith("/icons/") ||
		pathname === "/manifest.webmanifest"
	);
}

self.addEventListener("install", (event) => {
	event.waitUntil(
		caches
			.open(CACHE_NAME)
			.then((cache) => cache.addAll(PRECACHE_URLS))
			.then(() => self.skipWaiting()),
	);
});

self.addEventListener("activate", (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(
					keys
						.filter((key) => key !== CACHE_NAME)
						.map((key) => caches.delete(key)),
				),
			)
			.then(() => self.clients.claim()),
	);
});

self.addEventListener("message", (event) => {
	const data = event.data;
	if (data?.type !== "tf-sw:warm-assets") return;
	if (!Array.isArray(data.urls) || data.urls.length === 0) return;

	const assetUrls = [];
	const seen = new Set();
	for (const raw of data.urls) {
		if (typeof raw !== "string") continue;
		try {
			const parsed = new URL(raw, self.location.origin);
			if (
				parsed.origin === self.location.origin &&
				parsed.pathname.startsWith("/assets/") &&
				!seen.has(parsed.href)
			) {
				seen.add(parsed.href);
				assetUrls.push(parsed.href);
			}
		} catch {
			// Ignore malformed asset URLs.
		}
	}
	if (assetUrls.length === 0) return;

	event.waitUntil(
		caches
			.open(CACHE_NAME)
			.then(async (cache) => {
				const missing = [];
				for (const assetUrl of assetUrls) {
					const hit = await cache.match(assetUrl, {
						ignoreVary: true,
					});
					if (!hit) missing.push(assetUrl);
				}
				if (missing.length > 0) {
					await cache.addAll(missing);
				}
			})
			.catch(() => undefined),
	);
});

self.addEventListener("fetch", (event) => {
	const { request } = event;
	if (request.method !== "GET") return;

	const url = new URL(request.url);
	if (url.origin !== self.location.origin) return;
	if (url.pathname.startsWith("/api/")) return;

	if (request.mode === "navigate") {
		event.respondWith(
			fetch(request)
				.then((response) => {
					if (response.ok && response.type === "basic") {
						const copy = response.clone();
						event.waitUntil(
							caches
								.open(CACHE_NAME)
								.then((cache) => cache.put("/", copy)),
						);
					}
					return response;
				})
				.catch(async () => {
					const cache = await caches.open(CACHE_NAME);
					const fallback =
						(await cache.match(request, { ignoreVary: true })) ??
						(await cache.match("/", { ignoreVary: true }));
					if (fallback) return fallback;
					return new Response("Offline", {
						status: 503,
						statusText: "Offline",
						headers: {
							"Content-Type": "text/plain; charset=utf-8",
						},
					});
				}),
		);
		return;
	}

	if (!isCacheableStaticAsset(url.pathname)) return;

	event.respondWith(
		caches.open(CACHE_NAME).then(async (cache) => {
			// Vite emits `crossorigin` module/style tags and servers may attach
			// `Vary: Origin`, so match with `ignoreVary` and path fallback so
			// first-visit warmed assets always resolve offline.
			const cached =
				(await cache.match(request, { ignoreVary: true })) ??
				(await cache.match(url.pathname, { ignoreVary: true }));
			const networkUpdate = fetch(request)
				.then(async (response) => {
					if (
						response.ok &&
						(response.type === "basic" || response.type === "cors")
					) {
						await cache
							.put(url.pathname, response.clone())
							.catch(() => undefined);
					}
					return response;
				})
				.catch(() => undefined);

			if (cached) {
				event.waitUntil(networkUpdate);
				return cached;
			}

			const response = await networkUpdate;
			if (response) return response;
			return new Response("Offline", {
				status: 503,
				statusText: "Offline",
			});
		}),
	);
});
