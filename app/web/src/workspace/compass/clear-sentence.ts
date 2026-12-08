import { DEAL_GAP_PX } from "compass";
import { SCROLL_CLEAR } from "@/workspace/motion/motion-spec";

/** Vertical span in viewport px. */
type VerticalSpan = {
	readonly top: number;
	readonly bottom: number;
};

/** Everything `clearScrollDelta` needs to decide how far to scroll, in px. */
export type ClearScrollInput = {
	/** Top of the visible scroller viewport (under any Pane bar or Cover heading). */
	readonly scrollerTop: number;
	/** Top of the Deck column. */
	readonly deckTop: number;
	/** The clicked Segment itself. */
	readonly segment: VerticalSpan;
	/** The clicked unit (all members of a split unit, or the Segment alone). */
	readonly unit: VerticalSpan;
	/** The containing Sentence, or `unit` when there is no Sentence wrapper. */
	readonly sentence: VerticalSpan;
	/** Approximate line height of the text, for trailing context on tall Sentences. */
	readonly lineHeight: number;
	/** Current `scroller.scrollTop`. */
	readonly scrollTop: number;
	/** Maximum reachable `scroller.scrollTop` (`scrollHeight - clientHeight`). */
	readonly maxScrollTop: number;
};

/** Breathing room aimed for above the Deck and under the top bar once scrolling runs. */
const TARGET_CLEARANCE_PX = 16;
/** Ignore sub-threshold adjustments so clicking never micro-jiggles the page. */
const DEADZONE_PX = 2;
/** Natural angular frequency of the critically damped `SCROLL_CLEAR` spring (rad/s). */
const SCROLL_OMEGA = Math.sqrt(SCROLL_CLEAR.stiffness);
/** Settle threshold for the scroll spring: sub-pixel position and near-zero speed. */
const SETTLE_DISTANCE_PX = 0.5;
const SETTLE_VELOCITY_PX_S = 5;
/** Cap per-frame integration step so a backgrounded tab never leaps. */
const MAX_FRAME_DT_S = 0.05;

const SCROLL_CANCEL_KEYS = new Set([
	"Escape",
	"ArrowUp",
	"ArrowDown",
	"PageUp",
	"PageDown",
	"Home",
	"End",
	" ",
]);

type ActiveScroll = {
	frame: number;
	position: number;
	target: number;
	velocity: number;
	lastTime: number;
	stop: () => void;
};

const activeScrolls = new WeakMap<HTMLElement, ActiveScroll>();

function spanHeight(span: VerticalSpan): number {
	return Math.max(0, span.bottom - span.top);
}

function clamp(value: number, low: number, high: number): number {
	return Math.min(Math.max(value, low), Math.max(low, high));
}

/**
 * How far, in px, the scroller should move so a clicked Segment stays visible
 * clear of the Deck without ever pushing the clicked word off the top.
 *
 * Follows progressive-context reveal with comfort-zone hysteresis:
 * - If the unobstructed band above the Deck cannot fit even the clicked
 *   Segment, returns `0` rather than jumping pointlessly.
 * - If the whole Sentence fits inside the safe band, keeps the whole Sentence
 *   clear of the Deck (and does not move when it is already comfortable).
 * - If the Sentence is taller than the safe band (e.g. a long literary
 *   Sentence or a narrow screen), keeps the clicked unit — or the clicked
 *   Segment alone when even a split unit spans past the band — in view. When
 *   that anchor is already inside the comfort band, returns `0`; when it is
 *   covered by the Deck, glides it clear with up to one line of trailing
 *   Sentence context, strictly clamped so the anchor's top never crosses above
 *   the safe top margin.
 */
export function clearScrollDelta({
	scrollerTop,
	deckTop,
	segment,
	unit,
	sentence,
	lineHeight,
	scrollTop,
	maxScrollTop,
}: ClearScrollInput): number {
	const bandHeight = deckTop - scrollerTop;
	const segmentHeight = spanHeight(segment);
	if (bandHeight <= 0 || segmentHeight <= 0 || bandHeight < segmentHeight) {
		return 0;
	}

	const slack = bandHeight - segmentHeight;
	const comfortMargin = Math.min(DEAL_GAP_PX, slack / 2);
	const targetMargin = Math.min(TARGET_CLEARANCE_PX, slack / 2);

	const comfortTop = scrollerTop + comfortMargin;
	const comfortBottom = deckTop - comfortMargin;
	const safeTop = scrollerTop + targetMargin;
	const safeBottom = deckTop - targetMargin;
	const safeHeight = safeBottom - safeTop;

	const anchor = spanHeight(unit) <= safeHeight ? unit : segment;
	const sentenceHeight = spanHeight(sentence);
	const sentenceFits =
		sentenceHeight <= safeHeight &&
		sentence.top <= anchor.top &&
		sentence.bottom >= anchor.bottom;

	let rawDelta = 0;
	if (sentenceFits) {
		if (anchor.top >= comfortTop && sentence.bottom <= comfortBottom) {
			return 0;
		}
		if (sentence.bottom > comfortBottom) {
			rawDelta = sentence.bottom - safeBottom;
		} else if (anchor.top < comfortTop) {
			rawDelta = sentence.top - safeTop;
		}
	} else {
		if (anchor.top >= comfortTop && anchor.bottom <= comfortBottom) {
			return 0;
		}
		if (anchor.bottom > comfortBottom) {
			const trailing = Math.min(
				Math.max(0, sentence.bottom - anchor.bottom),
				Math.max(0, lineHeight),
			);
			const desiredBottom = anchor.bottom + trailing;
			const maxDelta = Math.max(0, anchor.top - safeTop);
			rawDelta = Math.min(desiredBottom - safeBottom, maxDelta);
		} else if (anchor.top < comfortTop) {
			rawDelta = anchor.top - safeTop;
		}
	}

	const clampedTarget = clamp(
		scrollTop + rawDelta,
		0,
		Math.max(0, maxScrollTop),
	);
	const delta = clampedTarget - scrollTop;
	return Math.abs(delta) <= DEADZONE_PX ? 0 : delta;
}

function spanOf(element: Element): VerticalSpan {
	const rect = element.getBoundingClientRect();
	return { top: rect.top, bottom: rect.bottom };
}

function measureUnitSpan(
	segment: HTMLElement,
	sentence: HTMLElement | null,
): VerticalSpan {
	const base = spanOf(segment);
	const rawGroup = segment.dataset.segmentGroup;
	if (!rawGroup || !sentence) return base;
	let top = base.top;
	let bottom = base.bottom;
	for (const token of rawGroup.split(",")) {
		const index = token.trim();
		if (!/^\d+$/.test(index)) continue;
		const member = sentence.querySelector<HTMLElement>(
			`[data-segment="${index}"]`,
		);
		if (!member) continue;
		const rect = member.getBoundingClientRect();
		if (rect.height <= 0 && rect.width <= 0) continue;
		top = Math.min(top, rect.top);
		bottom = Math.max(bottom, rect.bottom);
	}
	return { top, bottom };
}

function estimateLineHeight(
	segment: HTMLElement,
	sentence: HTMLElement | null,
	segmentSpan: VerticalSpan,
): number {
	const host = sentence ?? segment;
	if (typeof getComputedStyle === "function") {
		const parsed = Number.parseFloat(getComputedStyle(host).lineHeight);
		if (Number.isFinite(parsed) && parsed > 0) return parsed;
	}
	const height = spanHeight(segmentSpan);
	return height > 0 ? height : 24;
}

/**
 * Caps inherited retarget velocity so the critically damped spring stays
 * strictly monotonic and can never overshoot past `target`.
 */
function nonOvershootingVelocity(
	previousVelocity: number,
	initialOffset: number,
): number {
	if (initialOffset < 0) {
		return previousVelocity > 0
			? Math.min(previousVelocity, -SCROLL_OMEGA * initialOffset)
			: 0;
	}
	if (initialOffset > 0) {
		return previousVelocity < 0
			? Math.max(previousVelocity, -SCROLL_OMEGA * initialOffset)
			: 0;
	}
	return 0;
}

function animateScrollTo(
	scroller: HTMLElement,
	targetTop: number,
	previousVelocity: number,
): void {
	const startTop = scroller.scrollTop;
	const initialOffset = startTop - targetTop;
	const velocity = nonOvershootingVelocity(previousVelocity, initialOffset);

	const onCancel = () => state.stop();
	const onKeyDown = (event: KeyboardEvent) => {
		if (SCROLL_CANCEL_KEYS.has(event.key)) state.stop();
	};
	const listenerOptions: AddEventListenerOptions = {
		capture: true,
		passive: true,
	};

	const state: ActiveScroll = {
		frame: 0,
		position: startTop,
		target: targetTop,
		velocity,
		lastTime: typeof performance !== "undefined" ? performance.now() : 0,
		stop: () => {
			if (state.frame !== 0) {
				window.cancelAnimationFrame(state.frame);
				state.frame = 0;
			}
			window.removeEventListener("wheel", onCancel, listenerOptions);
			window.removeEventListener("touchstart", onCancel, listenerOptions);
			window.removeEventListener(
				"pointerdown",
				onCancel,
				listenerOptions,
			);
			window.removeEventListener("keydown", onKeyDown, listenerOptions);
			if (activeScrolls.get(scroller) === state) {
				activeScrolls.delete(scroller);
			}
		},
	};

	activeScrolls.set(scroller, state);
	window.addEventListener("wheel", onCancel, listenerOptions);
	window.addEventListener("touchstart", onCancel, listenerOptions);
	window.addEventListener("pointerdown", onCancel, listenerOptions);
	window.addEventListener("keydown", onKeyDown, listenerOptions);

	const step = (now: number) => {
		state.frame = 0;
		if (!scroller.isConnected) {
			state.stop();
			return;
		}
		if (now < state.lastTime) {
			state.lastTime = now;
		}
		const dt = Math.min((now - state.lastTime) / 1000, MAX_FRAME_DT_S);
		state.lastTime = now;

		const offset = state.position - state.target;
		const decay = Math.exp(-SCROLL_OMEGA * dt);
		const b = state.velocity + SCROLL_OMEGA * offset;
		const nextOffset = (offset + b * dt) * decay;
		const nextVelocity = (state.velocity - b * SCROLL_OMEGA * dt) * decay;

		if (
			Math.abs(nextOffset) <= SETTLE_DISTANCE_PX &&
			Math.abs(nextVelocity) <= SETTLE_VELOCITY_PX_S
		) {
			scroller.scrollTop = state.target;
			state.stop();
			return;
		}

		state.position = state.target + nextOffset;
		state.velocity = nextVelocity;
		scroller.scrollTop = state.position;
		state.frame = window.requestAnimationFrame(step);
	};

	state.frame = window.requestAnimationFrame(step);
}

/**
 * Smoothly glides `scroller` by `delta` px on the critically damped
 * `SCROLL_CLEAR` spring (inheriting any in-flight velocity cleanly and
 * cancelling immediately on user scroll, touch, pointer-down, or nav key).
 */
export function scrollByDelta(
	scroller: HTMLElement,
	delta: number,
	smooth: boolean,
): void {
	if (Math.abs(delta) <= DEADZONE_PX) return;
	const previous = activeScrolls.get(scroller);
	const previousVelocity = previous?.velocity ?? 0;
	previous?.stop();

	const maxScrollTop = Math.max(
		0,
		scroller.scrollHeight - scroller.clientHeight,
	);
	const targetTop = clamp(scroller.scrollTop + delta, 0, maxScrollTop);
	if (Math.abs(targetTop - scroller.scrollTop) <= DEADZONE_PX) return;

	if (
		!smooth ||
		typeof window === "undefined" ||
		typeof window.requestAnimationFrame !== "function"
	) {
		scroller.scrollTop = targetTop;
		return;
	}

	animateScrollTo(scroller, targetTop, previousVelocity);
}

/**
 * The Deck sits at one place in its Pane; the Scroll moves instead. The
 * Sheet's body scrolls just far enough to keep the clicked Segment — and its
 * Sentence when the whole Sentence fits above the Deck — cleanly visible
 * above `deckTop` (in viewport px), without ever pushing the clicked word off
 * the top, and not at all when it is already clear.
 */
export function clearSentence(
	segment: HTMLElement,
	deckTop: number,
	smooth: boolean,
): void {
	if (!segment.isConnected) return;
	const scroller = segment.closest<HTMLElement>("[data-scroller]");
	if (!scroller) return;

	const previous = activeScrolls.get(scroller);
	const previousVelocity = previous?.velocity ?? 0;
	previous?.stop();

	const sentence = segment.closest<HTMLElement>("[data-sentence]");
	const segmentSpan = spanOf(segment);
	const unitSpan = measureUnitSpan(segment, sentence);
	const sentenceSpan = sentence ? spanOf(sentence) : unitSpan;
	const lineHeight = estimateLineHeight(segment, sentence, segmentSpan);
	const scrollerRect = scroller.getBoundingClientRect();
	const stickyHeader = scroller.querySelector<HTMLElement>(
		"[data-sticky-header]",
	);
	const stickyRect = stickyHeader?.getBoundingClientRect();
	const segmentRect = segment.getBoundingClientRect();
	const overlapsHorizontally =
		stickyRect !== undefined &&
		stickyRect.height > 0 &&
		stickyRect.left < segmentRect.right &&
		stickyRect.right > segmentRect.left;
	const effectiveTop = overlapsHorizontally
		? Math.max(scrollerRect.top, stickyRect.bottom)
		: scrollerRect.top;

	const delta = clearScrollDelta({
		scrollerTop: effectiveTop,
		deckTop,
		segment: segmentSpan,
		unit: unitSpan,
		sentence: sentenceSpan,
		lineHeight,
		scrollTop: scroller.scrollTop,
		maxScrollTop: Math.max(
			0,
			scroller.scrollHeight - scroller.clientHeight,
		),
	});
	if (delta === 0) return;

	const targetTop = scroller.scrollTop + delta;
	if (
		!smooth ||
		typeof window === "undefined" ||
		typeof window.requestAnimationFrame !== "function"
	) {
		scroller.scrollTop = targetTop;
		return;
	}

	animateScrollTo(scroller, targetTop, previousVelocity);
}
