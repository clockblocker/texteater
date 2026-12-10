import {
	type Box,
	type PaneNode,
	type Presentation,
	restingCards,
	type WritingDirection,
} from "compass";
import {
	type PointerEvent as ReactPointerEvent,
	type RefObject,
	useEffect,
	useRef,
} from "react";
import { useDeckMotion } from "@/workspace/motion/runtime-config";
import { type SwipeAxis, swipeReleaseOf } from "./deck-fold";
import { type DropReading, destinationAt } from "./destination";
import {
	type DeckLayerHandle,
	type Destination,
	type Drag,
	freshDrag,
	inlineSign,
	isDoubleTap,
	type Lift,
	type NoteHandle,
	releaseOf,
	sameDestination,
	sample,
	type ThrowTuning,
} from "./gesture";
import type { NoteMoves } from "./note-moves";
import { findSheet, type SheetView, sheetsOf } from "./sheets";
import { useBarHold } from "./use-bar-hold";
import type { CompassWorkspace } from "./use-compass-workspace";
import { useDeckSwipe } from "./use-deck-swipe";
import type { GestureState } from "./use-gesture-state";
import { useLift } from "./use-lift";
import { useRelease } from "./use-release";
import type { WorkspaceCommands } from "./use-workspace-commands";

/** A press on the page that has not yet decided whether it is a click. */
export type PagePress = {
	id: number;
	x: number;
	y: number;
	moved: boolean;
	scrolled: boolean;
};

/** A Segment or a Link under a pointer that has not moved yet. */
export type PendingLift<S> = Lift & {
	readonly paneId: string;
	readonly make: () => S;
};

/**
 * The drag-and-throw runtime: a press on a Card, a Heading, a Pane bar, a
 * Segment or a Link becomes a Lift, the hand carries the Held Card, the
 * throw and the pointer decide where it goes, and the release sends the
 * reducer the command it showed. The swipe, the hold to lift and the Lifts
 * from a Sheet, a Ground or nowhere (`useLift`) are their own hooks; this
 * one decides between them and everything else.
 */
export function useDrag<S>({
	root,
	workspace,
	gesture,
	moves,
	commands,
	handles,
	deckLayers,
	sweeps,
	direction,
	paneBoxes,
	tuning,
	reading,
	press,
	linksDrag,
	deckColumnOf,
	markInstantCoverExit,
}: {
	root: RefObject<HTMLElement | null>;
	workspace: CompassWorkspace<S>;
	gesture: GestureState<S>;
	moves: NoteMoves;
	commands: WorkspaceCommands<S>;
	handles: RefObject<Map<string, NoteHandle>>;
	deckLayers: RefObject<Map<string, DeckLayerHandle>>;
	/** Whether a swipe sweeps the Deck; see `CompassProps.sweeps`. */
	sweeps: boolean;
	direction: WritingDirection;
	paneBoxes: Readonly<Record<string, Box>>;
	tuning: ThrowTuning;
	/** What a destination is read against, for the Card in hand. */
	reading: (card: Presentation<S>) => DropReading<S>;
	/** The page's press, so a Lift can say its release is no click. */
	press: RefObject<PagePress | null>;
	linksDrag: boolean;
	/** Where a Pane's Deck sits, in frame coordinates. */
	deckColumnOf: (paneId: string) => Box | null;
	/** Marks a Cover for synchronous 0ms removal before lifting into the hand. */
	markInstantCoverExit?: (paneId: string, sheetId: string) => void;
}) {
	const { ARM_SLOP, COMMIT, CLICK_SLOP, VELOCITY_STALE_MS } = useDeckMotion();
	const { current, dispatch } = workspace;
	const { dragRef } = gesture;
	/** Looks at a still hand again once its throw has gone stale; see `reassess`. */
	const staleTimer = useRef<number | undefined>(undefined);
	useEffect(() => () => window.clearTimeout(staleTimer.current), []);
	const pendingLift = useRef<PendingLift<S> | null>(null);
	/** A Cover Heading or Floating Pane bar under a pointer that has not moved past slop yet. */
	const pendingHeading = useRef<
		| (Lift & {
				readonly sheet: SheetView<S>;
				readonly heading: HTMLElement;
				readonly fromLink: boolean;
		  })
		| null
	>(null);
	/** A lift started under this click: the click is not a click. */
	const swallowClick = useRef(false);
	/** The last tap on a Card, so a second one soon after is a double-click. */
	const lastTap = useRef<{ id: string; t: number } | null>(null);
	const barHold = useBarHold();
	const release = useRelease({
		workspace,
		gesture,
		moves,
		commands,
		handles,
		deckLayers,
	});
	const { liftSheet, liftGround, liftLoose, cancelPendingLift } = useLift({
		root,
		workspace,
		gesture,
		moves,
		handles,
		paneBoxes,
		press,
		deckColumnOf,
		swallowClick,
		capture,
		destinationAt$,
		afterLooseLift: frameMove,
		markInstantCoverExit,
	});
	const swipe = useDeckSwipe({
		moves,
		direction,
		sweeps,
		followersOf,
		deckLayerOf,
	});

	/** Every other resting Card on the Deck `d`'s Card rests in. */
	function followersOf(d: Drag<S>): NoteHandle[] {
		if (d.deckSheet === null) return [];
		const layout = current().layout;
		const deck = findSheet(layout, d.deckSheet)?.deck;
		if (!deck) return [];
		const cards = restingCards(layout, deck);
		return cards.flatMap((card) => {
			const h = handles.current.get(card.id);
			return card.id === d.card.id || !h ? [] : [h];
		});
	}

	/** The Deck id and single composited `<DeckFadeLayer>` handle for `d`, if any. */
	function deckLayerOf(d: Drag<S>): {
		readonly deckId: string | null;
		readonly layer: DeckLayerHandle | null;
	} {
		if (d.deckSheet === null) return { deckId: null, layer: null };
		const deck = findSheet(current().layout, d.deckSheet)?.deck;
		if (!deck) return { deckId: null, layer: null };
		return {
			deckId: deck.id,
			layer: deckLayers.current.get(deck.id) ?? null,
		};
	}

	/** Where letting go at client (`px`, `py`) sends `d`'s Card now. */
	function destinationAt$(
		px: number,
		py: number,
		d: Drag<S>,
		now: number,
	): Destination | null {
		const frameBox = root.current?.getBoundingClientRect();
		if (!frameBox) return null;
		return destinationAt(
			px - frameBox.left,
			py - frameBox.top,
			d,
			now,
			gesture.destinationRef.current,
			reading(d.card),
		);
	}

	function capture(pointerId: number) {
		try {
			root.current?.setPointerCapture(pointerId);
		} catch {
			/* a pointer the browser is not tracking; the frame still hears it */
		}
	}

	/** The Card is in hand from here on, upright at 0° and fully opaque. */
	function takeInHand(d: Drag<S>) {
		const offDeck = !d.lifted && d.deckSheet !== null;
		if (offDeck && d.deckSheet !== null)
			dispatch({
				type: "LiftCard",
				sheetId: d.deckSheet,
				presentationId: d.card.id,
			});
		d.phase = "held";
		d.h.rotate.jump(0);
		gesture.setDrag({ ...d });
	}

	/**
	 * What letting go now would do, shown before it is done: the commit
	 * line of a swipe, and where a Card in hand would land. The release
	 * reads the same two things, so it does what is shown.
	 */
	function reassess(d: Drag<S>, px: number, py: number, now: number) {
		window.clearTimeout(staleTimer.current);
		const next = d.phase === "held" ? destinationAt$(px, py, d, now) : null;
		gesture.setDestination((was) =>
			sameDestination(was, next) ? was : next,
		);
		/* a hand that stops has no throw left in it: once its speed has
		   gone stale, look again without it */
		if (now - d.last.t <= tuning.staleMs)
			staleTimer.current = window.setTimeout(() => {
				if (dragRef.current !== d) return;
				reassess(d, d.last.x, d.last.y, performance.now());
			}, tuning.staleMs + 1);
	}

	// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: complexity baseline (#994): decompose to remove
	function frameMove(event: ReactPointerEvent<HTMLElement>) {
		const fromHeading = pendingHeading.current;
		if (fromHeading && fromHeading.pointerId === event.pointerId) {
			if (
				Math.hypot(
					event.clientX - fromHeading.x,
					event.clientY - fromHeading.y,
				) <= ARM_SLOP
			)
				return;
			pendingHeading.current = null;
			/* a link under the press is not followed once the drag arms */
			if (fromHeading.fromLink) swallowClick.current = true;
			/* Under reduced motion in a single-pane layout, dragging a Cover
			   heading has nowhere else to drop: collapse directly to its Card
			   instead of hopping through a floating hand-card state. */
			if (
				moves.reduce &&
				!fromHeading.sheet.ground &&
				fromHeading.sheet.presentation
			) {
				press.current = null;
				commands.coverBack(
					fromHeading.sheet.paneId,
					fromHeading.sheet.sheetId,
				);
				return;
			}
			liftSheet(
				fromHeading.sheet,
				{
					pointerId: fromHeading.pointerId,
					x: fromHeading.x,
					y: fromHeading.y,
				},
				fromHeading.heading,
				undefined,
				event,
			);
		}
		const pending = pendingLift.current;
		if (pending && pending.pointerId === event.pointerId) {
			if (
				Math.hypot(
					event.clientX - pending.x,
					event.clientY - pending.y,
				) > ARM_SLOP
			) {
				pendingLift.current = null;
				liftLoose(pending, event);
			}
			return;
		}
		const d = dragRef.current;
		if (!d || d.pointerId !== event.pointerId) return;
		const { h } = d;
		const moveX = event.clientX - d.start.x;
		const moveY = event.clientY - d.start.y;
		const dx = d.baseOffset.x + moveX;
		const dy = d.baseOffset.y + moveY;
		sample(d, event.clientX, event.clientY, event.timeStamp, tuning);
		const offDeck = !d.lifted && d.deckSheet !== null;
		if (offDeck) {
			if (d.phase === "pressed" && Math.hypot(moveX, moveY) > ARM_SLOP) {
				const axis: SwipeAxis =
					Math.abs(moveX) >= Math.abs(moveY) ? "inline" : "block";
				d.phase = "swiping";
				d.swipeAxis = axis;
				swipe.startSwipe(d, axis);
				gesture.setDrag({ ...d });
			}
			if (d.phase === "swiping" && d.swipeAxis) {
				const res = swipe.updateSwipe(
					d,
					d.swipeAxis,
					moveX,
					moveY,
					d.swipeSlop ?? ARM_SLOP,
					d.swipeStartPull ?? 0,
				);
				if (d.swipeAction !== res.action) {
					d.swipeAction = res.action;
					gesture.setDrag({ ...d });
				}
				gesture.setPastCommit(res.commits);
			}
			return;
		}
		if (d.phase === "pressed" && Math.hypot(moveX, moveY) > ARM_SLOP) {
			takeInHand(d);
		}
		h.x.set(dx);
		h.y.set(dy);
		h.rotate.set(0);
		reassess(d, event.clientX, event.clientY, event.timeStamp);
	}

	/* --- letting go --- */

	/**
	 * The pointer `pointerId` (any, if none is given) lets go: whatever
	 * was pending under it is off, and the drag it held, if any, is out of
	 * the hand and returned.
	 */
	function letGo(pointerId?: number): Drag<S> | null {
		pendingLift.current = null;
		pendingHeading.current = null;
		barHold.stop();
		cancelPendingLift(pointerId);
		const d = dragRef.current;
		if (!d || (pointerId !== undefined && d.pointerId !== pointerId))
			return null;
		dragRef.current = null;
		window.clearTimeout(staleTimer.current);
		return d;
	}

	function finishDeckSwipe(
		d: Drag<S>,
		axis: SwipeAxis,
		deckSheet: string,
		fresh: boolean,
	) {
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
		gesture.setDrag(null);
		gesture.setDestination(null);
		gesture.setPastCommit(false);
		if (verdict.commits && verdict.action === "dismiss") {
			commands.sweep(deckSheet, () =>
				swipe.commitDismiss(d, axis, speedPxMs * 1000),
			);
			return;
		}
		if (verdict.commits && verdict.action === "expand") {
			swipe.commitExpand();
			commands.expandCard(deckSheet, d.card);
			return;
		}
		swipe.putBack(d, speedPxMs * 1000);
	}

	function frameUp(event: ReactPointerEvent<HTMLElement>) {
		const d = letGo(event.pointerId);
		if (!d) return;
		const { h } = d;
		const fresh =
			!d.keyboard && event.timeStamp - d.last.t <= VELOCITY_STALE_MS;
		if (d.phase === "swiping" && d.swipeAxis && d.deckSheet !== null) {
			finishDeckSwipe(d, d.swipeAxis, d.deckSheet, fresh);
			return;
		}
		const releaseVelocity = fresh
			? { vx: d.v.vx * 1000, vy: d.v.vy * 1000 }
			: undefined;
		/* the release reads what the preview read: the commit line and
		   `destinationAt` at this moment, so it does what was shown */
		const what = releaseOf(
			d,
			moves.reduce && !d.lifted
				? { x: d.last.x - d.start.x, y: d.last.y - d.start.y }
				: { x: h.x.get(), y: h.y.get() },
			event.timeStamp,
			current().layout,
			{ tuning, commit: COMMIT, clickSlop: CLICK_SLOP, direction },
		);
		switch (what.kind) {
			case "in-place":
				release.releaseInPlace(d);
				return;
			case "tap": {
				/* never past the slop, so a tap: glide back from any live offset */
				moves.toRest(h.x, releaseVelocity?.vx);
				moves.toRest(h.y, releaseVelocity?.vy);
				gesture.setDrag(null);
				/* a second tap on the same Card soon after is a double-click:
				   the first brought it to the front, this one expands it. The
				   frame holds the pointer, so the browser's own dblclick goes
				   to the frame, not the Card; the taps are read here */
				const tapped = lastTap.current;
				lastTap.current = { id: d.card.id, t: event.timeStamp };
				if (
					d.deckSheet !== null &&
					isDoubleTap(tapped, d.card.id, event.timeStamp)
				) {
					lastTap.current = null;
					commands.expandCard(d.deckSheet, d.card);
					return;
				}
				if (what.toFront !== null)
					commands.bringToFront(what.toFront, d.card);
				return;
			}
			case "sweep":
				release.sweepByDrag(d);
				return;
			case "snap":
				gesture.setDrag(null);
				gesture.setPastCommit(false);
				swipe.putBack(d, 0);
				return;
			case "commit":
				release.commitAt(
					d,
					destinationAt$(
						event.clientX,
						event.clientY,
						d,
						event.timeStamp,
					),
					event.timeStamp,
				);
		}
	}

	function cancelDrag(event?: ReactPointerEvent<HTMLElement>) {
		const d = letGo(event?.pointerId);
		if (!d) return;
		if (root.current?.hasPointerCapture(d.pointerId))
			root.current.releasePointerCapture(d.pointerId);
		if (d.phase === "swiping") {
			gesture.setDrag(null);
			gesture.setDestination(null);
			gesture.setPastCommit(false);
			swipe.putBack(d, 0);
			return;
		}
		if (d.lifted && d.home !== "slot") {
			release.restore(d);
			return;
		}
		const lifted = current().held !== null;
		dispatch({ type: "CancelGesture" });
		if (d.lifted && lifted) {
			moves.resetTransforms(d.h);
			gesture.tearDown();
		} else gesture.snapBack(d.h);
	}

	return {
		swallowClick,
		barHolding: barHold.holding,
		frameMove,
		frameUp,
		cancelDrag,
		cancelDeckSwipe: swipe.cancelActive,
		/** Start a keyboard Lift of `sheet`, held from `at`: see `useKeyboardLift`. */
		liftSheet,
		liftGround,
		takeInHand,
		commitAt: release.commitAt,
		releaseInPlace: release.releaseInPlace,
		/**
		 * A Card on the Deck goes under the pointer: catches an active return
		 * on that Card with zero jump or slop, or scatters any other Card's
		 * return cleanly before starting a fresh press.
		 */
		cardDown(
			event: ReactPointerEvent<HTMLElement>,
			card: Presentation<S>,
			sheet: SheetView<S>,
		) {
			if (event.button !== 0 || dragRef.current) return;
			const h = handles.current.get(card.id);
			if (!h) return;
			event.preventDefault();
			capture(event.pointerId);
			gesture.endReturn();
			const caught = swipe.canCatch(card.id)
				? swipe.catchReturn(card.id)
				: null;
			if (!caught) {
				swipe.scatterActive();
				if (sheet.deck) {
					deckLayers.current.get(sheet.deck.id)?.cancelEnter();
					for (const sibling of restingCards(
						current().layout,
						sheet.deck,
					)) {
						handles.current.get(sibling.id)?.cancelEnter?.();
					}
				}
				h.cancelEnter?.();
				h.setPointerBlocked?.(false);
				h.rotate.jump(0);
				h.opacity.jump(1);
			} else {
				h.setPointerBlocked?.(false);
				h.rotate.jump(0);
			}
			const baseOffset = { x: h.x.get(), y: h.y.get() };
			const caughtVerdict = caught
				? swipeReleaseOf(
						caught.axis,
						caught.startPull,
						0,
						COMMIT,
						sweeps,
						{
							speed: tuning.flickSpeed,
							decelerationRate: tuning.decelerationRate,
						},
					)
				: null;
			gesture.setPastCommit(Boolean(caughtVerdict?.commits));
			gesture.begin(
				freshDrag<S>({
					card,
					h,
					pointerId: event.pointerId,
					at: {
						x: event.clientX,
						y: event.clientY,
						t: event.timeStamp,
					},
					baseOffset,
					origin: moves.boxOf(h),
					paneId: sheet.paneId,
					deckSheet: sheet.sheetId,
					home: "slot",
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
					lifted: false,
					keyboard: false,
				}),
				null,
			);
		},
		/**
		 * The Pane bar is the Rooted Ground's handle: hold it about a second
		 * and the Ground lifts. Covered, it is nobody's handle.
		 */
		paneBarDown(event: ReactPointerEvent<HTMLElement>, pane: PaneNode<S>) {
			if (event.button !== 0 || barHold.active() || dragRef.current)
				return;
			const target = event.target as HTMLElement;
			const ground = sheetsOf(pane)[0];
			const bar = event.currentTarget;
			if (target.closest("button")) return;
			if (!ground?.presentation || pane.covers.length) return;
			if (pane.line.length < 2) return;
			const lift = {
				pointerId: event.pointerId,
				x: event.clientX,
				y: event.clientY,
			};
			event.preventDefault();
			barHold.start(pane.id, lift, () => liftGround(ground, lift, bar));
		},
		paneBarMove: barHold.move,
		stopBarHold: barHold.stop,
		/**
		 * A Cover's Heading is its bar: dragging past the arm slop lifts the
		 * Cover into the hand, while a plain click inside slop leaves it calm.
		 */
		coverHeadingDown(
			event: ReactPointerEvent<HTMLElement>,
			sheet: SheetView<S>,
		) {
			if (event.button !== 0 || dragRef.current) return;
			const target = event.target as HTMLElement;
			const heading = target.closest<HTMLElement>("[data-heading]");
			if (!heading || target.closest("[data-heading-chrome]")) return;
			const fromLink =
				target.closest("[data-heading-title] button") !== null;
			if (fromLink && !linksDrag) return;
			if (!fromLink) event.preventDefault();
			pendingHeading.current = {
				pointerId: event.pointerId,
				x: event.clientX,
				y: event.clientY,
				sheet,
				heading,
				fromLink,
			};
		},
		/** A press on a Segment or a Link: past the slop, a fresh Card lifts. */
		segmentDown(
			event: ReactPointerEvent<HTMLElement>,
			paneId: string,
			make: () => S,
		) {
			if (event.button !== 0 || dragRef.current) return;
			pendingLift.current = {
				pointerId: event.pointerId,
				x: event.clientX,
				y: event.clientY,
				paneId,
				make,
			};
		},
	};
}
