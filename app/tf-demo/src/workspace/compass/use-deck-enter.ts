import {
	type AnimationPlaybackControls,
	animate,
	type MotionValue,
} from "motion/react";
import { type RefObject, useLayoutEffect, useRef } from "react";
import { useDeckMotion } from "@/workspace/motion/runtime-config";
import type { DeckAnchorMeta } from "./use-deck-anchors";

function clamp(value: number, low: number, high: number): number {
	return Math.min(Math.max(value, low), Math.max(low, high));
}

function selectEnterProfile(
	meta: DeckAnchorMeta,
	specs: {
		readonly DECK_ENTER: ReturnType<typeof useDeckMotion>["DECK_ENTER"];
		readonly DECK_ENTER_FADE: ReturnType<
			typeof useDeckMotion
		>["DECK_ENTER_FADE"];
		readonly DECK_ENTER_SCALE: number;
		readonly DECK_ENTER_OFFSET_PX: number;
		readonly DECK_SWITCH: ReturnType<typeof useDeckMotion>["DECK_SWITCH"];
		readonly DECK_SWITCH_FADE: ReturnType<
			typeof useDeckMotion
		>["DECK_SWITCH_FADE"];
		readonly DECK_SWITCH_SCALE: number;
		readonly DECK_SWITCH_OFFSET_PX: number;
		readonly DECK_ENTER_SCROLL: ReturnType<
			typeof useDeckMotion
		>["DECK_ENTER_SCROLL"];
		readonly DECK_ENTER_SCROLL_OFFSET_PX: number;
	},
) {
	const scrolled = meta.scrollDeltaPx !== 0;
	const k0 = meta.warm ? specs.DECK_SWITCH_SCALE : specs.DECK_ENTER_SCALE;
	const baseOffset = scrolled
		? specs.DECK_ENTER_SCROLL_OFFSET_PX
		: meta.warm
			? specs.DECK_SWITCH_OFFSET_PX
			: specs.DECK_ENTER_OFFSET_PX;
	const moveTween = scrolled
		? specs.DECK_ENTER_SCROLL
		: meta.warm
			? specs.DECK_SWITCH
			: specs.DECK_ENTER;
	const fadeTween = meta.warm
		? specs.DECK_SWITCH_FADE
		: specs.DECK_ENTER_FADE;
	return { k0, baseOffset, moveTween, fadeTween };
}

function computeEnterVector(
	target: HTMLElement,
	meta: DeckAnchorMeta,
	originY: 0 | 0.5 | 1,
	k0: number,
	baseOffset: number,
): { readonly startX: number; readonly startY: number } {
	const scrolled = meta.scrollDeltaPx !== 0;
	const dyEmerge = scrolled
		? meta.scrollDeltaPx > 0
			? baseOffset
			: -baseOffset
		: meta.side === "below"
			? -baseOffset
			: baseOffset;

	const style = getComputedStyle(target);
	const left = Number.parseFloat(style.left);
	const top = Number.parseFloat(style.top);
	const width = Number.parseFloat(style.width);
	const height = Number.parseFloat(style.height);
	const hasBox =
		Number.isFinite(left) &&
		Number.isFinite(top) &&
		Number.isFinite(width) &&
		Number.isFinite(height) &&
		width > 0 &&
		height > 0;
	if (!hasBox) return { startX: 0, startY: dyEmerge };

	const dxOrigin = clamp(
		(1 - k0) * (meta.anchorFrameX - (left + width / 2)),
		-14,
		14,
	);
	const dyOrigin = clamp(
		(1 - k0) * (meta.anchorEdgeFrameY - (top + height * originY)),
		-18,
		18,
	);
	return { startX: dxOrigin, startY: dyEmerge + dyOrigin };
}

/**
 * Rigid-body origin-aware Deck emergence on initial deal mount.
 *
 * Keeps CSS `transform-origin` constant (`originX: 0.5, originY`) and folds
 * the clicked word's `(anchorFrameX, anchorEdgeFrameY)` into each Card's
 * starting `(x, y)` so every stacked Card scales around the exact same
 * word-anchored point with zero inter-card shearing and zero settle snap.
 * Applies `data-tail-fade` during the opacity ramp so rear Tails never bleed
 * through the Card in front.
 */
export function useDeckEnter({
	element,
	enterMeta,
	preview,
	held,
	reduce,
	restScale,
	originY,
	x,
	y,
	scale,
	opacity,
	setTailFade,
	onEntered,
}: {
	readonly element: RefObject<HTMLElement | null>;
	readonly enterMeta: DeckAnchorMeta | null;
	readonly preview: boolean;
	readonly held: boolean;
	readonly reduce: boolean;
	readonly restScale: number;
	readonly originY: 0 | 0.5 | 1;
	readonly x: MotionValue<number>;
	readonly y: MotionValue<number>;
	readonly scale: MotionValue<number>;
	readonly opacity: MotionValue<number>;
	readonly setTailFade: (active: boolean) => void;
	readonly onEntered?: () => void;
}): () => void {
	const {
		transition,
		DECK_ENTER,
		DECK_ENTER_FADE,
		DECK_ENTER_SCALE,
		DECK_ENTER_OFFSET_PX,
		DECK_SWITCH,
		DECK_SWITCH_FADE,
		DECK_SWITCH_SCALE,
		DECK_SWITCH_OFFSET_PX,
		DECK_ENTER_SCROLL,
		DECK_ENTER_SCROLL_OFFSET_PX,
		DECK_REDUCED,
	} = useDeckMotion();
	const controlsRef = useRef<AnimationPlaybackControls[]>([]);
	const onEnteredRef = useRef(onEntered);
	onEnteredRef.current = onEntered;
	const restScaleRef = useRef(restScale);
	restScaleRef.current = restScale;

	const cancel = () => {
		const running = controlsRef.current;
		if (running.length === 0) return;
		controlsRef.current = [];
		for (const control of running) control.stop();
		setTailFade(false);
		opacity.jump(1);
		scale.jump(restScaleRef.current);
		onEnteredRef.current?.();
	};

	const deckId = enterMeta?.deckId ?? null;
	const enterMetaRef = useRef(enterMeta);
	enterMetaRef.current = enterMeta;

	useLayoutEffect(() => {
		const meta = enterMetaRef.current;
		if (!deckId || !meta || preview || held) return;
		if (meta.keyboard) {
			onEnteredRef.current?.();
			return;
		}
		const target = element.current;
		if (!target) return;

		if (reduce) {
			if (meta.warm) {
				onEnteredRef.current?.();
				return;
			}
			setTailFade(true);
			opacity.jump(0);
			const fadeSpec = transition(DECK_REDUCED);
			const fade = animate(opacity, 1, fadeSpec);
			controlsRef.current = [fade];
			let cancelled = false;
			void fade.then(() => {
				if (cancelled) return;
				controlsRef.current = [];
				setTailFade(false);
				onEnteredRef.current?.();
			});
			return () => {
				cancelled = true;
				for (const c of controlsRef.current) c.stop();
				controlsRef.current = [];
				setTailFade(false);
				opacity.jump(1);
			};
		}

		const { k0, baseOffset, moveTween, fadeTween } = selectEnterProfile(
			meta,
			{
				DECK_ENTER,
				DECK_ENTER_FADE,
				DECK_ENTER_SCALE,
				DECK_ENTER_OFFSET_PX,
				DECK_SWITCH,
				DECK_SWITCH_FADE,
				DECK_SWITCH_SCALE,
				DECK_SWITCH_OFFSET_PX,
				DECK_ENTER_SCROLL,
				DECK_ENTER_SCROLL_OFFSET_PX,
			},
		);
		const { startX, startY } = computeEnterVector(
			target,
			meta,
			originY,
			k0,
			baseOffset,
		);
		const moveSpec = transition(moveTween);
		const fadeSpec = transition(fadeTween);

		setTailFade(true);
		x.jump(startX);
		y.jump(startY);
		scale.jump(k0 * restScaleRef.current);
		opacity.jump(0);

		const xCtrl = animate(x, 0, moveSpec);
		const yCtrl = animate(y, 0, moveSpec);
		const sCtrl = animate(scale, restScaleRef.current, moveSpec);
		const oCtrl = animate(opacity, 1, fadeSpec);
		controlsRef.current = [xCtrl, yCtrl, sCtrl, oCtrl];

		let cancelled = false;
		void oCtrl.then(() => {
			if (cancelled) return;
			setTailFade(false);
		});
		void Promise.all([xCtrl, yCtrl, sCtrl, oCtrl]).then(() => {
			if (cancelled) return;
			controlsRef.current = [];
			setTailFade(false);
			onEnteredRef.current?.();
		});

		return () => {
			cancelled = true;
			for (const c of controlsRef.current) c.stop();
			controlsRef.current = [];
			setTailFade(false);
			x.jump(0);
			y.jump(0);
			scale.jump(restScaleRef.current);
			opacity.jump(1);
		};
	}, [
		DECK_ENTER,
		DECK_ENTER_FADE,
		DECK_ENTER_OFFSET_PX,
		DECK_ENTER_SCALE,
		DECK_ENTER_SCROLL,
		DECK_ENTER_SCROLL_OFFSET_PX,
		DECK_REDUCED,
		DECK_SWITCH,
		DECK_SWITCH_FADE,
		DECK_SWITCH_OFFSET_PX,
		DECK_SWITCH_SCALE,
		deckId,
		element,
		held,
		opacity,
		originY,
		preview,
		reduce,
		scale,
		setTailFade,
		transition,
		x,
		y,
	]);

	return cancel;
}
