/**
 * The Pane algebra: Panes with a Ground beneath their Covers, the Decks their
 * Sheets deal, and the Held Card of a Lift (tf-demo ADR 0008).
 *
 * It is pure and generic over the Subject, which it never inspects. Every id
 * is a string minted from the state's own counter, and the state holds no
 * functions or DOM, so it survives serialisation. Renderers, gestures, and
 * motion stay with the application.
 */

/** The axis a split lays its two children along; only side-by-side is made for now. */
type SplitDirection = "horizontal" | "vertical";

/**
 * A Pane's side edge, in the writing direction: a Held Card dropped there
 * spawns a Floating Pane beside it. The renderer maps it to a physical side.
 */
export type Edge = "inline-start" | "inline-end";

/**
 * One workspace instance of a Subject. Every Open mints a fresh one, so more
 * than one may show the same Subject.
 */
export type Presentation<S> = {
	readonly id: string;
	readonly subject: S;
	/** The caller's stable key for a dealt Card; `ReconcileDeck` matches on it. */
	readonly key?: string;
};

/** The ordered Cards dealt from one Sheet. */
export type Deck<S> = {
	readonly id: string;
	/** The caller's key for the selection that dealt it, such as the clicked Segment. */
	readonly selection: string;
	/**
	 * Every Card dealt, in rank. A Card keeps its rank in whatever form it
	 * takes: opening it as a Sheet does not move it, and collapsing brings it
	 * back to the same slot.
	 */
	readonly cards: readonly Presentation<S>[];
	/** The Card in front; `null` puts the first resting Card there. */
	readonly frontId: string | null;
};

/** One rung of a Ground line. */
export type Rung<S> = { readonly id: string; readonly deck: Deck<S> | null } & (
	| { readonly kind: "Menu" }
	| { readonly kind: "MenuItem"; readonly item: string }
	| { readonly kind: "Sheet"; readonly presentation: Presentation<S> }
);

export type Cover<S> = {
	readonly id: string;
	readonly presentation: Presentation<S>;
	readonly deck: Deck<S> | null;
};

export type PaneNode<S> = {
	readonly kind: "Pane";
	readonly id: string;
	/** The Ground line, bottom rung first; its last rung is the Ground. */
	readonly line: readonly Rung<S>[];
	/** The Sheets above the Ground, bottom first. */
	readonly covers: readonly Cover<S>[];
};

type SplitNode<S> = {
	readonly kind: "Split";
	readonly id: string;
	readonly direction: SplitDirection;
	readonly children: readonly [LayoutNode<S>, LayoutNode<S>];
	/** The child this split was made for, and the size it opened at. */
	readonly fresh?: {
		readonly paneId: string;
		readonly size: number | string;
	};
};

export type LayoutNode<S> = PaneNode<S> | SplitNode<S>;

/** Where a Held Card was lifted from, which decides where letting it go sends it. */
export type LiftOrigin =
	| {
			readonly kind: "Deck";
			readonly paneId: string;
			readonly sheetId: string;
	  }
	| {
			readonly kind:
				| "Cover"
				| "FloatingGround"
				| "RootedGround"
				| "Fresh";
			readonly paneId: string;
	  };

/**
 * What a Release does to the Held Card: rest in its slot in a live Deck,
 * restore the Rooted Ground it was lifted from, close (a Sheet with no live
 * slot), or vanish (a fresh Card from nowhere).
 */
export type HeldHome = "slot" | "restore" | "close" | "vanish";

export type WorkspaceSnapshot<S> = {
	readonly layout: LayoutNode<S>;
	readonly activePaneId: string;
	/** The next number to mint an id from. */
	readonly nextId: number;
};

type HeldCard<S> = {
	readonly presentation: Presentation<S>;
	readonly origin: LiftOrigin;
	/** The workspace as it was when the Lift began; Cancel gesture restores it. */
	readonly checkpoint: WorkspaceSnapshot<S>;
};

export type WorkspaceState<S> = WorkspaceSnapshot<S> & {
	readonly held: HeldCard<S> | null;
};

export type DealtCard<S> = { readonly subject: S; readonly key?: string };

export type WorkspaceCommand<S> =
	/** Walk the Ground line up: the Menu to a Menu Item, or a Menu Item to its selection. */
	| {
			readonly type: "StepUp";
			readonly paneId: string;
			readonly to:
				| { readonly kind: "MenuItem"; readonly item: string }
				| { readonly kind: "Sheet"; readonly subject: S };
	  }
	/**
	 * Walk the Ground's line to `to`: its first `keep` Sheet rungs stay, the
	 * Sheet rungs above them leave with their Decks, and the line steps up
	 * through `to`, whose last Subject is the new Ground. Picking from a
	 * Codex keeps every rung; next at a Scroll's end keeps the Sections it
	 * shares with the following Scroll (tf-demo ADR 0008). A Floating
	 * Ground has no rung below it, so there `to` only replaces the Ground.
	 */
	| {
			readonly type: "WalkLine";
			readonly paneId: string;
			readonly keep: number;
			readonly to: readonly S[];
	  }
	/** ← on the top Sheet: a Cover collapses or closes; a Rooted Ground steps one rung down. */
	| { readonly type: "GoBack"; readonly sheetId: string }
	/** Spawn an empty Rooted Pane, at its Menu, beside a Pane. */
	| {
			readonly type: "SpawnRootedPane";
			readonly paneId: string;
			readonly edge: Edge;
	  }
	/** A selection in the top Sheet deals it a Deck, replacing any it held. */
	| {
			readonly type: "Deal";
			readonly sheetId: string;
			readonly selection: string;
			readonly cards: readonly DealtCard<S>[];
	  }
	/**
	 * Rewrite a live Deck's Cards by key as a Resolution progresses: kept
	 * keys keep their Presentation and slot, new keys are appended in order.
	 */
	| {
			readonly type: "ReconcileDeck";
			readonly deckId: string;
			readonly cards: readonly (DealtCard<S> & {
				readonly key: string;
			})[];
	  }
	| {
			readonly type: "BringToFront";
			readonly sheetId: string;
			readonly presentationId: string;
	  }
	/** End the Deck of a Sheet that is on top of its Pane. */
	| { readonly type: "Sweep"; readonly sheetId: string }
	/** Push a fresh Presentation as a Cover. Go to source is a Link like any other. */
	| {
			readonly type: "FollowLink";
			readonly paneId: string;
			readonly subject: S;
	  }
	/**
	 * Replace the top Cover's Subject in place without growing the Cover stack
	 * (peer switching such as Guide sibling tabs). Keeps the Cover's sheet slot,
	 * mints a fresh Presentation, returns any replaced Deck-backed Card to its
	 * live Deck, and drops the replaced Cover's own Deck. If the Pane has no
	 * Covers, pushes a fresh Cover like `FollowLink`.
	 */
	| {
			readonly type: "ReplaceTopCover";
			readonly paneId: string;
			readonly subject: S;
	  }
	/** Every Cover in the Pane leaves at once, each as going back would. */
	| { readonly type: "ClearCovers"; readonly paneId: string }
	/** X on a Floating Pane: it closes with its Covers and Decks. */
	| { readonly type: "ClosePane"; readonly paneId: string }
	/** Take a resting Card from its Deck into the hand. */
	| {
			readonly type: "LiftCard";
			readonly sheetId: string;
			readonly presentationId: string;
	  }
	/**
	 * Lift a Sheet: a Cover leaves its stack, a Floating Ground takes its
	 * Pane with it, and a Rooted Ground's Pane steps one rung down.
	 */
	| { readonly type: "LiftSheet"; readonly sheetId: string }
	/** Lift a fresh Presentation dragged out of a Sheet, from a Segment or a Link. */
	| {
			readonly type: "LiftFresh";
			readonly paneId: string;
			readonly subject: S;
	  }
	/**
	 * Settle the Held Card as a Sheet: a Cover inside the Pane, or the Ground
	 * of a new Floating Pane on its side edge, opened at `size`.
	 */
	| {
			readonly type: "Expand";
			readonly paneId: string;
			readonly edge?: Edge;
			readonly size?: number | string;
	  }
	/** Let go of the Held Card where no Pane takes it; see `HeldHome`. */
	| { readonly type: "Release" }
	| { readonly type: "CancelGesture" }
	| { readonly type: "ActivatePane"; readonly paneId: string };

/** A Sheet in a Pane, found by id: the Ground rung or one of its Covers. */
export type SheetRef<S> = {
	readonly paneId: string;
	readonly sheetId: string;
	/** `null` while the Ground is at the Menu or a Menu Item. */
	readonly presentation: Presentation<S> | null;
	readonly deck: Deck<S> | null;
	readonly ground: boolean;
};

/* --- selectors --- */

export function panesOf<S>(node: LayoutNode<S>): readonly PaneNode<S>[] {
	return node.kind === "Pane"
		? [node]
		: node.children.flatMap((child) => panesOf(child));
}

export function findPane<S>(
	node: LayoutNode<S>,
	paneId: string,
): PaneNode<S> | null {
	return panesOf(node).find((pane) => pane.id === paneId) ?? null;
}

/** A Pane whose Ground line starts at the Menu. */
export function isRooted<S>(pane: PaneNode<S>): boolean {
	return pane.line[0]?.kind === "Menu";
}

export function groundOf<S>(pane: PaneNode<S>): Rung<S> {
	const rung = pane.line.at(-1);
	if (!rung) throw new Error(`Pane ${pane.id} has no Ground`);
	return rung;
}

/** Every Sheet in a Pane, bottom first: the Ground, then its Covers. */
export function sheetsOf<S>(pane: PaneNode<S>): readonly SheetRef<S>[] {
	const ground = groundOf(pane);
	return [
		{
			paneId: pane.id,
			sheetId: ground.id,
			presentation: ground.kind === "Sheet" ? ground.presentation : null,
			deck: ground.deck,
			ground: true,
		},
		...pane.covers.map((cover) => ({
			paneId: pane.id,
			sheetId: cover.id,
			presentation: cover.presentation,
			deck: cover.deck,
			ground: false,
		})),
	];
}

export function topSheetOf<S>(pane: PaneNode<S>): SheetRef<S> {
	const top = sheetsOf(pane).at(-1);
	if (!top) throw new Error(`Pane ${pane.id} has no Ground`);
	return top;
}

export function findSheet<S>(
	node: LayoutNode<S>,
	sheetId: string,
): SheetRef<S> | null {
	for (const pane of panesOf(node))
		for (const sheet of sheetsOf(pane))
			if (sheet.sheetId === sheetId) return sheet;
	return null;
}

/** The Sheet holding a Deck, found by the Deck's id. */
export function findDeck<S>(
	node: LayoutNode<S>,
	deckId: string,
): SheetRef<S> | null {
	for (const pane of panesOf(node))
		for (const sheet of sheetsOf(pane))
			if (sheet.deck?.id === deckId) return sheet;
	return null;
}

/** Every Presentation open as a Sheet somewhere, so its Card does not rest on a Deck. */
export function openIds<S>(node: LayoutNode<S>): ReadonlySet<string> {
	const ids = new Set<string>();
	for (const pane of panesOf(node))
		for (const sheet of sheetsOf(pane))
			if (sheet.presentation) ids.add(sheet.presentation.id);
	return ids;
}

/** The Cards a Deck shows at rest: those not open as a Sheet. */
export function restingCards<S>(
	node: LayoutNode<S>,
	deck: Deck<S>,
): readonly Presentation<S>[] {
	const open = openIds(node);
	return deck.cards.filter((card) => !open.has(card.id));
}

/**
 * The Sheet whose live Deck still has a slot for this Card: the Sheet that
 * dealt it is in its stack and the Deck has not been swept or replaced.
 */
export function deckHolding<S>(
	node: LayoutNode<S>,
	presentationId: string,
): SheetRef<S> | null {
	for (const pane of panesOf(node))
		for (const sheet of sheetsOf(pane))
			if (sheet.deck?.cards.some((card) => card.id === presentationId))
				return sheet;
	return null;
}

/** Where a Release would send the Held Card, or `null` with nothing in hand. */
export function heldHome<S>(state: WorkspaceState<S>): HeldHome | null {
	const held = state.held;
	if (!held) return null;
	if (held.origin.kind === "Fresh") return "vanish";
	if (held.origin.kind === "RootedGround") return "restore";
	return deckHolding(state.layout, held.presentation.id) ? "slot" : "close";
}

/* --- layout helpers, pure over the tree --- */

/** Replaces a Pane by id; `null` removes it and lets its sibling take its place. */
export function replacePane<S>(
	node: LayoutNode<S>,
	paneId: string,
	next: LayoutNode<S> | null,
): LayoutNode<S> | null {
	if (node.kind === "Pane") return node.id === paneId ? next : node;
	const [a, b] = node.children;
	const nextA = replacePane(a, paneId, next);
	const nextB = replacePane(b, paneId, next);
	if (nextA === null) return nextB;
	if (nextB === null) return nextA;
	if (nextA === a && nextB === b) return node;
	return { ...node, children: [nextA, nextB] };
}

export function updatePane<S>(
	node: LayoutNode<S>,
	paneId: string,
	update: (pane: PaneNode<S>) => PaneNode<S>,
): LayoutNode<S> {
	const pane = findPane(node, paneId);
	if (!pane) return node;
	return replacePane(node, paneId, update(pane)) ?? node;
}

/**
 * Puts `fresh` beside a Pane, side by side, on the side the edge names. A
 * split's children run in reading order, so `inline-start` puts it first.
 */
export function splitBeside<S>(
	node: LayoutNode<S>,
	paneId: string,
	edge: Edge,
	fresh: PaneNode<S>,
	split: { readonly id: string; readonly size?: number | string },
): LayoutNode<S> {
	const pane = findPane(node, paneId);
	if (!pane) return node;
	const next: SplitNode<S> = {
		kind: "Split",
		id: split.id,
		direction: "horizontal",
		children: edge === "inline-start" ? [fresh, pane] : [pane, fresh],
		...(split.size === undefined
			? {}
			: { fresh: { paneId: fresh.id, size: split.size } }),
	};
	return replacePane(node, paneId, next) ?? node;
}
