import { describe, expect, test } from "bun:test";
import {
	createWorkspace,
	deckHolding,
	groundOf,
	restingCards,
	type SheetRef,
	sheetsOf,
	topSheetOf,
	type WorkspaceCommand,
	type WorkspaceState,
	workspaceReducer,
} from "./model";

type Subject = { readonly name: string };
type State = WorkspaceState<Subject>;
type Command = WorkspaceCommand<Subject>;

const note = (name: string): Subject => ({ name });

function reduce(state: State, ...commands: readonly Command[]): State {
	return commands.reduce(workspaceReducer<Subject>, state);
}

function ground(state: State): SheetRef<Subject> {
	const first = sheetsOf(state)[0];
	if (!first) throw new Error("no Ground");
	return first;
}

function top(state: State): SheetRef<Subject> {
	return topSheetOf(state);
}

function atText(): State {
	return reduce(
		createWorkspace<Subject>(),
		{ type: "StepUp", to: { kind: "MenuItem", item: "Library" } },
		{ type: "StepUp", to: { kind: "Sheet", subject: note("Text") } },
	);
}

function dealt(state: State, ...names: readonly string[]): State {
	return reduce(state, {
		type: "Deal",
		sheetId: top(state).sheetId,
		selection: `sel:${names.join(",")}`,
		cards: names.map((name) => ({ subject: note(name) })),
	});
}

describe("the Ground line", () => {
	test("a workspace starts as one Rooted Pane at its Menu", () => {
		const state = createWorkspace<Subject>();
		expect(state.line).toHaveLength(1);
		expect(groundOf(state).kind).toBe("Menu");
		expect(state.covers).toEqual([]);
	});

	test("walks Menu › Menu Item › selection, and a selection on the Ground stays put", () => {
		const menu = createWorkspace<Subject>();
		const lib = reduce(menu, {
			type: "StepUp",
			to: { kind: "MenuItem", item: "Library" },
		});
		expect(groundOf(lib)).toMatchObject({
			kind: "MenuItem",
			item: "Library",
		});

		const text = reduce(lib, {
			type: "StepUp",
			to: { kind: "Sheet", subject: note("Text") },
		});
		expect(ground(text).presentation?.subject.name).toBe("Text");

		/* cannot step up from Menu directly to Sheet, or from Sheet to Sheet */
		expect(
			reduce(menu, {
				type: "StepUp",
				to: { kind: "Sheet", subject: note("Text") },
			}),
		).toBe(menu);
		expect(
			reduce(text, {
				type: "StepUp",
				to: { kind: "Sheet", subject: note("Other") },
			}),
		).toBe(text);
	});

	test("any Menu Item can be a rung, not only the Library", () => {
		const settings = reduce(createWorkspace<Subject>(), {
			type: "StepUp",
			to: { kind: "MenuItem", item: "Settings" },
		});
		expect(groundOf(settings)).toMatchObject({
			kind: "MenuItem",
			item: "Settings",
		});
	});

	test("does not step up under Covers", () => {
		const lib = reduce(createWorkspace<Subject>(), {
			type: "StepUp",
			to: { kind: "MenuItem", item: "Library" },
		});
		const covered = reduce(lib, {
			type: "FollowLink",
			subject: note("Guide"),
		});
		expect(
			reduce(covered, {
				type: "StepUp",
				to: { kind: "Sheet", subject: note("Text") },
			}),
		).toBe(covered);
	});
});

describe("Click a word (Deal & BringToFront)", () => {
	test("Deals a Deck to the top Sheet (Ground or Cover) and replaces any existing Deck", () => {
		const first = dealt(atText(), "Reading", "Lemma", "Surface");
		expect(ground(first).deck?.cards.map((c) => c.subject.name)).toEqual([
			"Reading",
			"Lemma",
			"Surface",
		]);
		const second = dealt(first, "Other");
		expect(ground(second).deck?.cards.map((c) => c.subject.name)).toEqual([
			"Other",
		]);

		const covered = reduce(first, {
			type: "FollowLink",
			subject: note("Lemma"),
		});
		const coverDeck = dealt(covered, "Nested");
		expect(top(coverDeck).deck?.cards.map((c) => c.subject.name)).toEqual([
			"Nested",
		]);
		/* Ground's Deck is untouched while covered */
		expect(ground(coverDeck).deck?.cards).toHaveLength(3);
	});

	test("only the top Sheet deals: a covered Sheet does not", () => {
		const covered = reduce(atText(), {
			type: "FollowLink",
			subject: note("Cover"),
		});
		const tried = reduce(covered, {
			type: "Deal",
			sheetId: ground(covered).sheetId,
			selection: "x",
			cards: [{ subject: note("Reading") }],
		});
		expect(tried).toBe(covered);
	});

	test("a tap on a folded Card brings it to the front", () => {
		const state = dealt(atText(), "Reading", "Lemma", "Surface");
		const deck = ground(state).deck;
		if (!deck) throw new Error("expected deck");
		const surface = deck.cards[2];
		if (!surface) throw new Error("expected card");
		const next = reduce(state, {
			type: "BringToFront",
			sheetId: ground(state).sheetId,
			presentationId: surface.id,
		});
		expect(ground(next).deck?.frontId).toBe(surface.id);
		/* idempotent when already front */
		expect(
			reduce(next, {
				type: "BringToFront",
				sheetId: ground(next).sheetId,
				presentationId: surface.id,
			}),
		).toBe(next);
	});
});

describe("Click a link (FollowLink)", () => {
	test("pushes a fresh Presentation as a Cover, even of a Subject already open", () => {
		const once = reduce(atText(), {
			type: "FollowLink",
			subject: note("Lemma"),
		});
		const twice = reduce(once, {
			type: "FollowLink",
			subject: note("Lemma"),
		});
		expect(twice.covers).toHaveLength(2);
		expect(twice.covers[0]?.presentation.id).not.toBe(
			twice.covers[1]?.presentation.id,
		);
	});

	test("Go to source pushes the Text as a Cover without touching the Ground or prior Covers", () => {
		const state = reduce(
			atText(),
			{ type: "FollowLink", subject: note("Reading") },
			{ type: "FollowLink", subject: note("Text") },
		);
		expect(state.covers.map((c) => c.presentation.subject.name)).toEqual([
			"Reading",
			"Text",
		]);
		expect(ground(state).presentation?.subject.name).toBe("Text");
	});
});

describe("ExpandCard", () => {
	test("atomically opens a resting Card as a Cover while keeping its Deck slot", () => {
		const state = dealt(atText(), "Reading", "Lemma", "Surface");
		const sheetId = ground(state).sheetId;
		const lemma = ground(state).deck?.cards[1];
		if (!lemma) throw new Error("expected card");

		const expanded = reduce(state, {
			type: "ExpandCard",
			sheetId,
			presentationId: lemma.id,
		});
		expect(expanded.covers).toHaveLength(1);
		expect(top(expanded).presentation).toEqual(lemma);
		expect(deckHolding(expanded, lemma.id)?.sheetId).toBe(sheetId);
		const deck = ground(expanded).deck;
		if (!deck) throw new Error("expected deck");
		expect(restingCards(expanded, deck).map((c) => c.id)).not.toContain(
			lemma.id,
		);
	});

	test("ignores non-top Sheets, unknown Cards, or Cards already open as Sheets", () => {
		const state = dealt(atText(), "Reading", "Lemma");
		const sheetId = ground(state).sheetId;
		const reading = ground(state).deck?.cards[0];
		if (!reading) throw new Error("expected card");

		const expanded = reduce(state, {
			type: "ExpandCard",
			sheetId,
			presentationId: reading.id,
		});
		/* Ground is now covered, and `reading` is already open */
		expect(
			reduce(expanded, {
				type: "ExpandCard",
				sheetId,
				presentationId: reading.id,
			}),
		).toBe(expanded);
		expect(
			reduce(state, {
				type: "ExpandCard",
				sheetId,
				presentationId: "missing",
			}),
		).toBe(state);
	});
});

describe("GoBack on Cover and Ground", () => {
	test("collapses a Deck-backed Cover back to front on its live Deck", () => {
		const state = dealt(atText(), "Reading", "Lemma");
		const lemma = ground(state).deck?.cards[1];
		if (!lemma) throw new Error("expected card");
		const expanded = reduce(state, {
			type: "ExpandCard",
			sheetId: ground(state).sheetId,
			presentationId: lemma.id,
		});
		const back = reduce(expanded, {
			type: "GoBack",
			sheetId: top(expanded).sheetId,
		});
		expect(back.covers).toEqual([]);
		expect(ground(back).deck?.frontId).toBe(lemma.id);
	});

	test("closes a Link Cover, drops its own Deck, and only acts on the top Sheet", () => {
		const state = dealt(
			reduce(
				dealt(atText(), "Reading"),
				{ type: "FollowLink", subject: note("A") },
				{ type: "FollowLink", subject: note("B") },
			),
			"Inner",
		);
		/* lower Cover cannot go back */
		expect(
			reduce(state, {
				type: "GoBack",
				sheetId: state.covers[0]?.id ?? "",
			}),
		).toBe(state);

		const back = reduce(state, {
			type: "GoBack",
			sheetId: top(state).sheetId,
		});
		expect(back.covers).toHaveLength(1);
		expect(top(back).presentation?.subject.name).toBe("A");
		expect(ground(back).deck?.cards).toHaveLength(1);
	});

	test("Ground steps one rung down until Menu, dropping its Deck, and never under Covers", () => {
		const covered = reduce(atText(), {
			type: "FollowLink",
			subject: note("Cover"),
		});
		expect(
			reduce(covered, {
				type: "GoBack",
				sheetId: ground(covered).sheetId,
			}),
		).toBe(covered);

		const withDeck = dealt(atText(), "Reading");
		const lib = reduce(withDeck, {
			type: "GoBack",
			sheetId: ground(withDeck).sheetId,
		});
		expect(groundOf(lib)).toMatchObject({
			kind: "MenuItem",
			item: "Library",
		});
		expect(ground(lib).deck).toBeNull();

		const menu = reduce(lib, {
			type: "GoBack",
			sheetId: ground(lib).sheetId,
		});
		expect(groundOf(menu).kind).toBe("Menu");
		expect(
			reduce(menu, { type: "GoBack", sheetId: ground(menu).sheetId }),
		).toBe(menu);
	});
});

describe("WalkLine", () => {
	function libState(): State {
		return reduce(createWorkspace<Subject>(), {
			type: "StepUp",
			to: { kind: "MenuItem", item: "Library" },
		});
	}

	test("walks up multiple rungs from Library and replaces branches cleanly across sections", () => {
		const scroll1 = reduce(libState(), {
			type: "WalkLine",
			keep: 0,
			to: [note("Book"), note("Ch 1"), note("Scroll 1")],
		});
		expect(
			scroll1.line.map((r) =>
				r.kind === "Sheet" ? r.presentation.subject.name : r.kind,
			),
		).toEqual(["Menu", "MenuItem", "Book", "Ch 1", "Scroll 1"]);

		const scroll2 = reduce(scroll1, {
			type: "WalkLine",
			keep: 1,
			to: [note("Ch 2"), note("Scroll 2")],
		});
		expect(
			scroll2.line.map((r) =>
				r.kind === "Sheet" ? r.presentation.subject.name : r.kind,
			),
		).toEqual(["Menu", "MenuItem", "Book", "Ch 2", "Scroll 2"]);
		expect(scroll2.line[2]?.id).toBe(scroll1.line[2]?.id);
	});

	test("refuses walking under Covers, from Menu, out-of-range keep, or empty target", () => {
		const menu = createWorkspace<Subject>();
		expect(
			reduce(menu, { type: "WalkLine", keep: 0, to: [note("A")] }),
		).toBe(menu);
		const lib = libState();
		expect(reduce(lib, { type: "WalkLine", keep: 0, to: [] })).toBe(lib);
		expect(
			reduce(lib, { type: "WalkLine", keep: 2, to: [note("A")] }),
		).toBe(lib);
		const covered = reduce(lib, {
			type: "FollowLink",
			subject: note("C"),
		});
		expect(
			reduce(covered, { type: "WalkLine", keep: 0, to: [note("A")] }),
		).toBe(covered);
	});
});

describe("ClearCovers & Sweep", () => {
	test("ClearCovers collapses every Cover with the lowest Cover winning frontId", () => {
		const state = dealt(atText(), "Reading", "Lemma");
		const [reading, lemma] = ground(state).deck?.cards ?? [];
		if (!reading || !lemma) throw new Error("expected cards");
		const opened = reduce(
			state,
			{
				type: "ExpandCard",
				sheetId: ground(state).sheetId,
				presentationId: reading.id,
			},
			{ type: "FollowLink", subject: note("Link") },
		);
		const cleared = reduce(opened, { type: "ClearCovers" });
		expect(cleared.covers).toEqual([]);
		expect(ground(cleared).deck?.frontId).toBe(reading.id);
		expect(reduce(cleared, { type: "ClearCovers" })).toBe(cleared);
	});

	test("Sweep ends only the top Sheet's Deck and leaves covered Decks intact", () => {
		const withDeck = dealt(atText(), "Reading");
		const covered = reduce(withDeck, {
			type: "FollowLink",
			subject: note("Cover"),
		});
		expect(
			reduce(covered, {
				type: "Sweep",
				sheetId: ground(covered).sheetId,
			}),
		).toBe(covered);

		const swept = reduce(withDeck, {
			type: "Sweep",
			sheetId: ground(withDeck).sheetId,
		});
		expect(ground(swept).deck).toBeNull();
	});

	test("the state survives a JSON round trip", () => {
		const state = reduce(dealt(atText(), "Reading", "Lemma"), {
			type: "FollowLink",
			subject: note("Guide"),
		});
		expect(JSON.parse(JSON.stringify(state))).toEqual(state);
	});
});
