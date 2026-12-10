import { describe, expect, test } from "bun:test";
import { motionValue } from "motion/react";
import {
	freshDeckDrag,
	inlineSign,
	isDoubleTap,
	type NoteHandle,
	project,
	sampleVelocity,
	type ThrowTuning,
} from "./deck-gesture";

const TUNING: ThrowTuning = {
	sampleMs: 8,
	staleMs: 100,
	decelerationRate: 0.992,
	flickSpeed: 0.6,
};

function stubHandle(): NoteHandle {
	return {
		box: () => ({ left: 0, top: 0, width: 416, height: 300 }),
		x: motionValue(0),
		y: motionValue(0),
		scale: motionValue(1),
		opacity: motionValue(1),
	};
}

describe("deck-gesture", () => {
	test("project computes exponential-decay coast distance and guards non-finite or out-of-range inputs", () => {
		expect(project(1, 0.992)).toBeCloseTo(124, 5);
		expect(project(-0.5, 0.992)).toBeCloseTo(-62, 5);
		expect(project(0, 0.992)).toBe(0);
		expect(project(Number.NaN, 0.992)).toBe(0);
		expect(project(1, 1)).toBe(0);
		expect(project(1, 0)).toBe(0);
	});

	test("sampleVelocity waits for sampleMs, smooths active drags, and resets after a stale pause", () => {
		const drag = freshDeckDrag({
			card: { id: "c1", subject: "reading" },
			h: stubHandle(),
			pointerId: 1,
			deckSheet: "sheet-1",
			at: { x: 100, y: 100, t: 0 },
			phase: "pressed",
			swipeSlop: 8,
			swipeStartPull: 0,
		});
		sampleVelocity(drag, 105, 100, 4, TUNING);
		expect(drag.v).toEqual({ vx: 0, vy: 0 });

		sampleVelocity(drag, 120, 100, 10, TUNING);
		expect(drag.v.vx).toBeCloseTo(0.8, 5);

		/* After a pause past staleMs, prior speed is dropped (`keep = 0`). */
		sampleVelocity(drag, 110, 100, 200, TUNING);
		expect(drag.v.vx).toBeLessThan(0);
	});

	test("inlineSign flips between LTR and RTL", () => {
		expect(inlineSign("ltr")).toBe(1);
		expect(inlineSign("rtl")).toBe(-1);
	});

	test("isDoubleTap matches the same Card within 500ms only", () => {
		expect(isDoubleTap(null, "c1", 100)).toBe(false);
		expect(isDoubleTap({ id: "c1", t: 100 }, "c1", 600)).toBe(true);
		expect(isDoubleTap({ id: "c1", t: 100 }, "c1", 601)).toBe(false);
		expect(isDoubleTap({ id: "c1", t: 100 }, "c2", 200)).toBe(false);
	});
});
