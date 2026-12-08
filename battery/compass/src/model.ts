import {
	type Cover,
	type DealtCard,
	type Deck,
	deckHolding,
	type Edge,
	findDeck,
	findPane,
	findSheet,
	groundOf,
	heldHome,
	isRooted,
	type LayoutNode,
	type LiftOrigin,
	type PaneNode,
	type Presentation,
	panesOf,
	type Rung,
	replacePane,
	restingCards,
	type SheetRef,
	sheetsOf,
	splitBeside,
	topSheetOf,
	updatePane,
	type WorkspaceCommand,
	type WorkspaceSnapshot,
	type WorkspaceState,
} from "./model-selectors";

export type {
	Cover,
	DealtCard,
	Deck,
	Edge,
	HeldHome,
	LayoutNode,
	PaneNode,
	Presentation,
	Rung,
	SheetRef,
	WorkspaceCommand,
	WorkspaceState,
} from "./model-selectors";
export {
	deckHolding,
	findDeck,
	findPane,
	findSheet,
	groundOf,
	heldHome,
	isRooted,
	openIds,
	panesOf,
	restingCards,
	sheetsOf,
	topSheetOf,
	updatePane,
} from "./model-selectors";

/** One Rooted Pane at its Menu. */
export function createWorkspace<S>(
	options: { readonly paneId?: string } = {},
): WorkspaceState<S> {
	const paneId = options.paneId ?? "pane-1";
	return {
		layout: {
			kind: "Pane",
			id: paneId,
			line: [{ id: "sheet-2", kind: "Menu", deck: null }],
			covers: [],
		},
		activePaneId: paneId,
		nextId: 3,
		held: null,
	};
}

export function workspaceReducer<S>(
	state: WorkspaceState<S>,
	command: WorkspaceCommand<S>,
): WorkspaceState<S> {
	switch (command.type) {
		case "Expand":
			return expand(state, command.paneId, command.edge, command.size);
		case "Release":
			return release(state);
		case "CancelGesture":
			return state.held ? restore(state, state.held.checkpoint) : state;
		case "ActivatePane":
			return findPane(state.layout, command.paneId) &&
				state.activePaneId !== command.paneId
				? { ...state, activePaneId: command.paneId }
				: state;
		case "ReconcileDeck":
			return reconcileDeck(state, command.deckId, command.cards);
	}
	/* while a Card is in hand, nothing else moves under it */
	if (state.held) return state;
	switch (command.type) {
		case "StepUp":
			return stepUp(state, command.paneId, command.to);
		case "WalkLine":
			return walkLine(state, command.paneId, command.keep, command.to);
		case "GoBack":
			return goBack(state, command.sheetId);
		case "SpawnRootedPane":
			return spawnRootedPane(state, command.paneId, command.edge);
		case "Deal":
			return deal(
				state,
				command.sheetId,
				command.selection,
				command.cards,
			);
		case "BringToFront":
			return bringToFront(state, command.sheetId, command.presentationId);
		case "Sweep":
			return sweep(state, command.sheetId);
		case "FollowLink":
			return followLink(state, command.paneId, command.subject);
		case "ClearCovers":
			return clearCovers(state, command.paneId);
		case "ClosePane":
			return closePane(state, command.paneId);
		case "LiftCard":
			return liftCard(state, command.sheetId, command.presentationId);
		case "LiftSheet":
			return liftSheet(state, command.sheetId);
		case "LiftFresh":
			return liftFresh(state, command.paneId, command.subject);
	}
}

/* --- commands --- */

/** Mints ids from the state's counter; `nextId` is where it stopped. */
function minter(start: number) {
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
function withLayout<S>(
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

function setDeck<S>(
	node: LayoutNode<S>,
	sheetId: string,
	deck: Deck<S> | null,
): LayoutNode<S> {
	return updateSheet(node, sheetId, (sheet) => ({ ...sheet, deck }));
}

/** A Sheet's Card goes back in front on the live Deck that still holds it, if one does. */
function collapseTo<S>(
	node: LayoutNode<S>,
	presentationId: string,
): LayoutNode<S> {
	const holder = deckHolding(node, presentationId);
	return holder?.deck
		? setDeck(node, holder.sheetId, {
				...holder.deck,
				frontId: presentationId,
			})
		: node;
}

function isTop<S>(node: LayoutNode<S>, sheet: SheetRef<S>): boolean {
	const pane = findPane(node, sheet.paneId);
	return pane ? topSheetOf(pane).sheetId === sheet.sheetId : false;
}

function stepUp<S>(
	state: WorkspaceState<S>,
	paneId: string,
	to: Extract<WorkspaceCommand<S>, { type: "StepUp" }>["to"],
): WorkspaceState<S> {
	const pane = findPane(state.layout, paneId);
	if (!pane || pane.covers.length) return state;
	const ground = groundOf(pane);
	/* the line runs Menu › Menu Item › selection; a selection, once on the
	   Ground, changes only by going back, a lift or a walk (`WalkLine`) */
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
	return withLayout(
		state,
		updatePane(state.layout, paneId, (p) => ({
			...p,
			line: [...p.line, rung],
		})),
		ids.nextId,
	);
}

function walkLine<S>(
	state: WorkspaceState<S>,
	paneId: string,
	keep: number,
	to: readonly S[],
): WorkspaceState<S> {
	const pane = findPane(state.layout, paneId);
	if (!pane || pane.covers.length || to.length === 0) return state;
	/* the Menu and its Item stay; only Sheet rungs are walked */
	const base = pane.line.filter((rung) => rung.kind !== "Sheet");
	const sheets = pane.line.slice(base.length);
	if (
		!Number.isSafeInteger(keep) ||
		keep < 0 ||
		keep > sheets.length ||
		(isRooted(pane)
			? base.at(-1)?.kind !== "MenuItem"
			: keep !== 0 || to.length !== 1)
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
	return withLayout(
		state,
		updatePane(state.layout, paneId, (p) => ({
			...p,
			line: [...base, ...sheets.slice(0, keep), ...walked],
		})),
		ids.nextId,
	);
}

/** One rung down a Rooted Pane's line; the rung's Deck ends with it. */
function stepDown<S>(node: LayoutNode<S>, pane: PaneNode<S>): LayoutNode<S> {
	return updatePane(node, pane.id, (p) => ({
		...p,
		line: p.line.slice(0, -1),
	}));
}

function canStepDown<S>(pane: PaneNode<S>): boolean {
	return isRooted(pane) && !pane.covers.length && pane.line.length > 1;
}

function goBack<S>(
	state: WorkspaceState<S>,
	sheetId: string,
): WorkspaceState<S> {
	const sheet = findSheet(state.layout, sheetId);
	const pane = sheet && findPane(state.layout, sheet.paneId);
	if (!sheet || !pane || !isTop(state.layout, sheet)) return state;
	if (!sheet.ground)
		return withLayout(state, leaveCover(state.layout, pane, sheetId));
	return canStepDown(pane)
		? withLayout(state, stepDown(state.layout, pane))
		: state;
}

/** A Cover leaves: it collapses to its slot in a live Deck, or closes. */
function leaveCover<S>(
	node: LayoutNode<S>,
	pane: PaneNode<S>,
	coverId: string,
): LayoutNode<S> {
	const cover = pane.covers.find((c) => c.id === coverId);
	if (!cover) return node;
	return collapseTo(
		updatePane(node, pane.id, (p) => ({
			...p,
			covers: p.covers.filter((c) => c.id !== coverId),
		})),
		cover.presentation.id,
	);
}

function spawnRootedPane<S>(
	state: WorkspaceState<S>,
	paneId: string,
	edge: Edge,
): WorkspaceState<S> {
	if (!findPane(state.layout, paneId)) return state;
	const ids = minter(state.nextId);
	const fresh: PaneNode<S> = {
		kind: "Pane",
		id: ids.mint("pane"),
		line: [{ id: ids.mint("sheet"), kind: "Menu", deck: null }],
		covers: [],
	};
	return withLayout(
		state,
		splitBeside(state.layout, paneId, edge, fresh, {
			id: ids.mint("split"),
		}),
		ids.nextId,
	);
}

function deal<S>(
	state: WorkspaceState<S>,
	sheetId: string,
	selection: string,
	cards: readonly DealtCard<S>[],
): WorkspaceState<S> {
	const sheet = findSheet(state.layout, sheetId);
	if (!sheet || !isTop(state.layout, sheet)) return state;
	const ids = minter(state.nextId);
	const deck: Deck<S> = {
		id: ids.mint("deck"),
		selection,
		cards: cards.map((card) => present(ids.mint("presentation"), card)),
		frontId: null,
	};
	return withLayout(state, setDeck(state.layout, sheetId, deck), ids.nextId);
}

function present<S>(id: string, card: DealtCard<S>): Presentation<S> {
	return card.key === undefined
		? { id, subject: card.subject }
		: { id, subject: card.subject, key: card.key };
}

function reconcileDeck<S>(
	state: WorkspaceState<S>,
	deckId: string,
	cards: readonly (DealtCard<S> & { readonly key: string })[],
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
	cards: readonly (DealtCard<S> & { readonly key: string })[],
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

function bringToFront<S>(
	state: WorkspaceState<S>,
	sheetId: string,
	presentationId: string,
): WorkspaceState<S> {
	const deck = findSheet(state.layout, sheetId)?.deck;
	if (
		!deck ||
		deck.frontId === presentationId ||
		!deck.cards.some((card) => card.id === presentationId)
	)
		return state;
	return withLayout(
		state,
		setDeck(state.layout, sheetId, { ...deck, frontId: presentationId }),
	);
}

function sweep<S>(
	state: WorkspaceState<S>,
	sheetId: string,
): WorkspaceState<S> {
	const sheet = findSheet(state.layout, sheetId);
	if (!sheet?.deck || !isTop(state.layout, sheet)) return state;
	return withLayout(state, setDeck(state.layout, sheetId, null));
}

function followLink<S>(
	state: WorkspaceState<S>,
	paneId: string,
	subject: S,
): WorkspaceState<S> {
	if (!findPane(state.layout, paneId)) return state;
	const ids = minter(state.nextId);
	const presentation = { id: ids.mint("presentation"), subject };
	return withLayout(
		state,
		pushCover(state.layout, paneId, ids.mint("sheet"), presentation),
		ids.nextId,
	);
}

function pushCover<S>(
	node: LayoutNode<S>,
	paneId: string,
	sheetId: string,
	presentation: Presentation<S>,
): LayoutNode<S> {
	return updatePane(node, paneId, (pane) => ({
		...pane,
		covers: [...pane.covers, { id: sheetId, presentation, deck: null }],
	}));
}

/**
 * The lowest Cover collapses last, so when two collapse onto one Deck, the
 * one nearest the Ground is in front.
 */
function clearCovers<S>(
	state: WorkspaceState<S>,
	paneId: string,
): WorkspaceState<S> {
	const pane = findPane(state.layout, paneId);
	if (!pane?.covers.length) return state;
	return withLayout(
		state,
		[...pane.covers].reverse().reduce(
			(node, cover) => collapseTo(node, cover.presentation.id),
			updatePane(state.layout, paneId, (p) => ({ ...p, covers: [] })),
		),
	);
}

/** A Floating Pane goes; its Ground collapses to its slot in a live Deck, or closes. */
function removeFloatingPane<S>(
	node: LayoutNode<S>,
	pane: PaneNode<S>,
): LayoutNode<S> | null {
	const without = replacePane(node, pane.id, null);
	if (!without) return null;
	const ground = groundOf(pane);
	return ground.kind === "Sheet"
		? collapseTo(without, ground.presentation.id)
		: without;
}

function closePane<S>(
	state: WorkspaceState<S>,
	paneId: string,
): WorkspaceState<S> {
	const pane = findPane(state.layout, paneId);
	if (!pane || isRooted(pane)) return state;
	const layout = removeFloatingPane(state.layout, pane);
	return layout ? withLayout(state, layout) : state;
}

function liftCard<S>(
	state: WorkspaceState<S>,
	sheetId: string,
	presentationId: string,
): WorkspaceState<S> {
	const sheet = findSheet(state.layout, sheetId);
	const presentation = sheet?.deck
		? restingCards(state.layout, sheet.deck).find(
				(card) => card.id === presentationId,
			)
		: undefined;
	if (!sheet || !presentation) return state;
	return hold(state, state, presentation, {
		kind: "Deck",
		paneId: sheet.paneId,
		sheetId,
	});
}

function liftSheet<S>(
	state: WorkspaceState<S>,
	sheetId: string,
): WorkspaceState<S> {
	const sheet = findSheet(state.layout, sheetId);
	const pane = sheet && findPane(state.layout, sheet.paneId);
	const presentation = sheet?.presentation;
	if (!sheet || !pane || !presentation) return state;
	if (!sheet.ground)
		return hold(
			state,
			withLayout(state, leaveCover(state.layout, pane, sheetId)),
			presentation,
			{ kind: "Cover", paneId: pane.id },
		);
	if (pane.covers.length) return state;
	if (isRooted(pane))
		return canStepDown(pane)
			? hold(
					state,
					withLayout(state, stepDown(state.layout, pane)),
					presentation,
					{ kind: "RootedGround", paneId: pane.id },
				)
			: state;
	const layout = removeFloatingPane(state.layout, pane);
	return layout
		? hold(state, withLayout(state, layout), presentation, {
				kind: "FloatingGround",
				paneId: pane.id,
			})
		: state;
}

function liftFresh<S>(
	state: WorkspaceState<S>,
	paneId: string,
	subject: S,
): WorkspaceState<S> {
	if (!findPane(state.layout, paneId)) return state;
	const ids = minter(state.nextId);
	const presentation = { id: ids.mint("presentation"), subject };
	return hold(state, { ...state, nextId: ids.nextId }, presentation, {
		kind: "Fresh",
		paneId,
	});
}

function hold<S>(
	before: WorkspaceState<S>,
	after: WorkspaceState<S>,
	presentation: Presentation<S>,
	origin: LiftOrigin,
): WorkspaceState<S> {
	return {
		...after,
		held: { presentation, origin, checkpoint: snapshot(before) },
	};
}

function expand<S>(
	state: WorkspaceState<S>,
	paneId: string,
	edge: Edge | undefined,
	size: number | string | undefined,
): WorkspaceState<S> {
	const held = state.held;
	if (!held || !findPane(state.layout, paneId)) return state;
	const ids = minter(state.nextId);
	const settled = { ...state, held: null };
	if (!edge)
		return withLayout(
			settled,
			pushCover(
				state.layout,
				paneId,
				ids.mint("sheet"),
				held.presentation,
			),
			ids.nextId,
		);
	const fresh: PaneNode<S> = {
		kind: "Pane",
		id: ids.mint("pane"),
		line: [
			{
				id: ids.mint("sheet"),
				kind: "Sheet",
				presentation: held.presentation,
				deck: null,
			},
		],
		covers: [],
	};
	return withLayout(
		settled,
		splitBeside(state.layout, paneId, edge, fresh, {
			id: ids.mint("split"),
			...(size === undefined ? {} : { size }),
		}),
		ids.nextId,
	);
}

function release<S>(state: WorkspaceState<S>): WorkspaceState<S> {
	const held = state.held;
	if (!held) return state;
	return heldHome(state) === "restore"
		? restore(state, held.checkpoint)
		: { ...state, held: null };
}

/** Back to a checkpoint; the id counter never runs backwards. */
function restore<S>(
	state: WorkspaceState<S>,
	checkpoint: WorkspaceSnapshot<S>,
): WorkspaceState<S> {
	return { ...checkpoint, nextId: state.nextId, held: null };
}

function snapshot<S>(state: WorkspaceState<S>): WorkspaceSnapshot<S> {
	return {
		layout: state.layout,
		activePaneId: state.activePaneId,
		nextId: state.nextId,
	};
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
