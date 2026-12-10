import {
	type AnimationPlaybackControls,
	animate,
	type MotionValue,
	usePresence,
} from "motion/react";
import { useEffect, useLayoutEffect, useRef } from "react";
import { useDeckMotion } from "@/workspace/motion/runtime-config";

/** Safety ceiling (ms) so enter never stalls at `opacity: 0` if rAF is throttled. */
const ENTER_CEILING_MS = 400;
/** Safety ceiling (ms) so `safeToRemove()` always completes in headless DOM tests. */
const EXIT_CEILING_MS = 320;

/**
 * Rising Sheet presence lifecycle for modal Covers (`shape === "cover"`).
 *
 * Animates `y`, `scale`, and `opacity` directly on `<PresentationBox>` itself
 * (never on an ancestor wrapper, preserving CSS Anchor Positioning).
 *
 * - Enter: newly pushed Covers jump to the recessed starting pose on Frame 0
 *   and start `COVER_ENTER` (`240ms EASE_OUT`) on the next `requestAnimationFrame`
 *   so Cover commit and layout never burn the opening curve, snapping to exact
 *   identity (`0 / 1 / 1`) on settle so the browser can demote temporary GPU
 *   layers. Revealed Covers (restored via `GoBack` or initial deep link) pass
 *   `skipEnter` to mount calmly settled on Frame 0.
 * - Exit: removes synchronously (`0ms`) when buried by another Cover, for
 *   keyboard `Escape`, or `LiftSheet`; otherwise glides downward asymmetrically
 *   faster (`180ms EASE_OUT`) while elevated and non-interactive (`pointer-events: none`),
 *   and registers a flush callback so incoming Covers can finish any lingering
 *   exit synchronously without z-fighting.
 * - Reduced motion: calm `100ms` opacity fade with zero spatial movement.
 */
export function useCoverPresence({
	isCover,
	reduce,
	skipEnter = false,
	y,
	scale,
	opacity,
	shouldExitInstantly,
	registerExitFlush,
	onExited,
}: {
	readonly isCover: boolean;
	readonly reduce: boolean;
	/** True when revealing an already-stacked Cover (`GoBack`) or initial deep link. */
	readonly skipEnter?: boolean;
	readonly y: MotionValue<number>;
	readonly scale: MotionValue<number>;
	readonly opacity: MotionValue<number>;
	readonly shouldExitInstantly?: () => boolean;
	readonly registerExitFlush?: (flush: (() => void) | null) => void;
	readonly onExited?: () => void;
}): { readonly exiting: boolean } {
	const {
		transition,
		COVER_ENTER,
		COVER_EXIT,
		COVER_ENTER_OFFSET_PX,
		COVER_EXIT_OFFSET_PX,
		COVER_SCALE,
		COVER_REDUCED,
	} = useDeckMotion();
	const [isPresent, safeToRemove] = usePresence(isCover);
	const exiting = isCover && !isPresent;

	const hasEnteredRef = useRef(false);
	const enterStartedRef = useRef(false);
	const enterControlsRef = useRef<AnimationPlaybackControls[]>([]);
	const enterRafRef = useRef<number | null>(null);
	const enterCeilingRef = useRef<number | null>(null);
	const shouldExitInstantlyRef = useRef(shouldExitInstantly);
	shouldExitInstantlyRef.current = shouldExitInstantly;
	const registerExitFlushRef = useRef(registerExitFlush);
	registerExitFlushRef.current = registerExitFlush;
	const onExitedRef = useRef(onExited);
	onExitedRef.current = onExited;
	const exitRuntimeRef = useRef({
		COVER_EXIT,
		COVER_EXIT_OFFSET_PX,
		COVER_REDUCED,
		COVER_SCALE,
		opacity,
		reduce,
		safeToRemove,
		scale,
		transition,
		y,
	});
	exitRuntimeRef.current = {
		COVER_EXIT,
		COVER_EXIT_OFFSET_PX,
		COVER_REDUCED,
		COVER_SCALE,
		opacity,
		reduce,
		safeToRemove,
		scale,
		transition,
		y,
	};

	function stopEnter() {
		if (enterRafRef.current !== null && typeof window !== "undefined") {
			window.cancelAnimationFrame(enterRafRef.current);
			enterRafRef.current = null;
		}
		if (enterCeilingRef.current !== null && typeof window !== "undefined") {
			window.clearTimeout(enterCeilingRef.current);
			enterCeilingRef.current = null;
		}
		for (const control of enterControlsRef.current) control.stop();
		enterControlsRef.current = [];
	}

	/* Enter: mount freshly pushed Covers at their recessed pose and launch the
	   GPU rise on the first post-commit animation frame (StrictMode-safe and
	   protected by a ceiling timer so Covers never stall at `opacity: 0`). */
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- drives Motion enter animation, rAF start, and ceiling timer while the Cover is mounted
	useLayoutEffect(() => {
		if (!isCover || !isPresent || hasEnteredRef.current) return;
		const settleEnter = () => {
			stopEnter();
			hasEnteredRef.current = true;
			y.jump(0);
			scale.jump(1);
			opacity.jump(1);
		};
		if (skipEnter || typeof window === "undefined") {
			settleEnter();
			return;
		}

		/* Only jump to the recessed starting pose on the initial mount; a
		   mid-enter dependency change or StrictMode replay resumes smoothly
		   from live values instead of flashing back to `opacity: 0`. */
		if (!enterStartedRef.current) {
			enterStartedRef.current = true;
			y.jump(reduce ? 0 : COVER_ENTER_OFFSET_PX);
			scale.jump(reduce ? 1 : COVER_SCALE);
			opacity.jump(0);
		}

		let cancelled = false;
		const enterSpec = transition(reduce ? COVER_REDUCED : COVER_ENTER);

		enterCeilingRef.current = window.setTimeout(() => {
			if (!cancelled) settleEnter();
		}, ENTER_CEILING_MS);

		enterRafRef.current = window.requestAnimationFrame(() => {
			enterRafRef.current = null;
			if (cancelled) return;
			const controls: AnimationPlaybackControls[] = [
				animate(opacity, 1, enterSpec),
			];
			if (!reduce) {
				controls.push(animate(y, 0, enterSpec));
				controls.push(animate(scale, 1, enterSpec));
			}
			enterControlsRef.current = controls;
			void Promise.all(controls.map((control) => control.finished))
				.then(() => {
					if (cancelled) return;
					if (
						enterCeilingRef.current !== null &&
						typeof window !== "undefined"
					) {
						window.clearTimeout(enterCeilingRef.current);
						enterCeilingRef.current = null;
					}
					enterControlsRef.current = [];
					hasEnteredRef.current = true;
					if (Math.abs(y.get()) >= 1e-4) y.jump(0);
					if (Math.abs(scale.get() - 1) >= 1e-4) scale.jump(1);
					if (Math.abs(opacity.get() - 1) >= 1e-4) opacity.jump(1);
				})
				.catch(() => {});
		});

		return () => {
			cancelled = true;
			stopEnter();
		};
	}, [
		COVER_ENTER,
		COVER_ENTER_OFFSET_PX,
		COVER_REDUCED,
		COVER_SCALE,
		isCover,
		isPresent,
		opacity,
		reduce,
		scale,
		skipEnter,
		transition,
		y,
	]);

	/* Exit: runs in `useEffect` (after `AnimatePresence`'s layout effect seeds
	   `exitComplete`) and depends solely on `exiting` so parent re-renders
	   never cancel or restart the in-flight glide or its safety ceiling. */
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- drives Motion exit animation, ceiling timer, and AnimatePresence safeToRemove callback
	useEffect(() => {
		if (!exiting) return;
		stopEnter();
		hasEnteredRef.current = true;

		let removed = false;
		let ceiling: number | undefined;
		let controls: AnimationPlaybackControls[] = [];
		const finish = () => {
			if (removed) return;
			removed = true;
			if (ceiling !== undefined && typeof window !== "undefined") {
				window.clearTimeout(ceiling);
				ceiling = undefined;
			}
			for (const control of controls) control.stop();
			controls = [];
			registerExitFlushRef.current?.(null);
			onExitedRef.current?.();
			exitRuntimeRef.current.safeToRemove?.();
		};

		if (
			typeof window === "undefined" ||
			shouldExitInstantlyRef.current?.()
		) {
			finish();
			return;
		}

		registerExitFlushRef.current?.(finish);

		const {
			COVER_EXIT: exitToken,
			COVER_EXIT_OFFSET_PX: exitOffsetPx,
			COVER_REDUCED: reducedToken,
			COVER_SCALE: exitScale,
			opacity: opacityMv,
			reduce: isReduced,
			scale: scaleMv,
			transition: resolveTransition,
			y: yMv,
		} = exitRuntimeRef.current;

		const exitSpec = resolveTransition(
			isReduced ? reducedToken : exitToken,
		);
		controls = [animate(opacityMv, 0, exitSpec)];
		if (!isReduced) {
			controls.push(animate(yMv, exitOffsetPx, exitSpec));
			controls.push(animate(scaleMv, exitScale, exitSpec));
		}

		ceiling = window.setTimeout(finish, EXIT_CEILING_MS);
		void Promise.all(controls.map((control) => control.finished)).then(
			finish,
			finish,
		);

		return () => {
			if (ceiling !== undefined) window.clearTimeout(ceiling);
			for (const control of controls) control.stop();
			registerExitFlushRef.current?.(null);
		};
	}, [exiting]);

	return { exiting };
}
