import type { Box, WritingDirection } from "compass";
import {
	cancelFrame,
	frame,
	type MotionValue,
	motionValue,
} from "motion/react";
import { rubberBand } from "@/workspace/motion/motion-spec";
import {
	type DeckLayerHandle,
	inlineSign,
	type NoteHandle,
	project,
} from "./gesture";

/** Locked drag axis for a Deck Card swipe. */
export type SwipeAxis = "inline" | "block";

/** Outcome of a Deck Card swipe at a given pull along its locked axis. */
export type SwipeAction = "dismiss" | "expand" | "return";

/** Decision for a swipe at the current pull or at release. */
export type SwipeVerdict = {
	readonly commits: boolean;
	readonly action: SwipeAction;
};

/** Unscaled resting layout box + scale + vertical origin for one Deck Card. */
export type CardFoldGeometry = {
	readonly box: Box;
	readonly restScale: number;
	readonly originY: number;
};

/** Computed fold destination offset and scale for one follower Card onto `lead`. */
export type FoldTarget = {
	readonly dx: number;
	readonly dy: number;
	readonly scale: number;
};

/** One follower bound into an active Deck fold. */
export type BoundFollower = {
	readonly h: NoteHandle;
	readonly restScale: number;
	readonly target: FoldTarget;
};

/** Carries a motion value on to `to` from `velocity` (px/s), matching Deck settle. */
export type FoldSettle = (
	value: MotionValue<number>,
	to: number,
	velocity: number,
) => void;

/** A swiped Card and every other Card on its Deck, driven from one `pull` value. */
export type DeckFoldBinding = {
	readonly leadId: string;
	readonly deckId: string | null;
	readonly axis: SwipeAxis;
	readonly lead: NoteHandle;
	readonly followers: readonly BoundFollower[];
	readonly deckLayer: DeckLayerHandle | null;
	/** Current fold share in `[0, 1]`. */
	readonly share: () => number;
	/** Unhooks the Deck right where every Card and the layer currently show. */
	readonly stop: () => void;
	/** Unhooks and springs lead, every follower, and Deck opacity cleanly home. */
	readonly scatter: () => void;
};

/**
 * The hand's travel along the axis, less the slop it took to lock the axis.
 * Through `slop` the Card stays put; over the next `over` px it catches the
 * hand up smoothly with zero jump, then tracks 1:1.
 */
export function takeUp(raw: number, slop: number, over: number): number {
	const travel = Math.abs(raw);
	if (travel <= slop) return 0;
	const sign = raw < 0 ? -1 : 1;
	if (over <= 0 || travel >= slop + over) return sign * travel;
	return sign * (travel - slop * (1 - (travel - slop) / over));
}

/**
 * Where the Card sits for the hand's travel: 1:1 up to `end` (its drawn
 * footprint along the axis), then iOS rubber-banded up to `rubberLimit`.
 */
export function travelOf(
	distance: number,
	end: number,
	rubberLimit: number,
): number {
	return distance <= end
		? distance
		: end + rubberBand(distance - end, rubberLimit);
}

/** Whether a signed logical `pull` along `axis` heads toward Close deck. */
export function dismissesAlong(axis: SwipeAxis, pull: number): boolean {
	return axis === "inline" ? pull < 0 : pull > 0;
}

/**
 * Maps a signed logical `pull` along `axis` to its active action and whether
 * it has reached `threshold`:
 * - Inline-start (`pull < 0`) and down (`pull > 0`) close the Deck (when `dismisses`).
 * - Up (`pull < 0` on `"block"`) expands the Card into a Cover.
 * - Inline-end (`pull > 0` on `"inline"`) resists and returns.
 */
export function swipeActionOf(
	axis: SwipeAxis,
	pull: number,
	threshold: number,
	dismisses: boolean,
): SwipeVerdict {
	if (pull === 0) return { commits: false, action: "return" };
	let action: SwipeAction = "return";
	if (axis === "inline") {
		action = pull < 0 && dismisses ? "dismiss" : "return";
	} else {
		action = pull < 0 ? "expand" : dismisses ? "dismiss" : "return";
	}
	if (action === "return") return { commits: false, action: "return" };
	const commits = threshold <= 0 || Math.abs(pull) >= threshold;
	return { commits, action };
}

/**
 * Release decision for a Deck swipe:
 * - At or past `threshold`: commits whatever `swipeActionOf` showed.
 * - Short of `threshold`: commits only if the hand's fresh onward speed in the
 *   direction of `pull` is a flick or projects across `threshold` via
 *   exponential decay. A hand at rest or turned back never commits.
 */
export function swipeReleaseOf(
	axis: SwipeAxis,
	pull: number,
	speedPxMs: number,
	threshold: number,
	dismisses: boolean,
	flick: { readonly speed: number; readonly decelerationRate: number },
): SwipeVerdict {
	const current = swipeActionOf(axis, pull, threshold, dismisses);
	if (current.commits || current.action === "return" || pull === 0) {
		return current;
	}
	const sign = pull < 0 ? -1 : 1;
	const onward = Math.max(0, speedPxMs * sign);
	if (onward <= 0) return current;
	const projected = Math.abs(pull) + project(onward, flick.decelerationRate);
	if (onward >= flick.speed || projected >= threshold) {
		return { commits: true, action: current.action };
	}
	return current;
}

/**
 * How far the rest of the Deck has gathered onto the swiped Card (`0` at rest,
 * `1` whole exactly at `threshold`). Only pulls toward Close deck fold.
 */
export function foldShareOf(
	axis: SwipeAxis,
	pull: number,
	threshold: number,
	dismisses: boolean,
): number {
	if (!dismisses || !dismissesAlong(axis, pull)) return 0;
	if (threshold <= 0) return 1;
	return Math.min(1, Math.abs(pull) / threshold);
}

/** Vertical offset of a Card's drawn top edge from its unscaled CSS `top`. */
export function drawnTopOffset(
	height: number,
	scale: number,
	originY: number,
): number {
	return originY * height * (1 - scale);
}

/**
 * Exact fold target for `follower` gathering onto `lead`:
 * - `scale`: never larger than `lead` (`min(follower.restScale, lead.restScale)`).
 * - `dx`, `dy`: aligns horizontal center and drawn top edge to the exact subpixel
 *   for any `originY` (`0` top, `0.5` center, `1` bottom).
 */
export function foldTargetFor(
	lead: CardFoldGeometry,
	follower: CardFoldGeometry,
): FoldTarget {
	const scale = Math.min(follower.restScale, lead.restScale);
	const dx =
		lead.box.left +
		lead.box.width / 2 -
		(follower.box.left + follower.box.width / 2);
	const leadTop =
		lead.box.top +
		drawnTopOffset(lead.box.height, lead.restScale, lead.originY);
	const followerTop =
		follower.box.top +
		drawnTopOffset(follower.box.height, scale, follower.originY);
	return { dx, dy: leadTop - followerTop, scale };
}

function geometryOf(h: NoteHandle): CardFoldGeometry {
	return {
		box: h.box(),
		restScale: h.restScale?.() ?? 1,
		originY: h.originY?.() ?? 0.5,
	};
}

/**
 * Drives `lead`, every other resting Card on the Deck, and the single
 * composited `deckLayer` opacity from one `pull` MotionValue on Motion's
 * `frame.preRender` loop (resurrected from D · Swipe actions' `bindDeck`):
 * - Every Card keeps its own resting `z-index` (Cards above come down under
 *   `lead`, Cards below come up over `lead`, showing the same open Card).
 * - A Card caught mid-return keeps its settling `anchor` / `base` velocities
 *   so `pull = 0` always lands cleanly in each Card's resting slot.
 * - `deckLayer.opacity` fades as one opaque layer (`1 → dismissOpacity`) with
 *   the fold's exact share, never fading individual Cards.
 * - Skips redundant follower writes when `share === 0` over still bases.
 */
export function bindDeckFold({
	leadId,
	deckId,
	lead,
	followers: followerHandles,
	deckLayer,
	axis,
	direction,
	pull,
	threshold,
	dismisses,
	dismissOpacity,
	settle,
	onScatterOpacityRest,
}: {
	readonly leadId: string;
	readonly deckId: string | null;
	readonly lead: NoteHandle;
	readonly followers: readonly NoteHandle[];
	readonly deckLayer: DeckLayerHandle | null;
	readonly axis: SwipeAxis;
	readonly direction: WritingDirection;
	readonly pull: MotionValue<number>;
	readonly threshold: number;
	readonly dismisses: boolean;
	readonly dismissOpacity: number;
	readonly settle: FoldSettle;
	readonly onScatterOpacityRest?: (layer: DeckLayerHandle) => void;
}): DeckFoldBinding {
	const sign = inlineSign(direction);
	const carry: FoldSettle = (value, to, velocity) => {
		if (Math.abs(value.get() - to) < 1e-4 && Math.abs(velocity) < 0.01) {
			return;
		}
		settle(value, to, velocity);
	};

	const leadGeo = geometryOf(lead);
	const anchor = {
		x: motionValue(lead.x.get()),
		y: motionValue(lead.y.get()),
	};
	carry(anchor.x, 0, lead.x.getVelocity());
	carry(anchor.y, 0, lead.y.getVelocity());

	const followers = followerHandles.map((h) => {
		const geo = geometryOf(h);
		const target = foldTargetFor(leadGeo, geo);
		const base = {
			x: motionValue(h.x.get()),
			y: motionValue(h.y.get()),
			s: motionValue(h.scale?.get() ?? geo.restScale),
		};
		carry(base.x, 0, h.x.getVelocity());
		carry(base.y, 0, h.y.getVelocity());
		carry(base.s, geo.restScale, h.scale?.getVelocity() ?? 0);
		return { h, restScale: geo.restScale, target, base };
	});

	const faded = motionValue(deckLayer ? deckLayer.opacity.get() : 1);
	if (deckLayer) {
		carry(faded, 1, deckLayer.opacity.getVelocity());
	}

	let taken = false;
	let drawnShare = Number.NaN;
	let rebased = true;

	const currentShare = () =>
		foldShareOf(axis, pull.get(), threshold, dismisses);

	const draw = () => {
		if (!taken) {
			taken = true;
			lead.x.stop();
			lead.y.stop();
			lead.rotate.jump(0);
			for (const { h } of followers) {
				h.x.stop();
				h.y.stop();
				h.scale?.stop();
				h.rotate.jump(0);
			}
			deckLayer?.opacity.stop();
		}
		const p = pull.get();
		const leadX = anchor.x.get() + (axis === "inline" ? sign * p : 0);
		const leadY = anchor.y.get() + (axis === "block" ? p : 0);
		lead.x.set(leadX);
		lead.y.set(leadY);

		const share = foldShareOf(axis, p, threshold, dismisses);
		if (share === 0 && drawnShare === 0 && !rebased) return;
		drawnShare = share;
		rebased = false;

		for (const { h, base, target } of followers) {
			const fromX = base.x.get();
			const fromY = base.y.get();
			const fromS = base.s.get();
			const targetX = target.dx + leadX;
			const targetY = target.dy + leadY;
			h.x.set(fromX + (targetX - fromX) * share);
			h.y.set(fromY + (targetY - fromY) * share);
			h.scale?.set(fromS + (target.scale - fromS) * share);
		}
		if (deckLayer) {
			const fromOpacity = faded.get();
			const nextOpacity =
				fromOpacity + (dismissOpacity - fromOpacity) * share;
			const needsLayer = share > 0 || nextOpacity < 1 - 1e-4;
			deckLayer.setFading(needsLayer);
			deckLayer.opacity.set(needsLayer ? nextOpacity : 1);
		}
	};

	const redraw = () => {
		frame.preRender(draw);
	};
	const rebase = () => {
		rebased = true;
		redraw();
	};

	const stops = [
		pull.on("change", redraw),
		anchor.x.on("change", redraw),
		anchor.y.on("change", redraw),
		...(deckLayer ? [faded.on("change", rebase)] : []),
		...followers.flatMap(({ base }) => [
			base.x.on("change", rebase),
			base.y.on("change", rebase),
			base.s.on("change", rebase),
		]),
	];

	const stop = () => {
		cancelFrame(draw);
		for (const unsub of stops) unsub();
		anchor.x.stop();
		anchor.y.stop();
		faded.stop();
		for (const { base } of followers) {
			base.x.stop();
			base.y.stop();
			base.s.stop();
		}
	};

	const scatter = () => {
		stop();
		settle(lead.x, 0, lead.x.getVelocity());
		settle(lead.y, 0, lead.y.getVelocity());
		lead.rotate.jump(0);
		for (const { h, restScale } of followers) {
			settle(h.x, 0, h.x.getVelocity());
			settle(h.y, 0, h.y.getVelocity());
			if (h.scale) settle(h.scale, restScale, h.scale.getVelocity());
			h.rotate.jump(0);
		}
		if (deckLayer) {
			if (deckLayer.opacity.get() < 1 - 1e-4) {
				deckLayer.setFading(true);
				if (onScatterOpacityRest) {
					onScatterOpacityRest(deckLayer);
				} else {
					settle(
						deckLayer.opacity,
						1,
						deckLayer.opacity.getVelocity(),
					);
				}
			} else {
				deckLayer.opacity.jump(1);
				deckLayer.setFading(false);
			}
		}
	};

	return {
		leadId,
		deckId,
		axis,
		lead,
		followers: followers.map(({ h, restScale, target }) => ({
			h,
			restScale,
			target,
		})),
		deckLayer,
		share: currentShare,
		stop,
		scatter,
	};
}
