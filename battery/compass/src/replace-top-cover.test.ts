import { describe, expect, test } from "bun:test";
import {
	createWorkspace,
	deckHolding,
	findPane,
	type PaneNode,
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

const ROOT = "root";
const note = (name: string): Subject => ({ name });

function reduce(state: State, ...commands: readonly Command[]): State {
	return commands.reduce(workspaceReducer<Subject>, state);
}

function pane(state: State, paneId = ROOT): PaneNode<Subject> {
	const found = findPane(state.layout, paneId);
	if (!found) throw new Error(`no Pane ${paneId}`);
	return found;
}

function ground(state: State, paneId = ROOT): SheetRef<Subject> {
	const first = sheetsOf(pane(state, paneId))[0];
	if (!first) throw new Error("no Ground");
	return first;
}

function top(state: State, paneId = ROOT): SheetRef<Subject> {
	return topSheetOf(pane(state, paneId));
}

function atText(): State {
	return reduce(
		createWorkspace<Subject>({ paneId: ROOT }),
		{
			type: "StepUp",
			paneId: ROOT,
			to: { kind: "MenuItem", item: "Library" },
		},
		{
			type: "StepUp",
			paneId: ROOT,
			to: { kind: "Sheet", subject: note("Text") },
		},
	);
}

describe("ReplaceTopCover", () => {
	test("replaces the top Cover in place, keeping sheetId and stack depth while minting a fresh presentation and clearing its Deck", () => {
		const initial = reduce(
			atText(),
			{ type: "FollowLink", paneId: ROOT, subject: note("Produkte") },
			{ type: "FollowLink", paneId: ROOT, subject: note("Accusative") },
		);
		const accCover = top(initial);
		const withDeck = reduce(initial, {
			type: "Deal",
			sheetId: accCover.sheetId,
			selection: "word-1",
			cards: [{ subject: note("Card") }],
		});

		const replaced = reduce(withDeck, {
			type: "ReplaceTopCover",
			paneId: ROOT,
			subject: note("Dative"),
		});

		expect(pane(replaced).covers).toHaveLength(2);
		expect(pane(replaced).covers[0]?.presentation.subject.name).toBe(
			"Produkte",
		);
		expect(top(replaced).sheetId).toBe(accCover.sheetId);
		expect(top(replaced).presentation?.subject.name).toBe("Dative");
		expect(top(replaced).presentation?.id).not.toBe(
			accCover.presentation?.id,
		);
		expect(top(replaced).deck).toBeNull();
	});

	test("switching across 10 sibling peers keeps covers bounded and a single GoBack returns directly to the prior Cover", () => {
		let state = reduce(
			atText(),
			{ type: "FollowLink", paneId: ROOT, subject: note("Produkte") },
			{ type: "FollowLink", paneId: ROOT, subject: note("Nom") },
		);
		const slotId = top(state).sheetId;

		for (const label of [
			"Akk",
			"Dat",
			"Gen",
			"Wo / Wohin",
			"n-Dekl.",
			"Nom",
			"Dat",
			"Gen",
			"Akk",
			"Wo / Wohin",
		]) {
			state = reduce(state, {
				type: "ReplaceTopCover",
				paneId: ROOT,
				subject: note(label),
			});
			expect(pane(state).covers).toHaveLength(2);
			expect(top(state).sheetId).toBe(slotId);
		}

		expect(top(state).presentation?.subject.name).toBe("Wo / Wohin");

		const afterBack = reduce(state, {
			type: "GoBack",
			sheetId: top(state).sheetId,
		});
		expect(pane(afterBack).covers).toHaveLength(1);
		expect(top(afterBack).presentation?.subject.name).toBe("Produkte");
	});

	test("replacing a Deck-backed Cover restores its original Card to the live Deck and leaves the replacement unbacked", () => {
		const dealt = reduce(atText(), {
			type: "Deal",
			sheetId: ground(atText()).sheetId,
			selection: "word",
			cards: [{ subject: note("Guide A") }, { subject: note("Surface") }],
		});
		const cardA = ground(dealt).deck?.cards[0];
		if (!cardA) throw new Error("expected dealt card");

		const expanded = reduce(
			dealt,
			{
				type: "LiftCard",
				sheetId: ground(dealt).sheetId,
				presentationId: cardA.id,
			},
			{ type: "Expand", paneId: ROOT },
		);
		const deckBefore = ground(expanded).deck;
		if (!deckBefore) throw new Error("expected deck");
		expect(restingCards(expanded.layout, deckBefore)).toHaveLength(1);

		const replaced = reduce(expanded, {
			type: "ReplaceTopCover",
			paneId: ROOT,
			subject: note("Guide B"),
		});
		const deckAfter = ground(replaced).deck;
		if (!deckAfter) throw new Error("expected deck after replace");
		expect(deckAfter.frontId).toBe(cardA.id);
		expect(restingCards(replaced.layout, deckAfter)).toHaveLength(2);
		expect(
			deckHolding(replaced.layout, top(replaced).presentation?.id ?? ""),
		).toBeNull();

		const closed = reduce(replaced, {
			type: "GoBack",
			sheetId: top(replaced).sheetId,
		});
		expect(pane(closed).covers).toHaveLength(0);
		expect(ground(closed).deck?.frontId).toBe(cardA.id);
	});

	test("falls back to pushing a Cover when the Pane has no Covers and is ignored while a Card is held or Pane is missing", () => {
		const base = atText();
		const pushed = reduce(base, {
			type: "ReplaceTopCover",
			paneId: ROOT,
			subject: note("Accusative"),
		});
		expect(pane(pushed).covers).toHaveLength(1);
		expect(top(pushed).presentation?.subject.name).toBe("Accusative");

		const held = reduce(pushed, {
			type: "LiftFresh",
			paneId: ROOT,
			subject: note("Floating"),
		});
		expect(
			reduce(held, {
				type: "ReplaceTopCover",
				paneId: ROOT,
				subject: note("Dative"),
			}),
		).toBe(held);

		expect(
			reduce(pushed, {
				type: "ReplaceTopCover",
				paneId: "missing-pane",
				subject: note("Dative"),
			}),
		).toBe(pushed);
	});
});
