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
	OPEN_SCALE,
	ARM_SLOP: 8,
	CLICK_SLOP: 4,
	/** How far a Card on a Deck is pulled to fold-close or expand, in px. */
	COMMIT: spec.DECK_SWIPE_THRESHOLD_PX,
	VELOCITY_STALE_MS: 100,
	contextDelayFor: (nth: number) =>
		Math.min(
			spec.CONTEXT_STAGGER_MAX,
			Math.max(0, nth) * spec.CONTEXT_STAGGER,
		),
};

export function useDeckMotion() {
	return DECK_MOTION;
}
