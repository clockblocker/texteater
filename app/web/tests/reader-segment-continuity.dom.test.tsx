import "./support/dom";
import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { useState } from "react";
import {
	ReaderSentence,
	type ReaderSentenceData,
} from "../src/views/reader-sentence";
import {
	displayStateForSegment,
	type SentenceSegmentView,
	segmentInteraction,
	segmentTone,
} from "../src/views/reader-sentence-segments";

afterEach(() => {
	cleanup();
});

const baseSegment = (
	overrides: Partial<SentenceSegmentView> = {},
): SentenceSegmentView =>
	({
		index: 0,
		kind: "ResolvableText",
		text: "Aufstieg",
		encountered: false,
		...overrides,
	}) as SentenceSegmentView;

describe("reader segment interaction continuity & unified resolving breath", () => {
	test("keeps selected interaction orthogonal to Active resolution and never selects PermanentFailure", () => {
		const active = baseSegment({ resolutionState: "Active" });
		const activeState = displayStateForSegment(active, false, true);
		expect(activeState).toBe("resolving");
		expect(segmentTone(activeState, active)).toBe("resolving");
		expect(segmentInteraction(activeState, false, true)).toBe("selected");
		expect(segmentInteraction(activeState, false, false)).toBe("idle");

		const failed = baseSegment({ resolutionState: "PermanentFailure" });
		const failedState = displayStateForSegment(failed, false, true);
		expect(failedState).toBe("failed");
		expect(segmentTone(failedState, failed)).toBe("failed");
		expect(segmentInteraction(failedState, true, true)).toBe("idle");
	});

	test("holds solid underline across pointerdown -> pointerup -> onClick -> pending -> Active with one unified breath", () => {
		function Harness({
			resolutionState,
		}: {
			readonly resolutionState?: "Active" | "Unresolved";
		}) {
			const [selectedKey, setSelectedKey] = useState<string | null>(null);
			const [pendingKey, setPendingKey] = useState<string | null>(null);
			const sentence = {
				sentenceId: "s1",
				language: "de",
				stitchedText: "Aufstieg.",
				segments: [
					baseSegment({ resolutionState }),
					{ index: 1, kind: "Punctuation", text: "." },
				],
			} as unknown as ReaderSentenceData;

			return (
				<ReaderSentence
					sentence={sentence}
					selectedSegmentKey={selectedKey}
					pendingSegmentKey={pendingKey}
					onSegmentClick={(clicked, index) => {
						const key = `${clicked.sentenceId}:${index}`;
						setSelectedKey(key);
						setPendingKey(key);
					}}
				/>
			);
		}

		const view = render(<Harness />);
		const button = view.container.querySelector<HTMLButtonElement>(
			'[data-slot="reader-segment"]',
		);
		if (!button) throw new Error("Missing segment button");

		// 1. pointerdown immediately locks pressed solid underline.
		act(() => {
			fireEvent.pointerDown(button, {
				pointerId: 1,
				pointerType: "mouse",
				button: 0,
				clientX: 20,
				clientY: 20,
			});
		});
		expect(button.className).toContain("underline");
		expect(button.className).toContain("decoration-current");

		// 2. pointerup before onClick does NOT drop the solid underline.
		act(() => {
			fireEvent.pointerUp(button, {
				pointerId: 1,
				pointerType: "mouse",
				button: 0,
				clientX: 20,
				clientY: 20,
			});
		});
		expect(button.className).toContain("underline");
		expect(button.className).toContain("decoration-current");

		// 3. onClick transitions seamlessly into selected + unified word-resolving breath.
		act(() => {
			fireEvent.click(button);
		});
		expect(button.dataset.state).toBe("selected");
		expect(button.dataset.pending).toBe("true");
		expect(button.className).toContain("underline");
		expect(button.className).toContain("decoration-[0.12em]");
		expect(button.className).toContain("word-resolving");
		expect(button.className).not.toContain("bg-ink");
		expect(button.className).not.toContain("bg-clip-text");
		expect(button.className).not.toContain("text-transparent");

		// 4. Convex pushes resolutionState="Active": underline stays solid and breath stays unified.
		view.rerender(<Harness resolutionState="Active" />);
		expect(button.dataset.state).toBe("resolving");
		expect(button.className).toContain("underline");
		expect(button.className).toContain("decoration-[0.12em]");
		expect(button.className).toContain("word-resolving");
		expect(button.className).not.toContain("decoration-dashed");
		expect(button.className).not.toContain("bg-clip-text");
	});
});
