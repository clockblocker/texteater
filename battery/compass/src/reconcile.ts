import {
	type Cover,
	type DealtCard,
	type Deck,
	findDeck,
	type KeyedCard,
	type Presentation,
	type Rung,
	sheetsOf,
	type WorkspaceState,
} from "./model";

/** Mints ids from the state's counter; `nextId` is where it stopped. */
export function minter(start: number) {
	let next = start;
	return {
		mint: (kind: "presentation" | "sheet" | "deck") =>
			`${kind}-${(next++).toString()}`,
		get nextId() {
			return next;
		},
	};
}

function updateSheet<S>(
	state: WorkspaceState<S>,
	sheetId: string,
	update: <T extends Rung<S> | Cover<S>>(sheet: T) => T,
): WorkspaceState<S> {
	let changed = false;
	const line = state.line.map((rung) => {
		if (rung.id !== sheetId) return rung;
		const next = update(rung);
		if (next !== rung) changed = true;
		return next;
	});
	const covers = state.covers.map((cover) => {
		if (cover.id !== sheetId) return cover;
		const next = update(cover);
		if (next !== cover) changed = true;
		return next;
	});
	return changed ? { ...state, line, covers } : state;
}

export function setDeck<S>(
	state: WorkspaceState<S>,
	sheetId: string,
	deck: Deck<S> | null,
): WorkspaceState<S> {
	return updateSheet(state, sheetId, (sheet) => ({ ...sheet, deck }));
}

export function present<S>(id: string, card: DealtCard<S>): Presentation<S> {
	return card.key === undefined
		? { id, subject: card.subject }
		: { id, subject: card.subject, key: card.key };
}

/**
 * Reconciles one Deck by key. A kept key keeps its Presentation and its place
 * among the kept, and any open Sheet showing it takes the new Subject. A new
 * key slots in right after the key given before it, or first when none is, so
 * a Card dealt late takes its place in the given order. A key no longer given
 * loses its slot, so a Cover showing it closes on going back. Unkeyed Cards
 * stay as dealt.
 */
export function reconcileDeck<S>(
	state: WorkspaceState<S>,
	deckId: string,
	cards: readonly KeyedCard<S>[],
): WorkspaceState<S> {
	const keys = new Set(cards.map((card) => card.key));
	if (keys.size !== cards.length) return state;
	const sheet = findDeck(state, deckId);
	const deck = sheet?.deck;
	if (!sheet || !deck) return state;

	const ids = minter(state.nextId);
	const subjects = new Map<string, S>();
	const given = new Map(cards.map((card) => [card.key, card] as const));
	const kept = deck.cards.flatMap((current) => {
		if (current.key === undefined) return [current];
		const card = given.get(current.key);
		if (!card) return [];
		if (sameValue(current.subject, card.subject)) return [current];
		subjects.set(current.id, card.subject);
		return [{ ...current, subject: card.subject }];
	});
	const existingKeys = new Set(deck.cards.map((card) => card.key));
	const next = [...kept];
	cards.forEach((card, index) => {
		if (existingKeys.has(card.key)) return;
		const id = ids.mint("presentation");
		/* right after the Card given before it, or first when none is */
		const before = cards[index - 1]?.key;
		const at =
			before === undefined
				? 0
				: next.findIndex((current) => current.key === before) + 1;
		next.splice(at, 0, present(id, card));
	});
	const frontId = next.some((card) => card.id === deck.frontId)
		? deck.frontId
		: null;
	const changed =
		frontId !== deck.frontId ||
		next.length !== deck.cards.length ||
		next.some((card, index) => card !== deck.cards[index]);
	if (!changed) return state;

	let updated = setDeck(state, sheet.sheetId, {
		...deck,
		cards: next,
		frontId,
	});
	for (const [id, subject] of subjects)
		updated = resubject(updated, id, subject);
	return { ...updated, nextId: ids.nextId };
}

/** A Presentation open as a Sheet shows the Subject its Card now has. */
function resubject<S>(
	state: WorkspaceState<S>,
	presentationId: string,
	subject: S,
): WorkspaceState<S> {
	for (const sheet of sheetsOf(state))
		if (sheet.presentation?.id === presentationId)
			return updateSheet(state, sheet.sheetId, (current) =>
				"presentation" in current
					? {
							...current,
							presentation: { ...current.presentation, subject },
						}
					: current,
			);
	return state;
}

/** Structural equality over plain, serialisable data. */
function sameValue(a: unknown, b: unknown): boolean {
	if (Object.is(a, b)) return true;
	if (
		typeof a !== "object" ||
		typeof b !== "object" ||
		a === null ||
		b === null ||
		Array.isArray(a) !== Array.isArray(b)
	)
		return false;
	const keysA = Object.keys(a);
	const keysB = Object.keys(b);
	return (
		keysA.length === keysB.length &&
		keysA.every(
			(key) =>
				Object.hasOwn(b, key) &&
				sameValue(
					(a as Record<string, unknown>)[key],
					(b as Record<string, unknown>)[key],
				),
		)
	);
}
