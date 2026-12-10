import {
	type AnimationPlaybackControls,
	animate,
	type MotionValue,
} from "motion/react";
import { type RefObject, useCallback, useLayoutEffect, useRef } from "react";
import { useDeckMotion } from "@/workspace/motion/runtime-config";
import type { DeckAnchorMeta, TailRevealMeta } from "./use-deck-anchors";

function clamp(value: number, low: number, high: number): number {
	return Math.min(Math.max(value, low), Math.max(low, high));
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
 * Rigid-body origin-aware cold Deck emergence (`110ms EASE_OUT`, `scale 0.975 → 1`,
 * `±4px` along the anchor vector). Warm word-to-word switches and keyboard deals
 * are `0ms` instant. Group opacity lives on `<DeckFadeLayer>` so individual Cards
 * remain `opacity: 1` with zero bleed-through.
 *
 * A `finished` guard ensures effect cleanup only resets `x`/`y`/`scale` when
 * an entrance animation was genuinely interrupted mid-flight — never clobbering
 * live drag, retract, or flight MotionValues after enter settles or cancels.
 */
export function useDeckEnter({
	element,
	enterMeta,
	tailReveal = null,
	swiping,
	reduce,
	restScale,
	originY,
	x,
	y,
	scale,
	onEntered,
	onTailRevealed,
}: {
	readonly element: RefObject<HTMLElement | null>;
	readonly enterMeta: DeckAnchorMeta | null;
	readonly tailReveal?: TailRevealMeta | null;
	readonly swiping: boolean;
	readonly reduce: boolean;
	readonly restScale: number;
	readonly originY: 0 | 0.5 | 1;
	readonly x: MotionValue<number>;
	readonly y: MotionValue<number>;
	readonly scale: MotionValue<number>;
	readonly onEntered?: () => void;
	readonly onTailRevealed?: () => void;
}): () => void {
	const {
		transition,
		DECK_ENTER,
		DECK_ENTER_SCALE,
		DECK_ENTER_OFFSET_PX,
		DECK_ENTER_SCROLL,
		DECK_ENTER_SCROLL_OFFSET_PX,
		DECK_TAIL_REVEAL,
	} = useDeckMotion();
	const activeEnterRef = useRef<{
		readonly controls: readonly AnimationPlaybackControls[];
		readonly markFinished: () => void;
		readonly onSettled: () => void;
	} | null>(null);
	const onEnteredRef = useRef(onEntered);
	onEnteredRef.current = onEntered;
	const onTailRevealedRef = useRef(onTailRevealed);
	onTailRevealedRef.current = onTailRevealed;
	const restScaleRef = useRef(restScale);
	restScaleRef.current = restScale;

	const cancel = useCallback(() => {
		const active = activeEnterRef.current;
		if (!active) return;
		activeEnterRef.current = null;
		active.markFinished();
		for (const control of active.controls) control.stop();
		scale.jump(restScaleRef.current);
		active.onSettled();
	}, [scale]);

	const deckId = enterMeta?.deckId ?? null;
	const enterMetaRef = useRef(enterMeta);
	enterMetaRef.current = enterMeta;

	const tailDeckId = tailReveal?.deckId ?? null;
	const tailRevealRef = useRef(tailReveal);
	tailRevealRef.current = tailReveal;

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- drives Motion rigid-body deal entrance on mount and cleans up interrupted controls
	useLayoutEffect(() => {
		const meta = enterMetaRef.current;
		if (!deckId || !meta || swiping) return;
		/* Warm switches, keyboard deals, and reduced motion need 0ms transform enter;
		   reduced-motion cold opacity fade is owned by <DeckFadeLayer>. */
		if (meta.keyboard || meta.warm || reduce) {
			onEnteredRef.current?.();
			return;
		}
		const target = element.current;
		if (!target) return;

		const scrolled = meta.scrollDeltaPx !== 0;
		const k0 = DECK_ENTER_SCALE;
		const baseOffset = scrolled
			? DECK_ENTER_SCROLL_OFFSET_PX
			: DECK_ENTER_OFFSET_PX;
		const moveSpec = transition(scrolled ? DECK_ENTER_SCROLL : DECK_ENTER);
		const { startX, startY } = computeEnterVector(
			target,
			meta,
			originY,
			k0,
			baseOffset,
		);

		x.jump(startX);
		y.jump(startY);
		scale.jump(k0 * restScaleRef.current);

		const xCtrl = animate(x, 0, moveSpec);
		const yCtrl = animate(y, 0, moveSpec);
		const sCtrl = animate(scale, restScaleRef.current, moveSpec);
		const controls = [xCtrl, yCtrl, sCtrl];

		let finished = false;
		const markFinished = () => {
			finished = true;
		};
		const onSettled = () => onEnteredRef.current?.();
		activeEnterRef.current = { controls, markFinished, onSettled };

		void Promise.all(controls.map((control) => control.finished)).then(
			() => {
				if (finished) return;
				finished = true;
				if (activeEnterRef.current?.markFinished === markFinished) {
					activeEnterRef.current = null;
				}
				onSettled();
			},
		);

		return () => {
			if (finished) return;
			finished = true;
			if (activeEnterRef.current?.markFinished === markFinished) {
				activeEnterRef.current = null;
			}
			for (const c of controls) c.stop();
			x.jump(0);
			y.jump(0);
			scale.jump(restScaleRef.current);
		};
	}, [
		DECK_ENTER,
		DECK_ENTER_OFFSET_PX,
		DECK_ENTER_SCALE,
		DECK_ENTER_SCROLL,
		DECK_ENTER_SCROLL_OFFSET_PX,
		deckId,
		element,
		swiping,
		originY,
		reduce,
		scale,
		transition,
		x,
		y,
	]);

	// Late `ReconcileDeck` tail card reveal: tucked behind front Card → resting slot in spring lockstep with `MORPH`.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- drives one-shot spring reveal for late-arriving ReconcileDeck tail cards
	useLayoutEffect(() => {
		const reveal = tailRevealRef.current;
		if (deckId || !tailDeckId || !reveal || swiping) return;
		if (reduce || Math.abs(reveal.startY) < 0.5) {
			onTailRevealedRef.current?.();
			return;
		}
		y.jump(reveal.startY);
		const yCtrl = animate(y, 0, transition(DECK_TAIL_REVEAL));
		const controls = [yCtrl];

		let finished = false;
		const markFinished = () => {
			finished = true;
		};
		const onSettled = () => onTailRevealedRef.current?.();
		activeEnterRef.current = { controls, markFinished, onSettled };

		void Promise.all(controls.map((control) => control.finished)).then(
			() => {
				if (finished) return;
				finished = true;
				if (activeEnterRef.current?.markFinished === markFinished) {
					activeEnterRef.current = null;
				}
				onSettled();
			},
		);

		return () => {
			if (finished) return;
			finished = true;
			if (activeEnterRef.current?.markFinished === markFinished) {
				activeEnterRef.current = null;
			}
			for (const c of controls) c.stop();
			y.jump(0);
		};
	}, [DECK_TAIL_REVEAL, deckId, swiping, reduce, tailDeckId, transition, y]);

	return cancel;
}
