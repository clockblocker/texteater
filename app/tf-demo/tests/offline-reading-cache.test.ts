import { afterEach, describe, expect, test } from "bun:test";
import { QueryClient } from "@tanstack/react-query";
import {
	CACHEABLE_CONVEX_QUERY_NAMES,
	connectOfflineReadingCache,
	createIndexedDbBackingStore,
	createMemoryBackingStore,
	createNoopBackingStore,
	createOfflineReadingCache,
	DEFAULT_MAX_OFFLINE_SNAPSHOTS,
	getOnlineStatusSnapshot,
	type OfflineReadingBackingStore,
	type OfflineReadingSnapshot,
	offlineCacheKeyFor,
	parseCacheableConvexQueryKey,
	subscribeOnlineStatus,
} from "@/lib/offline-reading-cache";

function createTestClock(start = 1_000) {
	let current = start;
	return () => {
		current += 10;
		return current;
	};
}

function flushMicrotasks(): Promise<void> {
	return Promise.resolve()
		.then(() => undefined)
		.then(() => undefined);
}

describe("parseCacheableConvexQueryKey & offlineCacheKeyFor", () => {
	test("accepts all eight cacheable Convex reading queries", () => {
		expect(CACHEABLE_CONVEX_QUERY_NAMES).toContain("knowledgeSettings:get");
		expect(CACHEABLE_CONVEX_QUERY_NAMES).toContain(
			"readingBlockLayouts:getFamilyKind",
		);
		for (const fnName of CACHEABLE_CONVEX_QUERY_NAMES) {
			const parsed = parseCacheableConvexQueryKey([
				"convexQuery",
				fnName,
				{ visitorId: "v1" },
			]);
			expect(parsed).toEqual([
				"convexQuery",
				fnName,
				{ visitorId: "v1" },
			]);
		}
	});

	test("rejects non-convex queries, unlisted functions, skipped queries, and non-record args", () => {
		expect(
			parseCacheableConvexQueryKey(["other", "library:list", {}]),
		).toBeNull();
		expect(
			parseCacheableConvexQueryKey([
				"convexQuery",
				"deploymentFlags:get",
				{},
			]),
		).toBeNull();
		expect(
			parseCacheableConvexQueryKey([
				"convexQuery",
				"library:progress",
				{ visitorId: "v1" },
			]),
		).toBeNull();
		expect(
			parseCacheableConvexQueryKey([
				"convexQuery",
				"scrollViews:get",
				"skip",
			]),
		).toBeNull();
		expect(
			parseCacheableConvexQueryKey([
				"convexQuery",
				"scrollViews:get",
				null,
			]),
		).toBeNull();
		expect(
			parseCacheableConvexQueryKey([
				"convexQuery",
				"scrollViews:get",
				["a"],
			]),
		).toBeNull();
		expect(
			parseCacheableConvexQueryKey(["convexQuery", "scrollViews:get"]),
		).toBeNull();
	});

	test("produces canonical keys regardless of nested object key order", () => {
		const a = parseCacheableConvexQueryKey([
			"convexQuery",
			"routeNotes:get",
			{
				visitorId: "v1",
				target: {
					normalizedSurface: "haus",
					kind: "Surface",
					language: "de",
					optional: undefined,
				},
			},
		]);
		const b = parseCacheableConvexQueryKey([
			"convexQuery",
			"routeNotes:get",
			{
				target: {
					kind: "Surface",
					language: "de",
					normalizedSurface: "haus",
				},
				visitorId: "v1",
			},
		]);
		expect(a).not.toBeNull();
		expect(b).not.toBeNull();
		if (a && b) {
			expect(offlineCacheKeyFor(a)).toBe(offlineCacheKeyFor(b));
		}
	});
});

describe("createOfflineReadingCache", () => {
	test("enforces bounded LRU with default 40 snapshot cap and injectable clock", async () => {
		const store = createMemoryBackingStore();
		const cache = createOfflineReadingCache({
			store,
			now: createTestClock(),
		});

		expect(DEFAULT_MAX_OFFLINE_SNAPSHOTS).toBe(40);
		for (let i = 0; i < 45; i += 1) {
			const stored = await cache.set(
				["convexQuery", "scrollViews:get", { scrollId: `s-${i}` }],
				{ title: `Text ${i}` },
			);
			expect(stored).toBe(true);
		}

		const remaining = await cache.list();
		expect(remaining).toHaveLength(40);
		expect(
			await cache.get([
				"convexQuery",
				"scrollViews:get",
				{ scrollId: "s-0" },
			]),
		).toBeUndefined();
		expect(
			await cache.get([
				"convexQuery",
				"scrollViews:get",
				{ scrollId: "s-4" },
			]),
		).toBeUndefined();
		expect(
			(
				await cache.get([
					"convexQuery",
					"scrollViews:get",
					{ scrollId: "s-5" },
				])
			)?.data,
		).toEqual({ title: "Text 5" });
		expect(
			(
				await cache.get([
					"convexQuery",
					"scrollViews:get",
					{ scrollId: "s-44" },
				])
			)?.data,
		).toEqual({ title: "Text 44" });
	});

	test("touching an entry via get refreshes its recency ahead of eviction", async () => {
		const store = createMemoryBackingStore();
		const cache = createOfflineReadingCache({
			store,
			maxEntries: 3,
			now: createTestClock(),
		});

		const keyA = [
			"convexQuery",
			"scrollViews:get",
			{ scrollId: "a" },
		] as const;
		const keyB = [
			"convexQuery",
			"scrollViews:get",
			{ scrollId: "b" },
		] as const;
		const keyC = [
			"convexQuery",
			"scrollViews:get",
			{ scrollId: "c" },
		] as const;
		const keyD = [
			"convexQuery",
			"scrollViews:get",
			{ scrollId: "d" },
		] as const;

		await cache.set(keyA, { n: 1 });
		await cache.set(keyB, { n: 2 });
		await cache.set(keyC, { n: 3 });

		// Reading A makes B the least recently used entry.
		const hitA = await cache.get(keyA);
		expect(hitA?.data).toEqual({ n: 1 });

		await cache.set(keyD, { n: 4 });

		expect(await cache.get(keyB)).toBeUndefined();
		expect((await cache.get(keyA))?.data).toEqual({ n: 1 });
		expect((await cache.get(keyC))?.data).toEqual({ n: 3 });
		expect((await cache.get(keyD))?.data).toEqual({ n: 4 });
	});

	test("reloads snapshots and preserves LRU order across a cold restart", async () => {
		const store = createMemoryBackingStore();
		const now = createTestClock();
		const firstSession = createOfflineReadingCache({
			store,
			maxEntries: 2,
			now,
		});

		const listKey = [
			"convexQuery",
			"library:list",
			{ visitorId: "v1" },
		] as const;
		const codexKey = [
			"convexQuery",
			"library:codex",
			{ sectionId: "sec-1", visitorId: "v1" },
		] as const;
		const pageKey = [
			"convexQuery",
			"scrollViews:page",
			{ scrollId: "s-1", visitorId: "v1", start: 0, end: 10 },
		] as const;

		await firstSession.set(listKey, [{ id: "1" }]);
		await firstSession.set(codexKey, { title: "Book" });
		await firstSession.get(listKey);

		const reloaded = createOfflineReadingCache({
			store,
			maxEntries: 2,
			now,
		});
		await reloaded.set(pageKey, [{ sentenceId: "sent-1" }]);

		expect(await reloaded.get(codexKey)).toBeUndefined();
		expect((await reloaded.get(listKey))?.data).toEqual([{ id: "1" }]);
		expect((await reloaded.get(pageKey))?.data).toEqual([
			{ sentenceId: "sent-1" },
		]);
	});

	test("supports delete and clear and ignores uncacheable keys", async () => {
		const store = createMemoryBackingStore();
		const cache = createOfflineReadingCache({
			store,
			now: createTestClock(),
		});
		const noteKey = [
			"convexQuery",
			"readingNotes:get",
			{ readingId: "r-1", visitorId: "v1" },
		] as const;

		expect(
			await cache.set(["convexQuery", "deploymentFlags:get", {}], {
				ok: true,
			}),
		).toBe(false);
		expect(await cache.set(noteKey, { lemma: "gehen" })).toBe(true);
		expect(await cache.delete(noteKey)).toBe(true);
		expect(await cache.get(noteKey)).toBeUndefined();

		await cache.set(noteKey, { lemma: "gehen" });
		await cache.clear();
		expect(await cache.list()).toEqual([]);
	});

	test("degrades gracefully when IndexedDB is unavailable or backing store throws", async () => {
		const noopCache = createOfflineReadingCache({
			store: createNoopBackingStore(),
			now: createTestClock(),
		});
		const key = [
			"convexQuery",
			"library:list",
			{ visitorId: "v1" },
		] as const;
		await noopCache.set(key, [{ id: "1" }]);
		expect((await noopCache.get(key))?.data).toEqual([{ id: "1" }]);

		// In Bun test runtime without IndexedDB, createIndexedDbBackingStore degrades to no-op.
		const idbStore = createIndexedDbBackingStore("tf-demo-test-absent");
		expect(await idbStore.getAll()).toEqual([]);
		expect(await idbStore.clear()).toBeUndefined();

		const brokenStore: OfflineReadingBackingStore = {
			getAll: async () => {
				throw new Error("storage blocked");
			},
			put: async () => {
				throw new Error("quota exceeded");
			},
			delete: async () => {
				throw new Error("delete failed");
			},
			clear: async () => {
				throw new Error("clear failed");
			},
		};
		const resilient = createOfflineReadingCache({
			store: brokenStore,
			now: createTestClock(),
		});
		expect(await resilient.set(key, [{ id: "2" }])).toBe(true);
		expect((await resilient.get(key))?.data).toEqual([{ id: "2" }]);
		expect(await resilient.delete(key)).toBe(true);
		expect(await resilient.clear()).toBeUndefined();
	});
});

describe("connectOfflineReadingCache", () => {
	test("persists successful cacheable queries and ignores non-cacheable or skipped ones", async () => {
		const store = createMemoryBackingStore();
		const cache = createOfflineReadingCache({
			store,
			now: createTestClock(),
		});
		const queryClient = new QueryClient();
		const connection = connectOfflineReadingCache(queryClient, cache, {
			isOnline: () => true,
		});
		await connection.ready;

		const libraryKey = ["convexQuery", "library:list", { visitorId: "v1" }];
		const flagsKey = ["convexQuery", "deploymentFlags:get", {}];
		const skippedKey = ["convexQuery", "routeNotes:get", "skip"];

		queryClient.setQueryData(libraryKey, [{ scrollId: "s-1" }]);
		queryClient.setQueryData(flagsKey, { enabled: true });
		queryClient.setQueryData(skippedKey, { ignored: true });
		await flushMicrotasks();

		const snapshots = await cache.list();
		expect(snapshots).toHaveLength(1);
		expect(snapshots[0]?.data).toEqual([{ scrollId: "s-1" }]);

		// Updating a cached query to null clears the stale snapshot.
		queryClient.setQueryData(libraryKey, null);
		await flushMicrotasks();
		expect(await cache.list()).toEqual([]);

		connection.disconnect();
		queryClient.clear();
	});

	test("hydrates snapshots on startup when offline without overwriting live data or re-writing store", async () => {
		const listKey = [
			"convexQuery",
			"library:list",
			{ visitorId: "v1" },
		] as const;
		const scrollKey = [
			"convexQuery",
			"scrollViews:get",
			{ scrollId: "s-1", visitorId: "v1" },
		] as const;

		let putCalls = 0;
		const memory = createMemoryBackingStore();
		const spyStore: OfflineReadingBackingStore = {
			getAll: () => memory.getAll(),
			put: async (snapshot: OfflineReadingSnapshot) => {
				putCalls += 1;
				await memory.put(snapshot);
			},
			delete: (key) => memory.delete(key),
			clear: () => memory.clear(),
		};

		const seedCache = createOfflineReadingCache({
			store: memory,
			now: createTestClock(500),
		});
		await seedCache.set(listKey, [{ scrollId: "s-1" }]);
		await seedCache.set(scrollKey, { title: "Cached scroll" });

		const freshCache = createOfflineReadingCache({
			store: spyStore,
			now: createTestClock(2_000),
		});
		const queryClient = new QueryClient();
		// Pre-existing live data for library:list must never be overwritten.
		queryClient.setQueryData(listKey, [{ scrollId: "s-live" }]);

		const connection = connectOfflineReadingCache(queryClient, freshCache, {
			isOnline: () => false,
		});
		await connection.ready;
		await flushMicrotasks();

		expect(queryClient.getQueryData<unknown>(listKey)).toEqual([
			{ scrollId: "s-live" },
		]);
		expect(queryClient.getQueryData<unknown>(scrollKey)).toEqual({
			title: "Cached scroll",
		});
		// Hydration must not trigger a write-back loop into the backing store.
		expect(putCalls).toBe(0);

		connection.disconnect();
		queryClient.clear();
	});

	test("re-hydrates a cacheable query on mount even after GC removed it from QueryCache", async () => {
		const store = createMemoryBackingStore();
		const scrollKey = [
			"convexQuery",
			"scrollViews:get",
			{ scrollId: "s-gc", visitorId: "v1" },
		] as const;
		const seedCache = createOfflineReadingCache({
			store,
			now: createTestClock(),
		});
		await seedCache.set(scrollKey, { sentences: ["Hallo Welt."] });

		const runtimeCache = createOfflineReadingCache({
			store,
			now: createTestClock(5_000),
		});
		const queryClient = new QueryClient();
		const connection = connectOfflineReadingCache(
			queryClient,
			runtimeCache,
			{
				isOnline: () => true,
			},
		);
		await connection.ready;

		// While online, unused queries are not eagerly hydrated into QueryCache.
		expect(queryClient.getQueryData(scrollKey)).toBeUndefined();

		// Mounting a query (simulating opening a text after gcTime) hydrates it.
		queryClient.getQueryCache().build(queryClient, { queryKey: scrollKey });
		await flushMicrotasks();
		expect(queryClient.getQueryData<unknown>(scrollKey)).toEqual({
			sentences: ["Hallo Welt."],
		});

		// Simulating QueryCache GC removing the entry, then re-opening it later.
		queryClient.removeQueries({ queryKey: scrollKey, exact: true });
		expect(queryClient.getQueryData<unknown>(scrollKey)).toBeUndefined();

		queryClient.getQueryCache().build(queryClient, { queryKey: scrollKey });
		await flushMicrotasks();
		expect(queryClient.getQueryData<unknown>(scrollKey)).toEqual({
			sentences: ["Hallo Welt."],
		});

		connection.disconnect();
		queryClient.clear();
	});

	test("hydrates cached snapshots when browser transitions offline", async () => {
		const store = createMemoryBackingStore();
		const scrollKey = [
			"convexQuery",
			"scrollViews:get",
			{ scrollId: "s-offline", visitorId: "v1" },
		] as const;
		const cache = createOfflineReadingCache({
			store,
			now: createTestClock(),
		});
		await cache.set(scrollKey, { title: "Saved for flight" });

		const listeners = new Map<
			string,
			Set<EventListenerOrEventListenerObject>
		>();
		const fakeTarget = {
			addEventListener(
				type: string,
				listener: EventListenerOrEventListenerObject,
			) {
				let set = listeners.get(type);
				if (!set) {
					set = new Set();
					listeners.set(type, set);
				}
				set.add(listener);
			},
			removeEventListener(
				type: string,
				listener: EventListenerOrEventListenerObject,
			) {
				listeners.get(type)?.delete(listener);
			},
		};

		const queryClient = new QueryClient();
		const connection = connectOfflineReadingCache(queryClient, cache, {
			isOnline: () => true,
			eventTarget: fakeTarget as unknown as Window,
		});
		await connection.ready;
		expect(queryClient.getQueryData(scrollKey)).toBeUndefined();

		for (const listener of listeners.get("offline") ?? []) {
			if (typeof listener === "function") {
				listener(new Event("offline"));
			}
		}
		await flushMicrotasks();

		expect(queryClient.getQueryData<unknown>(scrollKey)).toEqual({
			title: "Saved for flight",
		});

		connection.disconnect();
		expect(listeners.get("offline")?.size ?? 0).toBe(0);
		queryClient.clear();
	});
});

describe("online status snapshot & subscription", () => {
	const originalNavigator = Object.getOwnPropertyDescriptor(
		globalThis,
		"navigator",
	);
	const originalWindow = Object.getOwnPropertyDescriptor(
		globalThis,
		"window",
	);

	afterEach(() => {
		if (originalNavigator) {
			Object.defineProperty(globalThis, "navigator", originalNavigator);
		} else {
			Reflect.deleteProperty(globalThis, "navigator");
		}
		if (originalWindow) {
			Object.defineProperty(globalThis, "window", originalWindow);
		} else {
			Reflect.deleteProperty(globalThis, "window");
		}
	});

	test("reads navigator.onLine and subscribes to online/offline window events", () => {
		Object.defineProperty(globalThis, "navigator", {
			configurable: true,
			value: { onLine: false },
		});
		expect(getOnlineStatusSnapshot()).toBe(false);

		Object.defineProperty(globalThis, "navigator", {
			configurable: true,
			value: { onLine: true },
		});
		expect(getOnlineStatusSnapshot()).toBe(true);

		const handlers = new Map<string, Set<() => void>>();
		Object.defineProperty(globalThis, "window", {
			configurable: true,
			value: {
				addEventListener: (type: string, cb: () => void) => {
					let set = handlers.get(type);
					if (!set) {
						set = new Set();
						handlers.set(type, set);
					}
					set.add(cb);
				},
				removeEventListener: (type: string, cb: () => void) => {
					handlers.get(type)?.delete(cb);
				},
			},
		});

		let notifications = 0;
		const unsubscribe = subscribeOnlineStatus(() => {
			notifications += 1;
		});
		for (const cb of handlers.get("offline") ?? []) cb();
		for (const cb of handlers.get("online") ?? []) cb();
		expect(notifications).toBe(2);

		unsubscribe();
		expect(handlers.get("offline")?.size ?? 0).toBe(0);
		expect(handlers.get("online")?.size ?? 0).toBe(0);
	});
});
