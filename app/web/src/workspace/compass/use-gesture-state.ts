import type { Box, Presentation } from "compass";
import {
	type AnimationPlaybackControls,
	animate,
	type MotionValue,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import { boundedReturnVelocity } from "@/workspace/motion/motion-spec";
import { useDeckReducedMotion } from "@/workspace/motion/reduced-motion";
import { useDeckMotion } from "@/workspace/motion/runtime-config";
import type { Destination, Drag, NoteHandle } from "./gesture";

type SnapBackOptions = {
	readonly waitMorph?: boolean;
	readonly followers?: readonly NoteHandle[];
	readonly velocity?: { readonly vx: number; readonly vy: number };
};

/**
 * The gesture in progress and its interruptible settle lifecycle: the Card in
 * hand, its previewed destination, and active return/exit animations. Every
 * settle is generation-tagged and immediately interruptible on a fresh grab so
 * input is never locked out.
 */
export function useGestureState<S>() {
	const { SPRING, DRAG_SPRING, SETTLE_TIMEOUT_MS } = useDeckMotion();
	const reduce = useDeckReducedMotion();
	const [drag, setDrag] = useState<Drag<S> | null>(null);
	const dragRef = useRef<Drag<S> | null>(null);
	/** A Card lifted from a Link or a Segment: in no Deck, in no Sheet, in hand. */
	const [loose, setLoose] = useState<{
		readonly card: Presentation<S>;
		readonly box: Box;
	} | null>(null);
	const [destination, setDestination] = useState<Destination | null>(null);
	const destinationRef = useRef<Destination | null>(null);
	destinationRef.current = destination;
	/** A swiped Deck a release now would sweep. */
	const [pastCommit, setPastCommit] = useState(false);
	/** The gesture is over and the Note is on its way back to its slot. */
	const [returning, setReturning] = useState(false);
	const returningRef = useRef(false);
	/** Active return spring controls (lead + followers), stopped cleanly on re-grab. */
	const returnRun = useRef<AnimationPlaybackControls[]>([]);
	const settleGenRef = useRef(0);
	const settleTimerRef = useRef<number | undefined>(undefined);
	const pendingCommitRef = useRef<(() => void) | null>(null);

	function clearSettleTimer() {
		if (settleTimerRef.current !== undefined) {
			window.clearTimeout(settleTimerRef.current);
			settleTimerRef.current = undefined;
		}
	}

	useEffect(() => () => clearSettleTimer(), []);

	/** The gesture's state is gone: nothing in hand, nothing previewed. */
	function tearDown() {
		setLoose(null);
		setDrag(null);
		setDestination(null);
		setPastCommit(false);
	}

	/**
	 * Wait for a release's animations, at most `SETTLE_TIMEOUT_MS`, then
	 * commit what it decided and tear the gesture down. Stale settles from an
	 * earlier generation are ignored cleanly.
	 */
	function settle(run: () => Promise<unknown>, then: () => void) {
		const gen = ++settleGenRef.current;
		clearSettleTimer();
		pendingCommitRef.current = then;
		const timeout = new Promise<void>((resolve) => {
			settleTimerRef.current = window.setTimeout(
				resolve,
				SETTLE_TIMEOUT_MS,
			);
		});
		void Promise.race([run(), timeout]).then(() => {
			if (settleGenRef.current !== gen) return;
			clearSettleTimer();
			const commit = pendingCommitRef.current;
			pendingCommitRef.current = null;
			commit?.();
			if (dragRef.current) return;
			returnRun.current = [];
			returningRef.current = false;
			setReturning(false);
			tearDown();
		});
	}

	/**
	 * Returns `h` (and any swiped `followers`) to `(0, 0)` on the critically
	 * damped `DRAG_SPRING` with sign-aware, bounded velocity handoff and zero
	 * overshoot.
	 */
	function snapBack(
		h: NoteHandle,
		{ waitMorph = false, followers = [], velocity }: SnapBackOptions = {},
	) {
		returningRef.current = true;
		setReturning(true);
		if (reduce) {
			for (const target of [h, ...followers]) {
				for (const value of [target.x, target.y, target.rotate])
					value.jump(0);
			}
			settle(
				() => Promise.resolve(),
				() => {},
			);
			return;
		}
		settle(
			() => {
				const run: AnimationPlaybackControls[] = [];
				const animateAxis = (
					value: MotionValue<number>,
					rawVelocityPxS: number,
				) => {
					const v = boundedReturnVelocity(
						value.get(),
						rawVelocityPxS,
						DRAG_SPRING.stiffness,
					);
					const spec = v !== 0 ? { ...SPRING, velocity: v } : SPRING;
					run.push(animate(value, 0, spec));
				};
				h.rotate.jump(0);
				animateAxis(h.x, velocity ? velocity.vx : h.x.getVelocity());
				animateAxis(h.y, velocity ? velocity.vy : h.y.getVelocity());
				for (const other of followers) {
					other.rotate.jump(0);
					animateAxis(other.x, other.x.getVelocity());
					animateAxis(other.y, other.y.getVelocity());
				}
				returnRun.current = run;
				if (!waitMorph || !h.settled) return Promise.all(run);
				const morph = new Promise<void>((resolve) => {
					window.requestAnimationFrame(() => {
						void h.settled?.().then(() => resolve());
					});
				});
				return Promise.all([...run, morph]);
			},
			() => {},
		);
	}

	return {
		drag,
		setDrag,
		dragRef,
		loose,
		setLoose,
		destination,
		setDestination,
		destinationRef,
		pastCommit,
		setPastCommit,
		returning,
		tearDown,
		/** A gesture is in hand under this pointer from now on. */
		begin(d: Drag<S>, at: Destination | null) {
			dragRef.current = d;
			setDrag(d);
			setDestination(at);
		},
		/**
		 * Interrupts any active settle cleanly: stops all in-flight return
		 * springs so a re-grab takes over from live coordinates, or flushes a
		 * pending exit commit so nothing is left orphaned.
		 */
		endReturn() {
			settleGenRef.current += 1;
			clearSettleTimer();
			for (const run of returnRun.current) run.stop();
			returnRun.current = [];
			const wasReturning = returningRef.current;
			returningRef.current = false;
			setReturning(false);
			const commit = pendingCommitRef.current;
			pendingCommitRef.current = null;
			if (!wasReturning) commit?.();
		},
		settle,
		snapBack,
	};
}

export type GestureState<S> = ReturnType<typeof useGestureState<S>>;
