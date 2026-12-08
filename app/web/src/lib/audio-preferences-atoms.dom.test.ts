import {
	afterAll,
	afterEach,
	beforeAll,
	beforeEach,
	expect,
	spyOn,
	test,
} from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import {
	parseSpeakOnClick,
	SPEAK_ON_CLICK_STORAGE_KEY,
	speakOnClickAtom,
} from "./audio-preferences-atoms";

const activeRegistries: AtomRegistry.AtomRegistry[] = [];

function createRegistry(): AtomRegistry.AtomRegistry {
	const registry = AtomRegistry.make({
		scheduleTask: (run) => {
			let cancelled = false;
			queueMicrotask(() => {
				if (!cancelled) run();
			});
			return () => {
				cancelled = true;
			};
		},
	});
	activeRegistries.push(registry);
	return registry;
}

const flushMicrotasks = async () => {
	await Promise.resolve();
	await Promise.resolve();
};

beforeAll(() => {
	GlobalRegistrator.register({ url: "http://localhost/" });
});

afterAll(async () => {
	await GlobalRegistrator.unregister();
});

beforeEach(() => {
	localStorage.clear();
});

afterEach(() => {
	while (activeRegistries.length > 0) {
		activeRegistries.pop()?.dispose();
	}
});

function writeInAnotherTab(newValue: string | null) {
	if (newValue === null) localStorage.removeItem(SPEAK_ON_CLICK_STORAGE_KEY);
	else localStorage.setItem(SPEAK_ON_CLICK_STORAGE_KEY, newValue);
	window.dispatchEvent(
		new StorageEvent("storage", {
			key: SPEAK_ON_CLICK_STORAGE_KEY,
			newValue,
			storageArea: localStorage,
		}),
	);
}

test("parseSpeakOnClick defaults to false unless stored JSON is strictly true", () => {
	expect(parseSpeakOnClick(null)).toBe(false);
	expect(parseSpeakOnClick("false")).toBe(false);
	expect(parseSpeakOnClick("true")).toBe(true);
	expect(parseSpeakOnClick('"true"')).toBe(false);
	expect(parseSpeakOnClick("{bad")).toBe(false);
});

test("defaults to false when nothing is stored and reads stored true", () => {
	expect(createRegistry().get(speakOnClickAtom)).toBe(false);
	localStorage.setItem(SPEAK_ON_CLICK_STORAGE_KEY, "true");
	expect(createRegistry().get(speakOnClickAtom)).toBe(true);
});

test("setting speakOnClick persists it to localStorage and notifies subscribers", () => {
	const registry = createRegistry();
	const heard: boolean[] = [];
	const unsubscribe = registry.subscribe(speakOnClickAtom, (enabled) =>
		heard.push(enabled),
	);

	registry.set(speakOnClickAtom, true);
	registry.set(speakOnClickAtom, false);
	unsubscribe();

	expect(localStorage.getItem(SPEAK_ON_CLICK_STORAGE_KEY)).toBe("false");
	expect(heard).toEqual([true, false]);
});

test("another tab's change updates readers while unrelated storage events are ignored", () => {
	const registry = createRegistry();
	const heard: boolean[] = [];
	const unsubscribe = registry.subscribe(speakOnClickAtom, (enabled) =>
		heard.push(enabled),
	);

	window.dispatchEvent(
		new StorageEvent("storage", {
			key: "textfresser-theme",
			newValue: "true",
			storageArea: localStorage,
		}),
	);
	window.dispatchEvent(
		new StorageEvent("storage", {
			key: SPEAK_ON_CLICK_STORAGE_KEY,
			newValue: "true",
			storageArea: sessionStorage,
		}),
	);
	expect(heard).toEqual([]);

	writeInAnotherTab("true");
	writeInAnotherTab(null);
	unsubscribe();

	expect(heard).toEqual([true, false]);
});

test("the storage listener is removed when the last subscriber leaves", async () => {
	const added = spyOn(window, "addEventListener");
	const removed = spyOn(window, "removeEventListener");
	const storageCalls = (spy: typeof added) =>
		spy.mock.calls.filter(([type]) => type === "storage").length;
	try {
		const registry = createRegistry();
		const unsubscribe = registry.subscribe(speakOnClickAtom, () => {});
		unsubscribe();
		await flushMicrotasks();
		expect(storageCalls(added)).toBe(1);
		expect(storageCalls(removed)).toBe(1);
	} finally {
		added.mockRestore();
		removed.mockRestore();
	}
});
