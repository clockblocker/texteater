import { describe, expect, test } from "bun:test";
import {
	createWorkspace,
	isRooted,
	panesOf,
	type WorkspaceCommand,
	type WorkspaceState,
	workspaceReducer,
} from "compass";
import {
	type ApplicationWorkspaceStorage,
	loadApplicationWorkspace,
	saveApplicationWorkspace,
} from "./application-workspace-persistence";
import type { WorkspaceSubject } from "./workspace-subject";

type State = WorkspaceState<WorkspaceSubject>;

const scroll = (scrollId: string): WorkspaceSubject => ({
	kind: "Scroll",
	target: { kind: "Scroll", scrollId },
});

function memoryStorage(initial: Record<string, string> = {}) {
	const items = new Map<string, string>(Object.entries(initial));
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

function reduce(
	state: State,
	...commands: WorkspaceCommand<WorkspaceSubject>[]
): State {
	return commands.reduce(workspaceReducer<WorkspaceSubject>, state);
}

/** A legacy multi-pane state: a Rooted Pane at a Scroll, and a Floating Pane beside it, Active. */
function split(): State {
	const start = createWorkspace<WorkspaceSubject>();
	const rooted = start.activePaneId;
	const opened = reduce(
		start,
		{
			type: "StepUp",
			paneId: rooted,
			to: { kind: "MenuItem", item: "library" },
		},
		{
			type: "StepUp",
			paneId: rooted,
			to: { kind: "Sheet", subject: scroll("first") },
		},
		{ type: "LiftFresh", paneId: rooted, subject: scroll("second") },
		{ type: "Expand", paneId: rooted, edge: "inline-end", size: 400 },
	);
	const floating = panesOf(opened.layout).find((pane) => !isRooted(pane));
	return floating
		? reduce(opened, { type: "ActivatePane", paneId: floating.id })
		: opened;
}

describe("Workspace Persistence single-pane upgrade and key migration", () => {
	test("a legacy saved split comes back as its Rooted Pane alone", () => {
		const saved = split();
		const panes = panesOf(saved.layout);
		expect(panes).toHaveLength(2);
		const rooted = panes.find(isRooted);
		expect(saved.activePaneId).not.toBe(rooted?.id);

		const storage = memoryStorage();
		saveApplicationWorkspace(saved, storage);
		const loaded = loadApplicationWorkspace(
			createWorkspace,
			new Set(["library"]),
			storage,
		);
		expect(loaded.layout).toEqual(rooted as NonNullable<typeof rooted>);
		expect(loaded.activePaneId).toBe(rooted?.id ?? "");
	});

	test("migrates a workspace stored under the legacy tf-demo key", () => {
		const saved = split();
		const rooted = panesOf(saved.layout).find(isRooted);
		const storage = memoryStorage({
			"tf-demo.workspace.compass.v1": JSON.stringify({
				layout: saved.layout,
				activePaneId: saved.activePaneId,
				nextId: saved.nextId,
			}),
		});
		const loaded = loadApplicationWorkspace(
			createWorkspace,
			new Set(["library"]),
			storage,
		);
		expect(loaded.layout).toEqual(rooted as NonNullable<typeof rooted>);
		expect(storage.items.has("textfresser.workspace.compass.v1")).toBe(
			true,
		);
		expect(storage.items.has("tf-demo.workspace.compass.v1")).toBe(false);
	});
});
