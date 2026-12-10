import { describe, expect, test } from "bun:test";
import {
	createWorkspace,
	type WorkspaceState,
	workspaceReducer,
} from "./model";
import { decodeWorkspace, encodeWorkspace } from "./persistence";

type Subject = { readonly kind: "Scroll" | "Note"; readonly id: string };

const MENU_ITEMS = new Set(["library", "lenses", "settings"]);
const GUARDS = {
	isSubject: (value: unknown): value is Subject =>
		typeof value === "object" &&
		value !== null &&
		((value as { kind?: unknown }).kind === "Scroll" ||
			(value as { kind?: unknown }).kind === "Note") &&
		typeof (value as { id?: unknown }).id === "string",
	isMenuItem: (item: string) => MENU_ITEMS.has(item),
};

describe("persistence codec", () => {
	test("round-trips a flat v2 workspace with Ground line, Covers, Decks, and nextId", () => {
		let state: WorkspaceState<Subject> = createWorkspace();
		state = workspaceReducer(state, {
			type: "StepUp",
			to: { kind: "MenuItem", item: "library" },
		});
		state = workspaceReducer(state, {
			type: "StepUp",
			to: { kind: "Sheet", subject: { kind: "Scroll", id: "s1" } },
		});
		const groundId = state.line.at(-1)?.id ?? "";
		state = workspaceReducer(state, {
			type: "Deal",
			sheetId: groundId,
			selection: "seg-1",
			cards: [{ subject: { kind: "Note", id: "n1" }, key: "reading" }],
		});
		state = workspaceReducer(state, {
			type: "FollowLink",
			subject: { kind: "Note", id: "n2" },
		});

		const encoded = encodeWorkspace(state);
		expect(encoded.version).toBe(2);
		const decoded = decodeWorkspace(
			JSON.parse(JSON.stringify(encoded)),
			GUARDS,
		);
		expect(decoded).toEqual(state);
	});

	test("decodes a legacy v1 single-pane layout and ignores legacy held state", () => {
		const legacy = {
			layout: {
				kind: "Pane",
				id: "pane-1",
				line: [
					{ id: "sheet-2", kind: "Menu", deck: null },
					{
						id: "sheet-3",
						kind: "MenuItem",
						item: "library",
						deck: null,
					},
					{
						id: "sheet-4",
						kind: "Sheet",
						presentation: {
							id: "presentation-5",
							subject: { kind: "Scroll", id: "s1" },
						},
						deck: null,
					},
				],
				covers: [],
			},
			activePaneId: "pane-1",
			nextId: 12,
			held: { presentation: { id: "presentation-9" } },
		} as const;
		const decoded = decodeWorkspace(legacy, GUARDS);
		expect(decoded).toEqual({
			line: legacy.layout.line,
			covers: [],
			nextId: 12,
		});
	});

	test("collapses a legacy v1 multi-pane Split to the Active Pane when it is Rooted", () => {
		const rootedA = {
			kind: "Pane",
			id: "pane-a",
			line: [
				{ id: "sheet-1", kind: "Menu", deck: null },
				{
					id: "sheet-2",
					kind: "MenuItem",
					item: "library",
					deck: null,
				},
			],
			covers: [],
		};
		const rootedB = {
			kind: "Pane",
			id: "pane-b",
			line: [
				{ id: "sheet-3", kind: "Menu", deck: null },
				{
					id: "sheet-4",
					kind: "MenuItem",
					item: "settings",
					deck: null,
				},
			],
			covers: [
				{
					id: "sheet-5",
					presentation: {
						id: "presentation-6",
						subject: { kind: "Note", id: "n1" },
					},
					deck: null,
				},
			],
		} as const;
		const legacy = {
			layout: {
				kind: "Split",
				id: "split-1",
				direction: "horizontal",
				children: [rootedA, rootedB],
				fresh: { paneId: "pane-b", size: 420 },
			},
			activePaneId: "pane-b",
			nextId: 20,
		};
		const decoded = decodeWorkspace(legacy, GUARDS);
		expect(decoded?.line).toEqual(rootedB.line);
		expect(decoded?.covers).toEqual(rootedB.covers);
		expect(decoded?.nextId).toBe(20);
	});

	test("collapses a legacy v1 Split whose Active Pane is Floating to the first Rooted Pane", () => {
		const floating = {
			kind: "Pane",
			id: "pane-float",
			line: [
				{
					id: "sheet-9",
					kind: "Sheet",
					presentation: {
						id: "presentation-10",
						subject: { kind: "Note", id: "float" },
					},
					deck: null,
				},
			],
			covers: [],
		};
		const rooted = {
			kind: "Pane",
			id: "pane-root",
			line: [
				{ id: "sheet-1", kind: "Menu", deck: null },
				{
					id: "sheet-2",
					kind: "MenuItem",
					item: "library",
					deck: null,
				},
			],
			covers: [],
		} as const;
		const legacy = {
			layout: {
				kind: "Split",
				id: "split-1",
				direction: "horizontal",
				children: [floating, rooted],
			},
			activePaneId: "pane-float",
			nextId: 15,
		};
		const decoded = decodeWorkspace(legacy, GUARDS);
		expect(decoded?.line).toEqual(rooted.line);
		expect(decoded?.nextId).toBe(15);
	});

	test("discards legacy v1 payloads with no Rooted Pane, unknown Subjects, or malformed v2 shapes", () => {
		const floatingOnly = {
			layout: {
				kind: "Pane",
				id: "pane-float",
				line: [
					{
						id: "sheet-1",
						kind: "Sheet",
						presentation: {
							id: "presentation-2",
							subject: { kind: "Note", id: "n1" },
						},
						deck: null,
					},
				],
				covers: [],
			},
			activePaneId: "pane-float",
			nextId: 5,
		};
		expect(decodeWorkspace(floatingOnly, GUARDS)).toBeNull();

		/* unrooted v2 line rejected */
		expect(
			decodeWorkspace(
				{
					version: 2,
					line: [
						{
							id: "sheet-1",
							kind: "MenuItem",
							item: "library",
							deck: null,
						},
					],
					covers: [],
					nextId: 3,
				},
				GUARDS,
			),
		).toBeNull();

		/* unknown MenuItem rejected */
		expect(
			decodeWorkspace(
				{
					version: 2,
					line: [
						{ id: "sheet-1", kind: "Menu", deck: null },
						{
							id: "sheet-2",
							kind: "MenuItem",
							item: "unknown",
							deck: null,
						},
					],
					covers: [],
					nextId: 3,
				},
				GUARDS,
			),
		).toBeNull();

		/* unknown Subject rejected */
		expect(
			decodeWorkspace(
				{
					version: 2,
					line: [{ id: "sheet-1", kind: "Menu", deck: null }],
					covers: [
						{
							id: "sheet-2",
							presentation: {
								id: "p-1",
								subject: { kind: "Bogus", id: "x" },
							},
							deck: null,
						},
					],
					nextId: 4,
				},
				GUARDS,
			),
		).toBeNull();

		/* invalid nextId or non-object rejected */
		expect(decodeWorkspace(null, GUARDS)).toBeNull();
		expect(
			decodeWorkspace(
				{
					version: 2,
					line: [{ id: "sheet-1", kind: "Menu", deck: null }],
					covers: [],
					nextId: 0,
				},
				GUARDS,
			),
		).toBeNull();
	});
});
