import type { QueryClient, QueryKey } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

/**
 * Zero-dependency IndexedDB offline reading cache for Convex queries.
 *
 * Persists a bounded LRU of reading snapshots (`library:list`,
 * `library:codex`, `scrollViews:get`, `scrollViews:page`, `readingNotes:get`,
 * `routeNotes:get`, `knowledgeSettings:get`,
 * `readingBlockLayouts:getFamilyKind`) so previously opened texts and notes
 * remain readable when the device goes offline or reloads on a flaky
 * connection.
 */

export const CACHEABLE_CONVEX_QUERY_NAMES = [
	"library:list",
	"library:codex",
	"scrollViews:get",
	"scrollViews:page",
	"readingNotes:get",
	"routeNotes:get",
	"knowledgeSettings:get",
	"readingBlockLayouts:getFamilyKind",
] as const;

type CacheableConvexQueryName = (typeof CACHEABLE_CONVEX_QUERY_NAMES)[number];

export type CacheableConvexQueryKey = readonly [
	"convexQuery",
	CacheableConvexQueryName,
	Record<string, unknown>,
];

export type OfflineReadingSnapshot = {
	readonly key: string;
	readonly queryKey: CacheableConvexQueryKey;
	readonly data: unknown;
	readonly updatedAt: number;
	readonly lastAccessedAt: number;
};

export type OfflineReadingBackingStore = {
	readonly getAll: () => Promise<readonly OfflineReadingSnapshot[]>;
	readonly put: (snapshot: OfflineReadingSnapshot) => Promise<void>;
	readonly delete: (key: string) => Promise<void>;
	readonly clear: () => Promise<void>;
};

export type OfflineReadingCacheOptions = {
	readonly store?: OfflineReadingBackingStore;
	readonly maxEntries?: number;
	readonly now?: () => number;
};

export type OfflineReadingCache = {
	readonly load: () => Promise<void>;
	readonly get: (
		queryKey: QueryKey,
	) => Promise<OfflineReadingSnapshot | undefined>;
	readonly peek: (queryKey: QueryKey) => OfflineReadingSnapshot | undefined;
	readonly set: (queryKey: QueryKey, data: unknown) => Promise<boolean>;
	readonly delete: (queryKey: QueryKey) => Promise<boolean>;
	readonly list: () => Promise<readonly OfflineReadingSnapshot[]>;
	readonly clear: () => Promise<void>;
};

export type ConnectOfflineReadingCacheOptions = {
	readonly isOnline?: () => boolean;
	readonly eventTarget?: Pick<
		Window,
		"addEventListener" | "removeEventListener"
	>;
};

export type OfflineReadingCacheConnection = {
	readonly ready: Promise<void>;
	readonly hydrateAll: () => Promise<number>;
	readonly disconnect: () => void;
};

export const DEFAULT_MAX_OFFLINE_SNAPSHOTS = 40;

const DEFAULT_DB_NAME = "textfresser-offline-reading-cache";
const DEFAULT_DB_VERSION = 1;
const STORE_NAME = "snapshots";

const CACHEABLE_QUERY_SET: ReadonlySet<string> = new Set(
	CACHEABLE_CONVEX_QUERY_NAMES,
);

function isCacheableConvexQueryName(
	value: string,
): value is CacheableConvexQueryName {
	return CACHEABLE_QUERY_SET.has(value);
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
	if (typeof value !== "object" || value === null || Array.isArray(value)) {
		return false;
	}
	const proto = Object.getPrototypeOf(value);
	return proto === Object.prototype || proto === null;
}

function canonicalize(value: unknown): unknown {
	if (Array.isArray(value)) {
		return value.map(canonicalize);
	}
	if (isPlainRecord(value)) {
		const sorted: Record<string, unknown> = {};
		for (const key of Object.keys(value).sort()) {
			const entry = value[key];
			if (entry !== undefined) {
				sorted[key] = canonicalize(entry);
			}
		}
		return sorted;
	}
	return value;
}

export function parseCacheableConvexQueryKey(
	queryKey: QueryKey,
): CacheableConvexQueryKey | null {
	if (!Array.isArray(queryKey) || queryKey.length !== 3) return null;
	const [prefix, fnName, args] = queryKey;
	if (prefix !== "convexQuery") return null;
	if (typeof fnName !== "string" || !isCacheableConvexQueryName(fnName)) {
		return null;
	}
	if (!isPlainRecord(args)) return null;
	return [prefix, fnName, args];
}

export function offlineCacheKeyFor(queryKey: CacheableConvexQueryKey): string {
	const [, fnName, args] = queryKey;
	return `convexQuery|${fnName}|${JSON.stringify(canonicalize(args))}`;
}

function tryCacheKeyFor(queryKey: CacheableConvexQueryKey): string | null {
	try {
		return offlineCacheKeyFor(queryKey);
	} catch {
		return null;
	}
}

function isValidSnapshot(value: unknown): value is OfflineReadingSnapshot {
	if (!isPlainRecord(value)) return false;
	if (typeof value.key !== "string") return false;
	if (
		typeof value.updatedAt !== "number" ||
		!Number.isFinite(value.updatedAt)
	) {
		return false;
	}
	if (
		typeof value.lastAccessedAt !== "number" ||
		!Number.isFinite(value.lastAccessedAt)
	) {
		return false;
	}
	if (!Array.isArray(value.queryKey)) return false;
	return parseCacheableConvexQueryKey(value.queryKey) !== null;
}

/** Graceful no-op store used when IndexedDB is unavailable or restricted. */
export function createNoopBackingStore(): OfflineReadingBackingStore {
	return {
		getAll: async () => [],
		put: async () => {},
		delete: async () => {},
		clear: async () => {},
	};
}

/** In-memory backing store for deterministic unit tests. */
export function createMemoryBackingStore(
	initial: readonly OfflineReadingSnapshot[] = [],
): OfflineReadingBackingStore {
	const map = new Map<string, OfflineReadingSnapshot>();
	for (const snapshot of initial) {
		map.set(snapshot.key, snapshot);
	}
	return {
		getAll: async () => [...map.values()],
		put: async (snapshot) => {
			map.set(snapshot.key, snapshot);
		},
		delete: async (key) => {
			map.delete(key);
		},
		clear: async () => {
			map.clear();
		},
	};
}

function openIndexedDb(
	factory: IDBFactory,
	dbName: string,
): Promise<IDBDatabase | null> {
	return new Promise((resolve) => {
		try {
			const request = factory.open(dbName, DEFAULT_DB_VERSION);
			request.onupgradeneeded = () => {
				const db = request.result;
				if (!db.objectStoreNames.contains(STORE_NAME)) {
					db.createObjectStore(STORE_NAME, { keyPath: "key" });
				}
			};
			request.onsuccess = () => resolve(request.result);
			request.onerror = () => resolve(null);
			request.onblocked = () => resolve(null);
		} catch {
			resolve(null);
		}
	});
}

function runIdbRequest<T, F = T>(
	getDb: () => Promise<IDBDatabase | null>,
	mode: IDBTransactionMode,
	operation: (store: IDBObjectStore) => IDBRequest<T>,
	fallback: F,
): Promise<T | F> {
	return getDb().then((db) => {
		if (!db) return fallback;
		return new Promise<T | F>((resolve) => {
			try {
				const tx = db.transaction(STORE_NAME, mode);
				const store = tx.objectStore(STORE_NAME);
				const request = operation(store);
				request.onsuccess = () => resolve(request.result);
				request.onerror = () => resolve(fallback);
				tx.onabort = () => resolve(fallback);
			} catch {
				resolve(fallback);
			}
		});
	});
}

/** Default browser backing store backed by IndexedDB with graceful degradation. */
export function createIndexedDbBackingStore(
	dbName = DEFAULT_DB_NAME,
): OfflineReadingBackingStore {
	let factory: IDBFactory | undefined;
	try {
		factory = typeof indexedDB !== "undefined" ? indexedDB : undefined;
	} catch {
		factory = undefined;
	}
	if (!factory) {
		return createNoopBackingStore();
	}

	const idbFactory = factory;
	let dbPromise: Promise<IDBDatabase | null> | null = null;
	const getDb = () => {
		if (!dbPromise) {
			dbPromise = openIndexedDb(idbFactory, dbName);
		}
		return dbPromise;
	};

	return {
		getAll: async () => {
			const raw = await runIdbRequest(
				getDb,
				"readonly",
				(store) => store.getAll(),
				[] as unknown[],
			);
			return Array.isArray(raw) ? raw.filter(isValidSnapshot) : [];
		},
		put: async (snapshot) => {
			await runIdbRequest(
				getDb,
				"readwrite",
				(store) => store.put(snapshot),
				undefined,
			);
		},
		delete: async (key) => {
			await runIdbRequest(
				getDb,
				"readwrite",
				(store) => store.delete(key),
				undefined,
			);
		},
		clear: async () => {
			await runIdbRequest(
				getDb,
				"readwrite",
				(store) => store.clear(),
				undefined,
			);
		},
	};
}

/**
 * Bounded LRU cache for Convex reading queries.
 *
 * Uses an injectable backing store (defaulting to IndexedDB in browsers,
 * graceful no-op when unavailable) and an injectable clock for tests.
 */
export function createOfflineReadingCache(
	options: OfflineReadingCacheOptions = {},
): OfflineReadingCache {
	const store = options.store ?? createIndexedDbBackingStore();
	const maxEntries = Math.max(
		1,
		Math.floor(options.maxEntries ?? DEFAULT_MAX_OFFLINE_SNAPSHOTS),
	);
	const now = options.now ?? (() => Date.now());

	const entries = new Map<string, OfflineReadingSnapshot>();
	let loadPromise: Promise<void> | null = null;

	async function safePut(snapshot: OfflineReadingSnapshot): Promise<void> {
		try {
			await store.put(snapshot);
		} catch {
			// Quota exceeded or restricted storage should never break reading.
		}
	}

	async function safeDelete(key: string): Promise<void> {
		try {
			await store.delete(key);
		} catch {
			// Ignore storage errors during cleanup/eviction.
		}
	}

	async function evictOverflow(): Promise<void> {
		while (entries.size > maxEntries) {
			let oldest: OfflineReadingSnapshot | undefined;
			for (const candidate of entries.values()) {
				if (
					oldest === undefined ||
					candidate.lastAccessedAt < oldest.lastAccessedAt
				) {
					oldest = candidate;
				}
			}
			if (!oldest) break;
			entries.delete(oldest.key);
			await safeDelete(oldest.key);
		}
	}

	function ensureLoaded(): Promise<void> {
		if (!loadPromise) {
			loadPromise = (async () => {
				let stored: readonly OfflineReadingSnapshot[] = [];
				try {
					stored = await store.getAll();
				} catch {
					stored = [];
				}
				const valid = stored
					.filter(isValidSnapshot)
					.sort((a, b) => a.lastAccessedAt - b.lastAccessedAt);
				for (const snapshot of valid) {
					if (!entries.has(snapshot.key)) {
						entries.set(snapshot.key, snapshot);
					}
				}
				await evictOverflow();
			})();
		}
		return loadPromise;
	}

	return {
		load: ensureLoaded,

		peek(queryKey) {
			const parsed = parseCacheableConvexQueryKey(queryKey);
			if (!parsed) return undefined;
			const key = tryCacheKeyFor(parsed);
			if (!key) return undefined;
			return entries.get(key);
		},

		async get(queryKey) {
			const parsed = parseCacheableConvexQueryKey(queryKey);
			if (!parsed) return undefined;
			const key = tryCacheKeyFor(parsed);
			if (!key) return undefined;
			await ensureLoaded();
			const existing = entries.get(key);
			if (!existing) return undefined;
			const touched: OfflineReadingSnapshot = {
				...existing,
				lastAccessedAt: now(),
			};
			entries.delete(key);
			entries.set(key, touched);
			await safePut(touched);
			return touched;
		},

		async set(queryKey, data) {
			if (data === undefined) return false;
			const parsed = parseCacheableConvexQueryKey(queryKey);
			if (!parsed) return false;
			const key = tryCacheKeyFor(parsed);
			if (!key) return false;
			await ensureLoaded();
			const timestamp = now();
			const snapshot: OfflineReadingSnapshot = {
				key,
				queryKey: parsed,
				data,
				updatedAt: timestamp,
				lastAccessedAt: timestamp,
			};
			entries.delete(key);
			entries.set(key, snapshot);
			await safePut(snapshot);
			await evictOverflow();
			return true;
		},

		async delete(queryKey) {
			const parsed = parseCacheableConvexQueryKey(queryKey);
			if (!parsed) return false;
			const key = tryCacheKeyFor(parsed);
			if (!key) return false;
			await ensureLoaded();
			const existed = entries.delete(key);
			await safeDelete(key);
			return existed;
		},

		async list() {
			await ensureLoaded();
			return [...entries.values()].sort(
				(a, b) => b.lastAccessedAt - a.lastAccessedAt,
			);
		},

		async clear() {
			await ensureLoaded();
			entries.clear();
			try {
				await store.clear();
			} catch {
				// Ignore storage clear failures.
			}
		},
	};
}

/**
 * Connects an `OfflineReadingCache` to a TanStack `QueryClient`:
 * - Persists cacheable Convex queries when fresh results succeed.
 * - Hydrates empty cacheable queries on startup, on mount (`added` / `observerAdded`),
 *   and when transitioning offline, never clobbering live server data.
 */
export function connectOfflineReadingCache(
	queryClient: QueryClient,
	cache: OfflineReadingCache,
	options: ConnectOfflineReadingCacheOptions = {},
): OfflineReadingCacheConnection {
	const isOnline = options.isOnline ?? getOnlineStatusSnapshot;
	const eventTarget =
		options.eventTarget ??
		(typeof window !== "undefined" ? window : undefined);

	const lastHydrated = new Map<
		string,
		{ readonly data: unknown; readonly updatedAt: number }
	>();
	let disposed = false;

	function applySnapshot(
		targetQueryKey: CacheableConvexQueryKey,
		snapshot: OfflineReadingSnapshot,
		requireExistingQuery: boolean,
	): boolean {
		if (disposed) return false;
		if (
			requireExistingQuery &&
			queryClient
				.getQueryCache()
				.find({ queryKey: targetQueryKey, exact: true }) === undefined
		) {
			return false;
		}
		if (queryClient.getQueryData(targetQueryKey) !== undefined) {
			return false;
		}
		lastHydrated.set(snapshot.key, {
			data: snapshot.data,
			updatedAt: snapshot.updatedAt,
		});
		queryClient.setQueryData(targetQueryKey, snapshot.data, {
			updatedAt: snapshot.updatedAt,
		});
		return true;
	}

	async function hydrateAll(): Promise<number> {
		if (disposed) return 0;
		const snapshots = await cache.list();
		if (disposed) return 0;
		let hydrated = 0;
		for (const snapshot of snapshots) {
			if (applySnapshot(snapshot.queryKey, snapshot, false)) {
				hydrated += 1;
			}
		}
		return hydrated;
	}

	function hydrateQueryIfCached(queryKey: QueryKey): void {
		const parsed = parseCacheableConvexQueryKey(queryKey);
		if (!parsed) return;
		const snapshot = cache.peek(parsed);
		if (snapshot) {
			queueMicrotask(() => {
				if (applySnapshot(parsed, snapshot, true)) {
					void cache.get(parsed);
				}
			});
			return;
		}
		void ready.then(() => {
			if (disposed) return;
			const loadedSnapshot = cache.peek(parsed);
			if (loadedSnapshot && applySnapshot(parsed, loadedSnapshot, true)) {
				void cache.get(parsed);
			}
		});
	}

	const ready = cache.load().then(async () => {
		if (disposed) return;
		for (const query of queryClient.getQueryCache().getAll()) {
			if (query.state.data !== undefined) continue;
			const parsed = parseCacheableConvexQueryKey(query.queryKey);
			if (!parsed) continue;
			const snapshot = cache.peek(parsed);
			if (snapshot && applySnapshot(parsed, snapshot, true)) {
				void cache.get(parsed);
			}
		}
		if (!isOnline()) {
			await hydrateAll();
		}
	});

	const unsubscribeCache = queryClient.getQueryCache().subscribe((event) => {
		if (disposed) return;
		const { query } = event;
		const parsed = parseCacheableConvexQueryKey(query.queryKey);
		if (!parsed) return;

		if (event.type === "added" || event.type === "observerAdded") {
			if (query.state.data === undefined) {
				hydrateQueryIfCached(parsed);
			}
			return;
		}

		if (event.type !== "updated") return;
		if (query.state.status !== "success") return;

		const key = tryCacheKeyFor(parsed);
		if (!key) return;

		const data = query.state.data;
		const hydrated = lastHydrated.get(key);
		if (
			hydrated !== undefined &&
			Object.is(hydrated.data, data) &&
			hydrated.updatedAt === query.state.dataUpdatedAt
		) {
			return;
		}

		lastHydrated.delete(key);
		if (data === null) {
			void cache.delete(parsed);
			return;
		}
		if (data !== undefined) {
			void cache.set(parsed, data);
		}
	});

	const handleOffline = () => {
		void hydrateAll();
	};
	eventTarget?.addEventListener("offline", handleOffline);

	return {
		ready,
		hydrateAll,
		disconnect: () => {
			disposed = true;
			unsubscribeCache();
			eventTarget?.removeEventListener("offline", handleOffline);
		},
	};
}

export function getOnlineStatusSnapshot(): boolean {
	if (typeof navigator === "undefined") return true;
	return navigator.onLine !== false;
}

function getOnlineStatusServerSnapshot(): boolean {
	return true;
}

export function subscribeOnlineStatus(onStoreChange: () => void): () => void {
	if (typeof window === "undefined") return () => {};
	window.addEventListener("online", onStoreChange);
	window.addEventListener("offline", onStoreChange);
	return () => {
		window.removeEventListener("online", onStoreChange);
		window.removeEventListener("offline", onStoreChange);
	};
}

/** Reactive browser online/offline state backed by `useSyncExternalStore`. */
export function useOnlineStatus(): boolean {
	return useSyncExternalStore(
		subscribeOnlineStatus,
		getOnlineStatusSnapshot,
		getOnlineStatusServerSnapshot,
	);
}
