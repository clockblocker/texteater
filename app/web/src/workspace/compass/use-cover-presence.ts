import {
	type AnimationPlaybackControls,
	animate,
	type MotionValue,
	usePresence,
} from "motion/react";
import { useEffect, useLayoutEffect, useRef } from "react";
import { useDeckMotion } from "@/workspace/motion/runtime-config";

/** Safety ceiling (ms) so `safeToRemove()` always completes in headless DOM tests. */
const EXIT_CEILING_MS = 320;

/**
 * Rising Sheet presence lifecycle for modal Covers (`shape === "cover"`).
 *
 * Animates `y`, `scale`, and `opacity` directly on `<PresentationBox>` itself
 * (never on an ancestor wrapper, preserving CSS Anchor Positioning).
 *
 * - Enter: jumps to the resting starting pose on Frame 0 and starts `COVER_ENTER`
 *   (`240ms EASE_OUT`) on the next `requestAnimationFrame` so Cover commit and
 *   layout never burn the opening curve.
 * - Exit: removes synchronously (`0ms`) for keyboard `Escape` or `LiftSheet`,
 *   otherwise glides downward asymmetrically faster (`180ms EASE_OUT`) while
 *   elevated and non-interactive (`pointer-events: none`).
 * - Reduced motion: calm `100ms` opacity fade with zero spatial movement.
 */
export function useCoverPresence({
	isCover,
	reduce,
	y,
	scale,
	opacity,
	shouldExitInstantly,
	onExited,
}: {
	readonly isCover: boolean;
	readonly reduce: boolean;
	readonly y: MotionValue<number>;
	readonly scale: MotionValue<number>;
	readonly opacity: MotionValue<number>;
	readonly shouldExitInstantly?: () => boolean;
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
	const enterControlsRef = useRef<AnimationPlaybackControls[]>([]);
	const enterRafRef = useRef<number | null>(null);
	const shouldExitInstantlyRef = useRef(shouldExitInstantly);
	shouldExitInstantlyRef.current = shouldExitInstantly;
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
		for (const control of enterControlsRef.current) control.stop();
		enterControlsRef.current = [];
	}

	/* Enter: mount Cover at its recessed starting pose and launch the GPU rise
	   on the first post-commit animation frame (StrictMode-safe). */
	useLayoutEffect(() => {
		if (!isCover || !isPresent || hasEnteredRef.current) return;
		if (typeof window === "undefined") {
			hasEnteredRef.current = true;
			y.jump(0);
			scale.jump(1);
			opacity.jump(1);
			return;
		}

		const startY = reduce ? 0 : COVER_ENTER_OFFSET_PX;
		const startScale = reduce ? 1 : COVER_SCALE;
		y.jump(startY);
		scale.jump(startScale);
		opacity.jump(0);

		let cancelled = false;
		const enterSpec = transition(reduce ? COVER_REDUCED : COVER_ENTER);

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
			void Promise.all(controls).then(() => {
				if (cancelled) return;
				hasEnteredRef.current = true;
				enterControlsRef.current = [];
			});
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
		transition,
		y,
	]);

	/* Exit: runs in `useEffect` (after `AnimatePresence`'s layout effect seeds
	   `exitComplete`) and depends solely on `exiting` so parent re-renders
	   never cancel or restart the in-flight glide or its safety ceiling. */
	useEffect(() => {
		if (!exiting) return;
		stopEnter();
		hasEnteredRef.current = true;

		let removed = false;
		const finish = () => {
			if (removed) return;
			removed = true;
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
		const controls: AnimationPlaybackControls[] = [
			animate(opacityMv, 0, exitSpec),
		];
		if (!isReduced) {
			controls.push(animate(yMv, exitOffsetPx, exitSpec));
			controls.push(animate(scaleMv, exitScale, exitSpec));
		}

		const ceiling = window.setTimeout(finish, EXIT_CEILING_MS);
		void Promise.all(controls).then(() => {
			window.clearTimeout(ceiling);
			finish();
		});

		return () => {
			window.clearTimeout(ceiling);
			for (const control of controls) control.stop();
		};
	}, [exiting]);

	return { exiting };
}
