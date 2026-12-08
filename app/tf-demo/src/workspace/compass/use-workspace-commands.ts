import {
	type DealtCard,
	deckHolding,
	type Edge,
	findPane,
	groundOf,
	isRooted,
	type Presentation,
	planNavigation,
	restingCards,
	type WorkspaceCommand,
} from "compass";
import { clearSentence, scrollByDelta } from "./clear-sentence";
import { findSheet, type SheetView, topSheetOf } from "./sheets";
import type { KeyedCard } from "./subject";
import type { CompassWorkspace } from "./use-compass-workspace";

/** How a Deck leaves: physical swipe throw, quiet click-away retract, or 0ms Escape. */
export type SweepMode = "throw" | "quiet" | "instant";

type PreparedDeal = {
	readonly onDealt: (
		deckId: string,
		cardIds: readonly string[],
		warm: boolean,
	) => void;
	readonly scroller: HTMLElement | null;
	readonly scrollDeltaPx: number;
};

/**
 * The workspace commands a reader's actions send. Gestures decide when;
 * these decide what the reducer is told.
 */
export function useWorkspaceCommands<S>({
	workspace,
	smooth,
	deckTopOf,
	prepareDeal,
	cancelQuietSweep,
	sweepAway,
}: {
	workspace: CompassWorkspace<S>;
	/** Scrolls may glide: motion is not reduced. */
	smooth: boolean;
	/** Fallback Deck top in viewport px when contextual layout cannot measure. */
	deckTopOf: (paneId: string) => number | null;
	/** Solves contextual Deck placement before `Deal` dispatches. */
	prepareDeal?: (
		paneId: string,
		sheetId: string,
		selection: string,
		count: number,
		from: HTMLElement,
	) => PreparedDeal | null;
	/** Cancels any in-flight quiet click-away dismiss before dealing a new Deck. */
	cancelQuietSweep?: () => void;
	/** The Cards of a Deck leave for good; it ends once they have. */
	sweepAway: (
		deckId: string,
		cards: readonly Presentation<S>[],
		mode: SweepMode,
		end: () => void,
		run?: () => Promise<unknown>,
	) => void;
}) {
	const { current, dispatch, dispatchBatch } = workspace;

	function applyBatch(commands: readonly WorkspaceCommand<S>[]) {
		if (commands.length === 0) return;
		if (dispatchBatch) {
			dispatchBatch(commands);
			return;
		}
		for (const command of commands) {
			dispatch(command);
		}
	}

	/** ← on a Ground: one rung down the line. The rung's Deck leaves with it. */
	function stepDown(paneId: string) {
		const pane = findPane(current().layout, paneId);
		if (!pane || pane.covers.length || pane.line.length < 2) return;
		dispatch({ type: "GoBack", sheetId: groundOf(pane).id });
	}
	/** ← on a Cover: Collapse when its Card is still on a live Deck, Close otherwise. */
	function leaveCover(cover: SheetView<S>) {
		if (!cover.presentation) return;
		dispatch({ type: "GoBack", sheetId: cover.sheetId });
	}
	/** X: a Floating Pane closes with its Covers and its Deck. */
	function closePane(paneId: string) {
		const pane = findPane(current().layout, paneId);
		if (!pane || isRooted(pane)) return;
		dispatch({ type: "ClosePane", paneId });
	}
	/**
	 * The Deck ends: Escape dispatches immediately (0ms), click-away retracts
	 * quietly without locking input, and a swipe/flick carries throw momentum.
	 * Deferred dispatches are guarded by `deckId` so a rapid new Deal can never
	 * be clobbered by a previous dismiss.
	 */
	function sweep(
		sheetId: string,
		modeOrRun?: SweepMode | (() => Promise<unknown>),
	) {
		const layout = current().layout;
		const sheet = findSheet(layout, sheetId);
		if (!sheet?.deck) return;
		const deckId = sheet.deck.id;
		const mode: SweepMode =
			typeof modeOrRun === "string" ? modeOrRun : "throw";
		const run = typeof modeOrRun === "function" ? modeOrRun : undefined;
		if (mode === "instant") {
			cancelQuietSweep?.();
			dispatch({ type: "Sweep", sheetId });
			return;
		}
		const cards = restingCards(layout, sheet.deck);
		sweepAway(
			deckId,
			cards,
			mode,
			() => {
				const live = findSheet(current().layout, sheetId);
				if (live?.deck?.id === deckId) {
					dispatch({ type: "Sweep", sheetId });
				}
			},
			run,
		);
	}

	return {
		sweep,
		/** The Menu's tap: a Menu Item is the Ground's next rung. */
		openMenuItem: (paneId: string, item: string) => {
			dispatch({
				type: "StepUp",
				paneId,
				to: { kind: "MenuItem", item },
			});
		},
		/** Jump directly to a top-level Menu Item (e.g. Library or Settings) from any rung. */
		goToMenuItem: (paneId: string, item: string) => {
			const state = current();
			const commands = planNavigation(
				state,
				paneId,
				{
					line: [{ kind: "Menu" }, { kind: "MenuItem", item }],
					covers: [],
				},
				() => false,
			);
			applyBatch(commands);
		},
		/** Jump directly down a Rooted Pane's line to `targetIndex` (0 = Menu, 1 = MenuItem, …). */
		jumpToRung: (paneId: string, targetIndex: number) => {
			const pane = findPane(current().layout, paneId);
			if (!pane || !isRooted(pane) || pane.covers.length > 0) return;
			if (targetIndex < 0 || targetIndex >= pane.line.length - 1) return;
			const commands: WorkspaceCommand<S>[] = [];
			for (let i = pane.line.length - 1; i > targetIndex; i -= 1) {
				const rung = pane.line[i];
				if (rung) commands.push({ type: "GoBack", sheetId: rung.id });
			}
			applyBatch(commands);
		},
		/** A Menu Item's selection: it is the Ground's content now. */
		select: (paneId: string, subject: S) => {
			dispatch({
				type: "StepUp",
				paneId,
				to: { kind: "Sheet", subject },
			});
		},
		/**
		 * A Ground walks its line: a Codex pick is one rung more, and next
		 * at a Scroll's end replaces the rungs it does not share.
		 */
		walk: (paneId: string, keep: number, to: readonly S[]) => {
			dispatch({ type: "WalkLine", paneId, keep, to });
		},
		/** A Segment clicked in a Sheet deals a Deck that belongs to that Sheet. */
		deal: (
			paneId: string,
			sheetId: string,
			selection: string,
			cards: readonly DealtCard<S>[],
			from: HTMLElement,
		) => {
			const layout = current().layout;
			const pane = findPane(layout, paneId);
			const top = pane ? topSheetOf(pane) : null;
			if (!pane || !top || top.sheetId !== sheetId) return;
			cancelQuietSweep?.();
			const warm = Boolean(
				top.deck && restingCards(layout, top.deck).length > 0,
			);
			const prepared = prepareDeal?.(
				paneId,
				sheetId,
				selection,
				cards.length,
				from,
			);
			if (!prepared) {
				const deckTop = deckTopOf(paneId);
				if (deckTop !== null) clearSentence(from, deckTop, smooth);
			}
			const nextState = dispatch({
				type: "Deal",
				sheetId,
				selection,
				cards,
			});
			const newDeck = findSheet(nextState.layout, sheetId)?.deck;
			if (prepared && newDeck) {
				prepared.onDealt(
					newDeck.id,
					newDeck.cards.map((card) => card.id),
					warm,
				);
				if (prepared.scrollDeltaPx !== 0 && prepared.scroller) {
					scrollByDelta(
						prepared.scroller,
						prepared.scrollDeltaPx,
						smooth,
					);
				}
			}
		},
		/**
		 * A Presentation's Deck catches up with what it presents, such as
		 * a Resolution's progress: the live Deck holding its slot takes
		 * the Cards by key. It may run while a Card is in hand.
		 */
		reconcile: (presentationId: string, cards: readonly KeyedCard<S>[]) => {
			const holder = deckHolding(current().layout, presentationId);
			if (!holder?.deck) return;
			dispatch({
				type: "ReconcileDeck",
				deckId: holder.deck.id,
				cards,
			});
		},
		bringToFront: (sheetId: string, card: Presentation<S>) => {
			dispatch({
				type: "BringToFront",
				sheetId,
				presentationId: card.id,
			});
		},
		/** A Link pushes a fresh Presentation as a Cover; Go to source is one. */
		follow: (paneId: string, subject: S) => {
			dispatch({ type: "FollowLink", paneId, subject });
		},
		/** A Cover is a form, not a move: a dealt Card keeps its rank in its Deck. */
		openCover: (paneId: string) => {
			dispatch({ type: "Expand", paneId });
		},
		/** A Card on a Deck opens over it at once: the keyboard's Expand. */
		expandCard: (sheetId: string, card: Presentation<S>) => {
			const sheet = findSheet(current().layout, sheetId);
			if (!sheet) return;
			const lifted = dispatch({
				type: "LiftCard",
				sheetId,
				presentationId: card.id,
			});
			if (!lifted.held) return;
			dispatch({ type: "Expand", paneId: sheet.paneId });
		},
		/** A Note or a Scroll dropped on an edge is the new Pane's Ground: a Floating Pane. */
		splitPane: (paneId: string, edge: Edge, size: number) => {
			dispatch({ type: "Expand", paneId, edge, size });
		},
		/** The Pane bar's control: the Ground's ←, or a Floating Pane's X. */
		back: (paneId: string) => {
			const pane = findPane(current().layout, paneId);
			if (!pane) return;
			if (isRooted(pane)) {
				if (!pane.covers.length) stepDown(paneId);
			} else closePane(paneId);
		},
		/** A Cover bar's ←: only the top Cover's is reachable. */
		coverBack: (paneId: string, sheetId: string) => {
			const pane = findPane(current().layout, paneId);
			const top = pane ? topSheetOf(pane) : null;
			if (!top || top.ground || top.sheetId !== sheetId) return;
			leaveCover(top);
		},
		/**
		 * A Cover's ×: every Cover in the Pane leaves at once, each as its ←
		 * would, and the Ground is what remains.
		 */
		clearCovers: (paneId: string) => {
			const pane = findPane(current().layout, paneId);
			if (!pane?.covers.length) return;
			dispatch({ type: "ClearCovers", paneId });
		},
	};
}

export type WorkspaceCommands<S> = ReturnType<typeof useWorkspaceCommands<S>>;
