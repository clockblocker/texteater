import "./support/dom";
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { MotionGlobalConfig } from "motion/react";
import { useRef } from "react";
import { SentenceLiftOverlay } from "../src/views/sentence-lift-menu";
import { useSentenceLiftGesture } from "../src/views/use-sentence-lift-gesture";

beforeEach(() => {
	MotionGlobalConfig.skipAnimations = true;
});

afterEach(() => {
	cleanup();
	MotionGlobalConfig.skipAnimations = false;
});

function LiftHarness({
	onSeek,
	onTranslate,
	onWordClick,
	withOpenCard = false,
}: {
	readonly onSeek: (ms: number) => void;
	readonly onTranslate: (el: HTMLElement) => void;
	readonly onWordClick?: () => void;
	readonly withOpenCard?: boolean;
}) {
	const sentenceElements = useRef(new Map<string, HTMLParagraphElement>());
	const lift = useSentenceLiftGesture({ onSeek, sentenceElements });

	return (
		<div>
			{withOpenCard ? <div data-form="card">Open Card</div> : null}
			<div
				data-slot="transcript-cue"
				data-lift-charging={
					lift.chargingSentenceId === "s1" || undefined
				}
				onPointerDown={(event) =>
					lift.onRowPointerDown(event, {
						sentenceId: "s1",
						text: "Schaltet ab!",
						startMs: 8_000,
						lang: "de",
						dir: "ltr",
					})
				}
				onPointerMove={lift.onRowPointerMove}
				onPointerUp={lift.onRowPointerUp}
				onPointerCancel={lift.onRowPointerCancel}
				onClickCapture={(event) => lift.onRowClickCapture(event, "s1")}
			>
				<button
					type="button"
					data-slot="sentence-seek-button"
					onClick={() => onSeek(8_000)}
				>
					0:08
				</button>
				<p
					data-sentence="s1"
					ref={(el) => {
						if (el) sentenceElements.current.set("s1", el);
					}}
				>
					<button
						type="button"
						data-slot="reader-segment"
						onClick={onWordClick}
					>
						Schaltet
					</button>{" "}
					<span>ab!</span>
				</p>
			</div>
			<SentenceLiftOverlay
				lifted={lift.lifted}
				proseClassName="text-lg"
				onClose={lift.dismissLift}
				onPlay={onSeek}
				onTranslate={onTranslate}
			/>
		</div>
	);
}

describe("Apple long-press sentence lift & background seek", () => {
	test("long-press on sentence background lifts the sentence and exposes Play and Translate actions", async () => {
		const seeks: number[] = [];
		const translated: string[] = [];
		const view = render(
			<LiftHarness
				onSeek={(ms) => seeks.push(ms)}
				onTranslate={(el) =>
					translated.push(el.dataset.sentence ?? "unknown")
				}
			/>,
		);
		const row = view.container.querySelector<HTMLElement>(
			'[data-slot="transcript-cue"]',
		);
		if (!row) throw new Error("Missing cue row");

		act(() => {
			fireEvent.pointerDown(row, {
				pointerId: 1,
				pointerType: "mouse",
				button: 0,
				clientX: 120,
				clientY: 80,
			});
		});

		// Wait past anticipation charge (130ms) and lift commit (380ms).
		await act(async () => {
			await new Promise((r) => setTimeout(r, 430));
		});

		const liftCard = document.body.querySelector<HTMLElement>(
			'[data-slot="sentence-lift-card"]',
		);
		expect(liftCard).not.toBeNull();
		// Timestamp lives in the Play menu item — never duplicated inside the lifted prose card.
		expect(liftCard?.textContent).toBe("Schaltet ab!");
		const playItem = document.body.querySelector<HTMLButtonElement>(
			'[data-slot="sentence-lift-play"]',
		);
		const translateItem = document.body.querySelector<HTMLButtonElement>(
			'[data-slot="sentence-lift-translate"]',
		);
		expect(playItem).not.toBeNull();
		expect(playItem?.textContent).toContain("0:08");
		expect(translateItem).not.toBeNull();

		// Release pointer and fire trailing click — swallowed, does not double-seek!
		act(() => {
			fireEvent.pointerUp(row, {
				pointerId: 1,
				clientX: 120,
				clientY: 80,
			});
			fireEvent.click(row);
		});
		expect(seeks).toEqual([]);

		// Click Play action -> invokes onSeek(8000) and dismisses overlay.
		act(() => {
			if (playItem) fireEvent.click(playItem);
		});
		expect(seeks).toEqual([8_000]);

		// Long-press again and trigger Translate -> calls onTranslate with the sentence element.
		act(() => {
			fireEvent.pointerDown(row, {
				pointerId: 2,
				pointerType: "mouse",
				button: 0,
				clientX: 120,
				clientY: 80,
			});
		});
		await act(async () => {
			await new Promise((r) => setTimeout(r, 430));
		});
		const translateBtn = document.body.querySelector<HTMLButtonElement>(
			'[data-slot="sentence-lift-translate"]',
		);
		act(() => {
			if (translateBtn) fireEvent.click(translateBtn);
		});
		expect(translated).toEqual(["s1"]);
	});

	test("dragging > 8px cancels long-press cleanly (no collision with drag-to-translate)", async () => {
		const view = render(
			<LiftHarness onSeek={() => {}} onTranslate={() => {}} />,
		);
		const row = view.container.querySelector<HTMLElement>(
			'[data-slot="transcript-cue"]',
		);
		if (!row) throw new Error("Missing cue row");

		act(() => {
			fireEvent.pointerDown(row, {
				pointerId: 3,
				pointerType: "mouse",
				button: 0,
				clientX: 100,
				clientY: 80,
			});
			fireEvent.pointerMove(row, {
				pointerId: 3,
				clientX: 120,
				clientY: 80,
			});
		});

		await act(async () => {
			await new Promise((r) => setTimeout(r, 420));
		});

		expect(
			document.body.querySelector('[data-slot="sentence-lift-overlay"]'),
		).toBeNull();
	});

	test("quick click on empty row background seeks when no Card Deck is open, and never steals word clicks or Deck sweeps", () => {
		const seeks: number[] = [];
		let wordClicks = 0;
		const view = render(
			<LiftHarness
				onSeek={(ms) => seeks.push(ms)}
				onTranslate={() => {}}
				onWordClick={() => {
					wordClicks += 1;
				}}
			/>,
		);
		const row = view.container.querySelector<HTMLElement>(
			'[data-slot="transcript-cue"]',
		);
		const word = view.container.querySelector<HTMLButtonElement>(
			'[data-slot="reader-segment"]',
		);
		if (!row || !word) throw new Error("Missing elements");

		// 1. Clicking a word opens the word, never seeks!
		act(() => {
			fireEvent.pointerDown(word, {
				pointerId: 4,
				pointerType: "mouse",
				button: 0,
				clientX: 50,
				clientY: 50,
			});
			fireEvent.pointerUp(word, {
				pointerId: 4,
				clientX: 50,
				clientY: 50,
			});
			fireEvent.click(word);
		});
		expect(wordClicks).toBe(1);
		expect(seeks).toEqual([]);

		// 2. Quick click on empty row background seeks immediately!
		act(() => {
			fireEvent.pointerDown(row, {
				pointerId: 5,
				pointerType: "mouse",
				button: 0,
				clientX: 300,
				clientY: 50,
			});
			fireEvent.pointerUp(row, {
				pointerId: 5,
				clientX: 300,
				clientY: 50,
			});
		});
		expect(seeks).toEqual([8_000]);

		// 3. When a Card Deck is open, empty background click does NOT seek (lets Compass sweep).
		view.rerender(
			<LiftHarness
				onSeek={(ms) => seeks.push(ms)}
				onTranslate={() => {}}
				withOpenCard
			/>,
		);
		act(() => {
			fireEvent.pointerDown(row, {
				pointerId: 6,
				pointerType: "mouse",
				button: 0,
				clientX: 300,
				clientY: 50,
			});
			fireEvent.pointerUp(row, {
				pointerId: 6,
				clientX: 300,
				clientY: 50,
			});
		});
		expect(seeks).toEqual([8_000]);
	});
});
