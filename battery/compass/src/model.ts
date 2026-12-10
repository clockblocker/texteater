/**
 * Pure single-pane workspace algebra: one Rooted Pane with a Ground line
 * beneath its Cover stack and the Decks its Sheets deal (web ADR 0008, 0013).
 *
 * Generic over the opaque Subject `S`. Every id is a string minted from the
 * state's monotonic counter, and the state holds no functions or DOM, so it
 * serialises cleanly. Renderers, gestures, and motion stay with the app.
 */

import { minter, present, reconcileDeck, setDeck } from "./reconcile";

/**
 * One workspace instance of a Subject. Every Open mints a fresh one, so more
 * than one Presentation may show the same Subject.
 */
export type Presentation<S> = {
	readonly id: string;
	readonly subject: S;
	/** The caller's stable key for a dealt Card; `ReconcileDeck` matches on it. */
	readonly key?: string;
};

/** Input Card passed to `Deal`. */
export type DealtCard<S> = {
	readonly subject: S;
	readonly key?: string;
};

/** Keyed input Card passed to `ReconcileDeck`. */
export type KeyedCard<S> = {
	readonly subject: S;
	readonly key: string;
};

/** The ordered Cards dealt from one Sheet. */
export type Deck<S> = {
	readonly id: string;
	/** The caller's key for the selection that dealt it, such as the clicked Segment. */
	readonly selection: string;
	/**
	 * Every Card dealt, in rank. A Card keeps its rank in whatever form it
	 * takes: expanding it as a Cover preserves its slot, and collapsing brings
	 * it back to the same slot.
	 */
	readonly cards: readonly Presentation<S>[];
	/** The Card in front; `null` puts the first resting Card there. */
	readonly frontId: string | null;
};

/** One rung of the Rooted Pane's Ground line. */
export type Rung<S> =
	| {
			readonly id: string;
			readonly kind: "Menu";
			readonly deck: Deck<S> | null;
	  }
	| {
			readonly id: string;
			readonly kind: "MenuItem";
			readonly item: string;
			readonly deck: Deck<S> | null;
	  }
	| {
			readonly id: string;
			readonly kind: "Sheet";
			readonly presentation: Presentation<S>;
			readonly deck: Deck<S> | null;
	  };

/** One Cover Sheet stacked above the Ground. */
export type Cover<S> = {
	readonly id: string;
	readonly presentation: Presentation<S>;
	readonly deck: Deck<S> | null;
};

/** Single Rooted Pane workspace state: Ground line (starting at Menu), Covers, and id counter. */
export type WorkspaceState<S> = {
	/** The Ground line, bottom rung first (`line[0]` is always `Menu`); its last rung is the Ground. */
	readonly line: readonly Rung<S>[];
	/** The Cover Sheets above the Ground, bottom first. */
	readonly covers: readonly Cover<S>[];
	/** The next number to mint a sheet, presentation, or deck id from. */
	readonly nextId: number;
};

/** A Sheet in the Pane, found by id: the Ground rung or one of its Covers. */
export type SheetRef<S> = {
	readonly sheetId: string;
	/** `null` while the Ground is at the Menu or a Menu Item. */
	readonly presentation: Presentation<S> | null;
	readonly deck: Deck<S> | null;
	readonly ground: boolean;
};

export type WorkspaceCommand<S> =
	/** Walk the Ground line up: the Menu to a Menu Item, or a Menu Item to its selection. */
	| {
			readonly type: "StepUp";
			readonly to:
				| { readonly kind: "MenuItem"; readonly item: string }
				| { readonly kind: "Sheet"; readonly subject: S };
	  }
	/**
	 * Walk the Ground's line to `to`: its first `keep` Sheet rungs stay, the
	 * Sheet rungs above them leave with their Decks, and the line steps up
	 * through `to`, whose last Subject is the new Ground (web ADR 0008).
	 */
	| {
			readonly type: "WalkLine";
			readonly keep: number;
			readonly to: readonly S[];
	  }
	/** `←` on the top Sheet: a Cover collapses or closes; the Ground steps one rung down. */
	| { readonly type: "GoBack"; readonly sheetId: string }
	/** A selection in the top Sheet deals it a Deck, replacing any it held. */
	| {
			readonly type: "Deal";
			readonly sheetId: string;
			readonly selection: string;
			readonly cards: readonly DealtCard<S>[];
	  }
	/**
	 * Rewrite a live Deck's Cards by key as a Resolution progresses: kept
	 * keys keep their Presentation and slot, new keys slot in order.
	 */
	| {
			readonly type: "ReconcileDeck";
			readonly deckId: string;
			readonly cards: readonly KeyedCard<S>[];
	  }
	/** Bring a Card in `sheetId`'s live Deck to the front. */
	| {
			readonly type: "BringToFront";
			readonly sheetId: string;
			readonly presentationId: string;
	  }
	/** End the Deck of the top Sheet. */
	| { readonly type: "Sweep"; readonly sheetId: string }
	/** Atomically expand a resting Card from the top Sheet's Deck as a Cover. */
	| {
			readonly type: "ExpandCard";
			readonly sheetId: string;
			readonly presentationId: string;
	  }
	/** Push a fresh Presentation as a Cover. Go to source is a Link like any other. */
	| { readonly type: "FollowLink"; readonly subject: S }
	/**
	 * Replace the top Cover's Subject in place without growing the Cover stack
	 * (peer switching such as Guide sibling tabs). Keeps the Cover's sheet slot,
	 * mints a fresh Presentation, returns any replaced Deck-backed Card to its
	 * live Deck, and drops the replaced Cover's own Deck. If there are no Covers,
	 * pushes a fresh Cover like `FollowLink`.
	 */
	| { readonly type: "ReplaceTopCover"; readonly subject: S }
	/** Every Cover leaves at once, each as going back would. */
	| { readonly type: "ClearCovers" };

/* --- constructor --- */

/** One Rooted Pane at its Menu. */
export function createWorkspace<S>(): WorkspaceState<S> {
	return {
		line: [{ id: "sheet-2", kind: "Menu", deck: null }],
		covers: [],
		nextId: 3,
	};
}

/* --- selectors --- */

export function groundOf<S>(state: WorkspaceState<S>): Rung<S> {
	const rung = state.line.at(-1);
	if (!rung) throw new Error("Workspace has no Ground");
	return rung;
}

/** Every Sheet in the Pane, bottom first: the Ground, then its Covers. */
export function sheetsOf<S>(state: WorkspaceState<S>): readonly SheetRef<S>[] {
	const ground = groundOf(state);
	return [
		{
			sheetId: ground.id,
			presentation: ground.kind === "Sheet" ? ground.presentation : null,
			deck: ground.deck,
			ground: true,
		},
		...state.covers.map((cover) => ({
			sheetId: cover.id,
			presentation: cover.presentation,
			deck: cover.deck,
			ground: false,
		})),
	];
}

export function topSheetOf<S>(state: WorkspaceState<S>): SheetRef<S> {
	const top = sheetsOf(state).at(-1);
	if (!top) throw new Error("Workspace has no Ground");
	return top;
}

export function findSheet<S>(
	state: WorkspaceState<S>,
	sheetId: string,
): SheetRef<S> | null {
	return sheetsOf(state).find((sheet) => sheet.sheetId === sheetId) ?? null;
}

/** The Sheet holding a Deck, found by the Deck's id. */
export function findDeck<S>(
	state: WorkspaceState<S>,
	deckId: string,
): SheetRef<S> | null {
	return sheetsOf(state).find((sheet) => sheet.deck?.id === deckId) ?? null;
}

/** Every Presentation open as a Sheet, so its Card does not rest on a Deck. */
export function openIds<S>(state: WorkspaceState<S>): ReadonlySet<string> {
	const ids = new Set<string>();
	for (const sheet of sheetsOf(state))
		if (sheet.presentation) ids.add(sheet.presentation.id);
	return ids;
}

/** The Cards a Deck shows at rest: those not open as a Sheet. */
export function restingCards<S>(
	state: WorkspaceState<S>,
	deck: Deck<S>,
): readonly Presentation<S>[] {
	const open = openIds(state);
	return deck.cards.filter((card) => !open.has(card.id));
}

/**
 * The Sheet whose live Deck still has a slot for this Card: the Sheet that
 * dealt it is in the stack and the Deck has not been swept or replaced.
 */
export function deckHolding<S>(
	state: WorkspaceState<S>,
	presentationId: string,
): SheetRef<S> | null {
	return (
		sheetsOf(state).find((sheet) =>
			sheet.deck?.cards.some((card) => card.id === presentationId),
		) ?? null
	);
}

/* --- reducer --- */

export function workspaceReducer<S>(
	state: WorkspaceState<S>,
	command: WorkspaceCommand<S>,
): WorkspaceState<S> {
	switch (command.type) {
		case "StepUp":
			return stepUp(state, command.to);
		case "WalkLine":
			return walkLine(state, command.keep, command.to);
		case "GoBack":
			return goBack(state, command.sheetId);
		case "Deal":
			return deal(
				state,
				command.sheetId,
				command.selection,
				command.cards,
			);
		case "ReconcileDeck":
			return reconcileDeck(state, command.deckId, command.cards);
		case "BringToFront":
			return bringToFront(state, command.sheetId, command.presentationId);
		case "Sweep":
			return sweep(state, command.sheetId);
		case "ExpandCard":
			return expandCard(state, command.sheetId, command.presentationId);
		case "FollowLink":
			return followLink(state, command.subject);
		case "ReplaceTopCover":
			return replaceTopCover(state, command.subject);
		case "ClearCovers":
			return clearCovers(state);
	}
}

/* --- commands --- */

/** A Sheet's Card goes back in front on the live Deck that still holds it, if one does. */
function collapseTo<S>(
	state: WorkspaceState<S>,
	presentationId: string,
): WorkspaceState<S> {
	const holder = deckHolding(state, presentationId);
	return holder?.deck
		? setDeck(state, holder.sheetId, {
				...holder.deck,
				frontId: presentationId,
			})
		: state;
}

function stepUp<S>(
	state: WorkspaceState<S>,
	to: Extract<WorkspaceCommand<S>, { readonly type: "StepUp" }>["to"],
): WorkspaceState<S> {
	if (state.covers.length > 0) return state;
	const ground = groundOf(state);
	/* the line runs Menu › Menu Item › selection; a selection, once on the
	   Ground, changes only by going back or walking (`WalkLine`) */
	if (ground.kind !== (to.kind === "MenuItem" ? "Menu" : "MenuItem"))
		return state;
	const ids = minter(state.nextId);
	const rung: Rung<S> =
		to.kind === "MenuItem"
			? {
					id: ids.mint("sheet"),
					kind: "MenuItem",
					item: to.item,
					deck: null,
				}
			: {
					id: ids.mint("sheet"),
					kind: "Sheet",
					presentation: {
						id: ids.mint("presentation"),
						subject: to.subject,
					},
					deck: null,
				};
	return {
		...state,
		line: [...state.line, rung],
		nextId: ids.nextId,
	};
}

function walkLine<S>(
	state: WorkspaceState<S>,
	keep: number,
	to: readonly S[],
): WorkspaceState<S> {
	if (state.covers.length > 0 || to.length === 0) return state;
	/* the Menu and its Item stay; only Sheet rungs are walked */
	const base = state.line.filter((rung) => rung.kind !== "Sheet");
	const sheets = state.line.slice(base.length);
	if (
		!Number.isSafeInteger(keep) ||
		keep < 0 ||
		keep > sheets.length ||
		base.at(-1)?.kind !== "MenuItem"
	)
		return state;
	const ids = minter(state.nextId);
	const walked = to.map(
		(subject): Rung<S> => ({
			id: ids.mint("sheet"),
			kind: "Sheet",
			presentation: { id: ids.mint("presentation"), subject },
			deck: null,
		}),
	);
	return {
		...state,
		line: [...base, ...sheets.slice(0, keep), ...walked],
		nextId: ids.nextId,
	};
}

function goBack<S>(
	state: WorkspaceState<S>,
	sheetId: string,
): WorkspaceState<S> {
	const top = topSheetOf(state);
	if (top.sheetId !== sheetId) return state;
	if (!top.ground) {
		const cover = state.covers.at(-1);
		if (!cover) return state;
		return collapseTo(
			{ ...state, covers: state.covers.slice(0, -1) },
			cover.presentation.id,
		);
	}
	return state.line.length > 1
		? { ...state, line: state.line.slice(0, -1) }
		: state;
}

function deal<S>(
	state: WorkspaceState<S>,
	sheetId: string,
	selection: string,
	cards: readonly DealtCard<S>[],
): WorkspaceState<S> {
	if (topSheetOf(state).sheetId !== sheetId) return state;
	const ids = minter(state.nextId);
	const deck: Deck<S> = {
		id: ids.mint("deck"),
		selection,
		cards: cards.map((card) => present(ids.mint("presentation"), card)),
		frontId: null,
	};
	return { ...setDeck(state, sheetId, deck), nextId: ids.nextId };
}

function bringToFront<S>(
	state: WorkspaceState<S>,
	sheetId: string,
	presentationId: string,
): WorkspaceState<S> {
	const deck = findSheet(state, sheetId)?.deck;
	if (
		!deck ||
		deck.frontId === presentationId ||
		!deck.cards.some((card) => card.id === presentationId)
	)
		return state;
	return setDeck(state, sheetId, { ...deck, frontId: presentationId });
}

function sweep<S>(
	state: WorkspaceState<S>,
	sheetId: string,
): WorkspaceState<S> {
	const top = topSheetOf(state);
	if (top.sheetId !== sheetId || !top.deck) return state;
	return setDeck(state, sheetId, null);
}

function expandCard<S>(
	state: WorkspaceState<S>,
	sheetId: string,
	presentationId: string,
): WorkspaceState<S> {
	const top = topSheetOf(state);
	if (top.sheetId !== sheetId || !top.deck) return state;
	const card = restingCards(state, top.deck).find(
		(candidate) => candidate.id === presentationId,
	);
	if (!card) return state;
	const ids = minter(state.nextId);
	return {
		...state,
		covers: [
			...state.covers,
			{ id: ids.mint("sheet"), presentation: card, deck: null },
		],
		nextId: ids.nextId,
	};
}

function followLink<S>(
	state: WorkspaceState<S>,
	subject: S,
): WorkspaceState<S> {
	const ids = minter(state.nextId);
	const presentation: Presentation<S> = {
		id: ids.mint("presentation"),
		subject,
	};
	return {
		...state,
		covers: [
			...state.covers,
			{ id: ids.mint("sheet"), presentation, deck: null },
		],
		nextId: ids.nextId,
	};
}

function replaceTopCover<S>(
	state: WorkspaceState<S>,
	subject: S,
): WorkspaceState<S> {
	const top = state.covers.at(-1);
	if (!top) return followLink(state, subject);
	const ids = minter(state.nextId);
	const presentation: Presentation<S> = {
		id: ids.mint("presentation"),
		subject,
	};
	const replaced: WorkspaceState<S> = {
		...state,
		covers: [
			...state.covers.slice(0, -1),
			{ id: top.id, presentation, deck: null },
		],
		nextId: ids.nextId,
	};
	return collapseTo(replaced, top.presentation.id);
}

/**
 * The lowest Cover collapses last, so when two collapse onto one Deck, the
 * one nearest the Ground is in front.
 */
function clearCovers<S>(state: WorkspaceState<S>): WorkspaceState<S> {
	if (state.covers.length === 0) return state;
	const cleared: WorkspaceState<S> = { ...state, covers: [] };
	return [...state.covers]
		.reverse()
		.reduce(
			(next, cover) => collapseTo(next, cover.presentation.id),
			cleared,
		);
}
