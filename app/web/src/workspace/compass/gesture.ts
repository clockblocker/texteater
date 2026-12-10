import {
	type Box,
	findSheet,
	type HeldHome,
	type LayoutNode,
	type Presentation,
	restingCards,
	type WritingDirection,
} from "compass";
import type { MotionValue } from "motion/react";

/**
 * A gesture on a Note, and the arithmetic of a throw. Pure: no DOM, no
 * React; the hooks feed it pointer samples and read its answers.
 */

/** Release velocity handed into a Note's box morph, in px/s. */
export type MorphVelocity = {
	readonly vx: number;
	readonly vy: number;
};

/**
 * A Note's own motion: its box, and the drag transforms on top. At rest
 * the box is where its Pane places it; a gesture reads it and moves it
 * in px, in frame coordinates.
 */
export type NoteHandle = {
	/** The box the Note shows now, drag offset aside: measured, so in flight too. */
	readonly box: () => Box;
	/**
	 * The Note shows at `box` now and morphs to its place from there,
	 * optionally carrying the hand's release velocity; under reduced motion
	 * it is at its place at once.
	 */
	readonly morphFrom: (box: Box, velocity?: MorphVelocity) => void;
	/** Resolves once the Note's active box morph animations finish. */
	readonly settled?: () => Promise<unknown>;
	readonly x: MotionValue<number>;
	readonly y: MotionValue<number>;
	readonly rotate: MotionValue<number>;
	readonly scale?: MotionValue<number>;
	readonly opacity: MotionValue<number>;
	/** Current resting scale of this Card in its Deck slot (`1.0` open, `0.97..` tails). */
	readonly restScale?: () => number;
	/** Vertical scale origin (`0` top, `0.5` center, `1` bottom) for exact top-edge fold alignment. */
	readonly originY?: () => number;
	/** Releases pointer capture on a quietly dismissing Card so prose clicks pass straight through. */
	readonly setPointerBlocked?: (blocked: boolean) => void;
	/** Cancels any in-flight deal entrance immediately when a gesture picks the Card up. */
	readonly cancelEnter?: () => void;
};

/**
 * A Deck's single composited fade layer: owns group opacity and stacking
 * elevation while the Deck fades (cold enter, quiet dismiss, or swipe flight),
 * keeping every individual Card opaque so stacked Cards never bleed through.
 */
export type DeckLayerHandle = {
	readonly opacity: MotionValue<number>;
	readonly setFading: (active: boolean) => void;
	readonly cancelEnter: () => void;
};

/** Where letting go of the Held Card now would send it. */
export type Destination =
	/** The band over the Deck it rests in: back in its slot. */
	| { readonly kind: "return" }
	/**
	 * A Deck Card's dismiss zone: its whole Deck is swept, flying off
	 * `toward` that end of the line.
	 */
	| { readonly kind: "sweep"; readonly toward: "start" | "end" }
	/** The Pane it was lifted out of: a drop here is a release in place. */
	| { readonly kind: "home"; readonly paneId: string }
	/** Anywhere else in the Pane: it opens there as a Cover. */
	| { readonly kind: "sheet"; readonly paneId: string };

export function sameDestination(
	a: Destination | null,
	b: Destination | null,
): boolean {
	return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Where a gesture on a Note is. `pressed`: down, not yet past the slop,
 * so letting go is a tap. `swiping`: horizontal drag on a Deck Card carrying
 * the whole Deck cohesively as one upright opaque unit (no mid-swipe
 * tear-loose). `held`: vertical pull-up on a Deck Card, or a lifted Sheet/fresh
 * Card in hand. Nothing changes phase on a timer.
 */
type Phase = "pressed" | "swiping" | "held";

/**
 * What letting go now does to the Card in hand, shown on the Card before
 * it is done: it opens somewhere, it goes back to rest, or it leaves.
 */
export type Fate = "open" | "rest" | "leave";

type Sample = { x: number; y: number; t: number };

export type Drag<S> = {
	readonly card: Presentation<S>;
	readonly h: NoteHandle;
	readonly pointerId: number;
	readonly start: Sample;
	/** Live on-screen offset at pointer-down so mid-return re-grabs never jump. */
	readonly baseOffset: { readonly x: number; readonly y: number };
	/** The box the Note holds while in hand; its drag offset is on top. */
	readonly origin: Box;
	/** The Pane the gesture started in. */
	readonly paneId: string;
	/** The Deck the Note rests in, if it rests in one: its slot, and what a swipe sweeps. */
	readonly deckSheet: string | null;
	/** Where a release with nothing under it sends the Note; see `HeldHome`. */
	readonly home: HeldHome;
	phase: Phase;
	/** Locked axis during a Deck Card swipe (`"inline"` or `"block"`). */
	swipeAxis?: "inline" | "block";
	/** Active swipe outcome while `phase === "swiping"` (drives border arm cue). */
	swipeAction?: "dismiss" | "expand" | "return";
	/** Pointer slop owed before the Card tracks 1:1 (`0` when caught mid-return). */
	swipeSlop?: number;
	/** Live `pull` offset when caught mid-return (`0` on a fresh press). */
	swipeStartPull?: number;
	/** Lifted out of a Sheet or from nowhere, rather than picked off a Deck. */
	readonly lifted: boolean;
	/** Lifted from the keyboard: the arrow keys choose its destination. */
	readonly keyboard: boolean;
	v: { vx: number; vy: number };
	last: Sample;
	/** Where the hand was when `v` last took a reading. */
	sampled: Sample;
};

/** A press that has started a Lift: the pointer, and where it went down. */
export type Lift = {
	readonly pointerId: number;
	readonly x: number;
	readonly y: number;
};

/** The pointer id a keyboard Lift holds the Card by: no pointer has it. */
export const KEYBOARD_POINTER = -1;

interface FreshDragFields<S>
	extends Omit<Drag<S>, "start" | "baseOffset" | "v" | "last" | "sampled"> {
	readonly at: Sample;
	readonly baseOffset?: { readonly x: number; readonly y: number };
}

/** A gesture that starts at a point and has not moved: velocity zero. */
export function freshDrag<S>(fields: FreshDragFields<S>): Drag<S> {
	const { at, baseOffset = { x: 0, y: 0 }, ...rest } = fields;
	return {
		...rest,
		start: at,
		baseOffset,
		v: { vx: 0, vy: 0 },
		last: { ...at },
		sampled: { ...at },
	};
}

/* ---------------------------------------------------------------- throw */

export type ThrowTuning = {
	/** How long a sample window is before the speed takes a reading. */
	readonly sampleMs: number;
	/** A hand still this long has stopped: its speed is stale. */
	readonly staleMs: number;
	/** Exponential per-ms deceleration rate in `(0, 1)` for momentum projection. */
	readonly decelerationRate: number;
	/** The speed along the main axis, in px/ms, past which a move is a flick. */
	readonly flickSpeed: number;
};

/**
 * Takes the pointer at (`x`, `y`) at `t` into the gesture: its speed, once
 * a sample window has passed, and where it last was. A hand that had
 * stopped starts its speed afresh: what it had before the pause is not
 * carried into the next move.
 */
export function sample<S>(
	d: Drag<S>,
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
 * Apple-style exponential-decay momentum projection: given velocity `v` in
 * px/ms and per-ms `decelerationRate` in `(0, 1)`, returns the additional
 * distance in px the gesture coasts before resting: `(v * d) / (1 - d)`.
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

/**
 * Where the hand is headed: its live start offset plus travel so far, carried
 * on through exponential decay (`project`). A hand that has stopped carries
 * nothing on.
 */
export function projected<S>(
	d: Drag<S>,
	now: number,
	tuning: ThrowTuning,
): { dx: number; dy: number } {
	const fresh = now - d.last.t <= tuning.staleMs;
	const { vx, vy } = fresh ? d.v : { vx: 0, vy: 0 };
	return {
		dx:
			d.baseOffset.x +
			(d.last.x - d.start.x) +
			project(vx, tuning.decelerationRate),
		dy:
			d.baseOffset.y +
			(d.last.y - d.start.y) +
			project(vy, tuning.decelerationRate),
	};
}

/** +1 where inline-start is to the left, -1 where it is to the right. */
export function inlineSign(direction: WritingDirection): 1 | -1 {
	return direction === "rtl" ? -1 : 1;
}

/**
 * Which way the hand is throwing along the line of text, if it is: its
 * speed along its main axis, while that speed is still fresh, past
 * `flickSpeed`. Toward inline-start is a Sweep's way.
 */
export function flickOf<S>(
	d: Drag<S>,
	now: number,
	tuning: ThrowTuning,
	direction: WritingDirection,
): "start" | "end" | null {
	if (now - d.last.t > tuning.staleMs) return null;
	const { vx, vy } = d.v;
	if (Math.abs(vx) < tuning.flickSpeed || Math.abs(vx) < Math.abs(vy))
		return null;
	return vx * inlineSign(direction) < 0 ? "start" : "end";
}

/**
 * Calm 2-action Deck zone resolution (ADR 0016):
 * - Horizontal flick either way along the line → dismiss (`sweep` in flick direction).
 * - Carry toward inline-start past `commit` (dominating upward reach) → dismiss (`sweep` toward `"start"`).
 * - Deliberate pull-up (`-dy > commit`, dominating dismiss reach) → expand (`sheet`).
 * - Slow drag down or toward inline-end, or inside `commit` → back on the Deck (`return`).
 * The active zone holds `hysteresis` px longer. Without `dismisses`, there is no dismiss zone.
 */
export function deckZoneOf<S>(
	d: Drag<S>,
	now: number,
	{
		tuning,
		commit,
		hysteresis,
		direction,
		current,
		paneId,
		dismisses,
	}: {
		readonly tuning: ThrowTuning;
		readonly commit: number;
		readonly hysteresis: number;
		readonly direction: WritingDirection;
		readonly current: Destination | null;
		/** The Pane the Card's Deck is in: pulling up expands it there. */
		readonly paneId: string;
		/** Whether a swipe sweeps the Deck; see `CompassProps.sweeps`. */
		readonly dismisses: boolean;
	},
): Destination {
	const flick = flickOf(d, now, tuning, direction);
	if (dismisses && flick) return { kind: "sweep", toward: flick };
	const { dx, dy } = projected(d, now, tuning);
	const along = dx * inlineSign(direction);
	const line = (kind: Destination["kind"]) =>
		current?.kind === kind ? commit - hysteresis : commit;
	const away = dismisses ? Math.max(-along, dy) : 0;
	const open = -dy;
	if (away >= open && away > line("sweep"))
		return { kind: "sweep", toward: "start" };
	if (open > away && open > line("sheet")) return { kind: "sheet", paneId };
	return { kind: "return" };
}

/**
 * Which end a horizontal Deck swipe commits toward, or `null` when short of
 * commit: a fast horizontal flick dismisses either way (`"start"` or `"end"`),
 * and a carry headed past `commit` px toward inline-start dismisses toward `"start"`.
 */
function swipeToward<S>(
	d: Drag<S>,
	now: number,
	tuning: ThrowTuning,
	commit: number,
	direction: WritingDirection,
): "start" | "end" | null {
	const flick = flickOf(d, now, tuning, direction);
	if (flick) return flick;
	return inlineSign(direction) * projected(d, now, tuning).dx < -commit
		? "start"
		: null;
}

/** Whether a horizontal swipe let go now would sweep its Deck. */
export function pastCommit<S>(
	d: Drag<S>,
	now: number,
	tuning: ThrowTuning,
	commit: number,
	direction: WritingDirection,
): boolean {
	return swipeToward(d, now, tuning, commit, direction) !== null;
}

/** Two taps on one Card within this many ms are a double-click. */
const DOUBLE_TAP_MS = 500;

/** Whether a tap on `id` at `t` makes a double-click with the tap before it. */
export function isDoubleTap(
	before: { readonly id: string; readonly t: number } | null,
	id: string,
	t: number,
): boolean {
	return before !== null && before.id === id && t - before.t <= DOUBLE_TAP_MS;
}

/* -------------------------------------------------------------- release */

/** What a release does, decided before any of it is done. */
export type Release =
	/** A lifted Note that never left its slop: it stays what it was. */
	| { readonly kind: "in-place" }
	/**
	 * A press that never passed the slop. `toFront` is the Deck Sheet the
	 * tapped Card comes to the front of, or `null` when it is already
	 * there or rests on no Deck.
	 */
	| { readonly kind: "tap"; readonly toFront: string | null }
	/** A horizontal swipe past commit or flicked either way: the whole Deck goes. */
	| { readonly kind: "sweep"; readonly toward: "start" | "end" }
	/** A swipe short of the commit line: the Deck springs back together. */
	| { readonly kind: "snap" }
	/** A Card in hand: it goes where the destination under it says. */
	| { readonly kind: "commit" };

/** The thresholds a release is read against; see `useDeckMotion`. */
export type ReleaseLimits = {
	readonly tuning: ThrowTuning;
	/** How far toward inline-start a swipe must head to sweep, in px. */
	readonly commit: number;
	/** How far a press may move and still be a click, in px. */
	readonly clickSlop: number;
	/** The frame's writing direction. */
	readonly direction: WritingDirection;
};

/**
 * What letting go of `d` at `now` does. `offset` is the drag offset the
 * Note is at, and `layout` the layout the release reads the tapped Card's
 * Deck from.
 */
export function releaseOf<S>(
	d: Drag<S>,
	offset: { readonly x: number; readonly y: number },
	now: number,
	layout: LayoutNode<S>,
	{ tuning, commit, clickSlop, direction }: ReleaseLimits,
): Release {
	if (d.lifted && Math.hypot(offset.x, offset.y) < clickSlop + 2)
		return { kind: "in-place" };
	if (d.phase === "pressed")
		return { kind: "tap", toFront: toFrontOf(d, layout) };
	if (d.phase === "swiping") {
		const toward = swipeToward(d, now, tuning, commit, direction);
		return toward ? { kind: "sweep", toward } : { kind: "snap" };
	}
	return { kind: "commit" };
}

/** The Deck Sheet a tap on `d`'s Card brings it to the front of, if any. */
function toFrontOf<S>(d: Drag<S>, layout: LayoutNode<S>): string | null {
	if (d.deckSheet === null) return null;
	const deck = findSheet(layout, d.deckSheet)?.deck;
	if (!deck) return null;
	const cards = restingCards(layout, deck);
	const front = cards.find((card) => card.id === deck.frontId) ?? cards[0];
	return front?.id === d.card.id ? null : d.deckSheet;
}

/* ----------------------------------------------------------------- fate */

/** What letting go of `drag` over `destination` does to its Card. */
export function fateOf<S>(
	drag: Drag<S>,
	destination: Destination | null,
): Fate {
	if (destination?.kind === "sheet") return "open";
	if (destination?.kind === "sweep") return "leave";
	/* anywhere else it goes home, and for a Card from nowhere, or a Cover
	   on no live Deck, home is away */
	return drag.home === "close" || drag.home === "vanish" ? "leave" : "rest";
}

/** What a release in the held Card's own Pane does, as the zone says it. */
export function homeLabel<S>(drag: Drag<S>): string {
	switch (drag.home) {
		case "slot":
			return "Back on the Deck";
		case "close":
			return "Close";
		default:
			return "Back in place";
	}
}

/* -------------------------------------------------------------- in hand */

/** A Card in hand and the box it is held at. */
export type InHand<S> = {
	readonly card: Presentation<S>;
	readonly box: Box;
};

/**
 * The Card in hand that no Sheet or Deck drew, so the renderer draws it on
 * its own: a loose Card not drawn yet, or else a lifted drag's Card not
 * drawn yet, at its origin. `drawn` holds the ids already drawn.
 */
export function inHandOf<S>(
	loose: InHand<S> | null,
	drag: Drag<S> | null,
	drawn: ReadonlySet<string>,
): InHand<S> | null {
	if (loose && !drawn.has(loose.card.id)) return loose;
	if (drag?.lifted && !drawn.has(drag.card.id))
		return { card: drag.card, box: drag.origin };
	return null;
}
