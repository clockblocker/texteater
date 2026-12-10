import { describe, expect, test } from "bun:test";
import {
	createWorkspace,
	deckHolding,
	type KeyedCard,
	type SheetRef,
	sheetsOf,
	topSheetOf,
	type WorkspaceCommand,
	type WorkspaceState,
	workspaceReducer,
} from "./model";

type Subject = { readonly name: string; readonly resolved?: boolean };
type State = WorkspaceState<Subject>;
type Command = WorkspaceCommand<Subject>;

const note = (name: string, resolved = false): Subject =>
	resolved ? { name, resolved } : { name };

function reduce(state: State, ...commands: readonly Command[]): State {
	return commands.reduce(workspaceReducer<Subject>, state);
}

function ground(state: State): SheetRef<Subject> {
	const first = sheetsOf(state)[0];
	if (!first) throw new Error("no Ground");
	return first;
}

function atDealtKeyed(...cards: readonly KeyedCard<Subject>[]): State {
	const base = reduce(
		createWorkspace<Subject>(),
		{ type: "StepUp", to: { kind: "MenuItem", item: "Library" } },
		{ type: "StepUp", to: { kind: "Sheet", subject: note("Text") } },
	);
	return reduce(base, {
		type: "Deal",
		sheetId: ground(base).sheetId,
		selection: "word-1",
		cards,
	});
}

describe("ReconcileDeck", () => {
	test("kept keys keep their Presentations and places; a new key slots in after the key given before it", () => {
		const initial = atDealtKeyed(
			{ key: "reading", subject: note("Resolving") },
			{ key: "attestation", subject: note("Attestation") },
		);
		const deck = ground(initial).deck;
		if (!deck) throw new Error("expected deck");
		const [readingId, attestationId] = deck.cards.map((c) => c.id);

		const reconciled = reduce(initial, {
			type: "ReconcileDeck",
			deckId: deck.id,
			cards: [
				{ key: "reading", subject: note("Resolved", true) },
				{ key: "lemma", subject: note("Lemma") },
				{ key: "surface", subject: note("Surface") },
				{ key: "attestation", subject: note("Attestation") },
			],
		});
		const nextDeck = ground(reconciled).deck;
		if (!nextDeck) throw new Error("expected deck");
		expect(nextDeck.id).toBe(deck.id);
		expect(nextDeck.cards.map((c) => c.key)).toEqual([
			"reading",
			"lemma",
			"surface",
			"attestation",
		]);
		expect(nextDeck.cards[0]?.id).toBe(readingId);
		expect(nextDeck.cards[0]?.subject).toEqual(note("Resolved", true));
		expect(nextDeck.cards[3]?.id).toBe(attestationId);
	});

	test("a new key given first goes first, and kept keys keep their order", () => {
		const initial = atDealtKeyed({
			key: "attestation",
			subject: note("Attestation"),
		});
		const deck = ground(initial).deck;
		if (!deck) throw new Error("expected deck");

		const reconciled = reduce(initial, {
			type: "ReconcileDeck",
			deckId: deck.id,
			cards: [
				{ key: "reading", subject: note("Reading") },
				{ key: "attestation", subject: note("Attestation") },
			],
		});
		expect(ground(reconciled).deck?.cards.map((c) => c.key)).toEqual([
			"reading",
			"attestation",
		]);
	});

	test("the Deck keeps its id, Sheet, and front Card unless the front Card is dropped", () => {
		const initial = atDealtKeyed(
			{ key: "reading", subject: note("Reading") },
			{ key: "lemma", subject: note("Lemma") },
		);
		const deck = ground(initial).deck;
		if (!deck) throw new Error("expected deck");
		const lemma = deck.cards[1];
		if (!lemma) throw new Error("expected lemma");

		const fronted = reduce(initial, {
			type: "BringToFront",
			sheetId: ground(initial).sheetId,
			presentationId: lemma.id,
		});
		const kept = reduce(fronted, {
			type: "ReconcileDeck",
			deckId: deck.id,
			cards: [
				{ key: "reading", subject: note("Reading", true) },
				{ key: "lemma", subject: note("Lemma") },
			],
		});
		expect(ground(kept).deck?.frontId).toBe(lemma.id);

		const dropped = reduce(kept, {
			type: "ReconcileDeck",
			deckId: deck.id,
			cards: [{ key: "reading", subject: note("Reading", true) }],
		});
		expect(ground(dropped).deck?.frontId).toBeNull();
	});

	test("an open Cover takes its updated Subject in place and keeps its collapse slot", () => {
		const initial = atDealtKeyed({
			key: "reading",
			subject: note("Step"),
		});
		const deck = ground(initial).deck;
		const card = deck?.cards[0];
		if (!deck || !card) throw new Error("expected card");

		const expanded = reduce(initial, {
			type: "ExpandCard",
			sheetId: ground(initial).sheetId,
			presentationId: card.id,
		});
		const reconciled = reduce(expanded, {
			type: "ReconcileDeck",
			deckId: deck.id,
			cards: [
				{ key: "reading", subject: note("Reading", true) },
				{ key: "lemma", subject: note("Lemma") },
			],
		});
		expect(topSheetOf(reconciled).presentation?.id).toBe(card.id);
		expect(topSheetOf(reconciled).presentation?.subject).toEqual(
			note("Reading", true),
		);
		expect(deckHolding(reconciled, card.id)?.sheetId).toBe(
			ground(reconciled).sheetId,
		);
	});

	test("dropping a key whose Card is open as a Cover removes its collapse slot", () => {
		const initial = atDealtKeyed(
			{ key: "reading", subject: note("Reading") },
			{ key: "temp", subject: note("Temp") },
		);
		const deck = ground(initial).deck;
		const temp = deck?.cards[1];
		if (!deck || !temp) throw new Error("expected card");

		const expanded = reduce(initial, {
			type: "ExpandCard",
			sheetId: ground(initial).sheetId,
			presentationId: temp.id,
		});
		const dropped = reduce(expanded, {
			type: "ReconcileDeck",
			deckId: deck.id,
			cards: [{ key: "reading", subject: note("Reading") }],
		});
		expect(deckHolding(dropped, temp.id)).toBeNull();
		const closed = reduce(dropped, {
			type: "GoBack",
			sheetId: topSheetOf(dropped).sheetId,
		});
		expect(closed.covers).toEqual([]);
		expect(ground(closed).deck?.frontId).toBeNull();
	});

	test("unchanged reconcile returns exact same state, swept Decks stay gone, and duplicate keys are refused", () => {
		const initial = atDealtKeyed({
			key: "reading",
			subject: note("Reading"),
		});
		const deck = ground(initial).deck;
		if (!deck) throw new Error("expected deck");

		expect(
			reduce(initial, {
				type: "ReconcileDeck",
				deckId: deck.id,
				cards: [{ key: "reading", subject: note("Reading") }],
			}),
		).toBe(initial);

		expect(
			reduce(initial, {
				type: "ReconcileDeck",
				deckId: deck.id,
				cards: [
					{ key: "reading", subject: note("A") },
					{ key: "reading", subject: note("B") },
				],
			}),
		).toBe(initial);

		const swept = reduce(initial, {
			type: "Sweep",
			sheetId: ground(initial).sheetId,
		});
		expect(
			reduce(swept, {
				type: "ReconcileDeck",
				deckId: deck.id,
				cards: [{ key: "reading", subject: note("Updated") }],
			}),
		).toBe(swept);
	});
});
