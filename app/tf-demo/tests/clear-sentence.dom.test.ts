import "./support/dom";
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { clearSentence } from "../src/workspace/compass/clear-sentence";

type RectSpec = { readonly top: number; readonly bottom: number };

function setRect(element: HTMLElement, { top, bottom }: RectSpec): void {
	element.getBoundingClientRect = () =>
		({
			top,
			bottom,
			left: 0,
			right: 100,
			width: 100,
			height: bottom - top,
			x: 0,
			y: top,
			toJSON: () => ({}),
		}) as DOMRect;
}

function need<T>(value: T | undefined, label: string): T {
	if (value === undefined) throw new Error(`Missing ${label}`);
	return value;
}

function makeScrollScene({
	scrollerTop = 36,
	scrollTop = 0,
	scrollHeight = 2000,
	clientHeight = 800,
	sentenceRect,
	segments,
}: {
	scrollerTop?: number;
	scrollTop?: number;
	scrollHeight?: number;
	clientHeight?: number;
	sentenceRect?: RectSpec | null;
	segments: readonly {
		readonly index: number;
		readonly rect: RectSpec;
		readonly group?: string;
	}[];
}) {
	const scroller = document.createElement("div");
	scroller.setAttribute("data-scroller", "");
	setRect(scroller, { top: scrollerTop, bottom: scrollerTop + clientHeight });
	Object.defineProperty(scroller, "scrollHeight", {
		value: scrollHeight,
		configurable: true,
	});
	Object.defineProperty(scroller, "clientHeight", {
		value: clientHeight,
		configurable: true,
	});
	scroller.scrollTop = scrollTop;

	const host = sentenceRect === null ? scroller : document.createElement("p");
	if (host !== scroller && sentenceRect) {
		host.setAttribute("data-sentence", "s-1");
		host.style.lineHeight = "27.36px";
		setRect(host, sentenceRect);
		scroller.append(host);
	}

	const buttons = segments.map((spec) => {
		const button = document.createElement("button");
		button.setAttribute("data-segment", String(spec.index));
		if (spec.group) button.setAttribute("data-segment-group", spec.group);
		setRect(button, spec.rect);
		host.append(button);
		return button;
	});

	document.body.append(scroller);
	return { scroller, buttons };
}

describe("clearSentence", () => {
	let originalRaf: typeof window.requestAnimationFrame;
	let originalCancelRaf: typeof window.cancelAnimationFrame;
	let originalNow: typeof performance.now;
	let frameQueue: Map<number, FrameRequestCallback>;
	let nextFrameId: number;
	let clockMs: number;

	beforeEach(() => {
		originalRaf = window.requestAnimationFrame;
		originalCancelRaf = window.cancelAnimationFrame;
		originalNow = performance.now.bind(performance);
		frameQueue = new Map();
		nextFrameId = 1;
		clockMs = 1_000;
		performance.now = () => clockMs;
		window.requestAnimationFrame = (callback: FrameRequestCallback) => {
			const id = nextFrameId++;
			frameQueue.set(id, callback);
			return id;
		};
		window.cancelAnimationFrame = (id: number) => {
			frameQueue.delete(id);
		};
	});

	afterEach(() => {
		window.requestAnimationFrame = originalRaf;
		window.cancelAnimationFrame = originalCancelRaf;
		performance.now = originalNow;
		document.body.innerHTML = "";
	});

	function stepFrames(stepMs = 16, maxFrames = 80): number[] {
		const samples: number[] = [];
		for (let i = 0; i < maxFrames && frameQueue.size > 0; i++) {
			clockMs += stepMs;
			const pending = [...frameQueue.entries()];
			frameQueue.clear();
			for (const [, callback] of pending) {
				callback(clockMs);
			}
			samples.push(clockMs);
		}
		return samples;
	}

	test("keeps a long sentence still when the clicked split unit is already above the Deck", () => {
		const { scroller, buttons } = makeScrollScene({
			sentenceRect: { top: 92, bottom: 338 },
			segments: [
				{ index: 7, rect: { top: 119, bottom: 146 }, group: "7,15" },
				{ index: 15, rect: { top: 146, bottom: 174 }, group: "7,15" },
			],
		});

		clearSentence(need(buttons[0], "first segment"), 192, true);
		expect(scroller.scrollTop).toBe(0);
		expect(frameQueue.size).toBe(0);
	});

	test("considers all members of a split unit when the partner segment sits under the Deck", () => {
		const { scroller, buttons } = makeScrollScene({
			sentenceRect: { top: 92, bottom: 338 },
			segments: [
				{ index: 7, rect: { top: 146, bottom: 174 }, group: "7,15" },
				{ index: 15, rect: { top: 174, bottom: 201 }, group: "7,15" },
			],
		});

		// Reduced motion jumps straight to the final scrollTop without queuing rAF.
		clearSentence(need(buttons[0], "first segment"), 192, false);
		expect(frameQueue.size).toBe(0);
		expect(scroller.scrollTop).toBeCloseTo(201 + 27.36 - 176, 1);
	});

	test("glides smoothly on a critically damped spring with zero overshoot when smooth is true", () => {
		const { scroller, buttons } = makeScrollScene({
			sentenceRect: { top: 480, bottom: 535 },
			segments: [{ index: 0, rect: { top: 480, bottom: 507 } }],
		});

		const expectedTarget = 535 - 176;
		clearSentence(need(buttons[0], "segment"), 192, true);
		expect(frameQueue.size).toBe(1);

		const positions: number[] = [scroller.scrollTop];
		for (let i = 0; i < 60 && frameQueue.size > 0; i++) {
			clockMs += 16;
			const pending = [...frameQueue.entries()];
			frameQueue.clear();
			for (const [, callback] of pending) callback(clockMs);
			positions.push(scroller.scrollTop);
		}

		expect(frameQueue.size).toBe(0);
		expect(positions.at(-1)).toBeCloseTo(expectedTarget, 1);
		// Strictly non-decreasing and never crossing past the target.
		for (let i = 1; i < positions.length; i++) {
			const current = need(positions[i], "position");
			const previous = need(positions[i - 1], "previous position");
			expect(current).toBeGreaterThanOrEqual(previous);
			expect(current).toBeLessThanOrEqual(expectedTarget + 0.01);
		}
		// Moves immediately on the first frame rather than stalling.
		expect(need(positions[1], "first frame position")).toBeGreaterThan(0);
	});

	test("cancels an in-flight glide immediately on wheel, pointerdown, touchstart, or Escape", () => {
		for (const trigger of [
			() => window.dispatchEvent(new Event("wheel")),
			() => window.dispatchEvent(new Event("pointerdown")),
			() => window.dispatchEvent(new Event("touchstart")),
			() =>
				window.dispatchEvent(
					new KeyboardEvent("keydown", { key: "Escape" }),
				),
		]) {
			document.body.innerHTML = "";
			const { scroller, buttons } = makeScrollScene({
				sentenceRect: { top: 480, bottom: 535 },
				segments: [{ index: 0, rect: { top: 480, bottom: 507 } }],
			});

			clearSentence(need(buttons[0], "segment"), 192, true);
			stepFrames(16, 2);
			const midScroll = scroller.scrollTop;
			expect(midScroll).toBeGreaterThan(0);
			expect(frameQueue.size).toBe(1);

			trigger();
			expect(frameQueue.size).toBe(0);
			stepFrames(16, 10);
			expect(scroller.scrollTop).toBe(midScroll);
		}
	});

	test("retargeting to an already-visible segment cancels an in-flight scroll immediately", () => {
		const { scroller, buttons } = makeScrollScene({
			sentenceRect: { top: 92, bottom: 535 },
			segments: [
				{ index: 0, rect: { top: 480, bottom: 507 } },
				{ index: 1, rect: { top: 100, bottom: 127 } },
			],
		});

		clearSentence(need(buttons[0], "first segment"), 192, true);
		stepFrames(16, 2);
		const midScroll = scroller.scrollTop;
		expect(midScroll).toBeGreaterThan(0);

		clearSentence(need(buttons[1], "second segment"), 192, true);
		expect(frameQueue.size).toBe(0);
		expect(scroller.scrollTop).toBe(midScroll);
	});

	test("retargeting mid-flight to another obstructed segment smoothly redirects without overshoot", () => {
		const { scroller, buttons } = makeScrollScene({
			sentenceRect: { top: 92, bottom: 800 },
			segments: [
				{ index: 0, rect: { top: 480, bottom: 507 } },
				{ index: 1, rect: { top: 640, bottom: 667 } },
			],
		});

		clearSentence(need(buttons[0], "first segment"), 192, true);
		stepFrames(16, 3);
		const midScroll = scroller.scrollTop;
		expect(midScroll).toBeGreaterThan(0);

		// Retarget further down while moving; mock rect reflects current viewport offset.
		const nextTop = 640 - midScroll;
		setRect(need(buttons[1], "second segment"), {
			top: nextTop,
			bottom: nextTop + 27,
		});
		const expectedTarget = midScroll + (nextTop + 27 + 27.36 - 176);

		clearSentence(need(buttons[1], "second segment"), 192, true);
		const positions: number[] = [scroller.scrollTop];
		for (let i = 0; i < 80 && frameQueue.size > 0; i++) {
			clockMs += 16;
			const pending = [...frameQueue.entries()];
			frameQueue.clear();
			for (const [, callback] of pending) callback(clockMs);
			positions.push(scroller.scrollTop);
		}

		expect(frameQueue.size).toBe(0);
		expect(positions.at(-1)).toBeCloseTo(expectedTarget, 1);
		for (let i = 1; i < positions.length; i++) {
			const current = need(positions[i], "position");
			const previous = need(positions[i - 1], "previous position");
			expect(current).toBeGreaterThanOrEqual(previous);
			expect(current).toBeLessThanOrEqual(expectedTarget + 0.01);
		}
	});

	test("works when the segment has no containing [data-sentence] wrapper", () => {
		const { scroller, buttons } = makeScrollScene({
			sentenceRect: null,
			segments: [{ index: 0, rect: { top: 400, bottom: 424 } }],
		});

		clearSentence(need(buttons[0], "segment"), 192, false);
		expect(scroller.scrollTop).toBeCloseTo(424 - 176, 1);
	});
});
