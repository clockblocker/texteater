import { OPEN_SCALE } from "@/presentation/deck-geometry";
import * as spec from "./motion-spec";

/**
 * The deck runtime's motion: the spec's values as the renderer and the
 * gesture handler read them, with Motion transitions resolved.
 */
const DECK_MOTION = {
	...spec,
	transition: spec.motionOf,
	SPRING: spec.motionOf(spec.DRAG_SPRING),
	MORPH: spec.motionOf(spec.MORPH),
	HEADING_EDGE: spec.tween(spec.HEADING_EDGE.ms),
	OPEN_SCALE,
	ZONE_FEEDBACK_MS: 150,
	GROUND_FILL: spec.tween(spec.GROUND_PRESS_MS, "linear"),
	ARM_SLOP: 8,
	CLICK_SLOP: 4,
	/** How far a Card on a Deck is pulled to fold-close or expand, in px. */
	COMMIT: spec.DECK_SWIPE_THRESHOLD_PX,
	VELOCITY_STALE_MS: 100,
	leanFor: (dx: number) => spec.leanFor(dx, spec.TILT_MAX),
	contextDelayFor: (nth: number) =>
		Math.min(
			spec.CONTEXT_STAGGER_MAX,
			Math.max(0, nth) * spec.CONTEXT_STAGGER,
		),
};

export function useDeckMotion() {
	return DECK_MOTION;
}
