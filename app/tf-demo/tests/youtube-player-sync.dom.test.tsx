import "./support/dom";

import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { useRef, useState } from "react";
import { ScrollPresentation } from "../src/views/scroll-view";
import {
	resetYoutubeIframeApiLoaderForTests,
	type YoutubeIframePlayer,
	type YoutubePlaybackHandle,
	YoutubePlayerDock,
} from "../src/views/youtube-player-dock";

type FakePlayerControls = {
	readonly player: YoutubeIframePlayer;
	readonly seekCalls: Array<{ seconds: number; allowSeekAhead?: boolean }>;
	readonly playCalls: number[];
	readonly pauseCalls: number[];
	readonly rateCalls: number[];
	setTime: (seconds: number) => void;
	emitReady: () => void;
	emitState: (state: number) => void;
	emitError: (code: number) => void;
};

type FakePlayerEvents = {
	onReady?: (event: { target: YoutubeIframePlayer }) => void;
	onStateChange?: (event: {
		data: number;
		target: YoutubeIframePlayer;
	}) => void;
	onError?: (event: { data: number }) => void;
};

function installFakeYoutubeApi(): {
	readonly getLatest: () => FakePlayerControls;
} {
	let latest: FakePlayerControls | null = null;
	class FakePlayer implements YoutubeIframePlayer {
		#currentSec = 0;
		#state = -1;
		readonly #events: FakePlayerEvents | undefined;
		readonly #seekCalls: Array<{
			seconds: number;
			allowSeekAhead?: boolean;
		}> = [];
		readonly #playCalls: number[] = [];
		readonly #pauseCalls: number[] = [];
		readonly #rateCalls: number[] = [];

		constructor(
			_el: HTMLElement | string,
			options: { events?: FakePlayerEvents },
		) {
			this.#events = options.events;
			latest = {
				player: this,
				seekCalls: this.#seekCalls,
				playCalls: this.#playCalls,
				pauseCalls: this.#pauseCalls,
				rateCalls: this.#rateCalls,
				setTime: (seconds) => {
					this.#currentSec = seconds;
				},
				emitReady: () => this.#events?.onReady?.({ target: this }),
				emitState: (nextState) => {
					this.#state = nextState;
					this.#events?.onStateChange?.({
						data: nextState,
						target: this,
					});
				},
				emitError: (code) => this.#events?.onError?.({ data: code }),
			};
		}

		playVideo(): void {
			this.#playCalls.push(this.#currentSec);
			this.#state = 1;
			this.#events?.onStateChange?.({ data: 1, target: this });
		}

		pauseVideo(): void {
			this.#pauseCalls.push(this.#currentSec);
			this.#state = 2;
			this.#events?.onStateChange?.({ data: 2, target: this });
		}

		seekTo(seconds: number, allowSeekAhead?: boolean): void {
			this.#currentSec = seconds;
			this.#seekCalls.push({ seconds, allowSeekAhead });
		}

		getCurrentTime(): number {
			return this.#currentSec;
		}

		getPlayerState(): number {
			return this.#state;
		}

		setPlaybackRate(rate: number): void {
			this.#rateCalls.push(rate);
		}

		destroy(): void {}
	}

	(window as unknown as { YT?: unknown }).YT = {
		Player: FakePlayer,
		PlayerState: { PLAYING: 1, PAUSED: 2, ENDED: 0 },
	};
	return {
		getLatest: () => {
			if (!latest) throw new Error("Fake YT.Player was not constructed.");
			return latest;
		},
	};
}

const SAMPLE_SENTENCES = [
	{
		sentenceId: "s0" as never,
		position: 0,
		paragraph: 0,
		language: "de" as const,
		stitchedText: "Guten Tag.",
		timeSpan: { startMs: 2_000, endMs: 5_000 },
		segments: [
			{
				index: 0,
				kind: "ResolvableText" as const,
				text: "Guten",
				encountered: false,
			},
			{
				index: 1,
				kind: "Whitespace" as const,
				text: " ",
				encountered: false,
			},
			{
				index: 2,
				kind: "ResolvableText" as const,
				text: "Tag",
				encountered: false,
			},
			{
				index: 3,
				kind: "Punctuation" as const,
				text: ".",
				encountered: false,
			},
		],
	},
	{
		sentenceId: "s1" as never,
		position: 1,
		paragraph: 0,
		language: "de" as const,
		stitchedText: "Wie geht es?",
		timeSpan: { startMs: 6_000, endMs: 9_500 },
		segments: [
			{
				index: 0,
				kind: "ResolvableText" as const,
				text: "Wie",
				encountered: false,
			},
			{
				index: 1,
				kind: "Whitespace" as const,
				text: " ",
				encountered: false,
			},
			{
				index: 2,
				kind: "ResolvableText" as const,
				text: "geht",
				encountered: false,
			},
			{
				index: 3,
				kind: "Whitespace" as const,
				text: " ",
				encountered: false,
			},
			{
				index: 4,
				kind: "ResolvableText" as const,
				text: "es",
				encountered: false,
			},
			{
				index: 5,
				kind: "Punctuation" as const,
				text: "?",
				encountered: false,
			},
		],
	},
];

function SyncedYoutubeHarness({
	onWordClick,
}: {
	readonly onWordClick: () => void;
}) {
	const [activeId, setActiveId] = useState<string | null>(null);
	const controllerRef = useRef<YoutubePlaybackHandle | null>(null);
	const sentenceElementsRef = useRef(new Map<string, HTMLParagraphElement>());
	return (
		<ScrollPresentation
			language="de"
			sentences={SAMPLE_SENTENCES}
			selectedSegmentKey={null}
			sentenceElementsRef={sentenceElementsRef}
			activePlaybackSentenceId={activeId}
			onSeekSentence={(startMs) =>
				controllerRef.current?.seekToMs(startMs)
			}
			onSegmentClick={async () => {
				controllerRef.current?.pauseForWordLookup();
				onWordClick();
			}}
			topMedia={
				<YoutubePlayerDock
					media={{ kind: "youtube", videoId: "dQw4w9WgXcQ" }}
					sentences={SAMPLE_SENTENCES}
					activeSentenceId={activeId}
					onActiveSentenceChange={setActiveId}
					sentenceElementsRef={sentenceElementsRef}
					controllerRef={controllerRef}
				/>
			}
		/>
	);
}

afterEach(() => {
	cleanup();
	resetYoutubeIframeApiLoaderForTests();
	delete (window as unknown as { YT?: unknown }).YT;
});

describe("YoutubePlayerDock + ScrollPresentation sync", () => {
	test("seeks on sentence timestamp click, highlights active sentence, and auto-pauses when tapping a word", async () => {
		const fake = installFakeYoutubeApi();
		let wordClicks = 0;
		const view = render(
			<SyncedYoutubeHarness
				onWordClick={() => {
					wordClicks += 1;
				}}
			/>,
		);

		await act(async () => {
			await Promise.resolve();
			fake.getLatest().emitReady();
		});

		// Clicking the second sentence's timestamp button seeks to 6.0s and plays.
		const seekSecond = view.getByRole("button", {
			name: "Play video from 0:06",
		});
		fireEvent.click(seekSecond);
		expect(fake.getLatest().seekCalls).toEqual([
			{ seconds: 6, allowSeekAhead: true },
		]);
		expect(fake.getLatest().playCalls).toHaveLength(1);
		expect(seekSecond.getAttribute("aria-pressed")).toBe("true");
		expect(
			view.container.querySelector('[data-playback-active="true"]')
				?.textContent,
		).toContain("Wie geht es?");

		// Clicking a word while playing auto-pauses the embedded video and surfaces Resume.
		fireEvent.click(view.getByRole("button", { name: /^Tag,/ }));
		expect(wordClicks).toBe(1);
		expect(fake.getLatest().pauseCalls).toHaveLength(1);
		expect(view.getByText("Resume")).toBeTruthy();

		// Playback speed button cycles 1x -> 0.9x -> 0.75x.
		fireEvent.click(
			view.getByRole("button", { name: "Playback speed 1x" }),
		);
		expect(fake.getLatest().rateCalls).toEqual([0.9]);
	});

	test("falls back to an external YouTube link when the creator disables embedding (error 150)", async () => {
		const fake = installFakeYoutubeApi();
		const view = render(<SyncedYoutubeHarness onWordClick={() => {}} />);

		await act(async () => {
			await Promise.resolve();
			fake.getLatest().emitError(150);
		});

		expect(
			view.getByText(/creator disabled embedded playback/i),
		).toBeTruthy();
		const link = view.getByRole("link", { name: /Watch on YouTube/i });
		expect(link.getAttribute("href")).toBe(
			"https://www.youtube.com/watch?v=dQw4w9WgXcQ",
		);
	});
});
