/**
 * The workspace's motion: how Notes, Decks and Pane bars move. Nothing in
 * tf-demo animates unless this file declares it, and motion-spec.test.ts
 * holds every file under `src` that imports Motion to that. The deck
 * runtime reads it through runtime-config.tsx. Durations are milliseconds
 * here and seconds at the Motion boundary.
 */

/* ---------------------------------------------------------------- kinds */

/**
 * A tween's curve: one of Motion's named easings, or a cubic bézier given
 * outright. `motionOf` passes either through verbatim — Motion takes a
 * four-number array as `ease`.
 *
 * Prefer a bézier. Motion's named curves are the browser's built-ins, and
 * those are too weak to read as deliberate: `easeOut` is
 * `cubic-bezier(0, 0, 0.58, 1)`, which barely leans. The named ones are
 * kept for `linear`, and for comparing against a built-in on purpose.
 */
export type Bezier = readonly [number, number, number, number];
export type Ease = "linear" | "easeIn" | "easeOut" | "easeInOut" | Bezier;

/**
 * The curves this playground animates on.
 *
 * `EASE_OUT` is the default and the one to reach for: almost everything
 * here enters or leaves, and a curve that starts fast spends its slow half
 * where nobody is looking. Something that moves from one place on screen to
 * another rides a spring. `EASE_COLOUR` is the browser's own `ease`, which
 * is what a colour change wants.
 */
function isBezier(ease: Ease): ease is Bezier {
	return typeof ease !== "string";
}

const EASE_OUT: Bezier = [0.23, 1, 0.32, 1];
const EASE_COLOUR: Bezier = [0.25, 0.1, 0.25, 1];

export type Tween = {
	readonly kind: "tween";
	/** The tween's own length, in ms, not counting `delayMs`. */
	readonly ms: number;
	readonly ease: Ease;
	/** Dead time before the tween starts, in ms. */
	readonly delayMs: number;
};

export type Spring = {
	readonly kind: "spring";
	readonly stiffness: number;
	readonly damping: number;
	/**
	 * Start from rest rather than from whatever velocity the value is
	 * carrying. Motion hands a spring the value's current velocity by
	 * default, which is what makes a flicked thing keep going — and what
	 * makes it cross its target and come back. A return that may not
	 * wobble has to start still, however fast the hand let go.
	 */
	readonly fromRest: boolean;
};

export type Spec = Tween | Spring;

/**
 * A tween. The default is `EASE_OUT`, because every tween in this file
 * enters or leaves and none of them moves across the screen. It used to be
 * Motion's own `easeInOut` default, which put a slow start on nine
 * animations that wanted a fast one — the first half of
 * `cubic-bezier(0.42, 0, 0.58, 1)` is an ease-in.
 */
export function tween(ms: number, ease: Ease = EASE_OUT, delayMs = 0): Tween {
	return { kind: "tween", ms, ease, delayMs };
}

export function spring(
	stiffness: number,
	damping: number,
	fromRest = false,
): Spring {
	return { kind: "spring", stiffness, damping, fromRest };
}

/** The spec as Motion takes it, in seconds. */
export function motionOf(spec: Spec) {
	return spec.kind === "spring"
		? ({
				type: "spring",
				stiffness: spec.stiffness,
				damping: spec.damping,
				...(spec.fromRest ? { velocity: 0 } : {}),
			} as const)
		: ({
				duration: spec.ms / 1000,
				/* Motion mutates nothing, but its type wants a plain
				   four-tuple rather than our readonly one */
				ease: isBezier(spec.ease)
					? ([...spec.ease] as [number, number, number, number])
					: spec.ease,
				...(spec.delayMs > 0 ? { delay: spec.delayMs / 1000 } : {}),
			} as const);
}

/* -------------------------------------------------------------- springs */

/**
 * MORPH — the spring a Note's box rides between forms.
 *
 * The prototype animates a Note's left, top, width and height on it
 * whenever the model hands the Note a new box (deck slot, Sheet box, or
 * the hand), and the Heading's row height and title size with it.
 */
export const MORPH = spring(380, 39);

/**
 * The drag spring: what a Held Card settles on when it snaps back, and
 * what the remove tilt rides.
 *
 * It has no bounce and no momentum. 520/36 put it at ζ ≈ 0.79, on the
 * reading that a release is the one gesture where bounce belongs — but
 * the Card comes home into a Deck it has to line up with, and a Card that
 * crosses its slot and comes back reads as a thing that missed. Damping
 * 50 against stiffness 620 is ζ ≈ 1.004: it arrives and stops, in about
 * 265 ms. `fromRest` drops the flick's velocity on top of that, so a
 * Card thrown at the Deck cannot carry itself past the slot either.
 *
 * This is the one place in the file that gives up a spring's best
 * property on purpose. A Card thrown away, on `FLY_TRAVEL`, keeps it.
 */
export const DRAG_SPRING = spring(620, 50, true);

/**
 * The reading-scroll glide used only when a last-resort minimal nudge is
 * needed to keep a clicked Segment clear of a contextual Deck.
 *
 * Critically damped (`stiffness: 576, damping: 48`, so ω = 24 and ζ = 1.0):
 * starts moving on Frame 0, reaches 95% by ~195 ms in lockstep with
 * `DECK_ENTER_SCROLL`, and never overshoots past the target line.
 */
export const SCROLL_CLEAR = spring(576, 48);

/**
 * How long the prototype waits for a settling animation before it treats
 * the gesture as over and tears the drag state down.
 *
 * This is a ceiling on `DRAG_SPRING`, and the reason it lives here rather
 * than in the Compass runtime: a spring softer than `DRAG_SPRING` can outlast
 * it. The same timeout applies to both playgrounds.
 *
 * `DRAG_SPRING` settles at 368 ms from rest and 379 ms after a hard flick,
 * so this leaves about 70 ms of margin. It was 400, which the softer
 * damping would have left almost nothing of.
 */
export const SETTLE_TIMEOUT_MS = 450;

/* --------------------------------------------------------- note tweens */

/**
 * Contextual Deck emergence & quiet dismissal:
 * - Cold pointer tap: whisper-fast rigid-body arrival from the clicked unit
 *   (`scale 0.965 → 1`, `±8px` along anchor vector in `160ms EASE_OUT`, with
 *   opacity solidifying early at `110ms` under the Exposed-Tail Clip Guard).
 * - Warm switch (word A → word B while a Deck is already open): tighter budget
 *   (`110ms`, `scale 0.98`, `±4px`, `80ms` opacity) so rapid scanning never drags.
 * - Rare edge scroll nudge: Deck glides `18px` in the same direction as the
 *   prose scroll over `200ms` so word and Deck never collide.
 * - Quiet click-away dismiss: asymmetric `120ms` retract toward the anchor
 *   (`scale 0.975`, `±4px`, `0°` tilt), while swipe/flick throws keep `FLY_*`
 *   and `Escape` stays 0ms instant.
 */
export const DECK_ENTER = tween(160);
export const DECK_ENTER_FADE = tween(110);
export const DECK_ENTER_SCALE = 0.965;
export const DECK_ENTER_OFFSET_PX = 8;

export const DECK_SWITCH = tween(110);
export const DECK_SWITCH_FADE = tween(80);
export const DECK_SWITCH_SCALE = 0.98;
export const DECK_SWITCH_OFFSET_PX = 4;

export const DECK_ENTER_SCROLL = tween(200);
export const DECK_ENTER_SCROLL_OFFSET_PX = 18;

export const DECK_DISMISS = tween(120);
export const DECK_DISMISS_SCALE = 0.975;
export const DECK_DISMISS_OFFSET_PX = 4;

export const DECK_REDUCED = tween(100);

/** The Note's border colour following its arm state: a colour, so `ease`. */
export const NOTE_BORDER = tween(160, EASE_COLOUR);
/** The Card's clip gradient; a Sheet lifts it. */
export const CLIP_FADE = tween(200);

/** Card selection changes the Heading's edge immediately; variants may add a slide. */
export const HEADING_EDGE = tween(0);

/**
 * One Source Context unfolding. The
 * runtime animates this height to `auto`, measured from the actual content.
 *
 * Height is a layout property and there is no way around it here: an
 * unfolding list has to push what is under it down, so `clip-path` would
 * composite beautifully and leave the Body where it was. The rule against
 * animating layout gives way to the thing the animation is for.
 */
export const CONTEXT_ITEM = tween(160);

/** How many Source Contexts arrive at once when a Sheet loads a page. */
export const CONTEXT_PAGE = 5;

/**
 * The beat between one arriving Source Context and the next.
 *
 * They used to arrive on identical timing, which is a group landing as one
 * flat event rather than as a group. 50 ms is the middle of the 30–80 ms a
 * stagger wants: under 30 it is indistinguishable from simultaneous, over
 * 80 the last item feels late.
 *
 * The cap is what keeps a long page from becoming a cascade. At 50 ms the
 * fifth item starts at 200 ms and is done at 360 ms, and nothing may start
 * later than that however many arrive — a stagger is decoration, and
 * decoration does not get to run the clock.
 */
export const CONTEXT_STAGGER = 50;
export const CONTEXT_STAGGER_MAX = 200;

/** `spec` with `delayMs` replaced: the same tween, waiting its turn. */
export function after(spec: Tween, delayMs: number): Tween {
	return { ...spec, delayMs };
}

/**
 * A bar's words: the Pane bar coming out from under a Cover, and the
 * Heading's face as it turns between a Card's title and a Cover's ← and
 * label. The old words start to leave first and the new ones overlap
 * them, so the row is never empty; the row that holds them never fades.
 *
 * The arrival used to wait 180 ms, past the 100 ms exit: the Heading
 * stood blank for about 100 ms in the middle of every Card→Cover morph
 * and the title landed at 340 ms. The exit's curve empties the old face
 * within 60 ms, so the new one starts at 30 and is in by 190 ms.
 */
export const BAR_ENTER = tween(160, EASE_OUT, 30);
export const BAR_EXIT = tween(100);
/**
 * A Cover's Heading changing height in place, with no change of form: the
 * tall Heading folding to a bar once its body scrolls, or a switch of the
 * Heading's design. A change of form still rides `MORPH` with the box.
 */
export const HEADING_RESIZE = tween(200);

/* --------------------------------------------------------- drag tweens */

/**
 * A committed Remove: the Card leaves to the left and fades as it turns.
 *
 * The travel used to be an `easeIn`, on the reading that a thing thrown
 * away accelerates. What it actually did was stop the Card dead at the
 * frame the finger let go — the gesture that commits a Remove is a flick,
 * so the Card is already moving fast when this starts, and a slow start
 * throws that away.
 *
 * A strong ease-out was no better from the other side: 720 px in 220 ms
 * starts at about 14 px/ms, and a flick is closer to 1, so the Card leapt
 * ahead of the finger. The travel is a spring for that reason, and not
 * `fromRest`: it takes the speed the Card already has, the hand's for the
 * Card under it and the follow spring's for the rest of the Deck, and
 * accelerates from there. Critically damped, so it never comes back. From
 * rest (a click or Escape) it is 180 px out at 50 ms and 560 at 150.
 *
 * It is the fade that ends the flight; the travel is stopped then, with
 * the Card out of sight, rather than waited out to its last pixel.
 */
export const FLY_TRAVEL = spring(360, 38);
export const FLY_ROTATE = tween(220);
export const FLY_FADE = tween(220);
/** How far left it goes, px, and the angle it turns to on the way out. */
export const FLY_DISTANCE = 720;
export const FLY_ROTATE_TO = -28;

/**
 * A Card in hand that a release would lose (one from nowhere, or a Cover
 * on no live Deck, over nowhere to open) dims to this, on `LEAVING`, so
 * the loss shows before it happens. Half is still plainly the Card.
 */
export const LEAVING_OPACITY = 0.5;
export const LEAVING = tween(160);

/**
 * How far ahead of the hand a release reads, in ms of its current speed.
 * A flick is the start of a move, so a release is read where the move was
 * going: a Card flicked up opens, a Deck flicked left is swept. The
 * preview reads the same projection, so neither can surprise the other.
 */
export const THROW_PROJECTION_MS = 160;

/**
 * The shortest span, in ms, a hand's speed is read over: about a frame
 * at 120 Hz. Two pointer events a hair apart would read a twitch of a
 * few px as a throw, so a sample waits until this much time has passed.
 */
export const VELOCITY_SAMPLE_MS = 8;

/* ---------------------------------------------------------------- hold */

/**
 * The long press on a Rooted Pane's bar that lifts its Ground content
 * (issue 480: about one second). Everything else lifts by a plain drag of
 * its bar; the Ground is the main thing, and moving it should not happen
 * by accident.
 *
 * The hold fills the bar from its inline-start edge, linearly, in exactly
 * this time, so the fill is the countdown. It used to shrink the bar to
 * 98.5 %, which near the origin barely moved at all.
 */
export const GROUND_PRESS_MS = 1000;
/** A hold let go early: the fill drains on this, far faster than it filled. */
export const HOLD_RELEASE = tween(160);

/* ------------------------------------------------- gesture → transform */

/**
 * A Card carried sideways off its Deck leans the way it goes, and a swiped
 * Deck leans with it: one degree per 16 px of travel, either way, and
 * never more than `TILT_MAX` degrees. Leftward travel turns it
 * counter-clockwise, rightward clockwise, in either writing direction.
 */
export const TILT_MAX = 20;
const TILT_PER_PX = 1 / 16;

export function leanFor(
	dx: number,
	max = TILT_MAX,
	perPx = TILT_PER_PX,
): number {
	const most = Math.abs(max);
	return Math.max(-most, Math.min(most, dx * perPx));
}

/* ----------------------------------------------------------- deck swipe */

/**
 * A Deck swiped left moves as one thing. The Card under the finger leads
 * and every other Card follows at a share of its travel, a little less
 * for each Card further from it, so the whole Deck trails after the hand
 * rather than one Card leaving it.
 *
 * It does not fade while it goes. Each Card is its own layer, so a Deck
 * at partial opacity shows every Card behind through the one in front.
 */
export const DECK_FOLLOW = 0.9;
export const DECK_FOLLOW_FALLOFF = 0.12;
/** No Card trails at less than this share, however deep in the Deck. */
const DECK_FOLLOW_MIN = 0.5;

/** The share of the lead Card's travel a Card `distance` ranks away follows at. */
export function deckFollowFor(
	distance: number,
	follow = DECK_FOLLOW,
	falloff = DECK_FOLLOW_FALLOFF,
): number {
	return Math.max(DECK_FOLLOW_MIN, follow - falloff * (distance - 1));
}

/**
 * What the trailing Cards ride to their share. Their lag behind the lead
 * Card is the follow-through: the Deck has weight, the hand is pulling it.
 * No `fromRest`: the target moves every frame and each retarget has to
 * keep the speed it already has.
 */
export const DECK_FOLLOW_SPRING = spring(700, 45);

/**
 * The give in a swipe pulled right, or off its axis: the Deck moves a
 * little and resists more the further it is pulled, and never goes past
 * `SWIPE_RUBBER_PX`. The curve is iOS's scroll overshoot.
 */
const SWIPE_RUBBER_PX = 40;

export function rubberBand(d: number, limit = SWIPE_RUBBER_PX): number {
	return Math.sign(d) * limit * (1 - 1 / ((Math.abs(d) / limit) * 0.55 + 1));
}

/**
 * How far the finger may pull off the swipe, up, down or back right past
 * where it started, before the Card tears loose: the Deck springs back
 * without it and the Card is in hand, a plain drag. A distance, not a
 * wait, so the way out of a swipe is a move the reader makes.
 */
export const SWIPE_BREAK_PX = 48;

/**
 * A hand moving faster than this, in px per ms along its main axis, is
 * throwing. Thrown either way along the line, a Card off a Deck sweeps
 * the Deck, whatever the hand drifts through on the way.
 */
export const FLICK_SPEED = 0.6;

/**
 * The torn-off Card catching up to the finger from where the rubber band
 * held it: quick, and short of any overshoot, since a Card that passes
 * the finger reads as thrown rather than let go.
 */
export const TEAR_CATCH_UP = spring(900, 55);

/* -------------------------------------------------------- sentence lift */

/**
 * Quiet in-place sentence lift & compact action capsule:
 * - Critically damped capsule arrival (`SENTENCE_MENU`, ζ ≈ 1.01, zero wobble
 *   under a sliding thumb) and brisk asymmetric ease-out retract (`110ms`) so
 *   Translate / Context handoffs stay crisp and never block the next tap.
 * - Pure opacity cross-fade under prefers-reduced-motion.
 */
export const SENTENCE_MENU = spring(560, 48);
export const SENTENCE_MENU_EXIT = tween(110);
export const SENTENCE_REDUCED = tween(110);

/* ----------------------------------------------------- workspace rails */

/**
 * Collapsible Workspace Rails (Left Sidebar & Desktop Right Inspector) and the
 * narrow-viewport sidebar drawer:
 * - Docked rail toggle rides a 220 ms `EASE_OUT` glide with zero overshoot so
 *   repeated keyboard toggles stay calm and immediate.
 * - Narrow drawer enters in 240 ms and exits asymmetrically faster in 180 ms
 *   alongside a 180 ms scrim fade.
 * - Reduced motion replaces translation/width motion with a 100 ms opacity fade.
 */
export const RAIL_TOGGLE = tween(220);
export const DRAWER_ENTER = tween(240);
export const DRAWER_EXIT = tween(180);
export const DRAWER_SCRIM = tween(180);
export const RAIL_REDUCED = tween(100);
