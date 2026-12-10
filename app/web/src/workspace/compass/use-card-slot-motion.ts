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
import type { NoteHandle } from "./deck-gesture";

type BoxTransition = ReturnType<typeof motionOf>;

const SAME_PX = 0.01;

function samePlace(a: PlacementStyle, b: PlacementStyle): boolean {
	return (
		a.insetInlineStart === b.insetInlineStart &&
		a.top === b.top &&
		a.width === b.width &&
		a.height === b.height
	);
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

function applyPlace(target: HTMLElement, place: PlacementStyle): void {
	target.style.insetInlineStart = place.insetInlineStart;
	target.style.top = place.top;
	target.style.width = place.width;
	target.style.height = place.height;
}

function animateAxis(
	value: MotionValue<number>,
	MORPH: BoxTransition,
): AnimationPlaybackControls | null {
	if (Math.abs(value.get()) < SAME_PX) {
		value.jump(0);
		return null;
	}
	const isSpring = "type" in MORPH && MORPH.type === "spring";
	const spec = isSpring ? { ...MORPH, restDelta: 0.5, restSpeed: 10 } : MORPH;
	return animate(value, 0, spec);
}

/**
 * Deck Card slot motion (web ADR 0006, 0012):
 * Resting Cards are placed purely by container-relative CSS (`place`). When a
 * Card's slot shifts (e.g. `ReconcileDeck` tail insertion), a single GPU-only
 * FLIP offset (`offsetX`/`offsetY`) glides it smoothly to `0` while gesture
 * hooks drive `x`, `y`, `scale`, and `opacity` through `handle`.
 *
 * Mounted ONLY for Deck Cards — Grounds and Covers use static CSS directly.
 */
export function useCardSlotMotion({
	element,
	place,
	covered = false,
	reduce,
	MORPH,
	restScale,
	originY,
}: {
	readonly element: RefObject<HTMLElement | null>;
	readonly place: PlacementStyle;
	readonly covered?: boolean;
	readonly reduce: boolean;
	readonly MORPH: BoxTransition;
	readonly restScale: number;
	readonly originY: number;
}): {
	readonly handle: RefObject<NoteHandle>;
	readonly x: MotionValue<number>;
	readonly y: MotionValue<number>;
	readonly shownX: MotionValue<number>;
	readonly shownY: MotionValue<number>;
	readonly scale: MotionValue<number>;
	readonly opacity: MotionValue<number>;
	readonly setCancelEnter: (cancel: () => void) => void;
} {
	const offsetX = useMotionValue(0);
	const offsetY = useMotionValue(0);
	const x = useMotionValue(0);
	const y = useMotionValue(0);
	const scale = useMotionValue(restScale);
	const opacity = useMotionValue(1);
	const shownX = useMotionValue(0);
	const shownY = useMotionValue(0);

	const running = useRef<AnimationPlaybackControls[]>([]);
	const morphGen = useRef(0);
	const placed = useRef(place);
	const previousScale = useRef(restScale);
	const restScaleRef = useRef(restScale);
	restScaleRef.current = restScale;
	const originYRef = useRef(originY);
	originYRef.current = originY;

	const stop = useCallback(() => {
		morphGen.current += 1;
		for (const control of running.current) control.stop();
		running.current = [];
	}, []);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- synchronously combines FLIP slot offset and gesture offset into transform MotionValues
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

	const handle = useRef<NoteHandle>({
		x,
		y,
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
	});

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- FLIP-translates a Deck Card on ReconcileDeck slot shifts and syncs restScale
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
		if (!target || covered || reduce) {
			stop();
			offsetX.jump(0);
			offsetY.jump(0);
			scale.jump(restScale);
			return;
		}

		const prevBox = readBox(target);
		const from = prevBox
			? {
					left: prevBox.left + offsetX.get(),
					top: prevBox.top + offsetY.get(),
				}
			: null;
		applyPlace(target, place);
		const to = readBox(target);
		if (!from || !to) {
			stop();
			offsetX.jump(0);
			offsetY.jump(0);
			scale.jump(restScale);
			return;
		}

		stop();
		offsetX.jump(from.left - to.left);
		offsetY.jump(from.top - to.top);
		shownX.set(offsetX.get() + x.get());
		shownY.set(offsetY.get() + y.get());
		const controls: AnimationPlaybackControls[] = [];
		const cx = animateAxis(offsetX, MORPH);
		const cy = animateAxis(offsetY, MORPH);
		if (cx) controls.push(cx);
		if (cy) controls.push(cy);
		if (Math.abs(scale.get() - restScale) >= 1e-4) {
			controls.push(animate(scale, restScale, MORPH));
		}
		running.current = controls;
		if (controls.length === 0) return;
		const gen = morphGen.current;
		void Promise.all(controls.map((c) => c.finished)).then(() => {
			if (morphGen.current !== gen) return;
			running.current = [];
		});
	});

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- cleans up active FLIP animations on unmount
	useEffect(() => stop, [stop]);

	return {
		handle,
		x,
		y,
		shownX,
		shownY,
		scale,
		opacity,
		setCancelEnter,
	};
}
