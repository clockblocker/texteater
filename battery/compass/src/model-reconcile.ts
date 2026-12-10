import {
	type Cover,
	type DealtCard,
	type Deck,
	findDeck,
	findPane,
	findSheet,
	type LayoutNode,
	type Presentation,
	panesOf,
	type Rung,
	sheetsOf,
	updatePane,
	type WorkspaceState,
} from "./model-selectors";

/** Mints ids from the state's counter; `nextId` is where it stopped. */
export function minter(start: number) {
	let next = start;
	return {
		mint: (kind: "presentation" | "sheet" | "deck" | "pane" | "split") =>
			`${kind}-${(next++).toString()}`,
		get nextId() {
			return next;
		},
	};
}

/** Commits a new layout, keeping the Active Pane on a Pane that exists. */
export function withLayout<S>(
	state: WorkspaceState<S>,
	layout: LayoutNode<S>,
	nextId = state.nextId,
): WorkspaceState<S> {
	const activePaneId = findPane(layout, state.activePaneId)
		? state.activePaneId
		: (panesOf(layout)[0]?.id ?? state.activePaneId);
	return { ...state, layout, activePaneId, nextId };
}

function updateSheet<S>(
	node: LayoutNode<S>,
	sheetId: string,
	update: <T extends Rung<S> | Cover<S>>(sheet: T) => T,
): LayoutNode<S> {
	const sheet = findSheet(node, sheetId);
	if (!sheet) return node;
	return updatePane(node, sheet.paneId, (pane) => ({
		...pane,
		line: pane.line.map((rung) =>
			rung.id === sheetId ? update(rung) : rung,
		),
		covers: pane.covers.map((cover) =>
			cover.id === sheetId ? update(cover) : cover,
		),
	}));
}

export function setDeck<S>(
	node: LayoutNode<S>,
	sheetId: string,
	deck: Deck<S> | null,
): LayoutNode<S> {
	return updateSheet(node, sheetId, (sheet) => ({ ...sheet, deck }));
}

export function present<S>(id: string, card: DealtCard<S>): Presentation<S> {
	return card.key === undefined
		? { id, subject: card.subject }
		: { id, subject: card.subject, key: card.key };
}

type KeyedDealtCard<S> = { readonly subject: S; readonly key: string };

export function reconcileDeck<S>(
	state: WorkspaceState<S>,
	deckId: string,
	cards: readonly KeyedDealtCard<S>[],
): WorkspaceState<S> {
	const keys = new Set(cards.map((card) => card.key));
	if (keys.size !== cards.length) return state;
	const ids = minter(state.nextId);
	const live = reconcileIn(state.layout, deckId, cards, ids.mint);
	/* the Lift's checkpoint keeps up, so a cancel does not undo the update */
	const held = state.held;
	const checkpointLayout = held
		? reconcileIn(
				held.checkpoint.layout,
				deckId,
				cards,
				ids.mint,
				live.minted,
			)
		: null;
	if (!live.changed && !checkpointLayout?.changed) return state;
	const renamed = live.subjects.get(held?.presentation.id ?? "");
	return {
		...withLayout(state, live.layout, ids.nextId),
		held: held && {
			...held,
			presentation:
				renamed === undefined
					? held.presentation
					: { ...held.presentation, subject: renamed },
			checkpoint: checkpointLayout
				? { ...held.checkpoint, layout: checkpointLayout.layout }
				: held.checkpoint,
		},
	};
}

/**
 * Reconciles one Deck in a layout by key. A kept key keeps its Presentation
 * and its place among the kept, and any Sheet showing it takes the new
 * Subject. A new key slots in right after the key given before it, or first
 * when none is, so a Card dealt late takes its place in the given order. It
 * is minted, or reuses `minted` so a checkpoint names it as the live layout
 * does. A key no longer given loses its slot,
 * so a Sheet showing it closes on going back. Unkeyed Cards stay as dealt.
 */
function reconcileIn<S>(
	node: LayoutNode<S>,
	deckId: string,
	cards: readonly KeyedDealtCard<S>[],
	mint: (kind: "presentation") => string,
	minted = new Map<string, string>(),
): {
	readonly layout: LayoutNode<S>;
	readonly changed: boolean;
	readonly subjects: ReadonlyMap<string, S>;
	readonly minted: Map<string, string>;
} {
	const subjects = new Map<string, S>();
	const sheet = findDeck(node, deckId);
	const deck = sheet?.deck;
	if (!sheet || !deck)
		return { layout: node, changed: false, subjects, minted };
	const given = new Map(cards.map((card) => [card.key, card] as const));
	const kept = deck.cards.flatMap((current) => {
		if (current.key === undefined) return [current];
		const card = given.get(current.key);
		if (!card) return [];
		if (sameValue(current.subject, card.subject)) return [current];
		subjects.set(current.id, card.subject);
		return [{ ...current, subject: card.subject }];
	});
	const held = new Set(deck.cards.map((card) => card.key));
	const next = [...kept];
	cards.forEach((card, index) => {
		if (held.has(card.key)) return;
		const id = minted.get(card.key) ?? mint("presentation");
		minted.set(card.key, id);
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
	if (!changed) return { layout: node, changed, subjects, minted };
	let layout = setDeck(node, sheet.sheetId, {
		...deck,
		cards: next,
		frontId,
	});
	for (const [id, subject] of subjects)
		layout = resubject(layout, id, subject);
	return { layout, changed, subjects, minted };
}

/** A Presentation open as a Sheet shows the Subject its Card now has. */
function resubject<S>(
	node: LayoutNode<S>,
	presentationId: string,
	subject: S,
): LayoutNode<S> {
	for (const pane of panesOf(node))
		for (const sheet of sheetsOf(pane))
			if (sheet.presentation?.id === presentationId)
				return updateSheet(node, sheet.sheetId, (s) =>
					"presentation" in s
						? { ...s, presentation: { ...s.presentation, subject } }
						: s,
				);
	return node;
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
