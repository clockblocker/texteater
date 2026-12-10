import { restingCards } from "compass";
import type { RefObject } from "react";
import { useDeckMotion } from "@/workspace/motion/runtime-config";
import type { DeckLayerHandle, Destination, Drag, NoteHandle } from "./gesture";
import type { NoteMoves } from "./note-moves";
import { findSheet } from "./sheets";
import type { CompassWorkspace } from "./use-compass-workspace";
import type { GestureState } from "./use-gesture-state";
import type { WorkspaceCommands } from "./use-workspace-commands";

/**
 * Letting go: what a release sends the reducer and how the Card gets
 * there. `useDrag` decides which release it is (`releaseOf`); this does
 * it. The keyboard's Lift lets go through the same `commitAt` and
 * `releaseInPlace`.
 */
export function useRelease<S>({
	workspace,
	gesture,
	moves,
	commands,
	handles,
	deckLayers,
}: {
	workspace: CompassWorkspace<S>;
	gesture: GestureState<S>;
	moves: NoteMoves;
	commands: WorkspaceCommands<S>;
	handles: RefObject<Map<string, NoteHandle>>;
	deckLayers: RefObject<Map<string, DeckLayerHandle>>;
}) {
	const { VELOCITY_STALE_MS } = useDeckMotion();
	const { current, dispatch } = workspace;
	const { dragRef } = gesture;

	/**
	 * Let go with nowhere to be, for a Card whose home is away: a loose
	 * Card vanishes, and a lifted Cover with no Deck to go back to closes,
	 * as ← would. Either way it fades where it is.
	 */
	function leave(d: Drag<S>) {
		dispatch({ type: "Release" });
		gesture.settle(
			() => moves.fade(d.h),
			() => {},
		);
	}
	/** A lifted Sheet let go with nowhere to be: it is the Sheet again. */
	function restore(d: Drag<S>) {
		moves.resetTransforms(d.h);
		dispatch({ type: "CancelGesture" });
		gesture.tearDown();
	}
	/** A release with nothing under it, or in the Card's own Pane. */
	function goHome(d: Drag<S>, now: number) {
		if (d.home === "slot") {
			const fresh = !d.keyboard && now - d.last.t <= VELOCITY_STALE_MS;
			const velocity = fresh
				? { vx: d.v.vx * 1000, vy: d.v.vy * 1000 }
				: undefined;
			d.h.opacity.jump(1);
			if (d.lifted) moves.foldOffset(d.h);
			dispatch({ type: "Release" });
			gesture.snapBack(d.h, {
				waitMorph: d.lifted,
				velocity: d.lifted ? undefined : velocity,
			});
		} else if (d.home === "restore") restore(d);
		else leave(d);
	}
	/**
	 * Dismisses a Deck from a keyboard Lift or held-Card release, fading the
	 * single composited Deck layer cleanly with zero inter-Card bleed.
	 */
	function sweepByDrag(d: Drag<S>) {
		if (d.deckSheet === null) return;
		/* a Card in hand lets go first: the Sweep takes it from its Deck */
		if (current().held) dispatch({ type: "Release" });
		const layout = current().layout;
		const sheet = findSheet(layout, d.deckSheet);
		if (!sheet?.deck) return;
		const deck = sheet.deck;
		const cardHandles = restingCards(layout, deck).flatMap((card) => {
			const h = handles.current.get(card.id);
			return h ? [h] : [];
		});
		const layer = deckLayers.current.get(deck.id) ?? null;
		commands.sweep(d.deckSheet, () => moves.fadeDeck(cardHandles, layer));
	}
	/**
	 * Opens the dragged Card as a decoupled Rising Sheet Cover:
	 * - A lifted/loose Card resets its drag transforms before mounting as a Cover.
	 * - A Deck Card pulled upward keeps its live offset while its `<DeckFadeLayer>`
	 *   fades smoothly behind the rising Cover, then resets cleanly on Deck return.
	 */
	function growFromHand(d: Drag<S>, commit: () => void) {
		if (d.lifted) moves.resetTransforms(d.h);
		dragRef.current = null;
		gesture.setDrag(null);
		gesture.setDestination(null);
		gesture.setPastCommit(false);
		commit();
		/* a loose Card is a Sheet now; its Presentation lives in the layout */
		gesture.setLoose(null);
	}

	return {
		restore,
		sweepByDrag,
		/** Let go over `target`: do what the preview showed. */
		commitAt: (
			d: Drag<S>,
			target: Destination | null,
			now = performance.now(),
		) => {
			if (!target || target.kind === "return" || target.kind === "home") {
				goHome(d, now);
				return;
			}
			if (target.kind === "sweep") {
				sweepByDrag(d);
				return;
			}
			if (target.kind === "sheet")
				growFromHand(d, () => commands.openCover(target.paneId));
		},
		/**
		 * Let go of a Sheet that never left its bar's slop: a tap on a bar is
		 * not a close, so a Sheet that would close stays a Sheet.
		 */
		releaseInPlace: (d: Drag<S>) => {
			if (d.home === "close") restore(d);
			else goHome(d, performance.now());
		},
	};
}
