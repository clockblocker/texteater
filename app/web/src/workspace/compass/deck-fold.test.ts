import { afterEach, describe, expect, spyOn, test } from "bun:test";
import type { Box } from "compass";
import {
	animate,
	frameData,
	frameSteps,
	type MotionValue,
	motionValue,
} from "motion/react";
import {
	DECK_SWIPE_DISMISS_OPACITY,
	DECK_SWIPE_DRIFT_PX,
	DECK_SWIPE_THRESHOLD_PX,
	driftSpringFor,
} from "../motion/motion-spec";
import {
	bindDeckFold,
	type DeckFoldBinding,
	drawnTopOffset,
	foldShareOf,
	foldTargetFor,
	swipeActionOf,
	swipeReleaseOf,
	takeUp,
	travelOf,
} from "./deck-fold";
import type { DeckLayerHandle, NoteHandle } from "./gesture";

const STEPS = [
	"setup",
	"read",
	"resolveKeyframes",
	"preUpdate",
	"update",
	"preRender",
	"render",
	"postRender",
] as const;
const FRAME_MS = 1000 / 60;
const SLIVER_MS = 0.5;
const SETTLE = { type: "spring", stiffness: 625, damping: 50 } as const;

let clock = 0;
let frameAt = 1000;
const cleanups: (() => void)[] = [];

afterEach(() => {
	for (const cleanup of cleanups.splice(0)) cleanup();
});

const settled = () => Promise.resolve();

async function pointerEvent(act: () => void) {
	await settled();
	clock = frameAt + FRAME_MS - SLIVER_MS;
	act();
}

async function nextFrame() {
	await settled();
	frameAt += FRAME_MS;
	clock = frameAt;
	frameData.timestamp = frameAt;
	frameData.delta = FRAME_MS;
	frameData.isProcessing = true;
	for (const step of STEPS) frameSteps[step].process(frameData);
	frameData.isProcessing = false;
	await settled();
}

function makeCard({
	box,
	restScale,
	originY,
	x = 0,
	y = 0,
	scale = restScale,
}: {
	readonly box: Box;
	readonly restScale: number;
	readonly originY: number;
	readonly x?: number;
	readonly y?: number;
	readonly scale?: number;
}): NoteHandle {
	return {
		box: () => box,
		morphFrom: () => {},
		x: motionValue(x),
		y: motionValue(y),
		rotate: motionValue(0),
		scale: motionValue(scale),
		opacity: motionValue(1),
		restScale: () => restScale,
		originY: () => originY,
	};
}

function makeDeckLayer(initialOpacity = 1): DeckLayerHandle & {
	readonly isFading: () => boolean;
} {
	let fading = false;
	return {
		opacity: motionValue(initialOpacity),
		setFading: (active) => {
			fading = active;
		},
		cancelEnter: () => {},
		isFading: () => fading,
	};
}

describe("deck-fold pure gesture rules", () => {
	test("folds linearly to 1 at threshold only for inline-start and pull-down Close deck", () => {
		const T = DECK_SWIPE_THRESHOLD_PX;
		expect(foldShareOf("inline", 0, T, true)).toBe(0);
		expect(foldShareOf("inline", -T / 2, T, true)).toBe(0.5);
		expect(foldShareOf("inline", -T, T, true)).toBe(1);
		expect(foldShareOf("inline", -T * 3, T, true)).toBe(1);
		expect(foldShareOf("inline", T, T, true)).toBe(0);

		expect(foldShareOf("block", T / 2, T, true)).toBe(0.5);
		expect(foldShareOf("block", T, T, true)).toBe(1);
		expect(foldShareOf("block", -T, T, true)).toBe(0);

		/* sweeps disabled: nothing folds */
		expect(foldShareOf("inline", -T, T, false)).toBe(0);
		expect(foldShareOf("block", T, T, false)).toBe(0);
	});

	test("maps swipe actions cleanly across inline and block axes", () => {
		const T = DECK_SWIPE_THRESHOLD_PX;
		expect(swipeActionOf("inline", -(T - 1), T, true)).toEqual({
			commits: false,
			action: "dismiss",
		});
		expect(swipeActionOf("inline", -T, T, true)).toEqual({
			commits: true,
			action: "dismiss",
		});
		expect(swipeActionOf("inline", T, T, true)).toEqual({
			commits: false,
			action: "return",
		});
		expect(swipeActionOf("block", T, T, true)).toEqual({
			commits: true,
			action: "dismiss",
		});
		expect(swipeActionOf("block", -T, T, true)).toEqual({
			commits: true,
			action: "expand",
		});
		expect(swipeActionOf("block", -T, T, false)).toEqual({
			commits: true,
			action: "expand",
		});
	});

	test("commits short-of-threshold flicks only in the pull direction, never when turned back", () => {
		const T = DECK_SWIPE_THRESHOLD_PX;
		const flick = { speed: 0.6, decelerationRate: 0.992 };

		expect(swipeReleaseOf("inline", -40, -0.7, T, true, flick)).toEqual({
			commits: true,
			action: "dismiss",
		});
		expect(swipeReleaseOf("block", 40, 0.7, T, true, flick)).toEqual({
			commits: true,
			action: "dismiss",
		});
		expect(swipeReleaseOf("block", -40, -0.7, T, true, flick)).toEqual({
			commits: true,
			action: "expand",
		});
		/* turned back toward rest: never commits */
		expect(swipeReleaseOf("inline", -40, 1.5, T, true, flick)).toEqual({
			commits: false,
			action: "dismiss",
		});
		expect(swipeReleaseOf("block", -40, 1.5, T, true, flick)).toEqual({
			commits: false,
			action: "expand",
		});
		/* inline-end never commits even when flicked */
		expect(swipeReleaseOf("inline", 40, 1.5, T, true, flick)).toEqual({
			commits: false,
			action: "return",
		});
	});

	test("takeUp catches up over take-up range with zero jump, and travelOf rubber-bands past footprint", () => {
		expect(takeUp(8, 8, 24)).toBe(0);
		expect(takeUp(9, 8, 24)).toBeCloseTo(9 - 8 * (1 - 1 / 24), 6);
		expect(takeUp(-32, 8, 24)).toBe(-32);
		expect(takeUp(-3, 0, 24)).toBe(-3);

		expect(travelOf(300, 416, 48)).toBe(300);
		expect(travelOf(5000, 416, 48) - 416).toBeLessThan(48);
	});

	test("foldTargetFor aligns drawn top edges across originY 0, 0.5, and 1 and caps scale at lead", () => {
		const above = {
			box: { left: 100, top: 248, width: 416, height: 384 },
			restScale: 0.97,
			originY: 0,
		};
		const open = {
			box: { left: 100, top: 296, width: 416, height: 384 },
			restScale: 1,
			originY: 0.5,
		};
		const below = {
			box: { left: 100, top: 344, width: 416, height: 384 },
			restScale: 0.97,
			originY: 1,
		};

		/* Dragging middle open Card: above comes down (+48), below comes up */
		const aboveOntoOpen = foldTargetFor(open, above);
		expect(aboveOntoOpen.scale).toBe(0.97);
		expect(aboveOntoOpen.dx).toBe(0);
		expect(
			above.box.top +
				aboveOntoOpen.dy +
				drawnTopOffset(
					above.box.height,
					aboveOntoOpen.scale,
					above.originY,
				),
		).toBeCloseTo(
			open.box.top +
				drawnTopOffset(open.box.height, open.restScale, open.originY),
			6,
		);

		const belowOntoOpen = foldTargetFor(open, below);
		expect(belowOntoOpen.scale).toBe(0.97);
		expect(belowOntoOpen.dy).toBeLessThan(0);
		expect(
			below.box.top +
				belowOntoOpen.dy +
				drawnTopOffset(
					below.box.height,
					belowOntoOpen.scale,
					below.originY,
				),
		).toBeCloseTo(
			open.box.top +
				drawnTopOffset(open.box.height, open.restScale, open.originY),
			6,
		);

		/* Dragging rear Tail above: open Card in front comes UP and shrinks to 0.97 */
		const openOntoAbove = foldTargetFor(above, open);
		expect(openOntoAbove.scale).toBe(0.97);
		expect(openOntoAbove.dy).toBeLessThan(0);
		expect(
			open.box.top +
				openOntoAbove.dy +
				drawnTopOffset(
					open.box.height,
					openOntoAbove.scale,
					open.originY,
				),
		).toBeCloseTo(
			above.box.top +
				drawnTopOffset(
					above.box.height,
					above.restScale,
					above.originY,
				),
			6,
		);
	});

	test("driftSpringFor builds critically damped exponential decay bounded to <= 40 px", () => {
		expect(driftSpringFor(0)).toBeNull();
		const fast = driftSpringFor(-2000);
		expect(fast).not.toBeNull();
		if (!fast) return;
		expect(fast.delta).toBeLessThan(0);
		expect(Math.abs(fast.delta)).toBeLessThanOrEqual(
			DECK_SWIPE_DRIFT_PX + 1e-6,
		);
		const omega = Math.sqrt(fast.spec.stiffness);
		expect(fast.spec.damping).toBeCloseTo(2 * omega, 6);
		expect(fast.spec.velocity).toBe(-2000);
	});
});

describe("bindDeckFold frame-loop gather, layer fade, and scatter", () => {
	test("folds Cards above down and Cards below up onto the swiped Card while fading only the single Deck layer (1 -> 0.5 -> 1)", async () => {
		const now = spyOn(performance, "now").mockImplementation(() => clock);
		cleanups.push(() => now.mockRestore());

		const back = makeCard({
			box: { left: 100, top: 200, width: 416, height: 384 },
			restScale: 0.94,
			originY: 0,
		});
		const middle = makeCard({
			box: { left: 100, top: 248, width: 416, height: 384 },
			restScale: 0.97,
			originY: 0,
		});
		const front = makeCard({
			box: { left: 100, top: 296, width: 416, height: 384 },
			restScale: 1,
			originY: 0,
		});
		const layer = makeDeckLayer(1);
		const pull = motionValue(0);

		let binding: DeckFoldBinding | null = null;
		await pointerEvent(() => {
			binding = bindDeckFold({
				leadId: "middle",
				deckId: "deck-1",
				lead: middle,
				followers: [back, front],
				deckLayer: layer,
				axis: "inline",
				direction: "ltr",
				pull,
				threshold: 96,
				dismisses: true,
				dismissOpacity: DECK_SWIPE_DISMISS_OPACITY,
				settle: (value, to, velocity) => {
					animate(value, to, { ...SETTLE, velocity });
				},
			});
		});
		cleanups.push(() => {
			binding?.stop();
			pull.stop();
			for (const h of [back, middle, front]) {
				h.x.stop();
				h.y.stop();
				h.scale?.stop();
			}
			layer.opacity.stop();
		});

		await nextFrame();
		await pointerEvent(() => pull.set(-48));
		await nextFrame();

		/* Halfway to threshold: back moves down (+24), front moves up (-24), layer opacity 0.75, Cards stay opaque */
		expect(middle.x.get()).toBeCloseTo(-48, 6);
		expect(back.y.get()).toBeCloseTo(24, 6);
		expect(front.y.get()).toBeCloseTo(-24, 6);
		expect(layer.opacity.get()).toBeCloseTo(0.75, 6);
		expect(layer.isFading()).toBe(true);
		expect(back.opacity.get()).toBe(1);
		expect(middle.opacity.get()).toBe(1);
		expect(front.opacity.get()).toBe(1);

		/* At threshold (-96): whole folded stack aligned on middle, front shrunk to 0.97, layer opacity 0.5 */
		await pointerEvent(() => pull.set(-96));
		await nextFrame();
		expect(back.x.get()).toBeCloseTo(-96, 6);
		expect(back.y.get()).toBeCloseTo(48, 6);
		expect(back.scale?.get()).toBeCloseTo(0.94, 6);
		expect(front.x.get()).toBeCloseTo(-96, 6);
		expect(front.y.get()).toBeCloseTo(-48, 6);
		expect(front.scale?.get()).toBeCloseTo(0.97, 6);
		expect(layer.opacity.get()).toBeCloseTo(0.5, 6);

		/* Reversing back past 0 toward inline-end unfolds every Card and restores layer opacity to 1 */
		await pointerEvent(() => pull.set(20));
		await nextFrame();
		expect(back.x.get()).toBeCloseTo(0, 6);
		expect(back.y.get()).toBeCloseTo(0, 6);
		expect(front.x.get()).toBeCloseTo(0, 6);
		expect(front.y.get()).toBeCloseTo(0, 6);
		expect(front.scale?.get()).toBeCloseTo(1, 6);
		expect(layer.opacity.get()).toBe(1);
		expect(layer.isFading()).toBe(false);
	});

	test("mirrors inline-start fold direction in RTL and supports block pull-down fold vs pull-up expand", async () => {
		const now = spyOn(performance, "now").mockImplementation(() => clock);
		cleanups.push(() => now.mockRestore());

		const above = makeCard({
			box: { left: 100, top: 200, width: 416, height: 384 },
			restScale: 0.97,
			originY: 0,
		});
		const front = makeCard({
			box: { left: 100, top: 248, width: 416, height: 384 },
			restScale: 1,
			originY: 0,
		});
		const layer = makeDeckLayer(1);
		const pull = motionValue(0);

		/* RTL inline-start (-96 logical) moves rightward (+96 physical x) and folds Deck */
		const rtlBinding = bindDeckFold({
			leadId: "front",
			deckId: "deck-rtl",
			lead: front,
			followers: [above],
			deckLayer: layer,
			axis: "inline",
			direction: "rtl",
			pull,
			threshold: 96,
			dismisses: true,
			dismissOpacity: 0.5,
			settle: (value, to, velocity) => {
				animate(value, to, { ...SETTLE, velocity });
			},
		});
		cleanups.push(() => rtlBinding.stop());

		await pointerEvent(() => pull.set(-96));
		await nextFrame();
		expect(front.x.get()).toBeCloseTo(96, 6);
		expect(above.x.get()).toBeCloseTo(96, 6);
		expect(above.y.get()).toBeCloseTo(48, 6);
		expect(layer.opacity.get()).toBeCloseTo(0.5, 6);
		rtlBinding.stop();

		/* Block axis: pull-up (-96) leaves follower at rest & opacity at 1; pull-down (+96) folds Deck */
		front.x.jump(0);
		front.y.jump(0);
		above.x.jump(0);
		above.y.jump(0);
		layer.opacity.jump(1);
		pull.jump(0);

		const blockBinding = bindDeckFold({
			leadId: "front",
			deckId: "deck-block",
			lead: front,
			followers: [above],
			deckLayer: layer,
			axis: "block",
			direction: "ltr",
			pull,
			threshold: 96,
			dismisses: true,
			dismissOpacity: 0.5,
			settle: (value, to, velocity) => {
				animate(value, to, { ...SETTLE, velocity });
			},
		});
		cleanups.push(() => blockBinding.stop());

		await pointerEvent(() => pull.set(-96));
		await nextFrame();
		expect(front.y.get()).toBeCloseTo(-96, 6);
		expect(above.y.get()).toBeCloseTo(0, 6);
		expect(layer.opacity.get()).toBe(1);

		await pointerEvent(() => pull.set(96));
		await nextFrame();
		expect(front.y.get()).toBeCloseTo(96, 6);
		expect(above.y.get()).toBeCloseTo(144, 6);
		expect(layer.opacity.get()).toBeCloseTo(0.5, 6);
	});

	test("a swiped Card caught mid-return settles its anchor back to 0 so pull=0 lands in its slot", async () => {
		const now = spyOn(performance, "now").mockImplementation(() => clock);
		cleanups.push(() => now.mockRestore());

		const front = makeCard({
			box: { left: 100, top: 248, width: 416, height: 384 },
			restScale: 1,
			originY: 0,
			x: -30,
		});
		const layer = makeDeckLayer(0.8);
		const pull = motionValue(0);

		const binding = bindDeckFold({
			leadId: "front",
			deckId: "deck-catch",
			lead: front,
			followers: [],
			deckLayer: layer,
			axis: "inline",
			direction: "ltr",
			pull,
			threshold: 96,
			dismisses: true,
			dismissOpacity: 0.5,
			settle: (
				value: MotionValue<number>,
				to: number,
				velocity: number,
			) => {
				animate(value, to, { ...SETTLE, velocity });
			},
		});
		cleanups.push(() => {
			binding.stop();
			front.x.stop();
			layer.opacity.stop();
		});

		await nextFrame();
		/* Never jumps immediately from -30 to 0 */
		expect(front.x.get()).toBeLessThan(-10);
		for (let i = 0; i < 60; i++) await nextFrame();
		/* With pull=0, anchor and faded base have settled cleanly to 0 and 1 */
		expect(front.x.get()).toBeCloseTo(0, 1);
		expect(layer.opacity.get()).toBeCloseTo(1, 2);
	});
});
