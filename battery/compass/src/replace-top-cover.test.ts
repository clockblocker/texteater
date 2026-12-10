import { describe, expect, test } from "bun:test";
import {
	createWorkspace,
	deckHolding,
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

describe("ReplaceTopCover", () => {
	test("replaces the top Cover in place, keeping sheetId and stack depth while minting a fresh presentation and clearing its Deck", () => {
		const initial = reduce(
			atText(),
			{ type: "FollowLink", subject: note("Produkte") },
			{ type: "FollowLink", subject: note("Accusative") },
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
			subject: note("Dative"),
		});

		expect(replaced.covers).toHaveLength(2);
		expect(replaced.covers[0]?.presentation.subject.name).toBe("Produkte");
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
			{ type: "FollowLink", subject: note("Produkte") },
			{ type: "FollowLink", subject: note("Nom") },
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
				subject: note(label),
			});
			expect(state.covers).toHaveLength(2);
			expect(top(state).sheetId).toBe(slotId);
		}

		expect(top(state).presentation?.subject.name).toBe("Wo / Wohin");

		const afterBack = reduce(state, {
			type: "GoBack",
			sheetId: top(state).sheetId,
		});
		expect(afterBack.covers).toHaveLength(1);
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

		const expanded = reduce(dealt, {
			type: "ExpandCard",
			sheetId: ground(dealt).sheetId,
			presentationId: cardA.id,
		});
		const deckBefore = ground(expanded).deck;
		if (!deckBefore) throw new Error("expected deck");
		expect(restingCards(expanded, deckBefore)).toHaveLength(1);

		const replaced = reduce(expanded, {
			type: "ReplaceTopCover",
			subject: note("Guide B"),
		});
		const deckAfter = ground(replaced).deck;
		if (!deckAfter) throw new Error("expected deck after replace");
		expect(deckAfter.frontId).toBe(cardA.id);
		expect(restingCards(replaced, deckAfter)).toHaveLength(2);
		expect(
			deckHolding(replaced, top(replaced).presentation?.id ?? ""),
		).toBeNull();

		const closed = reduce(replaced, {
			type: "GoBack",
			sheetId: top(replaced).sheetId,
		});
		expect(closed.covers).toHaveLength(0);
		expect(ground(closed).deck?.frontId).toBe(cardA.id);
	});

	test("falls back to pushing a Cover when there are no Covers", () => {
		const pushed = reduce(atText(), {
			type: "ReplaceTopCover",
			subject: note("Accusative"),
		});
		expect(pushed.covers).toHaveLength(1);
		expect(top(pushed).presentation?.subject.name).toBe("Accusative");
	});
});
