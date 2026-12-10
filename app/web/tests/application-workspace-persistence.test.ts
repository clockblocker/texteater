import { describe, expect, test } from "bun:test";
import {
	createWorkspace,
	encodeWorkspace,
	groundOf,
	type WorkspaceCommand,
	type WorkspaceState,
	workspaceReducer,
} from "compass";
import type { Id } from "../convex/_generated/dataModel";
import {
	type ApplicationWorkspaceStorage,
	loadApplicationWorkspace,
	saveApplicationWorkspace,
} from "../src/workspace/application-workspace-persistence";
import type { WorkspaceSubject } from "../src/workspace/workspace-subject";

const MENU_ITEMS = new Set(["library", "settings"]);
const KEY = "textfresser.workspace.compass.v1";
const LEGACY_KEY = "tf-demo.workspace.compass.v1";

const text: WorkspaceSubject = {
	kind: "Scroll",
	target: { kind: "Scroll", scrollId: "text-1", title: "Die Banken" },
};
const secondText: WorkspaceSubject = {
	kind: "Scroll",
	target: { kind: "Scroll", scrollId: "text-2", title: "Die Zweite" },
};
const reading = (requestId: string): WorkspaceSubject => ({
	kind: "Note",
	target: { kind: "Reading", readingId: "reading-1" },
	presentationContext: { resolutionRequestId: requestId },
});
const lemma: WorkspaceSubject = {
	kind: "Note",
	target: { kind: "Lemma", lemmaId: "lemma-1" as Id<"lemmas"> },
};

function memoryStorage(entries: Record<string, string> = {}) {
	const items = new Map(Object.entries(entries));
	return {
		items,
		getItem: (key: string) => items.get(key) ?? null,
		setItem: (key: string, value: string) => {
			items.set(key, value);
		},
		removeItem: (key: string) => {
			items.delete(key);
		},
	} satisfies ApplicationWorkspaceStorage & { items: Map<string, string> };
}

function run(
	state: WorkspaceState<WorkspaceSubject>,
	...commands: WorkspaceCommand<WorkspaceSubject>[]
) {
	return commands.reduce(workspaceReducer, state);
}

/** A Scroll on the Ground with a two-Card Deck dealt on it. */
function dealtOnScroll() {
	const start = run(
		createWorkspace<WorkspaceSubject>(),
		{ type: "StepUp", to: { kind: "MenuItem", item: "library" } },
		{ type: "StepUp", to: { kind: "Sheet", subject: text } },
	);
	return run(start, {
		type: "Deal",
		sheetId: groundOf(start).id,
		selection: "sentence-1:2",
		cards: [
			{ key: "r:Reading", subject: reading("r") },
			{ key: "r:Lemma", subject: lemma },
		],
	});
}

function legacySplitPayload(state: WorkspaceState<WorkspaceSubject>) {
	return {
		layout: {
			kind: "Split",
			id: "split-1",
			direction: "horizontal",
			children: [
				{
					kind: "Pane",
					id: "pane-1",
					line: state.line,
					covers: state.covers,
				},
				{
					kind: "Pane",
					id: "pane-2",
					line: [
						{
							id: "sheet-99",
							kind: "Sheet",
							presentation: {
								id: "card-99",
								subject: secondText,
							},
							deck: null,
						},
					],
					covers: [],
				},
			],
		},
		activePaneId: "pane-2",
		nextId: state.nextId + 10,
	};
}

const fresh = () => createWorkspace<WorkspaceSubject>();

describe("Workspace Persistence", () => {
	test("a Deck, its Cards' keys, and the id counter survive a reload", () => {
		const state = dealtOnScroll();
		const storage = memoryStorage();
		saveApplicationWorkspace(state, storage);
		const loaded = loadApplicationWorkspace(fresh, MENU_ITEMS, storage);
		expect(loaded).toEqual(state);
		expect(groundOf(loaded).deck?.cards.map((card) => card.key)).toEqual([
			"r:Reading",
			"r:Lemma",
		]);
		expect(JSON.parse(storage.items.get(KEY) ?? "null")).toEqual(
			encodeWorkspace(state),
		);
	});

	test("a legacy multi-pane Split payload collapses cleanly to its Rooted Pane", () => {
		const state = dealtOnScroll();
		const storage = memoryStorage({
			[KEY]: JSON.stringify(legacySplitPayload(state)),
		});
		const loaded = loadApplicationWorkspace(fresh, MENU_ITEMS, storage);
		expect(loaded.line).toEqual(state.line);
		expect(loaded.covers).toEqual(state.covers);
		expect(loaded.nextId).toBe(state.nextId + 10);
	});

	test("migrates a legacy split stored under the tf-demo key", () => {
		const state = dealtOnScroll();
		const storage = memoryStorage({
			[LEGACY_KEY]: JSON.stringify(legacySplitPayload(state)),
		});
		const loaded = loadApplicationWorkspace(fresh, MENU_ITEMS, storage);
		expect(loaded.line).toEqual(state.line);
		expect(loaded.covers).toEqual(state.covers);
		expect(storage.items.has(KEY)).toBe(true);
		expect(storage.items.has(LEGACY_KEY)).toBe(false);
	});

	test("the old version-2 key and anything malformed are ignored", () => {
		const legacy = memoryStorage({
			"tf-demo.workspace.v2": JSON.stringify({ version: 2 }),
		});
		expect(loadApplicationWorkspace(fresh, MENU_ITEMS, legacy)).toEqual(
			fresh(),
		);
		for (const raw of [
			"not json",
			JSON.stringify({
				layout: { kind: "Pane" },
				activePaneId: "p",
				nextId: 1,
			}),
			JSON.stringify({
				...encodeWorkspace(dealtOnScroll()),
				nextId: "3",
			}),
		]) {
			const storage = memoryStorage({ [KEY]: raw });
			expect(
				loadApplicationWorkspace(fresh, MENU_ITEMS, storage),
			).toEqual(fresh());
		}
	});

	test("a Subject or a Menu Item the app no longer knows discards the save", () => {
		const state = dealtOnScroll();
		const storage = memoryStorage();
		saveApplicationWorkspace(state, storage);
		const raw = storage.items.get(KEY) ?? "";
		const unknownItem = memoryStorage({
			[KEY]: raw.replace('"item":"library"', '"item":"archive"'),
		});
		expect(
			loadApplicationWorkspace(fresh, MENU_ITEMS, unknownItem),
		).toEqual(fresh());
		const unknownSubject = memoryStorage({
			[KEY]: raw.replace('"kind":"Lemma"', '"kind":"Poem"'),
		});
		expect(
			loadApplicationWorkspace(fresh, MENU_ITEMS, unknownSubject),
		).toEqual(fresh());
	});

	test("a legacy save whose activePaneId is gone falls back to the Rooted Pane", () => {
		const state = dealtOnScroll();
		const storage = memoryStorage({
			[KEY]: JSON.stringify({
				layout: {
					kind: "Pane",
					id: "pane-1",
					line: state.line,
					covers: state.covers,
				},
				activePaneId: "pane-99",
				nextId: state.nextId,
			}),
		});
		expect(loadApplicationWorkspace(fresh, MENU_ITEMS, storage)).toEqual(
			state,
		);
	});
});
