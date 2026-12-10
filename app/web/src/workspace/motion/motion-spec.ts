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
};

export type Spec = Tween | Spring;

/**
 * A tween. The default is `EASE_OUT`, because every tween in this file
 * enters or leaves and none of them moves across the screen.
 */
export function tween(ms: number, ease: Ease = EASE_OUT, delayMs = 0): Tween {
	return { kind: "tween", ms, ease, delayMs };
}

export function spring(stiffness: number, damping: number): Spring {
	return { kind: "spring", stiffness, damping };
}

/** The spec as Motion takes it, in seconds. */
export function motionOf(spec: Spec) {
	return spec.kind === "spring"
		? ({
				type: "spring",
				stiffness: spec.stiffness,
				damping: spec.damping,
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

/** Cap forwarded release velocity (px/s) on snap-back to guard against touch spikes. */
const MAX_RETURN_VELOCITY_PX_S = 2400;

/**
 * Sign-aware, bounded velocity handoff for returning a value from `current` to
 * `0` on a critically damped spring (`omega = sqrt(stiffness)`):
 * - Moving away from `0`: preserves hand momentum up to `MAX_RETURN_VELOCITY_PX_S`.
 * - Moving toward `0`: preserves momentum up to `omega * |current|` so the
 *   critically damped spring rides the release seamlessly with zero overshoot.
 */
export function boundedReturnVelocity(
	current: number,
	rawVelocityPxS: number,
	stiffness: number,
): number {
	if (!Number.isFinite(rawVelocityPxS) || !Number.isFinite(current)) return 0;
	const clamped = Math.max(
		-MAX_RETURN_VELOCITY_PX_S,
		Math.min(MAX_RETURN_VELOCITY_PX_S, rawVelocityPxS),
	);
	if (Math.abs(current) < 0.5) return 0;
	const omega = Math.sqrt(Math.max(1, stiffness));
	if (current > 0 && clamped < 0) {
		return Math.max(clamped, -omega * current);
	}
	if (current < 0 && clamped > 0) {
		return Math.min(clamped, -omega * current);
	}
	return clamped;
}

/* -------------------------------------------------------------- springs */

/**
 * MORPH — the critically damped (`ζ = 1.000`, `bounce: 0`) spring a Deck Card's
 * slot translation and return-to-slot motion ride (~200–220 ms visual arrival:
 * 98.3% at 200 ms, 99.0% at 220 ms, zero overshoot, velocity-carrying).
 */
export const MORPH = spring(900, 60);

/**
 * Critically damped (`stiffness: 625, damping: 50`, so ω = 25 and ζ = 1.0,
 * zero bounce) drag snap-back spring. Preserves release velocity via
 * `boundedReturnVelocity` so releases never hit a brick wall and never
 * overshoot the Card's resting slot.
 */
export const DRAG_SPRING = spring(625, 50);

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
 * Safety ceiling on settling animations before tearing drag state down.
 * Always interruptible immediately on a fresh pointer-down.
 */
export const SETTLE_TIMEOUT_MS = 450;

/* --------------------------------------------------------- note tweens */

/**
 * Tier-0 contextual Deck lookups & quiet dismissal:
 * - Warm word-to-word switch while a Deck is already open: `0ms` instant.
 * - Cold pointer deal: crisp `110ms EASE_OUT` (`scale 0.975 → 1`, `±4px`
 *   along the anchor vector, single composited Deck fade; `0ms` on keyboard).
 * - Rare edge scroll nudge: Deck glides `18px` in lockstep with `SCROLL_CLEAR`
 *   over `200ms` so word and Deck never collide.
 * - Quiet click-away dismiss: asymmetric `90ms EASE_OUT` retract (`scale 0.975`,
 *   `±4px`, `0°` tilt, single composited Deck fade) with `pointer-events: none`
 *   on Frame 0; `Escape` stays `0ms` instant.
 */
export const DECK_ENTER = tween(110);
export const DECK_ENTER_SCALE = 0.975;
export const DECK_ENTER_OFFSET_PX = 4;

export const DECK_ENTER_SCROLL = tween(200);
export const DECK_ENTER_SCROLL_OFFSET_PX = 18;

export const DECK_DISMISS = tween(90);
export const DECK_DISMISS_SCALE = 0.975;
export const DECK_DISMISS_OFFSET_PX = 4;

export const DECK_REDUCED = tween(100);

/** Late-arriving `ReconcileDeck` tail card gliding out from behind the front Card (matched to `MORPH` spring). */
export const DECK_TAIL_REVEAL = spring(900, 60);

/**
 * Rising Sheet Cover & intact Deck handoff:
 * - Cover rises gently (`240ms EASE_OUT`, `+24px → 0`, `scale 0.985 → 1`, `opacity 0 → 1`)
 *   while the underlying Deck recedes quietly on its single composited layer (`120ms`).
 * - Pointer collapse glides down asymmetrically faster (`180ms EASE_OUT`, `0 → +20px`,
 *   `scale 1 → 0.985`, `opacity 1 → 0`) while the intact Deck glides back (`160ms`).
 * - `Escape` and Cover heading lifts remove the Cover instantaneously (`0ms`);
 *   `prefers-reduced-motion` falls back to a calm `100ms` opacity crossfade.
 */
export const COVER_ENTER = tween(240);
export const COVER_EXIT = tween(180);
export const COVER_ENTER_OFFSET_PX = 24;
export const COVER_EXIT_OFFSET_PX = 20;
export const COVER_SCALE = 0.985;
export const COVER_REDUCED = tween(100);
export const DECK_COVER_HIDE = tween(120);
export const DECK_COVER_SHOW = tween(160);

/** The Note's border colour following its arm state: a colour, so `ease`. */
export const NOTE_BORDER = tween(160, EASE_COLOUR);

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

/** Fade for a single loose Card or unbacked Cover dropped over void. */
export const FLY_FADE = tween(220);

/**
 * Apple-style exponential deceleration rate per millisecond (`0.992`, ~124 ms
 * projection horizon) used to project where a drag or flick will come to rest.
 */
export const THROW_DECELERATION_RATE = 0.992;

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
 */
export const GROUND_PRESS_MS = 1000;
/** A hold let go early: the fill drains on this, far faster than it filled. */
export const HOLD_RELEASE = tween(160);

/* ------------------------------------------------- gesture → transform */

/** Crisp upright stationery: zero tilt (`0°`) across every drag, swipe, and flyout. */
export const TILT_MAX = 0;
const TILT_PER_PX = 1 / 16;

export function leanFor(
	dx: number,
	max = TILT_MAX,
	perPx = TILT_PER_PX,
): number {
	const most = Math.abs(max);
	if (most === 0) return 0;
	return Math.max(-most, Math.min(most, dx * perPx)) || 0;
}

/* ----------------------------------------------------------- deck swipe */

/**
 * Deck fold-to-close swipe physics (resurrected from D · Swipe actions):
 * - One commit threshold (`96 px`) drives the entire fold: Cards gather onto
 *   the swiped Card linearly (`share: 0 → 1`) while the single composited Deck
 *   layer fades (`1 → 0.5`), reaching a whole folded stack right at commit.
 * - On commit, the folded Deck carries on at the hand's speed and slows to a
 *   stop within `40 px` on a critically damped exponential decay (zero
 *   overshoot) while the single layer fades evenly (`linear`) over `220 ms`.
 * - After axis lock, `takeUp` catches the Card up to the pointer smoothly over
 *   `24 px` with zero jump; past its footprint or toward inline-end, motion
 *   resists on an iOS rubber band capped at `48 px`.
 */
export const DECK_SWIPE_THRESHOLD_PX = 96;
export const DECK_SWIPE_DISMISS_OPACITY = 0.5;
export const DECK_SWIPE_DRIFT_PX = 40;
export const DECK_SWIPE_EXIT_FADE = tween(220, "linear");
export const DECK_SWIPE_TAKE_UP_PX = 24;
export const DECK_SWIPE_RUBBER_LIMIT_PX = 48;

/**
 * Critically damped exponential-decay drift spring for a committed Deck close:
 * `x(t) = (v₀ / ω) · (1 - e^(-ωt))`, matching hand speed `signedSpeedPxS` with
 * zero overshoot, stopping within `driftPx`, and settling in lockstep with the
 * exit fade (`ω >= 3 / fadeSec`). Returns `null` for a hand at rest.
 */
export function driftSpringFor(
	signedSpeedPxS: number,
	driftPx = DECK_SWIPE_DRIFT_PX,
	fadeMs = DECK_SWIPE_EXIT_FADE.ms,
): {
	readonly spec: {
		readonly type: "spring";
		readonly stiffness: number;
		readonly damping: number;
		readonly velocity: number;
	};
	readonly delta: number;
} | null {
	if (
		!Number.isFinite(signedSpeedPxS) ||
		Math.abs(signedSpeedPxS) < 1 ||
		driftPx <= 0
	) {
		return null;
	}
	const speed = Math.abs(signedSpeedPxS);
	const rate = Math.max(3000 / Math.max(1, fadeMs), speed / driftPx);
	return {
		spec: {
			type: "spring",
			stiffness: rate * rate,
			damping: 2 * rate,
			velocity: signedSpeedPxS,
		},
		delta: signedSpeedPxS / rate,
	};
}

export function rubberBand(
	d: number,
	limit = DECK_SWIPE_RUBBER_LIMIT_PX,
): number {
	if (limit <= 0 || d === 0) return 0;
	return Math.sign(d) * limit * (1 - 1 / ((Math.abs(d) / limit) * 0.55 + 1));
}

/**
 * A hand moving faster than this, in px per ms along its locked axis, is
 * throwing: a flick in the pull's direction commits its action.
 */
export const FLICK_SPEED = 0.6;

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
 * - Desktop rails snap their layout column at 0 ms (zero prose reflow or
 *   `ResizeObserver` churn) and glide inner content in on `RAIL_CONTENT`
 *   (140 ms `EASE_OUT` GPU transform + opacity).
 * - Narrow drawer enters in 240 ms and exits asymmetrically faster in 180 ms
 *   alongside a 180 ms scrim fade.
 * - Reduced motion uses a 100 ms opacity fade with zero spatial movement.
 */
export const RAIL_CONTENT = tween(140);
export const DRAWER_ENTER = tween(240);
export const DRAWER_EXIT = tween(180);
export const DRAWER_SCRIM = tween(180);
export const RAIL_REDUCED = tween(100);

/* -------------------------------------------------------- youtube dock */

/**
 * Stacked YouTube companion sheet & floating footer pills:
 * - Critically damped velocity spring (`VIDEO_TUCK_SPRING`, ζ ≈ 1.01) for drag
 *   snap-back and tuck/restore with zero bounce.
 * - Asymmetric floating pill arrival/exit (`160 ms` / `110 ms`) and `100 ms`
 *   opacity-only reduced-motion fallback.
 */
export const VIDEO_TUCK_SPRING = spring(540, 47);
export const VIDEO_TUCK_FADE = tween(160);
export const VIDEO_TUCK_REDUCED = tween(100);
export const FLOATING_PILL_ENTER = tween(160);
export const FLOATING_PILL_EXIT = tween(110);
export const FLOATING_PILL_REDUCED = tween(100);
