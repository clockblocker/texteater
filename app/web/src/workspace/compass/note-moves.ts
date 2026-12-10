import type { Box, Presentation, WritingDirection } from "compass";
import {
	type AnimationPlaybackControls,
	animate,
	type MotionValue,
} from "motion/react";
import { type RefObject, useRef } from "react";
import {
	boundedReturnVelocity,
	driftSpringFor,
	type motionOf,
} from "@/workspace/motion/motion-spec";
import { useDeckReducedMotion } from "@/workspace/motion/reduced-motion";
import { useDeckMotion } from "@/workspace/motion/runtime-config";
import type { BoundFollower, SwipeAxis } from "./deck-fold";
import {
	type DeckLayerHandle,
	inlineSign,
	type MorphVelocity,
	type NoteHandle,
} from "./gesture";
import type { DeckAnchorMeta } from "./use-deck-anchors";
import type { SweepMode } from "./use-workspace-commands";

function clamp(value: number, low: number, high: number): number {
	return Math.min(Math.max(value, low), Math.max(low, high));
}

function retractCardControls(
	h: NoteHandle,
	meta: DeckAnchorMeta | null,
	fadeSelf: boolean,
	scaleTarget: number,
	offsetPx: number,
	dismissSpec: ReturnType<typeof motionOf>,
): AnimationPlaybackControls[] {
	const box = h.box();
	const dx =
		meta && box.width > 0
			? clamp(
					(1 - scaleTarget) *
						(meta.anchorFrameX - (box.left + box.width / 2)),
					-8,
					8,
				)
			: 0;
	const dy = meta?.side === "above" ? offsetPx : -offsetPx;
	const controls: AnimationPlaybackControls[] = [
		animate(h.x, h.x.get() + dx, dismissSpec),
		animate(h.y, h.y.get() + dy, dismissSpec),
	];
	if (h.scale) {
		controls.push(
			animate(h.scale, h.scale.get() * scaleTarget, dismissSpec),
		);
	}
	if (fadeSelf) {
		controls.push(animate(h.opacity, 0, dismissSpec));
	}
	return controls;
}

function startDriftControls({
	lead,
	followers,
	axis,
	drift,
	alreadyFolded,
	springSpec,
}: {
	readonly lead: NoteHandle;
	readonly followers: readonly BoundFollower[];
	readonly axis: SwipeAxis;
	readonly drift: ReturnType<typeof driftSpringFor>;
	readonly alreadyFolded: boolean;
	readonly springSpec: ReturnType<typeof motionOf>;
}): AnimationPlaybackControls[] {
	const axisKey = axis === "inline" ? "x" : "y";
	const controls: AnimationPlaybackControls[] = [];
	const deltaX = axis === "inline" && drift ? drift.delta : 0;
	const deltaY = axis === "block" && drift ? drift.delta : 0;
	const leadEndX = lead.x.get() + deltaX;
	const leadEndY = lead.y.get() + deltaY;

	if (drift) {
		const driftSpec = drift.spec;
		controls.push(
			animate(
				lead[axisKey],
				lead[axisKey].get() + drift.delta,
				driftSpec,
			),
		);
	}
	for (const { h, target } of followers) {
		if (alreadyFolded) {
			if (drift) {
				const driftSpec = drift.spec;
				controls.push(
					animate(
						h[axisKey],
						h[axisKey].get() + drift.delta,
						driftSpec,
					),
				);
			}
			continue;
		}
		controls.push(animate(h.x, target.dx + leadEndX, springSpec));
		controls.push(animate(h.y, target.dy + leadEndY, springSpec));
		if (h.scale) {
			controls.push(animate(h.scale, target.scale, springSpec));
		}
	}
	return controls;
}

/**
 * The imperative moves a gesture makes on a Note's motion values. Every
 * `animate()` here is unreachable by CSS and by `MotionConfig`, so each
 * move says what it does under reduced motion; see `reduced-motion.ts`.
 */
export function useNoteMoves() {
	const {
		transition,
		SPRING,
		DRAG_SPRING,
		FLY_FADE,
		DECK_DISMISS,
		DECK_DISMISS_SCALE,
		DECK_DISMISS_OFFSET_PX,
		DECK_REDUCED,
		DECK_SWIPE_DRIFT_PX,
		DECK_SWIPE_EXIT_FADE,
	} = useDeckMotion();
	const reduce = useDeckReducedMotion();

	/** Moves `value` to `to` on critically damped `DRAG_SPRING` with bounded velocity handoff. */
	function settleValue(
		value: MotionValue<number>,
		to: number,
		rawVelocityPxS?: number,
	) {
		if (reduce) {
			value.jump(to);
			return null;
		}
		const v = boundedReturnVelocity(
			value.get() - to,
			rawVelocityPxS ?? value.getVelocity(),
			DRAG_SPRING.stiffness,
		);
		const spec = v !== 0 ? { ...SPRING, velocity: v } : SPRING;
		return animate(value, to, spec);
	}

	/** Back to rest (`0`) on critically damped `DRAG_SPRING` with bounded velocity handoff. */
	function toRest(value: MotionValue<number>, rawVelocityPxS?: number) {
		settleValue(value, 0, rawVelocityPxS);
	}

	return {
		reduce,
		toRest,
		settleValue,
		/** The drag transforms off: the Note sits in its box, upright and opaque. */
		resetTransforms(h: NoteHandle) {
			h.cancelEnter?.();
			h.setPointerBlocked?.(false);
			h.x.jump(0);
			h.y.jump(0);
			h.rotate.jump(0);
			h.opacity.jump(1);
			const restScale = h.restScale?.();
			if (restScale !== undefined) h.scale?.jump(restScale);
		},
		/** Where the Note is drawn now, drag offset aside. */
		boxOf(h: NoteHandle): Box {
			return h.box();
		},
		/**
		 * Committed Deck fold close (resurrected from D · Swipe actions):
		 * the folded Deck carries on at the hand's speed and slows to a calm
		 * stop within `DECK_SWIPE_DRIFT_PX` (40 px) on a critically damped
		 * exponential decay while the single composited `deckLayer` fades
		 * evenly over `DECK_SWIPE_EXIT_FADE` (220 ms, zero inter-Card bleed).
		 * If a quick flick committed before full gather, followers finish
		 * folding smoothly onto `lead` while drifting out. Under reduced
		 * motion, fades calmly in `DECK_REDUCED` with zero drift.
		 */
		driftDeck({
			lead,
			followers,
			deckLayer,
			axis,
			direction,
			sign,
			speedPxS,
			alreadyFolded,
		}: {
			readonly lead: NoteHandle;
			readonly followers: readonly BoundFollower[];
			readonly deckLayer: DeckLayerHandle | null;
			readonly axis: SwipeAxis;
			readonly direction: WritingDirection;
			/** Signed logical direction of the close (`-1` inline-start, `+1` down). */
			readonly sign: -1 | 1;
			/** Signed logical velocity along `axis` in px/s (positive in `sign` direction drifts). */
			readonly speedPxS: number;
			readonly alreadyFolded: boolean;
		}): Promise<unknown> {
			const all = [lead, ...followers.map((follower) => follower.h)];
			for (const h of all) {
				h.cancelEnter?.();
				h.setPointerBlocked?.(true);
				h.rotate.jump(0);
			}
			const fadeSpec = transition(
				reduce ? DECK_REDUCED : DECK_SWIPE_EXIT_FADE,
			);
			const fade = deckLayer
				? (() => {
						deckLayer.setFading(true);
						return Promise.resolve(
							animate(deckLayer.opacity, 0, fadeSpec),
						);
					})()
				: Promise.all(all.map((h) => animate(h.opacity, 0, fadeSpec)));

			if (reduce) return fade;

			const physicalSign =
				axis === "inline" ? inlineSign(direction) * sign : sign;
			const onward = Math.max(0, speedPxS * sign);
			const drift = driftSpringFor(
				physicalSign * onward,
				DECK_SWIPE_DRIFT_PX,
				DECK_SWIPE_EXIT_FADE.ms,
			);
			const controls = startDriftControls({
				lead,
				followers,
				axis,
				drift,
				alreadyFolded,
				springSpec: SPRING,
			});

			return fade.then(() => {
				for (const control of controls) control.stop();
			});
		},
		/** Calm single-layer fade-out for a non-swipe Deck sweep (e.g. keyboard Lift drop). */
		fadeDeck(
			cards: readonly NoteHandle[],
			deckLayer: DeckLayerHandle | null,
		): Promise<unknown> {
			for (const h of cards) {
				h.cancelEnter?.();
				h.setPointerBlocked?.(true);
				h.rotate.jump(0);
			}
			const fadeSpec = transition(
				reduce ? DECK_REDUCED : DECK_SWIPE_EXIT_FADE,
			);
			if (deckLayer) {
				deckLayer.setFading(true);
				return Promise.resolve(animate(deckLayer.opacity, 0, fadeSpec));
			}
			return Promise.all(
				cards.map((h) => animate(h.opacity, 0, fadeSpec)),
			);
		},
		/**
		 * Quiet asymmetric click-away dismiss (`90ms EASE_OUT`, `0°` tilt):
		 * blocks pointer events on Frame 0 so the reader can tap the next word
		 * with zero latency, retracts Cards toward the anchor (`±4px`, `0.975`),
		 * and fades the single composited `deckLayer` with zero bleed-through.
		 */
		retractDeck(
			cards: readonly NoteHandle[],
			deckLayer: DeckLayerHandle | null,
			meta: DeckAnchorMeta | null,
		): { readonly done: Promise<unknown>; readonly stop: () => void } {
			deckLayer?.cancelEnter();
			const controls: AnimationPlaybackControls[] = [];
			for (const h of cards) {
				h.cancelEnter?.();
				h.setPointerBlocked?.(true);
				h.rotate.jump(0);
			}
			if (deckLayer) {
				deckLayer.setFading(true);
				controls.push(
					animate(
						deckLayer.opacity,
						0,
						transition(reduce ? DECK_REDUCED : DECK_DISMISS),
					),
				);
			} else if (reduce) {
				for (const h of cards) {
					controls.push(
						animate(h.opacity, 0, transition(DECK_REDUCED)),
					);
				}
			}
			if (!reduce) {
				const dismissSpec = transition(DECK_DISMISS);
				for (const h of cards) {
					controls.push(
						...retractCardControls(
							h,
							meta,
							!deckLayer,
							DECK_DISMISS_SCALE,
							DECK_DISMISS_OFFSET_PX,
							dismissSpec,
						),
					);
				}
			}
			return {
				done: Promise.all(controls),
				stop: () => {
					for (const control of controls) control.stop();
					if (deckLayer) {
						deckLayer.opacity.jump(1);
						deckLayer.setFading(false);
					}
					for (const h of cards) {
						h.setPointerBlocked?.(false);
					}
				},
			};
		},
		/** A single loose Card or unbacked Cover dropped over void fades in place. */
		fade(h: NoteHandle): Promise<unknown> {
			h.setPointerBlocked?.(true);
			return Promise.resolve(
				animate(
					h.opacity,
					0,
					transition(reduce ? DECK_REDUCED : FLY_FADE),
				),
			);
		},
		/**
		 * The Note stays exactly where the hand left it and grows from
		 * there: its drag offset is folded into its box, carrying any fresh
		 * release velocity so the next box it is given morphs seamlessly
		 * from the hand.
		 */
		foldOffset(h: NoteHandle, velocity?: MorphVelocity) {
			const at = h.box();
			h.morphFrom(
				{
					...at,
					left: at.left + h.x.get(),
					top: at.top + h.y.get(),
				},
				velocity,
			);
			/* jump, not set: a set would hand the spring the drag's velocity */
			h.x.jump(0);
			h.y.jump(0);
			h.rotate.jump(0);
			if (h.opacity.get() < 1) h.opacity.jump(1);
		},
		/** The box jumps to `box`: a Sheet lifted by its bar emerges from the bar. */
		jumpTo(h: NoteHandle, box: Box) {
			h.morphFrom(box);
		},
	};
}

export type NoteMoves = ReturnType<typeof useNoteMoves>;

/**
 * Coordinates the three Deck sweep exit modes:
 * - `"quiet"` (click-away): asymmetric 90ms composited retract with Frame-0
 *   `pointer-events: none`, cancelable immediately on the next word click.
 * - `"throw"` (swipe/flick): upright velocity-carrying `flightDeck()` under settle.
 * - custom `run` (pre-started throw from `useRelease`): awaits `run` under settle.
 */
export function useSweepRunner<S>({
	handles,
	deckLayers,
	moves,
	metaFor,
	settle,
}: {
	readonly handles: RefObject<Map<string, NoteHandle>>;
	readonly deckLayers: RefObject<Map<string, DeckLayerHandle>>;
	readonly moves: NoteMoves;
	readonly metaFor: (deckId: string) => DeckAnchorMeta | null;
	readonly settle: (run: () => Promise<unknown>, end: () => void) => void;
}) {
	const quietCancelRef = useRef<(() => void) | null>(null);

	function cancelQuietSweep() {
		quietCancelRef.current?.();
		quietCancelRef.current = null;
	}

	function sweepAway(
		deckId: string,
		cards: readonly Presentation<S>[],
		mode: SweepMode,
		end: () => void,
		run?: () => Promise<unknown>,
	) {
		cancelQuietSweep();
		if (run) {
			settle(run, end);
			return;
		}
		const cardHandles = cards.flatMap((card) => {
			const h = handles.current.get(card.id);
			return h ? [h] : [];
		});
		const layer = deckLayers.current.get(deckId) ?? null;
		if (mode === "quiet") {
			if (cardHandles.length === 0) {
				end();
				return;
			}
			const retract = moves.retractDeck(
				cardHandles,
				layer,
				metaFor(deckId),
			);
			let cancelled = false;
			quietCancelRef.current = () => {
				cancelled = true;
				retract.stop();
			};
			void retract.done.then(() => {
				if (cancelled) return;
				quietCancelRef.current = null;
				end();
			});
			return;
		}
		settle(() => moves.fadeDeck(cardHandles, layer), end);
	}

	return { cancelQuietSweep, sweepAway };
}
