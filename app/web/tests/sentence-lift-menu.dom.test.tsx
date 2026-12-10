import "./support/dom";
import {
	afterEach,
	beforeEach,
	describe,
	expect,
	jest,
	spyOn,
	test,
} from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { MotionGlobalConfig } from "motion/react";
import { useRef } from "react";
import { SentenceLiftOverlay } from "../src/views/sentence-lift-menu";
import { useSentenceLiftGesture } from "../src/views/use-sentence-lift-gesture";

beforeEach(() => {
	MotionGlobalConfig.skipAnimations = true;
});

afterEach(() => {
	jest.useRealTimers();
	cleanup();
	MotionGlobalConfig.skipAnimations = false;
});

function LiftHarness({
	onSeek,
	onTranslate,
	onContext,
	onLiftOpenChange,
	onWordClick,
	withOpenCard = false,
	isPlaybackActive = false,
	isPlaybackPlaying = false,
}: {
	readonly onSeek: (ms: number) => void;
	readonly onTranslate: (el: HTMLElement) => void;
	readonly onContext?: (el: HTMLElement) => void;
	readonly onLiftOpenChange?: (open: boolean) => void;
	readonly onWordClick?: () => void;
	readonly withOpenCard?: boolean;
	readonly isPlaybackActive?: boolean;
	readonly isPlaybackPlaying?: boolean;
}) {
	const sentenceElements = useRef(new Map<string, HTMLParagraphElement>());
	const liftMeta = {
		sentenceId: "s1",
		text: "Schaltet ab!",
		startMs: 8_000,
		isPlaybackActive,
		isPlaybackPlaying,
		lang: "de",
		dir: "ltr",
	} as const;
	const lift = useSentenceLiftGesture({
		onSeek,
		onLiftOpenChange,
		sentenceElements,
		resolveRowMeta: (id) => (id === "s1" ? liftMeta : null),
	});

	return (
		<div>
			{withOpenCard ? <div data-form="card">Open Card</div> : null}
			<div
				data-slot="transcript-cue"
				data-lift-charging={
					lift.chargingSentenceId === "s1" || undefined
				}
				data-lift-open={lift.lifted?.sentenceId === "s1" || undefined}
				onPointerDown={(event) =>
					lift.onRowPointerDown(event, liftMeta)
				}
				onPointerMove={lift.onRowPointerMove}
				onPointerUp={lift.onRowPointerUp}
				onPointerCancel={lift.onRowPointerCancel}
				onClickCapture={lift.onRowClickCapture}
			>
				<button
					type="button"
					data-slot="sentence-seek-button"
					onClick={() => onSeek(8_000)}
				>
					0:08
				</button>
				<div data-slot="transcript-cue-prose">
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
			</div>
			<SentenceLiftOverlay
				lifted={lift.lifted}
				scrubbedAction={lift.scrubbedAction}
				onClose={lift.dismissLift}
				onPlay={onSeek}
				onTranslate={onTranslate}
				onContext={onContext}
			/>
		</div>
	);
}

describe("Quiet zero-scrim in-place sentence lift & background seek", () => {
	test("long-press lifts sentence in place with zero blur scrim, notifies playback hold, and exposes Play / Translate / Context", async () => {
		const events: string[] = [];
		const translated: string[] = [];
		const contexts: string[] = [];
		const view = render(
			<LiftHarness
				onSeek={(ms) => events.push(`seek:${ms}`)}
				onLiftOpenChange={(open) => events.push(`lift:${open}`)}
				onTranslate={(el) => {
					events.push("translate");
					translated.push(el.dataset.sentence ?? "unknown");
				}}
				onContext={(el) => {
					events.push("context");
					contexts.push(el.dataset.sentence ?? "unknown");
				}}
			/>,
		);
		const row = view.container.querySelector<HTMLElement>(
			'[data-slot="transcript-cue"]',
		);
		if (!row) throw new Error("Missing cue row");

		jest.useFakeTimers();
		act(() => {
			fireEvent.pointerDown(row, {
				pointerId: 1,
				pointerType: "mouse",
				button: 0,
				clientX: 120,
				clientY: 80,
			});
		});

		await act(async () => {
			jest.advanceTimersByTime(420);
		});

		// Zero full-screen scrim and zero cloned modal card — real row stays live in place!
		expect(
			document.body.querySelector('[data-slot="sentence-lift-scrim"]'),
		).toBeNull();
		expect(
			document.body.querySelector('[data-slot="sentence-lift-card"]'),
		).toBeNull();
		expect(row.getAttribute("data-lift-open")).toBe("true");
		expect(events).toEqual(["lift:true"]);

		const menu = document.body.querySelector<HTMLElement>(
			'[data-slot="sentence-lift-menu"]',
		);
		expect(menu?.getAttribute("aria-orientation")).toBe("horizontal");
		const playItem = document.body.querySelector<HTMLButtonElement>(
			'[data-slot="sentence-lift-play"]',
		);
		const translateItem = document.body.querySelector<HTMLButtonElement>(
			'[data-slot="sentence-lift-translate"]',
		);
		const contextItem = document.body.querySelector<HTMLButtonElement>(
			'[data-slot="sentence-lift-context"]',
		);
		expect(playItem?.textContent).toContain("Play");
		expect(playItem?.textContent).toContain("0:08");
		expect(translateItem?.textContent).toContain("Translate");
		expect(contextItem?.textContent).toContain("Context");

		// Release pointer and fire trailing click — swallowed cleanly, does not double-seek!
		act(() => {
			fireEvent.pointerUp(window, {
				pointerId: 1,
				clientX: 120,
				clientY: 80,
			});
			fireEvent.click(row);
		});
		expect(events).toEqual(["lift:true"]);

		// Clicking Play seeks FIRST (clearing auto-pause before lift:false fires!).
		await act(async () => {
			if (playItem) fireEvent.click(playItem);
			await Promise.resolve();
		});
		expect(events).toEqual(["lift:true", "seek:8000", "lift:false"]);

		// Right-click opens immediately (0ms) and Translate triggers before lift:false!
		act(() => {
			fireEvent.contextMenu(row, { clientX: 180, clientY: 80 });
		});
		const translateBtn = document.body.querySelector<HTMLButtonElement>(
			'[data-slot="sentence-lift-translate"]',
		);
		await act(async () => {
			if (translateBtn) fireEvent.click(translateBtn);
			await Promise.resolve();
		});
		expect(translated).toEqual(["s1"]);
		expect(events.slice(-3)).toEqual([
			"lift:true",
			"translate",
			"lift:false",
		]);

		// Context action triggers before lift:false too!
		act(() => {
			fireEvent.contextMenu(row, { clientX: 180, clientY: 80 });
		});
		const contextBtn = document.body.querySelector<HTMLButtonElement>(
			'[data-slot="sentence-lift-context"]',
		);
		await act(async () => {
			if (contextBtn) fireEvent.click(contextBtn);
			await Promise.resolve();
		});
		expect(contexts).toEqual(["s1"]);
		expect(events.slice(-3)).toEqual([
			"lift:true",
			"context",
			"lift:false",
		]);
	});

	test("shows Replay when the lifted sentence is actively playing and never leaks click suppression after Escape", async () => {
		const seeks: number[] = [];
		let wordClicks = 0;
		const view = render(
			<LiftHarness
				isPlaybackActive
				isPlaybackPlaying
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
		if (!row || !word) throw new Error("Missing row or word");

		act(() => {
			fireEvent.contextMenu(row, { clientX: 160, clientY: 80 });
		});
		expect(
			document.body.querySelector('[data-slot="sentence-lift-play"]')
				?.textContent,
		).toContain("Replay");

		// Escape dismisses cleanly and leaves zero stuck click suppression.
		await act(async () => {
			fireEvent.keyDown(window, { key: "Escape" });
			await Promise.resolve();
		});
		expect(row.getAttribute("data-lift-open")).toBeNull();
		expect(
			Boolean(
				document.body.querySelector('[data-slot="sentence-lift-menu"]'),
			),
		).toBe(false);

		// Immediate word click after Escape succeeds on first try!
		act(() => {
			fireEvent.click(word);
		});
		expect(wordClicks).toBe(1);
		expect(seeks).toEqual([]);
	});

	test("dragging > 8px cancels long-press cleanly (no collision with drag-to-translate)", async () => {
		const view = render(
			<LiftHarness onSeek={() => {}} onTranslate={() => {}} />,
		);
		const row = view.container.querySelector<HTMLElement>(
			'[data-slot="transcript-cue"]',
		);
		if (!row) throw new Error("Missing cue row");

		jest.useFakeTimers();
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
			jest.advanceTimersByTime(420);
		});

		expect(
			document.body.querySelector('[data-slot="sentence-lift-menu"]'),
		).toBeNull();
	});

	test("quick click on empty row background seeks when no Card Deck or capsule is open, and never steals word clicks or dismiss taps", async () => {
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

		// 3. Clicking empty background to dismiss an open capsule does NOT seek!
		act(() => {
			fireEvent.contextMenu(row, { clientX: 160, clientY: 80 });
		});
		expect(
			Boolean(
				document.body.querySelector('[data-slot="sentence-lift-menu"]'),
			),
		).toBe(true);
		await act(async () => {
			fireEvent.pointerDown(row, {
				pointerId: 7,
				pointerType: "mouse",
				button: 0,
				clientX: 300,
				clientY: 50,
			});
			fireEvent.pointerUp(row, {
				pointerId: 7,
				clientX: 300,
				clientY: 50,
			});
			await Promise.resolve();
		});
		expect(row.getAttribute("data-lift-open")).toBeNull();
		expect(
			Boolean(
				document.body.querySelector('[data-slot="sentence-lift-menu"]'),
			),
		).toBe(false);
		expect(seeks).toEqual([8_000]);

		// 4. When a Card Deck is open, empty background click does NOT seek (lets Compass sweep).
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

	test("raises visual lift charge delay to 220ms on word presses while keeping 85ms on empty row background", () => {
		const delays: number[] = [];
		const originalSetTimeout = globalThis.setTimeout;
		const timerSpy = spyOn(globalThis, "setTimeout").mockImplementation(((
			fn: TimerHandler,
			delay?: number,
			...args: unknown[]
		) => {
			delays.push(Number(delay ?? 0));
			return originalSetTimeout(fn, delay, ...args);
		}) as typeof setTimeout);
		try {
			const view = render(
				<LiftHarness onSeek={() => {}} onTranslate={() => {}} />,
			);
			const row = view.container.querySelector<HTMLElement>(
				'[data-slot="transcript-cue"]',
			);
			const word = view.container.querySelector<HTMLButtonElement>(
				'[data-slot="reader-segment"]',
			);
			if (!row || !word) throw new Error("Missing elements");

			act(() => {
				fireEvent.pointerDown(word, {
					pointerId: 10,
					pointerType: "mouse",
					button: 0,
					clientX: 40,
					clientY: 40,
				});
			});
			expect(delays.slice(0, 2)).toEqual([220, 380]);
			act(() => {
				fireEvent.pointerCancel(word, { pointerId: 10 });
			});

			delays.length = 0;
			act(() => {
				fireEvent.pointerDown(row, {
					pointerId: 11,
					pointerType: "mouse",
					button: 0,
					clientX: 240,
					clientY: 40,
				});
			});
			expect(delays.slice(0, 2)).toEqual([85, 380]);
			act(() => {
				fireEvent.pointerCancel(row, { pointerId: 11 });
			});
		} finally {
			timerSpy.mockRestore();
		}
	});
});
