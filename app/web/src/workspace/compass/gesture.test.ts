import { describe, expect, test } from "bun:test";
import {
	createWorkspace,
	findSheet,
	restingCards,
	type WorkspaceState,
	workspaceReducer,
} from "compass";
import { motionValue } from "motion/react";
import {
	boundedReturnVelocity,
	leanFor,
	TILT_MAX,
} from "../motion/motion-spec";
import { keyboardDestinations } from "./destination";
import {
	type Destination,
	type Drag,
	deckZoneOf,
	flickOf,
	freshDrag,
	inHandOf,
	type NoteHandle,
	pastCommit,
	project,
	projected,
	type ReleaseLimits,
	releaseOf,
	sample,
	type ThrowTuning,
} from "./gesture";

const TUNING: ThrowTuning = {
	sampleMs: 16,
	staleMs: 100,
	decelerationRate: 0.992,
	flickSpeed: 0.5,
};

const handle = (): NoteHandle => ({
	box: () => ({ left: 0, top: 0, width: 0, height: 0 }),
	morphFrom: () => {},
	x: motionValue(0),
	y: motionValue(0),
	rotate: motionValue(0),
	opacity: motionValue(1),
});

function dragOf(
	overrides: Partial<Parameters<typeof freshDrag<string>>[0]> = {},
): Drag<string> {
	return freshDrag<string>({
		card: { id: "presentation-9", subject: "noch" },
		h: handle(),
		pointerId: 1,
		at: { x: 100, y: 100, t: 0 },
		origin: { left: 0, top: 0, width: 0, height: 0 },
		paneId: "pane-1",
		deckSheet: null,
		home: "slot",
		phase: "held",
		lifted: false,
		keyboard: false,
		...overrides,
	});
}

/** A Scroll open in pane-1 with two Cards dealt onto its Deck. */
function dealt(): WorkspaceState<string> {
	const at = [
		{
			type: "StepUp",
			paneId: "pane-1",
			to: { kind: "MenuItem", item: "library" },
		},
		{
			type: "StepUp",
			paneId: "pane-1",
			to: { kind: "Sheet", subject: "text" },
		},
	] as const;
	const state = at.reduce(
		workspaceReducer<string>,
		createWorkspace<string>(),
	);
	const ground = state.layout.kind === "Pane" ? state.layout.line[2] : null;
	return workspaceReducer(state, {
		type: "Deal",
		sheetId: ground?.id ?? "",
		selection: "noch",
		cards: [{ subject: "a" }, { subject: "b" }],
	});
}

/** A hand moving `dx` px along x every 16 ms, `steps` times. */
function moveAlong(d: Drag<string>, dx: number, steps: number) {
	for (let step = 1; step <= steps; step++)
		sample(d, 100 + dx * step, 100, step * 16, TUNING);
}

describe("a throw", () => {
	test("projects momentum with exponential decay and guards boundary rates", () => {
		expect(project(1, 0.992)).toBeCloseTo(124, 6);
		expect(project(-0.5, 0.992)).toBeCloseTo(-62, 6);
		expect(project(0, 0.992)).toBe(0);
		expect(project(1, 0)).toBe(0);
		expect(project(1, 1)).toBe(0);
		expect(project(Number.NaN, 0.992)).toBe(0);
	});

	test("is carried on at the hand's speed while fresh, preserving mid-return baseOffset", () => {
		const d = dragOf({ baseOffset: { x: -40, y: 0 } });
		moveAlong(d, 16, 5);
		const ahead = projected(d, 80, TUNING);
		expect(ahead.dx).toBeGreaterThan(40);
		/* a hand still for longer than staleMs carries nothing on, keeping baseOffset + travel */
		expect(projected(d, 300, TUNING).dx).toBe(40);
	});

	test("toward inline-start is leftward in left-to-right text and rightward in right-to-left", () => {
		const left = dragOf();
		moveAlong(left, -16, 5);
		expect(flickOf(left, 80, TUNING, "ltr")).toBe("start");
		expect(flickOf(left, 80, TUNING, "rtl")).toBe("end");
		const right = dragOf();
		moveAlong(right, 16, 5);
		expect(flickOf(right, 80, TUNING, "ltr")).toBe("end");
		expect(flickOf(right, 80, TUNING, "rtl")).toBe("start");
	});

	test("is no flick when slow, stale or mostly vertical", () => {
		const slow = dragOf();
		moveAlong(slow, 2, 5);
		expect(flickOf(slow, 80, TUNING, "ltr")).toBeNull();
		const fast = dragOf();
		moveAlong(fast, -16, 5);
		expect(flickOf(fast, 400, TUNING, "ltr")).toBeNull();
	});

	test("bounds return velocity sign-aware so snap-back keeps momentum without overshoot", () => {
		/* stiffness 625 => omega = 25; at x = -60, inward cap is +1500 px/s */
		expect(boundedReturnVelocity(-60, -500, 625)).toBe(-500);
		expect(boundedReturnVelocity(-60, 500, 625)).toBe(500);
		expect(boundedReturnVelocity(-60, 3000, 625)).toBe(1500);
		expect(boundedReturnVelocity(60, -3000, 625)).toBe(-1500);
		expect(boundedReturnVelocity(0.1, 800, 625)).toBe(0);
	});
});

describe("a release", () => {
	const limits: ReleaseLimits = {
		tuning: TUNING,
		commit: 60,
		clickSlop: 4,
		direction: "ltr",
	};
	const still = { x: 0, y: 0 };
	const { layout } = createWorkspace<string>();

	test("of a lifted Note that never left its slop is in place, whatever its phase", () => {
		for (const phase of ["pressed", "swiping", "held"] as const)
			expect(
				releaseOf(
					dragOf({ lifted: true, phase }),
					{ x: 3, y: 3 },
					0,
					layout,
					limits,
				),
			).toEqual({ kind: "in-place" });
	});

	test("of a lifted Note past its slop is no longer in place", () => {
		expect(
			releaseOf(
				dragOf({ lifted: true }),
				{ x: 6, y: 0 },
				0,
				layout,
				limits,
			),
		).toEqual({ kind: "commit" });
	});

	describe("of a press that never passed the slop is a tap", () => {
		const state = dealt();
		const ground =
			state.layout.kind === "Pane"
				? (state.layout.line[2]?.id ?? "")
				: "";
		const deck = findSheet(state.layout, ground)?.deck;
		const cards = deck ? restingCards(state.layout, deck) : [];
		const front =
			cards.find((card) => card.id === deck?.frontId) ?? cards[0];
		const behind = cards.find((card) => card.id !== front?.id);

		test("that brings a Card behind the front to the front of its Deck", () => {
			expect(behind).toBeDefined();
			if (!behind) return;
			expect(
				releaseOf(
					dragOf({
						card: behind,
						deckSheet: ground,
						phase: "pressed",
					}),
					still,
					0,
					state.layout,
					limits,
				),
			).toEqual({ kind: "tap", toFront: ground });
		});

		test("that leaves the front Card, and a Card on no Deck, as they are", () => {
			expect(front).toBeDefined();
			if (!front) return;
			expect(
				releaseOf(
					dragOf({
						card: front,
						deckSheet: ground,
						phase: "pressed",
					}),
					still,
					0,
					state.layout,
					limits,
				),
			).toEqual({ kind: "tap", toFront: null });
			expect(
				releaseOf(
					dragOf({ phase: "pressed" }),
					still,
					0,
					state.layout,
					limits,
				),
			).toEqual({ kind: "tap", toFront: null });
		});
	});

	test("of a slow swipe past commit toward inline-start sweeps, and mirrors in RTL", () => {
		const d = dragOf({ phase: "swiping" });
		for (let step = 1; step <= 10; step++)
			sample(d, 100 - 8 * step, 100, step * 100, TUNING);
		/* 80 px toward left, stale velocity => slow carry */
		expect(pastCommit(d, 2000, TUNING, 60, "ltr")).toBe(true);
		expect(releaseOf(d, still, 2000, layout, limits)).toEqual({
			kind: "sweep",
			toward: "start",
		});
		/* in right-to-left text, slow leftward drag is inline-end and snaps back */
		expect(
			releaseOf(d, still, 2000, layout, { ...limits, direction: "rtl" }),
		).toEqual({ kind: "snap" });
	});

	test("of a fast horizontal flick either way sweeps in the flick direction", () => {
		const left = dragOf({ phase: "swiping" });
		moveAlong(left, -16, 3);
		expect(releaseOf(left, still, 48, layout, limits)).toEqual({
			kind: "sweep",
			toward: "start",
		});
		expect(
			releaseOf(left, still, 48, layout, { ...limits, direction: "rtl" }),
		).toEqual({ kind: "sweep", toward: "end" });
		const right = dragOf({ phase: "swiping" });
		moveAlong(right, 16, 3);
		expect(releaseOf(right, still, 48, layout, limits)).toEqual({
			kind: "sweep",
			toward: "end",
		});
	});

	test("of a swipe short of the line, or gone still, snaps back", () => {
		const short = dragOf({ phase: "swiping" });
		moveAlong(short, -2, 5);
		expect(releaseOf(short, still, 80, layout, limits)).toEqual({
			kind: "snap",
		});
		const slow = dragOf({ phase: "swiping" });
		moveAlong(slow, -8, 5);
		/* 40 px travelled; the throw that carried it past 60 has gone stale */
		expect(pastCommit(slow, 80, TUNING, 60, "ltr")).toBe(true);
		expect(releaseOf(slow, still, 400, layout, limits)).toEqual({
			kind: "snap",
		});
	});

	test("of a Card in hand commits at its destination", () => {
		expect(
			releaseOf(dragOf({ phase: "held" }), still, 0, layout, limits),
		).toEqual({ kind: "commit" });
	});
});

describe("a Card carried off its Deck", () => {
	const zone = (
		d: Drag<string>,
		now: number,
		direction: "ltr" | "rtl" = "ltr",
		dismisses = true,
	) =>
		deckZoneOf(d, now, {
			tuning: TUNING,
			commit: 60,
			hysteresis: 10,
			direction,
			current: null,
			paneId: "pane-1",
			dismisses,
		});
	/** A hand carried (`dx`, `dy`) slowly, then held still: no throw left. */
	const carried = (dx: number, dy: number) => {
		const d = dragOf({ deckSheet: "sheet-1" });
		for (let step = 1; step <= 10; step++)
			sample(
				d,
				100 + (dx * step) / 10,
				100 + (dy * step) / 10,
				step * 100,
				TUNING,
			);
		return d;
	};
	const later = 2000;

	test("near its Deck or slowly toward inline-end returns to the Deck", () => {
		for (const [dx, dy] of [
			[30, -20],
			[120, 0],
			[120, 40],
		] as const)
			expect(zone(carried(dx, dy), later)).toEqual({ kind: "return" });
	});

	test("well toward inline-start or pulled down is in the dismiss zone", () => {
		for (const [dx, dy] of [
			[-120, 0],
			[-120, 20],
			[-120, -60],
			[0, 120],
		] as const)
			expect(zone(carried(dx, dy), later)).toEqual({
				kind: "sweep",
				toward: "start",
			});
	});

	test("pulled deliberately upward is in the expand zone", () => {
		for (const [dx, dy] of [
			[0, -120],
			[-80, -120],
			[120, -120],
		] as const)
			expect(zone(carried(dx, dy), later)).toEqual({
				kind: "sheet",
				paneId: "pane-1",
			});
	});

	test("mirrors inline-start dismiss in right-to-left text while keeping pull-up expand", () => {
		expect(zone(carried(120, 0), later, "rtl")).toEqual({
			kind: "sweep",
			toward: "start",
		});
		expect(zone(carried(-120, 0), later, "rtl")).toEqual({
			kind: "return",
		});
		expect(zone(carried(0, -120), later, "rtl")).toEqual({
			kind: "sheet",
			paneId: "pane-1",
		});
	});

	test("flicked either way along the line dismisses, however short the travel", () => {
		const right = dragOf({ deckSheet: "sheet-1" });
		moveAlong(right, 16, 3);
		expect(zone(right, 48)).toEqual({ kind: "sweep", toward: "end" });
		const left = dragOf({ deckSheet: "sheet-1" });
		moveAlong(left, -16, 3);
		expect(zone(left, 48)).toEqual({ kind: "sweep", toward: "start" });
	});

	test("has no dismiss zone when a swipe does not sweep", () => {
		expect(zone(carried(-120, 0), later, "ltr", false)).toEqual({
			kind: "return",
		});
		expect(zone(carried(0, 120), later, "ltr", false)).toEqual({
			kind: "return",
		});
		expect(zone(carried(0, -120), later, "ltr", false)).toEqual({
			kind: "sheet",
			paneId: "pane-1",
		});
	});

	test("holds the zone it is in a little longer than it took to enter", () => {
		const d = carried(0, -55);
		const at = (current: Destination | null) =>
			deckZoneOf(d, later, {
				tuning: TUNING,
				commit: 60,
				hysteresis: 10,
				direction: "ltr",
				current,
				paneId: "pane-1",
				dismisses: true,
			}).kind;
		expect(at(null)).toBe("return");
		expect(at({ kind: "sheet", paneId: "pane-1" })).toBe("sheet");
	});
});

describe("the lean", () => {
	test("keeps Cards strictly upright (0°) at every displacement", () => {
		expect(TILT_MAX).toBe(0);
		for (const dx of [0, -160, 160, -10_000, 10_000]) {
			const angle = leanFor(dx);
			expect(Object.is(angle, 0)).toBe(true);
		}
	});
});

describe("keyboard destinations", () => {
	const reading = (state: WorkspaceState<string>) => ({
		layout: state.layout,
		shown: state.layout.kind === "Pane" ? [state.layout] : [],
		sweeps: true,
	});

	test("a Card off its Deck has its three zones", () => {
		const state = dealt();
		const ground =
			state.layout.kind === "Pane"
				? (state.layout.line[2]?.id ?? "")
				: "";
		const d = dragOf({ deckSheet: ground });
		expect(keyboardDestinations(d, reading(state))).toEqual([
			{ kind: "return" },
			{ kind: "sweep", toward: "start" },
			{ kind: "sheet", paneId: "pane-1" },
		]);
	});

	test("a Card from nowhere opens as a Cover in the Pane without side edges", () => {
		const d = dragOf({ lifted: true, home: "vanish" });
		expect(
			keyboardDestinations(d, reading(dealt())).map((at) => at.kind),
		).toEqual(["sheet"]);
	});

	test("a lifted Sheet starts at home, where letting go changes nothing", () => {
		const d = dragOf({ lifted: true, home: "close" });
		const list = keyboardDestinations(d, reading(dealt()));
		expect(list).toEqual([{ kind: "home", paneId: "pane-1" }]);
	});
});

describe("the Card in hand drawn on its own", () => {
	const box = { left: 1, top: 2, width: 3, height: 4 };
	const origin = { left: 5, top: 6, width: 7, height: 8 };
	const loose = { card: { id: "loose", subject: "los" }, box };
	const none = new Set<string>();

	test("is a loose Card not drawn yet, at its own box", () => {
		expect(inHandOf(loose, dragOf({ lifted: true }), none)).toEqual(loose);
	});

	test("else a lifted drag's Card not drawn yet, at its origin", () => {
		const d = dragOf({ lifted: true, origin });
		expect(inHandOf(null, d, none)).toEqual({ card: d.card, box: origin });
		expect(inHandOf(loose, d, new Set(["loose"]))).toEqual({
			card: d.card,
			box: origin,
		});
	});

	test("is nothing once drawn, or for a Card picked off a Deck", () => {
		const d = dragOf({ lifted: true });
		expect(inHandOf(null, d, new Set([d.card.id]))).toBeNull();
		expect(inHandOf(null, dragOf({ lifted: false }), none)).toBeNull();
		expect(inHandOf(null, null, none)).toBeNull();
	});
});
