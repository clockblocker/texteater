import type { Box, Presentation, WritingDirection } from "compass";
import type { MotionValue } from "motion/react";
import type { SwipeAction, SwipeAxis } from "./deck-fold";

/**
 * Pure Deck Card gesture types and throw arithmetic (web ADR 0016).
 * No DOM, no React; hooks feed pointer samples and read its answers.
 */

/**
 * Imperative motion handle for a resting Deck Card. Grounds and Covers do not
 * register handles — they sit on pure CSS and `useCoverPresence`.
 */
export type NoteHandle = {
	/** The Card's live frame-space box, drag offset aside. */
	readonly box: () => Box;
	readonly x: MotionValue<number>;
	readonly y: MotionValue<number>;
	readonly scale?: MotionValue<number>;
	readonly opacity: MotionValue<number>;
	/** Current resting scale of this Card in its Deck slot (`1.0` open, `0.975..` tails). */
	readonly restScale?: () => number;
	/** Vertical scale origin (`0` top, `0.5` center, `1` bottom) for fold top-edge math. */
	readonly originY?: () => number;
	/** Releases pointer events on a dismissing Card so prose clicks pass straight through. */
	readonly setPointerBlocked?: (blocked: boolean) => void;
	/** Cancels any in-flight deal entrance immediately when a gesture picks the Card up. */
	readonly cancelEnter?: () => void;
};

/**
 * Single composited fade layer for one Deck: owns group opacity and stacking
 * elevation while fading so stacked Cards never bleed through each other.
 */
export type DeckLayerHandle = {
	readonly opacity: MotionValue<number>;
	readonly setFading: (active: boolean) => void;
	readonly cancelEnter: () => void;
};

/** A pointer press on the page that has not yet decided whether it is a dismissive click. */
export type PagePress = {
	id: number;
	x: number;
	y: number;
	moved: boolean;
	scrolled: boolean;
};

export type PointerSample = {
	readonly x: number;
	readonly y: number;
	readonly t: number;
};

/** Active pointer gesture on a Deck Card (tap, double-tap, or ADR 0016 fold/expand swipe). */
export type DeckDrag<S> = {
	readonly card: Presentation<S>;
	readonly h: NoteHandle;
	readonly pointerId: number;
	readonly deckSheet: string;
	readonly start: PointerSample;
	phase: "pressed" | "swiping";
	swipeAxis?: SwipeAxis;
	swipeAction?: SwipeAction;
	readonly swipeSlop: number;
	readonly swipeStartPull: number;
	v: { vx: number; vy: number };
	last: PointerSample;
	sampled: PointerSample;
};

export type ThrowTuning = {
	/** Minimum span (ms) before velocity takes a reading. */
	readonly sampleMs: number;
	/** Idle pause (ms) after which velocity is stale. */
	readonly staleMs: number;
	/** Exponential per-ms deceleration rate in `(0, 1)` for momentum projection. */
	readonly decelerationRate: number;
	/** Speed along the locked axis (px/ms) past which a release is a flick. */
	readonly flickSpeed: number;
};

export function freshDeckDrag<S>(fields: {
	readonly card: Presentation<S>;
	readonly h: NoteHandle;
	readonly pointerId: number;
	readonly deckSheet: string;
	readonly at: PointerSample;
	readonly phase: "pressed" | "swiping";
	readonly swipeAxis?: SwipeAxis;
	readonly swipeAction?: SwipeAction;
	readonly swipeSlop: number;
	readonly swipeStartPull: number;
}): DeckDrag<S> {
	const { at, ...rest } = fields;
	return {
		...rest,
		start: at,
		v: { vx: 0, vy: 0 },
		last: { ...at },
		sampled: { ...at },
	};
}

/**
 * Updates pointer velocity once a sample window has passed. A hand that paused
 * past `staleMs` resets its velocity so stale speed never leaks into the next move.
 */
export function sampleVelocity<S>(
	d: DeckDrag<S>,
	x: number,
	y: number,
	t: number,
	tuning: ThrowTuning,
): void {
	const span = t - d.sampled.t;
	if (span >= tuning.sampleMs) {
		const vx = (x - d.sampled.x) / span;
		const vy = (y - d.sampled.y) / span;
		const keep = t - d.last.t > tuning.staleMs ? 0 : 0.6;
		d.v = {
			vx: d.v.vx * keep + vx * (1 - keep),
			vy: d.v.vy * keep + vy * (1 - keep),
		};
		d.sampled = { x, y, t };
	}
	d.last = { x, y, t };
}

/**
 * Exponential-decay momentum projection: given velocity `v` in px/ms and
 * per-ms `decelerationRate` in `(0, 1)`, returns coast distance `(v * d) / (1 - d)`.
 */
export function project(v: number, decelerationRate = 0.992): number {
	if (
		!Number.isFinite(v) ||
		v === 0 ||
		!Number.isFinite(decelerationRate) ||
		decelerationRate <= 0 ||
		decelerationRate >= 1
	) {
		return 0;
	}
	return (v * decelerationRate) / (1 - decelerationRate);
}

/** `+1` where inline-start is left (`ltr`), `-1` where inline-start is right (`rtl`). */
export function inlineSign(direction: WritingDirection): 1 | -1 {
	return direction === "rtl" ? -1 : 1;
}

const DOUBLE_TAP_MS = 500;

/** Whether a tap on `id` at `t` forms a double-tap with the previous tap. */
export function isDoubleTap(
	before: { readonly id: string; readonly t: number } | null,
	id: string,
	t: number,
): boolean {
	return before !== null && before.id === id && t - before.t <= DOUBLE_TAP_MS;
}
