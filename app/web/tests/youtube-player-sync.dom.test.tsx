import "./support/dom";
import { afterEach, describe, expect, jest, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { useRef, useState } from "react";
import type { YoutubeBookPartLink } from "../shared/youtube";
import { TranscriptCueTimeButton } from "../src/views/transcript-cue-row";
import {
	reconcileYoutubeBridgeTime,
	resetYoutubeIframeApiLoaderForTests,
	type YoutubeIframePlayer,
} from "../src/views/youtube-iframe-helpers";
import {
	type YoutubePlaybackHandle,
	YoutubePlayerDock,
} from "../src/views/youtube-player-dock";

type MockPlayerOptions = {
	readonly videoId: string;
	readonly playerVars?: Readonly<Record<string, string | number>>;
	readonly events?: {
		readonly onReady?: (event: { target: YoutubeIframePlayer }) => void;
		readonly onStateChange?: (event: {
			data: number;
			target: YoutubeIframePlayer;
		}) => void;
		readonly onError?: (event: { data: number }) => void;
	};
};

type FakeYoutubeHarness = {
	readonly getLatestOptions: () => MockPlayerOptions | null;
	readonly seeks: number[];
	readonly plays: number[];
	readonly pauses: number[];
	readonly setTime: (sec: number) => void;
	readonly setAsyncSeekLag: (lagged: boolean) => void;
	readonly triggerReady: () => void;
	readonly triggerState: (state: number) => void;
	readonly triggerError: (code: number) => void;
};

function installMockYoutubeApi(): FakeYoutubeHarness {
	let currentTime = 0;
	let playerState = -1;
	let asyncSeekLag = false;
	let latestOptions: MockPlayerOptions | null = null;
	let latestPlayer: YoutubeIframePlayer | null = null;
	const seeks: number[] = [];
	const plays: number[] = [];
	const pauses: number[] = [];

	function makePlayer(options: MockPlayerOptions): YoutubeIframePlayer {
		latestOptions = options;
		if (typeof options.playerVars?.start === "number") {
			currentTime = options.playerVars.start;
		}
		const player: YoutubeIframePlayer = {
			playVideo() {
				plays.push(currentTime);
				playerState = 1;
				latestOptions?.events?.onStateChange?.({
					data: 1,
					target: player,
				});
			},
			pauseVideo() {
				pauses.push(currentTime);
				playerState = 2;
				latestOptions?.events?.onStateChange?.({
					data: 2,
					target: player,
				});
			},
			seekTo(seconds: number) {
				seeks.push(seconds);
				if (!asyncSeekLag) {
					currentTime = seconds;
				}
			},
			getCurrentTime() {
				return currentTime;
			},
			getPlayerState() {
				return playerState;
			},
			destroy() {},
		};
		latestPlayer = player;
		return player;
	}

	function FakePlayer(_el: HTMLElement | string, options: MockPlayerOptions) {
		return makePlayer(options);
	}

	(window as unknown as { YT: unknown }).YT = {
		Player: FakePlayer,
		PlayerState: { PLAYING: 1, PAUSED: 2, ENDED: 0 },
	};

	return {
		getLatestOptions: () => latestOptions,
		seeks,
		plays,
		pauses,
		setTime: (sec) => {
			currentTime = sec;
		},
		setAsyncSeekLag: (lagged) => {
			asyncSeekLag = lagged;
		},
		triggerReady: () => {
			if (latestPlayer) {
				latestOptions?.events?.onReady?.({ target: latestPlayer });
			}
		},
		triggerState: (state) => {
			playerState = state;
			if (latestPlayer) {
				latestOptions?.events?.onStateChange?.({
					data: state,
					target: latestPlayer,
				});
			}
		},
		triggerError: (code) => {
			latestOptions?.events?.onError?.({ data: code });
		},
	};
}

afterEach(() => {
	cleanup();
	resetYoutubeIframeApiLoaderForTests();
	delete (window as unknown as { YT?: unknown }).YT;
});

const SAMPLE_SENTENCES = [
	{
		sentenceId: "s0",
		position: 0,
		timeSpan: { startMs: 600_000, endMs: 604_000 },
		text: "Erster Satz im zweiten Kapitel.",
	},
	{
		sentenceId: "s1",
		position: 1,
		timeSpan: { startMs: 604_500, endMs: 609_000 },
		text: "Zweiter Satz im zweiten Kapitel.",
	},
	{
		sentenceId: "s2",
		position: 2,
		timeSpan: { startMs: 612_000, endMs: 616_000 },
		text: "Dritter Satz im neuen Absatz.",
	},
] as const;

const SIBLING_PARTS: readonly YoutubeBookPartLink[] = [
	{
		scrollId: "part-1",
		title: "Part 1 · 0:00–9:50",
		startMs: 0,
		endMs: 590_000,
	},
	{
		scrollId: "part-2",
		title: "Part 2 · 10:00–10:16",
		startMs: 600_000,
		endMs: 616_000,
	},
	{
		scrollId: "part-3",
		title: "Part 3 · 10:25–20:00",
		startMs: 625_000,
		endMs: 1_200_000,
	},
];

function SyncHarness({
	onOpenSiblingPart,
}: {
	readonly onOpenSiblingPart?: (
		part: YoutubeBookPartLink,
		markCurrentDone: boolean,
	) => void;
}) {
	const [activeId, setActiveId] = useState<string | null>(null);
	const [isPlaying, setIsPlaying] = useState(false);
	const [panesOpen, setPanesOpen] = useState(false);
	const controllerRef = useRef<YoutubePlaybackHandle | null>(null);
	const elementsRef = useRef(new Map<string, HTMLParagraphElement>());

	return (
		<div data-scroller="">
			<YoutubePlayerDock
				scrollId="part-2"
				media={{
					kind: "youtube",
					videoId: "0XjRRKaMnWI",
					channelTitle: "Jules",
					partStartMs: 600_000,
					partEndMs: 616_000,
				}}
				sentences={SAMPLE_SENTENCES}
				siblingParts={SIBLING_PARTS}
				activeSentenceId={activeId}
				deckOpen={panesOpen}
				onActiveSentenceChange={setActiveId}
				onPlayingChange={setIsPlaying}
				onOpenSiblingPart={onOpenSiblingPart}
				sentenceElementsRef={elementsRef}
				controllerRef={controllerRef}
			/>
			<article data-transcript="timed">
				{SAMPLE_SENTENCES.map((s, idx) => (
					<div key={s.sentenceId} data-slot="transcript-cue">
						<TranscriptCueTimeButton
							timeSpan={s.timeSpan}
							active={activeId === s.sentenceId}
							playing={isPlaying}
							stanzaStart={idx === 0}
							onSeek={(ms) => controllerRef.current?.seekToMs(ms)}
						/>
						<p
							data-sentence={s.sentenceId}
							data-active={
								activeId === s.sentenceId ? "true" : "false"
							}
							ref={(el) => {
								if (el)
									elementsRef.current.set(s.sentenceId, el);
							}}
						>
							<span>{s.text}</span>
						</p>
					</div>
				))}
				<button
					type="button"
					onClick={() => {
						controllerRef.current?.pauseForWordLookup();
						setPanesOpen(true);
					}}
				>
					Click word
				</button>
				<button type="button" onClick={() => setPanesOpen(false)}>
					Close panes
				</button>
			</article>
		</div>
	);
}

describe("YoutubePlayerDock sync & chapter continuity", () => {
	test("initializes at chapter partStartMs, seeks via paragraph/sentence buttons, pauses on word click, and offers sibling part jump", async () => {
		const yt = installMockYoutubeApi();
		const openedParts: Array<{ id: string; markDone: boolean }> = [];
		const view = render(
			<SyncHarness
				onOpenSiblingPart={(part, markDone) =>
					openedParts.push({ id: part.scrollId, markDone })
				}
			/>,
		);

		await act(async () => {
			await Promise.resolve();
			yt.triggerReady();
		});

		// Boots at Part 2's start (600s = 10:00), not 0:00!
		expect(yt.getLatestOptions()?.playerVars?.start).toBe(600);

		// Zero redundant buttons rendered inside the dock at rest.
		expect(view.queryByText("Follow")).toBeNull();
		expect(view.queryByText("Auto-pause")).toBeNull();
		expect(view.queryByLabelText("Previous sentence")).toBeNull();

		// Start-gutter cue timestamps sit outside [data-sentence] prose and have no native browser `title` tooltip.
		expect(
			view.container.querySelectorAll("[data-sentence] button").length,
		).toBe(0);
		expect(
			view.container.querySelectorAll(
				'[data-slot="sentence-seek-button"][title]',
			).length,
		).toBe(0);

		// First cue timestamp seeks & plays from 10:00 (600s), activating the live equalizer state.
		const firstCueBtn = view.getByLabelText("Play video from 10:00");
		await act(async () => {
			fireEvent.click(firstCueBtn);
		});
		expect(yt.seeks.at(-1)).toBe(600);
		expect(yt.plays.length).toBeGreaterThan(0);
		expect(firstCueBtn.getAttribute("data-playback-state")).toBe("playing");
		expect(firstCueBtn.getAttribute("aria-label")).toBe(
			"Replay from 10:00",
		);
		expect(
			firstCueBtn.querySelector('[data-slot="playback-equalizer"]'),
		).not.toBeNull();

		// Pointer click (detail: 1) blurs the gutter button so no stale focus ring lingers.
		const s2Btn = view.getByLabelText("Play video from 10:12");
		await act(async () => {
			s2Btn.focus();
			fireEvent.click(s2Btn, { detail: 1 });
		});
		expect(yt.seeks.at(-1)).toBe(612);
		expect(document.activeElement).not.toBe(s2Btn);
		expect(s2Btn.getAttribute("data-playback-state")).toBe("playing");

		// Transient buffering (YouTube state 3) does not flicker the active cue back to paused.
		await act(async () => {
			yt.triggerState(3);
		});
		expect(s2Btn.getAttribute("data-playback-state")).toBe("playing");

		// Word click silently pauses playback and transitions active cue to the calm paused-mark state.
		await act(async () => {
			fireEvent.click(view.getByText("Click word"));
		});
		expect(yt.pauses.length).toBeGreaterThan(0);
		expect(s2Btn.getAttribute("data-playback-state")).toBe("paused");
		expect(
			s2Btn.querySelector('[data-slot="playback-paused-mark"]'),
		).not.toBeNull();
		expect(
			s2Btn.querySelector('[data-slot="playback-equalizer"]'),
		).toBeNull();

		// Scrubbing past Part 2's end into Part 3 offers a 1-click sibling jump pill.
		await act(async () => {
			yt.setTime(630);
			yt.triggerState(2);
		});
		const nextBtn = view.getByRole("button", {
			name: /Next · Part 3/i,
		});
		await act(async () => {
			fireEvent.click(nextBtn);
		});
		expect(openedParts).toEqual([{ id: "part-3", markDone: true }]);
	});

	test("degrades cleanly when the video creator disables embedding (error 150)", async () => {
		const yt = installMockYoutubeApi();
		const view = render(<SyncHarness />);
		await act(async () => {
			await Promise.resolve();
			yt.triggerReady();
			yt.triggerError(150);
		});
		expect(
			view.getByText(/Embedded playback disabled by creator/i),
		).toBeTruthy();
		expect(view.getByText("Watch on YouTube")).toBeTruthy();
	});

	test("pauses when clicking a unit during playback and resumes when all panes close", async () => {
		const yt = installMockYoutubeApi();
		const view = render(<SyncHarness />);
		await act(async () => {
			await Promise.resolve();
			yt.triggerReady();
		});

		// 1. Clicking a unit while already paused does NOT auto-resume on close.
		await act(async () => {
			fireEvent.click(view.getByText("Click word"));
		});
		expect(yt.pauses.length).toBe(0);
		await act(async () => {
			fireEvent.click(view.getByText("Close panes"));
		});
		expect(yt.plays.length).toBe(0);

		// 2. Start playback, click a unit (auto-pauses), click a second unit while panes
		//    stay open (does not lose resume flag), then close panes (auto-resumes!).
		await act(async () => {
			fireEvent.click(view.getByLabelText("Play video from 10:00"));
		});
		const playsBeforeLookup = yt.plays.length;
		await act(async () => {
			fireEvent.click(view.getByText("Click word"));
		});
		expect(yt.pauses.length).toBe(1);

		// Clicking a second unit while panes are open keeps auto-resume armed.
		await act(async () => {
			fireEvent.click(view.getByText("Click word"));
		});
		expect(yt.plays.length).toBe(playsBeforeLookup);

		// Closing all panes automatically resumes playback!
		await act(async () => {
			fireEvent.click(view.getByText("Close panes"));
		});
		expect(yt.plays.length).toBe(playsBeforeLookup + 1);

		// 3. If user manually resumes & pauses inside the video while panes are open,
		//    closing panes respects their manual pause.
		await act(async () => {
			fireEvent.click(view.getByText("Click word"));
		});
		expect(yt.pauses.length).toBe(2);
		await act(async () => {
			yt.triggerState(1);
			yt.triggerState(2);
		});
		const playsBeforeManualClose = yt.plays.length;
		await act(async () => {
			fireEvent.click(view.getByText("Close panes"));
		});
		expect(yt.plays.length).toBe(playsBeforeManualClose);
	});

	test("Space always toggles play/pause even when a sentence play button is focused, without replaying", async () => {
		const yt = installMockYoutubeApi();
		const view = render(
			<>
				<SyncHarness />
				<input aria-label="Search note" />
			</>,
		);
		await act(async () => {
			await Promise.resolve();
			yt.triggerReady();
		});

		// Click sentence 2 seek button ("Play from 10:12") and keep focus on it.
		const s2Btn = view.getByLabelText("Play video from 10:12");
		await act(async () => {
			s2Btn.focus();
			fireEvent.click(s2Btn);
		});
		expect(document.activeElement).toBe(s2Btn);
		expect(yt.seeks).toEqual([612]);
		expect(yt.plays.length).toBe(1);

		// Playback advances to 10:20; pressing Space while s2Btn is focused pauses instead of replaying 10:12!
		yt.setTime(620);
		await act(async () => {
			const spaceDown = new KeyboardEvent("keydown", {
				key: " ",
				code: "Space",
				bubbles: true,
				cancelable: true,
			});
			s2Btn.dispatchEvent(spaceDown);
			expect(spaceDown.defaultPrevented).toBe(true);
		});
		expect(yt.seeks).toEqual([612]); // did NOT replay/seek back to 612
		expect(yt.pauses).toEqual([620]);

		// Pressing Space again resumes from 10:20!
		await act(async () => {
			s2Btn.dispatchEvent(
				new KeyboardEvent("keydown", {
					key: " ",
					code: "Space",
					bubbles: true,
					cancelable: true,
				}),
			);
		});
		expect(yt.seeks).toEqual([612]);
		expect(yt.plays.length).toBe(2);

		// Pressing Space inside an <input> does NOT hijack typing.
		const input = view.getByLabelText("Search note");
		input.focus();
		const pausesBeforeInput = yt.pauses.length;
		await act(async () => {
			const inputSpace = new KeyboardEvent("keydown", {
				key: " ",
				code: "Space",
				bubbles: true,
				cancelable: true,
			});
			input.dispatchEvent(inputSpace);
			expect(inputSpace.defaultPrevented).toBe(false);
		});
		expect(yt.pauses.length).toBe(pausesBeforeInput);
	});

	test("never flickers active sentence back to pre-seek cue while YouTube iframe getCurrentTime lags or undershoots keyframe", async () => {
		const yt = installMockYoutubeApi();
		const view = render(<SyncHarness />);
		await act(async () => {
			await Promise.resolve();
			yt.triggerReady();
		});

		// Start playing at s1 (10:04.5 = 604.5s).
		const s1Btn = view.getByLabelText("Play video from 10:04");
		const s2Btn = view.getByLabelText("Play video from 10:12");
		await act(async () => {
			fireEvent.click(s1Btn);
		});
		expect(
			view.container
				.querySelector('[data-sentence="s1"]')
				?.getAttribute("data-active"),
		).toBe("true");

		// Simulate real YouTube iframe postMessage lag: seekTo(612) does not immediately update getCurrentTime().
		jest.useFakeTimers();
		try {
			yt.setAsyncSeekLag(true);
			await act(async () => {
				fireEvent.click(s2Btn);
			});

			// Immediately optimistic on s2, AND stays locked on s2 even though playVideo() fired onStateChange(1)
			// with stale pre-seek time 604.5s and a 120ms poll fires while still stale!
			expect(
				view.container
					.querySelector('[data-sentence="s2"]')
					?.getAttribute("data-active"),
			).toBe("true");
			expect(
				view.container
					.querySelector('[data-sentence="s1"]')
					?.getAttribute("data-active"),
			).toBe("false");

			await act(async () => {
				jest.advanceTimersByTime(180);
			});
			expect(
				view.container
					.querySelector('[data-sentence="s2"]')
					?.getAttribute("data-active"),
			).toBe("true");

			// Simulate keyframe lead-in undershoot (611.6s = 400ms before s2 startMs 612s): still holds s2 cleanly!
			yt.setTime(611.6);
			await act(async () => {
				jest.advanceTimersByTime(160);
			});
			expect(
				view.container
					.querySelector('[data-sentence="s2"]')
					?.getAttribute("data-active"),
			).toBe("true");

			// Once YouTube crosses into s2 (612.2s), fence releases and normal playback tracking continues.
			yt.setTime(612.2);
			await act(async () => {
				jest.advanceTimersByTime(160);
			});
			expect(
				view.container
					.querySelector('[data-sentence="s2"]')
					?.getAttribute("data-active"),
			).toBe("true");
		} finally {
			jest.useRealTimers();
		}
	});

	test("reconcileYoutubeBridgeTime handles rapid double-seeks, zero-reset noise, manual iframe scrub, and timeout ceiling", () => {
		const fence = {
			targetMs: 102_000,
			preSeekMs: 83_000,
			issuedAtMs: 1_000,
		};
		// Stale pre-seek echo ignored
		expect(
			reconcileYoutubeBridgeTime({
				fence,
				reportedMs: 83_400,
				nowMs: 1_200,
			}).accept,
		).toBe(false);
		// Buffering 0ms noise ignored
		expect(
			reconcileYoutubeBridgeTime({ fence, reportedMs: 0, nowMs: 1_250 })
				.accept,
		).toBe(false);
		// Rapid double-seek third stale position within 600ms ignored
		expect(
			reconcileYoutubeBridgeTime({
				fence,
				reportedMs: 92_400,
				nowMs: 1_300,
			}).accept,
		).toBe(false);
		// Keyframe undershoot just before targetMs held briefly
		expect(
			reconcileYoutubeBridgeTime({
				fence,
				reportedMs: 101_400,
				nowMs: 1_400,
			}).accept,
		).toBe(false);
		// Arrival at targetMs clears fence and accepts
		expect(
			reconcileYoutubeBridgeTime({
				fence,
				reportedMs: 102_150,
				nowMs: 1_450,
			}),
		).toEqual({ accept: true, nextFence: null });
		// Manual scrub inside YouTube iframe after 600ms releases immediately
		expect(
			reconcileYoutubeBridgeTime({
				fence,
				reportedMs: 180_000,
				nowMs: 1_750,
			}),
		).toEqual({ accept: true, nextFence: null });
		// Hard safety ceiling after 2.5s always releases
		expect(
			reconcileYoutubeBridgeTime({
				fence,
				reportedMs: 99_000,
				nowMs: 3_600,
			}),
		).toEqual({ accept: true, nextFence: null });
	});
});
