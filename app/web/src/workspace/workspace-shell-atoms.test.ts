import { afterEach, describe, expect, test } from "bun:test";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { Id } from "../../convex/_generated/dataModel";
import { replaceInspectorSubject } from "./workspace-inspector";
import {
	activeScrollInspectorAtom,
	activeScrollProgressAtom,
	INSPECTOR_AUTO_DOCK_STORAGE_KEY,
	INSPECTOR_OPEN_STORAGE_KEY,
	INSPECTOR_TAB_STORAGE_KEY,
	inspectorAutoDockAtom,
	inspectorOpenAtom,
	inspectorSubjectStackAtom,
	inspectorTabAtom,
	quickFindOpenAtom,
	SIDEBAR_OPEN_STORAGE_KEY,
	sidebarDrawerOpenAtom,
	sidebarOpenAtom,
} from "./workspace-shell-atoms";
import type { WorkspaceSubject } from "./workspace-subject";

const originalStorage = Reflect.get(globalThis, "localStorage");

afterEach(() => {
	Reflect.set(globalThis, "localStorage", originalStorage);
});

function useStorage(entries: Map<string, string>) {
	Reflect.set(globalThis, "localStorage", {
		getItem: (key: string) => entries.get(key) ?? null,
		setItem: (key: string, value: string) => entries.set(key, value),
		removeItem: (key: string) => entries.delete(key),
	});
}

describe("persisted workspace shell atoms", () => {
	test("read sensible defaults and persist writes as JSON", () => {
		const entries = new Map<string, string>();
		useStorage(entries);
		const registry = AtomRegistry.make();

		expect(registry.get(sidebarOpenAtom)).toBe(true);
		expect(registry.get(inspectorOpenAtom)).toBe(false);
		expect(registry.get(inspectorTabAtom)).toBe("note");
		expect(registry.get(inspectorAutoDockAtom)).toBe(true);

		registry.set(sidebarOpenAtom, false);
		registry.set(inspectorOpenAtom, true);
		registry.set(inspectorTabAtom, "notebook");
		registry.set(inspectorAutoDockAtom, false);

		expect(entries.get(SIDEBAR_OPEN_STORAGE_KEY)).toBe("false");
		expect(entries.get(INSPECTOR_OPEN_STORAGE_KEY)).toBe("true");
		expect(entries.get(INSPECTOR_TAB_STORAGE_KEY)).toBe('"notebook"');
		expect(entries.get(INSPECTOR_AUTO_DOCK_STORAGE_KEY)).toBe("false");

		const reloaded = AtomRegistry.make();
		expect(reloaded.get(sidebarOpenAtom)).toBe(false);
		expect(reloaded.get(inspectorOpenAtom)).toBe(true);
		expect(reloaded.get(inspectorTabAtom)).toBe("notebook");
		expect(reloaded.get(inspectorAutoDockAtom)).toBe(false);
	});

	test("fall back to defaults when localStorage holds corrupt values", () => {
		useStorage(
			new Map([
				[SIDEBAR_OPEN_STORAGE_KEY, '"yes"'],
				[INSPECTOR_OPEN_STORAGE_KEY, "not-json"],
				[INSPECTOR_TAB_STORAGE_KEY, '"unknown-tab"'],
				[INSPECTOR_AUTO_DOCK_STORAGE_KEY, "123"],
			]),
		);
		const registry = AtomRegistry.make();

		expect(registry.get(sidebarOpenAtom)).toBe(true);
		expect(registry.get(inspectorOpenAtom)).toBe(false);
		expect(registry.get(inspectorTabAtom)).toBe("note");
		expect(registry.get(inspectorAutoDockAtom)).toBe(true);
	});
});

describe("ephemeral workspace shell atoms", () => {
	test("manage drawer, quick find, and inspector subject stack state", () => {
		const registry = AtomRegistry.make();

		expect(registry.get(sidebarDrawerOpenAtom)).toBe(false);
		expect(registry.get(quickFindOpenAtom)).toBe("closed");
		expect(registry.get(inspectorSubjectStackAtom)).toEqual([]);

		registry.set(sidebarDrawerOpenAtom, true);
		registry.set(quickFindOpenAtom, "global");
		const subject: WorkspaceSubject = {
			kind: "Note",
			target: { kind: "Reading", readingId: "reading-1" },
		};
		registry.set(inspectorSubjectStackAtom, [subject]);

		expect(registry.get(sidebarDrawerOpenAtom)).toBe(true);
		expect(registry.get(quickFindOpenAtom)).toBe("global");
		expect(registry.get(inspectorSubjectStackAtom)).toEqual([subject]);
	});

	test("publish and clear active Scroll progress and inspector metadata", () => {
		const registry = AtomRegistry.make();
		const progressHeard: unknown[] = [];
		const inspectorHeard: unknown[] = [];
		const stopProgress = registry.subscribe(
			activeScrollProgressAtom,
			(value) => progressHeard.push(value),
		);
		const stopInspector = registry.subscribe(
			activeScrollInspectorAtom,
			(value) => inspectorHeard.push(value),
		);

		const inspector = {
			scrollId: "scroll-1",
			title: "Der Zauberberg",
			language: "de",
			sentenceCount: 42,
			headings: [{ sentenceId: "s-1", position: 0, text: "Kapitel 1" }],
			encounteredWords: [
				{
					attestationId: "att-1" as Id<"attestations">,
					sentenceId: "s-1",
					segmentIndex: 0,
					text: "Aufstieg",
					sentenceText: "Der Aufstieg begann.",
					gender: "Masc" as const,
				},
			],
		};

		registry.set(activeScrollProgressAtom, 0.425);
		registry.set(activeScrollInspectorAtom, inspector);
		registry.set(activeScrollProgressAtom, null);
		registry.set(activeScrollInspectorAtom, null);
		stopProgress();
		stopInspector();

		expect(progressHeard).toEqual([0.425, null]);
		expect(inspectorHeard).toEqual([inspector, null]);
	});

	test("replaceInspectorSubject replaces top of inspector stack in place instead of piling sibling Guides", () => {
		const surface: WorkspaceSubject = {
			kind: "Note",
			target: {
				kind: "Surface",
				language: "de",
				normalizedSurface: "produkte",
			},
		};
		const acc: WorkspaceSubject = {
			kind: "Guide",
			target: { kind: "Guide", guideId: "de/case-acc" },
		};
		const dat: WorkspaceSubject = {
			kind: "Guide",
			target: { kind: "Guide", guideId: "de/case-dat" },
		};
		const gen: WorkspaceSubject = {
			kind: "Guide",
			target: { kind: "Guide", guideId: "de/case-gen" },
		};

		const initial = [surface, acc];
		const afterDat = replaceInspectorSubject(initial, dat, {
			autoDock: true,
			mirroredDeckSubject: null,
		});
		expect(afterDat).toEqual([surface, dat]);

		const afterGen = replaceInspectorSubject(afterDat, gen, {
			autoDock: true,
			mirroredDeckSubject: null,
		});
		expect(afterGen).toEqual([surface, gen]);
		expect(afterGen).toHaveLength(2);

		/* Repeating the active peer is a no-op returning the same reference. */
		expect(
			replaceInspectorSubject(afterGen, gen, {
				autoDock: true,
				mirroredDeckSubject: null,
			}),
		).toBe(afterGen);

		/* From an auto-docked mirrored Deck card with empty stack, seeds the mirrored card underneath. */
		expect(
			replaceInspectorSubject([], dat, {
				autoDock: true,
				mirroredDeckSubject: surface,
			}),
		).toEqual([surface, dat]);
	});
});
