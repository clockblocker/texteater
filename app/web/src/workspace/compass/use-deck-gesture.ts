import {
	findSheet,
	type Presentation,
	restingCards,
	type SheetRef,
	type WritingDirection,
} from "compass";
import {
	type PointerEvent as ReactPointerEvent,
	type RefObject,
	useCallback,
	useRef,
	useState,
} from "react";
import { useDeckMotion } from "@/workspace/motion/runtime-config";
import { type SwipeAxis, swipeReleaseOf } from "./deck-fold";
import {
	type DeckDrag,
	type DeckLayerHandle,
	freshDeckDrag,
	inlineSign,
	isDoubleTap,
	type NoteHandle,
	sampleVelocity,
	type ThrowTuning,
} from "./deck-gesture";
import type { NoteMoves } from "./note-moves";
import type { CompassWorkspace } from "./use-compass-workspace";
import { useDeckSwipe } from "./use-deck-swipe";
import type { WorkspaceCommands } from "./use-workspace-commands";

/**
 * Pure ADR 0016 Deck gesture controller:
 * - Tap on an occluded Card Tail → `BringToFront`.
 * - Double-tap on a Card (within 500ms) → atomic `ExpandCard`.
 * - Pointer drag past `ARM_SLOP` (8px) → axis-locked fold-to-close (`Sweep`)
 *   or pull-up (`ExpandCard`), driven from one `pull` MotionValue via `useDeckSwipe`.
 * - Mid-return catch & scatter with zero jump and zero slop.
 */
export function useDeckGesture<S>({
	root,
	workspace,
	moves,
	commands,
	handles,
	deckLayers,
	sweeps,
	direction,
	tuning,
}: {
	readonly root: RefObject<HTMLElement | null>;
	readonly workspace: CompassWorkspace<S>;
	readonly moves: NoteMoves;
	readonly commands: WorkspaceCommands<S>;
	readonly handles: RefObject<Map<string, NoteHandle>>;
	readonly deckLayers: RefObject<Map<string, DeckLayerHandle>>;
	readonly sweeps: boolean;
	readonly direction: WritingDirection;
	readonly tuning: ThrowTuning;
}) {
	const { ARM_SLOP, COMMIT, VELOCITY_STALE_MS } = useDeckMotion();
	const { current } = workspace;

	const [drag, setDrag] = useState<DeckDrag<S> | null>(null);
	const [pastCommit, setPastCommit] = useState(false);
	const dragRef = useRef<DeckDrag<S> | null>(null);
	const lastTap = useRef<{ readonly id: string; readonly t: number } | null>(
		null,
	);

	function followersOf(d: DeckDrag<S>): NoteHandle[] {
		const state = current();
		const deck = findSheet(state, d.deckSheet)?.deck;
		if (!deck) return [];
		return restingCards(state, deck).flatMap((card) => {
			const h = handles.current.get(card.id);
			return card.id === d.card.id || !h ? [] : [h];
		});
	}

	function deckLayerOf(d: DeckDrag<S>): {
		readonly deckId: string | null;
		readonly layer: DeckLayerHandle | null;
	} {
		const deck = findSheet(current(), d.deckSheet)?.deck;
		if (!deck) return { deckId: null, layer: null };
		return {
			deckId: deck.id,
			layer: deckLayers.current.get(deck.id) ?? null,
		};
	}

	const swipe = useDeckSwipe({
		moves,
		direction,
		sweeps,
		followersOf,
		deckLayerOf,
	});

	function capture(pointerId: number) {
		try {
			root.current?.setPointerCapture(pointerId);
		} catch {
			/* pointer not tracked by browser; frame still receives events */
		}
	}

	function releaseDrag(pointerId?: number): DeckDrag<S> | null {
		const d = dragRef.current;
		if (!d || (pointerId !== undefined && d.pointerId !== pointerId)) {
			return null;
		}
		dragRef.current = null;
		return d;
	}

	function frameMove(event: ReactPointerEvent<HTMLElement>) {
		const d = dragRef.current;
		if (!d || d.pointerId !== event.pointerId) return;
		const moveX = event.clientX - d.start.x;
		const moveY = event.clientY - d.start.y;
		sampleVelocity(
			d,
			event.clientX,
			event.clientY,
			event.timeStamp,
			tuning,
		);

		if (d.phase === "pressed" && Math.hypot(moveX, moveY) > ARM_SLOP) {
			const axis: SwipeAxis =
				Math.abs(moveX) >= Math.abs(moveY) ? "inline" : "block";
			d.phase = "swiping";
			d.swipeAxis = axis;
			swipe.startSwipe(d, axis);
			setDrag({ ...d });
		}
		if (d.phase === "swiping" && d.swipeAxis) {
			const res = swipe.updateSwipe(
				d,
				d.swipeAxis,
				moveX,
				moveY,
				d.swipeSlop,
				d.swipeStartPull,
			);
			if (d.swipeAction !== res.action) {
				d.swipeAction = res.action;
				setDrag({ ...d });
			}
			setPastCommit(res.commits);
		}
	}

	function finishSwipe(d: DeckDrag<S>, axis: SwipeAxis, fresh: boolean) {
		const speedPxMs = fresh
			? axis === "inline"
				? d.v.vx * inlineSign(direction)
				: d.v.vy
			: 0;
		const verdict = swipeReleaseOf(
			axis,
			swipe.currentPull(),
			speedPxMs,
			COMMIT,
			sweeps,
			{
				speed: tuning.flickSpeed,
				decelerationRate: tuning.decelerationRate,
			},
		);
		setDrag(null);
		setPastCommit(false);
		if (verdict.commits && verdict.action === "dismiss") {
			commands.sweep(d.deckSheet, () =>
				swipe.commitDismiss(d, axis, speedPxMs * 1000),
			);
			return;
		}
		if (verdict.commits && verdict.action === "expand") {
			swipe.commitExpand();
			commands.expandCard(d.deckSheet, d.card);
			return;
		}
		swipe.putBack(d, speedPxMs * 1000);
	}

	function finishTap(d: DeckDrag<S>, timeStamp: number, fresh: boolean) {
		const releaseV = fresh
			? { vx: d.v.vx * 1000, vy: d.v.vy * 1000 }
			: undefined;
		moves.toRest(d.h.x, releaseV?.vx);
		moves.toRest(d.h.y, releaseV?.vy);
		setDrag(null);
		setPastCommit(false);

		const previousTap = lastTap.current;
		lastTap.current = { id: d.card.id, t: timeStamp };
		if (isDoubleTap(previousTap, d.card.id, timeStamp)) {
			lastTap.current = null;
			commands.expandCard(d.deckSheet, d.card);
			return;
		}
		const state = current();
		const deck = findSheet(state, d.deckSheet)?.deck;
		if (!deck) return;
		const cards = restingCards(state, deck);
		const front = cards.find((c) => c.id === deck.frontId) ?? cards[0];
		if (front?.id !== d.card.id) {
			commands.bringToFront(d.deckSheet, d.card);
		}
	}

	function frameUp(event: ReactPointerEvent<HTMLElement>) {
		const d = releaseDrag(event.pointerId);
		if (!d) return;
		const fresh = event.timeStamp - d.last.t <= VELOCITY_STALE_MS;
		if (d.phase === "swiping" && d.swipeAxis) {
			finishSwipe(d, d.swipeAxis, fresh);
			return;
		}
		finishTap(d, event.timeStamp, fresh);
	}

	function cancelDrag(event?: ReactPointerEvent<HTMLElement>) {
		const d = releaseDrag(event?.pointerId);
		if (!d) return;
		if (root.current?.hasPointerCapture(d.pointerId)) {
			root.current.releasePointerCapture(d.pointerId);
		}
		setDrag(null);
		setPastCommit(false);
		if (d.phase === "swiping") {
			swipe.putBack(d, 0);
			return;
		}
		moves.toRest(d.h.x);
		moves.toRest(d.h.y);
	}

	function cardDown(
		event: ReactPointerEvent<HTMLElement>,
		card: Presentation<S>,
		sheet: SheetRef<S>,
	) {
		if (event.button !== 0 || dragRef.current) return;
		const h = handles.current.get(card.id);
		if (!h) return;
		event.preventDefault();
		capture(event.pointerId);

		const caught = swipe.canCatch(card.id)
			? swipe.catchReturn(card.id)
			: null;
		if (!caught) {
			swipe.scatterActive();
			if (sheet.deck) {
				deckLayers.current.get(sheet.deck.id)?.cancelEnter();
				for (const sibling of restingCards(current(), sheet.deck)) {
					handles.current.get(sibling.id)?.cancelEnter?.();
				}
			}
			h.cancelEnter?.();
			h.setPointerBlocked?.(false);
			h.opacity.jump(1);
		} else {
			h.setPointerBlocked?.(false);
		}

		const caughtVerdict = caught
			? swipeReleaseOf(caught.axis, caught.startPull, 0, COMMIT, sweeps, {
					speed: tuning.flickSpeed,
					decelerationRate: tuning.decelerationRate,
				})
			: null;
		const nextDrag = freshDeckDrag<S>({
			card,
			h,
			pointerId: event.pointerId,
			deckSheet: sheet.sheetId,
			at: { x: event.clientX, y: event.clientY, t: event.timeStamp },
			phase: caught ? "swiping" : "pressed",
			...(caught
				? {
						swipeAxis: caught.axis,
						swipeAction: caughtVerdict?.action,
						swipeSlop: 0,
						swipeStartPull: caught.startPull,
					}
				: {
						swipeSlop: ARM_SLOP,
						swipeStartPull: 0,
					}),
		});
		dragRef.current = nextDrag;
		setDrag(nextDrag);
		setPastCommit(Boolean(caughtVerdict?.commits));
	}

	const isDragging = useCallback(() => dragRef.current !== null, []);

	return {
		drag,
		pastCommit,
		isDragging,
		cardDown,
		frameMove,
		frameUp,
		cancelDrag,
		cancelDeckSwipe: swipe.cancelActive,
	};
}
