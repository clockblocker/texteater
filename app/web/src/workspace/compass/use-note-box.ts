import type { Box, PlacementStyle } from "compass";
import {
	type AnimationPlaybackControls,
	animate,
	type MotionValue,
	useMotionValue,
} from "motion/react";
import {
	type RefObject,
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
} from "react";
import type { motionOf } from "@/workspace/motion/motion-spec";
import type { MorphVelocity, NoteHandle } from "./gesture";

export { useHeadingEdgeSlide } from "./use-heading-edge-slide";

type BoxTransition = ReturnType<typeof motionOf>;

/** Below this many px, a translation delta is settled. */
const SAME_PX = 0.01;
/** Cap forwarded release velocity (px/s) to guard against touch spike artifacts. */
const MAX_VELOCITY_PX_S = 4000;

function samePlace(a: PlacementStyle, b: PlacementStyle): boolean {
	return (
		a.insetInlineStart === b.insetInlineStart &&
		a.top === b.top &&
		a.width === b.width &&
		a.height === b.height
	);
}

function clampVelocity(value: number): number {
	if (!Number.isFinite(value)) return 0;
	return Math.max(-MAX_VELOCITY_PX_S, Math.min(MAX_VELOCITY_PX_S, value));
}

function readBox(element: HTMLElement): Box | null {
	const style = getComputedStyle(element);
	const rawLeft = Number.parseFloat(style.left);
	const left = Number.isFinite(rawLeft)
		? rawLeft
		: Number.parseFloat(style.insetInlineStart);
	const top = Number.parseFloat(style.top);
	const width = Number.parseFloat(style.width);
	const height = Number.parseFloat(style.height);
	if (
		!Number.isFinite(left) ||
		!Number.isFinite(top) ||
		!Number.isFinite(width) ||
		!Number.isFinite(height)
	) {
		return null;
	}
	return { left, top, width, height };
}

function applyPlaceToStyle(target: HTMLElement, place: PlacementStyle): void {
	target.style.insetInlineStart = place.insetInlineStart;
	target.style.top = place.top;
	target.style.width = place.width;
	target.style.height = place.height;
}

function composeTransform(
	x: number,
	y: number,
	scale: number,
	rotate: number,
): string {
	const parts: string[] = [];
	if (Math.abs(x) >= SAME_PX) parts.push(`translateX(${x}px)`);
	if (Math.abs(y) >= SAME_PX) parts.push(`translateY(${y}px)`);
	if (Math.abs(scale - 1) >= 1e-4) parts.push(`scale(${scale})`);
	if (Math.abs(rotate) >= 1e-4) parts.push(`rotate(${rotate}deg)`);
	return parts.length > 0 ? parts.join(" ") : "none";
}

function pxTransition(MORPH: BoxTransition, initialVelocity: number) {
	const isSpring = "type" in MORPH && MORPH.type === "spring";
	const base = isSpring ? { ...MORPH, restDelta: 0.5, restSpeed: 10 } : MORPH;
	return initialVelocity !== 0
		? { ...base, velocity: initialVelocity }
		: base;
}

function animateAxis(
	value: MotionValue<number>,
	initialVelocity: number,
	MORPH: BoxTransition,
): AnimationPlaybackControls | null {
	if (
		Math.abs(value.get()) < SAME_PX &&
		Math.abs(initialVelocity) < SAME_PX
	) {
		value.jump(0);
		return null;
	}
	const spec = pxTransition(MORPH, initialVelocity);
	return animate(value, 0, spec);
}

/**
 * A Note's box: resting CSS `place` (pure CSS `anchor()` on zoom/resize),
 * transitioned between Deck slots or from a hand release via GPU-only
 * `offset.x`/`offset.y` + `scale` translation.
 *
 * Covers no longer share a morphing box with Deck Cards (they enter and exit
 * via `useCoverPresence`), so `useNoteBox` never clips, swaps paper fills, or
 * holds a stage box.
 */
export function useNoteBox({
	element,
	place,
	preview = false,
	reduce,
	MORPH,
	restScale = 1,
	originY = 0.5,
}: {
	/** The Note's element, which the box is drawn on. */
	element: RefObject<HTMLElement | null>;
	place: PlacementStyle;
	preview?: boolean;
	reduce: boolean;
	MORPH: BoxTransition;
	/** The Card's resting scale (`OPEN_SCALE` when front of Deck, progressive tail scale behind). */
	restScale?: number;
	/** Vertical scale origin (`0` top, `0.5` center, `1` bottom) for Deck fold top-edge math. */
	originY?: number;
}): {
	handle: RefObject<NoteHandle>;
	insetInlineStart: MotionValue<string>;
	top: MotionValue<string>;
	width: MotionValue<string>;
	height: MotionValue<string>;
	x: MotionValue<number>;
	y: MotionValue<number>;
	shownX: MotionValue<number>;
	shownY: MotionValue<number>;
	rotate: MotionValue<number>;
	scale: MotionValue<number>;
	opacity: MotionValue<number>;
	setCancelEnter: (cancel: () => void) => void;
} {
	const insetInlineStart = useMotionValue(place.insetInlineStart);
	const top = useMotionValue(place.top);
	const width = useMotionValue(place.width);
	const height = useMotionValue(place.height);
	const offsetX = useMotionValue(0);
	const offsetY = useMotionValue(0);
	const x = useMotionValue(0);
	const y = useMotionValue(0);
	const rotate = useMotionValue(0);
	const scale = useMotionValue(restScale);
	/* A dealt Note is simply there: opaque on its first frame, never faded. */
	const opacity = useMotionValue(1);
	const shownX = useMotionValue(0);
	const shownY = useMotionValue(0);

	const running = useRef<AnimationPlaybackControls[]>([]);
	const morphGen = useRef(0);
	const hasPendingMorphRef = useRef(false);
	const pendingVelocity = useRef<MorphVelocity | null>(null);
	const placed = useRef(place);

	function syncDerived() {
		shownX.set(offsetX.get() + x.get());
		shownY.set(offsetY.get() + y.get());
	}

	/* Drive translation synchronously on every change rather than via Motion's
	   async `useTransform`, which can stall across sibling reorders or StrictMode. */
	useLayoutEffect(() => {
		const updateX = () => shownX.set(offsetX.get() + x.get());
		const updateY = () => shownY.set(offsetY.get() + y.get());
		updateX();
		updateY();
		const stops = [
			offsetX.on("change", updateX),
			x.on("change", updateX),
			offsetY.on("change", updateY),
			y.on("change", updateY),
		];
		return () => {
			for (const unsub of stops) unsub();
		};
	}, [offsetX, offsetY, x, y, shownX, shownY]);

	function stop() {
		morphGen.current += 1;
		for (const control of running.current) control.stop();
		running.current = [];
	}

	function jumpBoxPlace(nextPlace: PlacementStyle) {
		insetInlineStart.jump(nextPlace.insetInlineStart);
		top.jump(nextPlace.top);
		width.jump(nextPlace.width);
		height.jump(nextPlace.height);
	}

	function paint(target: HTMLElement, withTransform = false) {
		syncDerived();
		target.style.insetInlineStart = insetInlineStart.get();
		target.style.top = top.get();
		target.style.width = width.get();
		target.style.height = height.get();
		if (withTransform) {
			target.style.transform = composeTransform(
				shownX.get(),
				shownY.get(),
				scale.get(),
				rotate.get(),
			);
		}
	}

	function rest() {
		stop();
		hasPendingMorphRef.current = false;
		offsetX.jump(0);
		offsetY.jump(0);
	}

	function runTranslationControls(
		velocity: MorphVelocity | undefined,
		animateScale: boolean,
	) {
		const controls: AnimationPlaybackControls[] = [];
		const cx = animateAxis(
			offsetX,
			velocity ? clampVelocity(velocity.vx) : 0,
			MORPH,
		);
		const cy = animateAxis(
			offsetY,
			velocity ? clampVelocity(velocity.vy) : 0,
			MORPH,
		);
		if (cx) controls.push(cx);
		if (cy) controls.push(cy);
		if (animateScale && Math.abs(scale.get() - restScale) >= 1e-4) {
			controls.push(animate(scale, restScale, MORPH));
		}
		running.current = controls;
		if (controls.length === 0) {
			hasPendingMorphRef.current = false;
			return;
		}
		hasPendingMorphRef.current = true;
		const gen = morphGen.current;
		void Promise.all(controls).then(() => {
			if (morphGen.current !== gen) return;
			running.current = [];
			hasPendingMorphRef.current = false;
		});
	}

	function startTranslation(
		target: HTMLElement,
		from: Box,
		to: Box,
		nextPlace: PlacementStyle,
		velocity: MorphVelocity | undefined,
	) {
		stop();
		jumpBoxPlace(nextPlace);
		offsetX.jump(from.left - to.left);
		offsetY.jump(from.top - to.top);
		paint(target, true);
		runTranslationControls(velocity, true);
	}

	function morphFrom(from: Box, velocity?: MorphVelocity) {
		if (velocity) pendingVelocity.current = velocity;
		const target = element.current;
		if (!target) return;
		if (reduce) {
			rest();
			jumpBoxPlace(placed.current);
			paint(target, true);
			return;
		}
		const to = readBox(target);
		if (!to) {
			rest();
			jumpBoxPlace(placed.current);
			paint(target, true);
			return;
		}
		startTranslation(target, from, to, placed.current, velocity);
	}

	const setPointerBlocked = useCallback(
		(blocked: boolean) => {
			const target = element.current;
			if (!target) return;
			if (blocked) target.style.pointerEvents = "none";
			else target.style.removeProperty("pointer-events");
		},
		[element],
	);
	const cancelEnterRef = useRef<() => void>(() => {});
	const setCancelEnter = useCallback((fn: () => void) => {
		cancelEnterRef.current = fn;
	}, []);

	const latestMorph = useRef(morphFrom);
	latestMorph.current = morphFrom;
	const restScaleRef = useRef(restScale);
	restScaleRef.current = restScale;
	const originYRef = useRef(originY);
	originYRef.current = originY;
	const handle = useRef<NoteHandle>({
		x,
		y,
		rotate,
		scale,
		opacity,
		restScale: () => restScaleRef.current,
		originY: () => originYRef.current,
		setPointerBlocked,
		cancelEnter: () => cancelEnterRef.current(),
		box: () => {
			const target = element.current;
			const measured = target ? readBox(target) : null;
			return measured
				? {
						...measured,
						left: measured.left + offsetX.get(),
						top: measured.top + offsetY.get(),
					}
				: { left: 0, top: 0, width: 0, height: 0 };
		},
		morphFrom: (box, velocity) => latestMorph.current(box, velocity),
		settled: () => Promise.all(running.current),
	});

	/* A new place: glide from wherever the Note shows now via GPU translation. */
	const previousScale = useRef(restScale);
	useLayoutEffect(() => {
		const prevPlace = placed.current;
		const placeChanged = !samePlace(prevPlace, place);
		const prevScale = previousScale.current;
		previousScale.current = restScale;

		if (!placeChanged) {
			if (
				Math.abs(prevScale - restScale) >= 1e-4 &&
				Math.abs(scale.get() - restScale) >= 1e-4
			) {
				scale.jump(restScale);
			}
			return;
		}
		placed.current = place;
		const target = element.current;
		const pending = pendingVelocity.current;
		const vx = offsetX.getVelocity();
		const vy = offsetY.getVelocity();
		const liveVelocity: MorphVelocity | undefined =
			pending ?? (vx !== 0 || vy !== 0 ? { vx, vy } : undefined);
		pendingVelocity.current = null;

		if (!target || preview || reduce) {
			rest();
			jumpBoxPlace(place);
			scale.jump(restScale);
			if (target) paint(target, true);
			return;
		}

		const prevBox = readBox(target);
		const from = prevBox
			? {
					...prevBox,
					left: prevBox.left + offsetX.get(),
					top: prevBox.top + offsetY.get(),
				}
			: null;

		applyPlaceToStyle(target, place);
		const to = readBox(target);

		if (!from || !to) {
			rest();
			jumpBoxPlace(place);
			scale.jump(restScale);
			paint(target, true);
			return;
		}

		startTranslation(target, from, to, place, liveVelocity);
	});

	/* Resume stalled translations across React StrictMode mount reconnects,
	   strictly gated on `hasPendingMorphRef` so `useCoverPresence` scale/y on
	   Cover mount is never hijacked. */
	const resumeStalled = useRef<() => void>(() => {});
	resumeStalled.current = () => {
		if (!hasPendingMorphRef.current || running.current.length > 0) return;
		if (reduce) {
			rest();
			if (Math.abs(scale.get() - restScale) >= 1e-4)
				scale.jump(restScale);
			return;
		}
		runTranslationControls(undefined, true);
	};
	useEffect(() => {
		resumeStalled.current();
		return stop;
	}, []);

	return {
		handle,
		insetInlineStart,
		top,
		width,
		height,
		x,
		y,
		shownX,
		shownY,
		rotate,
		scale,
		opacity,
		setCancelEnter,
	};
}
