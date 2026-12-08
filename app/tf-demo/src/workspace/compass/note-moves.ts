import type { Box, Presentation, WritingDirection } from "compass";
import {
	type AnimationPlaybackControls,
	animate,
	type MotionValue,
} from "motion/react";
import { type RefObject, useRef } from "react";
import { useDeckReducedMotion } from "@/workspace/motion/reduced-motion";
import { useDeckMotion } from "@/workspace/motion/runtime-config";
import { inlineSign, type MorphVelocity, type NoteHandle } from "./gesture";
import type { DeckAnchorMeta } from "./use-deck-anchors";
import type { SweepMode } from "./use-workspace-commands";

function clamp(value: number, low: number, high: number): number {
	return Math.min(Math.max(value, low), Math.max(low, high));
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
		MORPH,
		LEAVING,
		FLY_DISTANCE,
		FLY_ROTATE_TO,
		FLY_TRAVEL,
		FLY_ROTATE,
		FLY_FADE,
		DECK_DISMISS,
		DECK_DISMISS_SCALE,
		DECK_DISMISS_OFFSET_PX,
		DECK_REDUCED,
	} = useDeckMotion();
	const reduce = useDeckReducedMotion();

	/** Back to rest on the drag spring; reduced, at once. */
	function toRest(value: MotionValue<number>) {
		if (reduce) value.jump(0);
		else animate(value, 0, SPRING);
	}

	return {
		reduce,
		toRest,
		/** The drag transforms off: the Note sits in its box, upright and opaque. */
		resetTransforms(h: NoteHandle) {
			h.cancelEnter?.();
			h.setTailFade?.(false);
			h.setPointerBlocked?.(false);
			h.x.jump(0);
			h.y.jump(0);
			h.rotate.jump(0);
			h.opacity.jump(1);
		},
		/**
		 * Put the Card's tilt back where it rests. Reduced motion takes it
		 * there at once: the tilt says nothing the border and the label are
		 * not already saying.
		 */
		settleTilt(h: NoteHandle) {
			toRest(h.rotate);
		},
		/** Where the Note is drawn now, drag offset aside. */
		boxOf(h: NoteHandle): Box {
			return h.box();
		},
		/**
		 * A Card leaving for good on a physical swipe or flick, toward inline-start
		 * unless `toward` says the other end. Reduced motion keeps the fade and
		 * drops the travel. Applies the Exposed-Tail Clip Guard while fading.
		 */
		flight(
			h: NoteHandle,
			direction: WritingDirection,
			toward: "start" | "end" = "start",
		): Promise<unknown> {
			h.cancelEnter?.();
			h.setTailFade?.(true);
			h.setPointerBlocked?.(true);
			if (reduce)
				return Promise.resolve(
					animate(h.opacity, 0, transition(DECK_REDUCED)),
				);
			const sign = inlineSign(direction) * (toward === "start" ? 1 : -1);
			const travel = animate(
				h.x,
				h.x.get() - sign * FLY_DISTANCE,
				transition(FLY_TRAVEL),
			);
			return Promise.all([
				animate(h.rotate, sign * FLY_ROTATE_TO, transition(FLY_ROTATE)),
				animate(h.opacity, 0, transition(FLY_FADE)),
			]).then(() => travel.stop());
		},
		/**
		 * Quiet asymmetric dismiss on click-away: retracts gently toward the
		 * clicked word (`120ms EASE_OUT`, `0°` tilt) with `pointer-events: none`
		 * so the reader can click another word on Frame 0 without input lock.
		 */
		retract(
			h: NoteHandle,
			meta: DeckAnchorMeta | null,
		): { readonly done: Promise<unknown>; readonly stop: () => void } {
			h.cancelEnter?.();
			h.setTailFade?.(true);
			h.setPointerBlocked?.(true);
			const controls: AnimationPlaybackControls[] = [];
			if (reduce) {
				controls.push(animate(h.opacity, 0, transition(DECK_REDUCED)));
			} else {
				const dismissSpec = transition(DECK_DISMISS);
				const box = h.box();
				const dx =
					meta && box.width > 0
						? clamp(
								(1 - DECK_DISMISS_SCALE) *
									(meta.anchorFrameX -
										(box.left + box.width / 2)),
								-8,
								8,
							)
						: 0;
				const dy =
					meta?.side === "above"
						? DECK_DISMISS_OFFSET_PX
						: -DECK_DISMISS_OFFSET_PX;
				controls.push(animate(h.x, h.x.get() + dx, dismissSpec));
				controls.push(animate(h.y, h.y.get() + dy, dismissSpec));
				if (h.scale) {
					controls.push(
						animate(
							h.scale,
							h.scale.get() * DECK_DISMISS_SCALE,
							dismissSpec,
						),
					);
				}
				controls.push(animate(h.opacity, 0, dismissSpec));
			}
			return {
				done: Promise.all(controls),
				stop: () => {
					for (const control of controls) control.stop();
					h.setTailFade?.(false);
					h.setPointerBlocked?.(false);
				},
			};
		},
		/** A Card that goes where it is: it fades. */
		fade(h: NoteHandle): Promise<unknown> {
			h.setTailFade?.(true);
			return Promise.resolve(animate(h.opacity, 0, transition(FLY_FADE)));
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
			if (reduce) {
				h.rotate.jump(0);
				h.opacity.jump(1);
			} else {
				animate(h.rotate, 0, MORPH);
				if (h.opacity.get() < 1)
					animate(h.opacity, 1, transition(LEAVING));
			}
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
 * - `"quiet"` (click-away): asymmetric 120ms retract with zero input lock,
 *   cancelable immediately if the reader taps a new word mid-retract.
 * - `"throw"` (swipe/flick): velocity-carrying `flight()` under gesture settle.
 * - custom `run` (pre-started throw from `useRelease`): awaits `run` under settle.
 */
export function useSweepRunner<S>({
	handles,
	moves,
	direction,
	metaFor,
	settle,
}: {
	readonly handles: RefObject<Map<string, NoteHandle>>;
	readonly moves: NoteMoves;
	readonly direction: WritingDirection;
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
		if (mode === "quiet") {
			const meta = metaFor(deckId);
			const retracts = cards.flatMap((card) => {
				const h = handles.current.get(card.id);
				return h ? [moves.retract(h, meta)] : [];
			});
			if (retracts.length === 0) {
				end();
				return;
			}
			let cancelled = false;
			quietCancelRef.current = () => {
				cancelled = true;
				for (const r of retracts) r.stop();
			};
			void Promise.all(retracts.map((r) => r.done)).then(() => {
				if (cancelled) return;
				quietCancelRef.current = null;
				end();
			});
			return;
		}
		const fly = cards.flatMap((card) => {
			const h = handles.current.get(card.id);
			return h ? [moves.flight(h, direction)] : [];
		});
		settle(() => Promise.all(fly), end);
	}

	return { cancelQuietSweep, sweepAway };
}
