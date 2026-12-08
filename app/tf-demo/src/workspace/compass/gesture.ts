import {
	type Box,
	type Edge,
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
	/** Enables the Exposed-Tail Clip Guard while a stacked Card fades. */
	readonly setTailFade?: (active: boolean) => void;
	/** Releases pointer capture on a quietly dismissing Card so prose clicks pass straight through. */
	readonly setPointerBlocked?: (blocked: boolean) => void;
	/** Cancels any in-flight deal entrance immediately when a gesture picks the Card up. */
	readonly cancelEnter?: () => void;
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
	/** Anywhere else in a Pane: it opens there as a Cover. */
	| { readonly kind: "sheet"; readonly paneId: string }
	/** A Pane's side edge: a Floating Pane opens there, `size` px wide. */
	| {
			readonly kind: "pane";
			readonly paneId: string;
			readonly edge: Edge;
			readonly size: number;
	  };

export function sameDestination(
	a: Destination | null,
	b: Destination | null,
): boolean {
	return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Where a gesture on a Note is. `pressed`: down, not yet past the slop,
 * so letting go is a tap. `swiping`: it started toward inline-start on a
 * Card on a Deck and carries the whole Deck toward its dismiss zone until
 * the finger lifts or pulls the Card loose. `held`: the Card is in hand
 * and goes where the pointer says; a Card off a Deck has three drop zones
 * (`deckZoneOf`). Nothing changes phase on a timer.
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
	/** The box the Note holds while in hand; its drag offset is on top. */
	readonly origin: Box;
	/** The Pane the gesture started in. */
	readonly paneId: string;
	/** The Deck the Note rests in, if it rests in one: its slot, and what a swipe sweeps. */
	readonly deckSheet: string | null;
	/** Where a release with nothing under it sends the Note; see `HeldHome`. */
	readonly home: HeldHome;
	phase: Phase;
	/** Lifted out of a Sheet or from nowhere, rather than picked off a Deck. */
	readonly lifted: boolean;
	/** Lifted from the keyboard: the arrow keys choose its destination. */
	readonly keyboard: boolean;
	v: { vx: number; vy: number };
	last: Sample;
	/** Where the hand was when `v` last took a reading. */
	sampled: Sample;
	/**
	 * A Card torn off a swipe sits this far from the finger, where the
	 * rubber band held it, and the gap closes on its own spring. `stop`
	 * ends the catch-up.
	 */
	gap: {
		readonly x: MotionValue<number>;
		readonly y: MotionValue<number>;
		readonly stop: () => void;
	} | null;
};

/** A press that has started a Lift: the pointer, and where it went down. */
export type Lift = {
	readonly pointerId: number;
	readonly x: number;
	readonly y: number;
};

/** The pointer id a keyboard Lift holds the Card by: no pointer has it. */
export const KEYBOARD_POINTER = -1;

/** A gesture that starts at a point and has not moved: velocity zero. */
export function freshDrag<S>(
	fields: Omit<Drag<S>, "start" | "v" | "last" | "sampled" | "gap"> & {
		readonly at: Sample;
	},
): Drag<S> {
	const { at, ...rest } = fields;
	return {
		...rest,
		start: at,
		v: { vx: 0, vy: 0 },
		last: { ...at },
		sampled: { ...at },
		gap: null,
	};
}

/* ---------------------------------------------------------------- throw */

export type ThrowTuning = {
	/** How long a sample window is before the speed takes a reading. */
	readonly sampleMs: number;
	/** A hand still this long has stopped: its speed is stale. */
	readonly staleMs: number;
	/** How far ahead a throw is carried on at the hand's speed. */
	readonly projectionMs: number;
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
 * Where the hand is headed: its travel so far, carried on at the speed
 * it is moving for `projectionMs`. A flick reads as the move it is the
 * start of, and a hand that has stopped carries nothing on.
 */
export function projected<S>(
	d: Drag<S>,
	now: number,
	tuning: ThrowTuning,
): { dx: number; dy: number } {
	const fresh = now - d.last.t <= tuning.staleMs;
	const { vx, vy } = fresh ? d.v : { vx: 0, vy: 0 };
	return {
		dx: d.last.x - d.start.x + vx * tuning.projectionMs,
		dy: d.last.y - d.start.y + vy * tuning.projectionMs,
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
 * Which of its three drop zones a Card carried off its Deck is headed
 * into, read off where the hand is headed (`projected`) rather than where
 * it is. A flick either way along the line is the dismiss zone, whatever
 * the travel. Otherwise the hand's longest reach decides: more than
 * `commit` px toward inline-start or down is the dismiss zone, more than
 * `commit` px toward inline-end or up is the expand zone, and anywhere
 * nearer is back on the Deck. The zone the hand is in holds it
 * `hysteresis` px longer. Without `dismisses`, the Deck's swipe-to-sweep
 * switched off, there is no dismiss zone.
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
		/** The Pane the Card's Deck is in: the expand zone opens it there. */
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
	const open = Math.max(along, -dy);
	if (away >= open && away > line("sweep"))
		return { kind: "sweep", toward: "start" };
	if (open > away && open > line("sheet")) return { kind: "sheet", paneId };
	return { kind: "return" };
}

/**
 * Whether a swipe let go now would sweep its Deck: where the hand is
 * headed lies more than `commit` px toward inline-start. `sign` is
 * `inlineSign` of the writing direction. The swipe's preview and its
 * release both read this.
 */
export function pastCommit<S>(
	d: Drag<S>,
	now: number,
	tuning: ThrowTuning,
	commit: number,
	sign: 1 | -1,
): boolean {
	return sign * projected(d, now, tuning).dx < -commit;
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
	/** A swipe past the commit line: the whole Deck goes. */
	| { readonly kind: "sweep" }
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
	/** `inlineSign` of the writing direction. */
	readonly sign: 1 | -1;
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
	{ tuning, commit, clickSlop, sign }: ReleaseLimits,
): Release {
	if (d.lifted && Math.hypot(offset.x, offset.y) < clickSlop + 2)
		return { kind: "in-place" };
	if (d.phase === "pressed")
		return { kind: "tap", toFront: toFrontOf(d, layout) };
	if (d.phase === "swiping")
		return pastCommit(d, now, tuning, commit, sign)
			? { kind: "sweep" }
			: { kind: "snap" };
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
	if (destination?.kind === "sheet" || destination?.kind === "pane")
		return "open";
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
