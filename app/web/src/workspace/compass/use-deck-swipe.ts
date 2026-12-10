import type { WritingDirection } from "compass";
import {
	type AnimationPlaybackControls,
	animate,
	motionValue,
} from "motion/react";
import { useEffect, useRef } from "react";
import {
	boundedReturnVelocity,
	rubberBand,
} from "@/workspace/motion/motion-spec";
import { useDeckMotion } from "@/workspace/motion/runtime-config";
import {
	bindDeckFold,
	type DeckFoldBinding,
	dismissesAlong,
	type SwipeAction,
	type SwipeAxis,
	swipeActionOf,
	takeUp,
	travelOf,
} from "./deck-fold";
import {
	type DeckDrag,
	type DeckLayerHandle,
	inlineSign,
	type NoteHandle,
} from "./deck-gesture";
import type { NoteMoves } from "./note-moves";

/**
 * Deck fold-to-close swipe engine (resurrected from D · Swipe actions):
 * - Drives the swiped Card (`lead`), every other resting Card on the Deck, and
 *   the single composited `<DeckFadeLayer>` opacity from one `pull` MotionValue.
 * - Inline-start and pull-down fold all other Cards cleanly onto `lead` while
 *   keeping every Card's `z-index` untouched (`opacity: 1 → 0.5`).
 * - Pull-up slides `lead` toward Cover expansion (`share = 0`, `opacity = 1`).
 * - Short of threshold, `pull` springs back to `0` on critically damped
 *   `DRAG_SPRING`, unfolding the Deck and restoring opacity in lockstep, and
 *   remaining 100% catchable mid-return with zero jump or slop.
 */
export function useDeckSwipe<S>({
	moves,
	direction,
	sweeps,
	followersOf,
	deckLayerOf,
}: {
	readonly moves: NoteMoves;
	readonly direction: WritingDirection;
	readonly sweeps: boolean;
	/** Every other resting Card on `d`'s Deck. */
	readonly followersOf: (d: DeckDrag<S>) => readonly NoteHandle[];
	/** The Deck id and single composited `<DeckFadeLayer>` for `d`, if any. */
	readonly deckLayerOf: (d: DeckDrag<S>) => {
		readonly deckId: string | null;
		readonly layer: DeckLayerHandle | null;
	};
}) {
	const {
		COMMIT,
		SPRING,
		DRAG_SPRING,
		DECK_SWIPE_DISMISS_OPACITY,
		DECK_SWIPE_TAKE_UP_PX,
		DECK_SWIPE_RUBBER_LIMIT_PX,
	} = useDeckMotion();
	const { reduce } = moves;
	const sign = inlineSign(direction);

	const pullRef = useRef(motionValue(0));
	const bindingRef = useRef<DeckFoldBinding | null>(null);
	const putBackRef = useRef<{
		readonly control: AnimationPlaybackControls;
		readonly gen: number;
	} | null>(null);
	const genRef = useRef(0);

	useEffect(
		() => () => {
			putBackRef.current?.control.stop();
			putBackRef.current = null;
			bindingRef.current?.stop();
			bindingRef.current = null;
		},
		[],
	);

	function stopPutBack() {
		genRef.current += 1;
		putBackRef.current?.control.stop();
		putBackRef.current = null;
	}

	/** Whether pressing `cardId` catches an active mid-return swipe on that Card. */
	function canCatch(cardId: string): boolean {
		const bound = bindingRef.current;
		return (
			bound?.leadId === cardId && Math.abs(pullRef.current.get()) > 0.5
		);
	}

	/** Stops `putBack` in place and hands the active binding back to the pointer. */
	function catchReturn(cardId: string): {
		readonly axis: SwipeAxis;
		readonly startPull: number;
	} | null {
		const bound = bindingRef.current;
		if (!bound || bound.leadId !== cardId) return null;
		stopPutBack();
		pullRef.current.stop();
		return { axis: bound.axis, startPull: pullRef.current.get() };
	}

	/** Scatters an active mid-return fold cleanly when another Card is pressed. */
	function scatterActive() {
		stopPutBack();
		const bound = bindingRef.current;
		if (!bound) return;
		bindingRef.current = null;
		bound.scatter();
		pullRef.current.jump(0);
	}

	/** Hard-stops any active fold binding (e.g. Escape, external Sweep, or new Deal). */
	function cancelActive() {
		stopPutBack();
		const bound = bindingRef.current;
		if (!bound) return;
		bindingRef.current = null;
		bound.stop();
		pullRef.current.jump(0);
		if (bound.deckLayer) {
			bound.deckLayer.opacity.jump(1);
			bound.deckLayer.setFading(false);
		}
	}

	/** Binds `d.card` and its sibling Cards into a fresh single-pull Deck fold. */
	function startSwipe(d: DeckDrag<S>, axis: SwipeAxis) {
		scatterActive();
		pullRef.current.jump(0);
		if (reduce) return;
		const { deckId, layer } = deckLayerOf(d);
		const followers = followersOf(d);
		bindingRef.current = bindDeckFold({
			leadId: d.card.id,
			deckId,
			lead: d.h,
			followers,
			deckLayer: layer,
			axis,
			direction,
			pull: pullRef.current,
			threshold: COMMIT,
			dismisses: sweeps,
			dismissOpacity: DECK_SWIPE_DISMISS_OPACITY,
			settle: (value, to, velocity) => {
				moves.settleValue(value, to, velocity);
			},
			onScatterOpacityRest: (targetLayer) => {
				const control = moves.settleValue(
					targetLayer.opacity,
					1,
					targetLayer.opacity.getVelocity(),
				);
				if (!control) {
					targetLayer.setFading(false);
					return;
				}
				void control.then(() => {
					if (
						!bindingRef.current &&
						Math.abs(targetLayer.opacity.get() - 1) < 1e-3
					) {
						targetLayer.setFading(false);
					}
				});
			},
		});
	}

	/** Computes live `pull` along `axis`, updates the fold binding, and returns current verdict. */
	function updateSwipe(
		d: DeckDrag<S>,
		axis: SwipeAxis,
		moveX: number,
		moveY: number,
		slop: number,
		startPull: number,
	): {
		readonly commits: boolean;
		readonly action: SwipeAction;
		readonly pullPx: number;
	} {
		const raw = axis === "inline" ? sign * moveX : moveY;
		const hand = startPull + takeUp(raw, slop, DECK_SWIPE_TAKE_UP_PX);
		const isClose = sweeps && dismissesAlong(axis, hand);
		const isExpand = axis === "block" && hand < 0;
		let nextPull: number;
		if (isClose || isExpand) {
			const box = d.h.box();
			const restScale = d.h.restScale?.() ?? 1;
			const footprint =
				(axis === "inline" ? box.width : box.height) * restScale;
			const end = footprint > 0 ? footprint : COMMIT * 3;
			nextPull =
				Math.sign(hand) *
				travelOf(Math.abs(hand), end, DECK_SWIPE_RUBBER_LIMIT_PX);
		} else {
			nextPull = rubberBand(hand, DECK_SWIPE_RUBBER_LIMIT_PX);
		}
		pullRef.current.set(nextPull);
		const verdict = swipeActionOf(axis, nextPull, COMMIT, sweeps);
		return { ...verdict, pullPx: nextPull };
	}

	/** Current live signed logical `pull` offset in px. */
	function currentPull(): number {
		return pullRef.current.get();
	}

	/**
	 * Commits Close deck: freezes the fold where every Card shows, then drifts
	 * calmly (`≤ 40 px` exponential decay) while the single layer fades (`220 ms`).
	 */
	function commitDismiss(
		d: DeckDrag<S>,
		axis: SwipeAxis,
		speedPxS: number,
	): Promise<unknown> {
		stopPutBack();
		const bound = bindingRef.current;
		bindingRef.current = null;
		const alreadyFolded = bound ? bound.share() >= 0.999 : false;
		bound?.stop();
		const logicalSign: -1 | 1 = axis === "inline" ? -1 : 1;
		const { layer } = deckLayerOf(d);
		const lead = bound?.lead ?? d.h;
		const followers =
			bound?.followers ??
			followersOf(d).map((h) => ({
				h,
				restScale: h.restScale?.() ?? 1,
				target: { dx: 0, dy: 0, scale: h.restScale?.() ?? 1 },
			}));
		pullRef.current.jump(0);
		return moves.driftDeck({
			lead,
			followers,
			deckLayer: bound?.deckLayer ?? layer,
			axis,
			direction,
			sign: logicalSign,
			speedPxS,
			alreadyFolded,
		});
	}

	/** Commits Expand: unhooks the fold so the Rising Sheet Cover takes over cleanly. */
	function commitExpand() {
		stopPutBack();
		const bound = bindingRef.current;
		bindingRef.current = null;
		bound?.stop();
		pullRef.current.jump(0);
	}

	/**
	 * Short of threshold: springs `pull` cleanly to `0` on critically damped
	 * `DRAG_SPRING` so lead, followers, and layer opacity return in lockstep
	 * and stay catchable mid-flight.
	 */
	function putBack(d: DeckDrag<S>, releaseVelocityPxS = 0) {
		stopPutBack();
		const bound = bindingRef.current;
		if (reduce || !bound) {
			bound?.stop();
			bindingRef.current = null;
			pullRef.current.jump(0);
			if (bound?.deckLayer) {
				bound.deckLayer.opacity.jump(1);
				bound.deckLayer.setFading(false);
			}
			moves.resetTransforms(d.h);
			return;
		}
		const gen = ++genRef.current;
		const pull = pullRef.current;
		const v = boundedReturnVelocity(
			pull.get(),
			releaseVelocityPxS,
			DRAG_SPRING.stiffness,
		);
		const spec = v !== 0 ? { ...SPRING, velocity: v } : SPRING;
		const control = animate(pull, 0, spec);
		putBackRef.current = { control, gen };
		void control.then(() => {
			if (genRef.current !== gen) return;
			putBackRef.current = null;
			const active = bindingRef.current;
			bindingRef.current = null;
			active?.stop();
			pull.jump(0);
			if (active) {
				active.lead.x.jump(0);
				active.lead.y.jump(0);
				for (const { h, restScale } of active.followers) {
					h.x.jump(0);
					h.y.jump(0);
					h.scale?.jump(restScale);
				}
				if (active.deckLayer) {
					active.deckLayer.opacity.jump(1);
					active.deckLayer.setFading(false);
				}
			}
		});
	}

	return {
		canCatch,
		catchReturn,
		scatterActive,
		cancelActive,
		startSwipe,
		updateSwipe,
		currentPull,
		commitDismiss,
		commitExpand,
		putBack,
	};
}
