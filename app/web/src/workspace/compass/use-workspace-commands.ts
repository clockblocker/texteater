import {
	type DealtCard,
	deckHolding,
	findSheet,
	groundOf,
	type KeyedCard,
	type Presentation,
	planNavigation,
	restingCards,
	type SheetRef,
	topSheetOf,
	type WorkspaceCommand,
} from "compass";
import { clearSentence, scrollByDelta } from "./clear-sentence";
import type { FollowOptions } from "./subject";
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

export type WorkspaceCommands<S> = {
	readonly sweep: (
		sheetId: string,
		modeOrRun?: SweepMode | (() => Promise<unknown>),
	) => void;
	readonly openMenuItem: (item: string) => void;
	readonly goToMenuItem: (item: string) => void;
	readonly jumpToRung: (targetIndex: number) => void;
	readonly select: (subject: S) => void;
	readonly walk: (keep: number, to: readonly S[]) => void;
	readonly deal: (
		sheetId: string,
		selection: string,
		cards: readonly DealtCard<S>[],
		from: HTMLElement,
	) => void;
	readonly reconcile: (
		presentationId: string,
		cards: readonly KeyedCard<S>[],
	) => void;
	readonly bringToFront: (sheetId: string, card: Presentation<S>) => void;
	readonly follow: (subject: S, options?: FollowOptions) => void;
	readonly expandCard: (sheetId: string, card: Presentation<S>) => void;
	readonly back: () => void;
	readonly coverBack: (sheetId: string) => void;
	readonly clearCovers: () => void;
};

/**
 * The workspace commands a reader's actions send. Gestures decide when;
 * these decide what the reducer is told.
 */
export function useWorkspaceCommands<S>({
	workspace,
	smooth,
	deckTop,
	expectedDeckCount,
	prepareDeal,
	cancelQuietSweep,
	sweepAway,
}: {
	readonly workspace: CompassWorkspace<S>;
	/** Scrolls may glide: motion is not reduced. */
	readonly smooth: boolean;
	/** Fallback Deck top in viewport px when contextual layout cannot measure. */
	readonly deckTop: () => number | null;
	/** Expected final Card count for a newly dealt Deck (`>= cards.length`). */
	readonly expectedDeckCount?: (cards: readonly DealtCard<S>[]) => number;
	/** Solves contextual Deck placement before `Deal` dispatches. */
	readonly prepareDeal?: (
		sheetId: string,
		selection: string,
		count: number,
		from: HTMLElement,
		expectedCount?: number,
	) => PreparedDeal | null;
	/** Cancels any in-flight quiet click-away dismiss before dealing a new Deck. */
	readonly cancelQuietSweep?: () => void;
	/** The Cards of a Deck leave for good; it ends once they have. */
	readonly sweepAway: (
		deckId: string,
		cards: readonly Presentation<S>[],
		mode: SweepMode,
		end: () => void,
		run?: () => Promise<unknown>,
	) => void;
}): WorkspaceCommands<S> {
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
	function stepDown() {
		const state = current();
		if (state.covers.length > 0 || state.line.length < 2) return;
		dispatch({ type: "GoBack", sheetId: groundOf(state).id });
	}

	/** ← on a Cover: Collapse when its Card is still on a live Deck, Close otherwise. */
	function leaveCover(cover: SheetRef<S>) {
		if (!cover.presentation) return;
		dispatch({ type: "GoBack", sheetId: cover.sheetId });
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
		const state = current();
		const sheet = findSheet(state, sheetId);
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
		const cards = restingCards(state, sheet.deck);
		sweepAway(
			deckId,
			cards,
			mode,
			() => {
				const live = findSheet(current(), sheetId);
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
		openMenuItem: (item: string) => {
			dispatch({
				type: "StepUp",
				to: { kind: "MenuItem", item },
			});
		},
		/** Jump directly to a top-level Menu Item (e.g. Library or Settings) from any rung. */
		goToMenuItem: (item: string) => {
			const commands = planNavigation(
				current(),
				{
					line: [{ kind: "Menu" }, { kind: "MenuItem", item }],
					covers: [],
				},
				() => false,
			);
			applyBatch(commands);
		},
		/** Jump directly down the Ground line to `targetIndex` (0 = Menu, 1 = MenuItem, …). */
		jumpToRung: (targetIndex: number) => {
			const state = current();
			if (state.covers.length > 0) return;
			if (targetIndex < 0 || targetIndex >= state.line.length - 1) return;
			const commands: WorkspaceCommand<S>[] = [];
			for (let i = state.line.length - 1; i > targetIndex; i -= 1) {
				const rung = state.line[i];
				if (rung) commands.push({ type: "GoBack", sheetId: rung.id });
			}
			applyBatch(commands);
		},
		/** A Menu Item's selection: it is the Ground's content now. */
		select: (subject: S) => {
			dispatch({
				type: "StepUp",
				to: { kind: "Sheet", subject },
			});
		},
		/**
		 * A Ground walks its line: a Codex pick is one rung more, and next
		 * at a Scroll's end replaces the rungs it does not share.
		 */
		walk: (keep: number, to: readonly S[]) => {
			dispatch({ type: "WalkLine", keep, to });
		},
		/** A Segment clicked in a Sheet deals a Deck that belongs to that Sheet. */
		deal: (
			sheetId: string,
			selection: string,
			cards: readonly DealtCard<S>[],
			from: HTMLElement,
		) => {
			const state = current();
			const top = topSheetOf(state);
			if (top.sheetId !== sheetId) return;
			cancelQuietSweep?.();
			const warm = Boolean(
				top.deck && restingCards(state, top.deck).length > 0,
			);
			const prepared = prepareDeal?.(
				sheetId,
				selection,
				cards.length,
				from,
				expectedDeckCount?.(cards),
			);
			if (!prepared) {
				const topPx = deckTop();
				if (topPx !== null) clearSentence(from, topPx, smooth);
			}
			const nextState = dispatch({
				type: "Deal",
				sheetId,
				selection,
				cards,
			});
			const newDeck = findSheet(nextState, sheetId)?.deck;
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
		 * the Cards by key.
		 */
		reconcile: (presentationId: string, cards: readonly KeyedCard<S>[]) => {
			const holder = deckHolding(current(), presentationId);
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
		/**
		 * A Link pushes a fresh Presentation as a Cover (Go to source is one),
		 * or replaces the active top Cover in place when `options.replace` is set.
		 */
		follow: (subject: S, options?: FollowOptions) => {
			dispatch({
				type: options?.replace ? "ReplaceTopCover" : "FollowLink",
				subject,
			});
		},
		/** A Card on a Deck expands atomically into a Cover (pull-up, double-tap, or keyboard Open). */
		expandCard: (sheetId: string, card: Presentation<S>) => {
			dispatch({
				type: "ExpandCard",
				sheetId,
				presentationId: card.id,
			});
		},
		/** The top bar's ← control: steps one rung down the Ground line. */
		back: () => {
			stepDown();
		},
		/** A Cover bar's ←: only the top Cover's is reachable. */
		coverBack: (sheetId: string) => {
			const top = topSheetOf(current());
			if (top.ground || top.sheetId !== sheetId) return;
			leaveCover(top);
		},
		/**
		 * A Cover's ×: every Cover leaves at once, each as its ← would,
		 * and the Ground is what remains.
		 */
		clearCovers: () => {
			if (current().covers.length === 0) return;
			dispatch({ type: "ClearCovers" });
		},
	};
}
