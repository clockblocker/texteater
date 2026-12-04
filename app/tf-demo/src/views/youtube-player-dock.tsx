import {
	ChevronDownIcon,
	ChevronUpIcon,
	ExternalLinkIcon,
	PauseIcon,
	PlayIcon,
} from "lucide-react";
import {
	type RefObject,
	useCallback,
	useEffect,
	useImperativeHandle,
	useRef,
	useState,
} from "react";
import {
	activeSentenceIdAt,
	formatTimestampMs,
	type SentenceTimeSpan,
	type YoutubeScrollMedia,
	youtubeWatchUrl,
} from "../../shared/youtube";

/** Minimal subset of the official YouTube IFrame Player API we drive. */
export type YoutubeIframePlayer = {
	playVideo: () => void;
	pauseVideo: () => void;
	seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
	getCurrentTime: () => number;
	getPlayerState: () => number;
	setPlaybackRate?: (rate: number) => void;
	destroy: () => void;
};

type YoutubeIframePlayerConstructor = new (
	element: HTMLElement | string,
	options: {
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
	},
) => YoutubeIframePlayer;

type YoutubeWindow = Window & {
	YT?: {
		readonly Player?: YoutubeIframePlayerConstructor;
		readonly PlayerState?: {
			readonly PLAYING: number;
			readonly PAUSED: number;
			readonly ENDED: number;
		};
	};
	onYouTubeIframeAPIReady?: () => void;
};

const YT_PLAYING = 1;
const YT_PAUSED = 2;
const YT_IFRAME_API_URL = "https://www.youtube.com/iframe_api";
const PLAYBACK_POLL_MS = 120;
const PLAYBACK_RATES = [1, 0.9, 0.75] as const;

let iframeApiPromise: Promise<YoutubeIframePlayerConstructor> | null = null;

function loadYoutubeIframeApi(): Promise<YoutubeIframePlayerConstructor> {
	const win = window as YoutubeWindow;
	if (win.YT?.Player) {
		return Promise.resolve(win.YT.Player);
	}
	if (iframeApiPromise) return iframeApiPromise;
	iframeApiPromise = new Promise<YoutubeIframePlayerConstructor>(
		(resolve, reject) => {
			const previousReady = win.onYouTubeIframeAPIReady;
			const timeout = window.setTimeout(() => {
				iframeApiPromise = null;
				reject(new Error("Timed out loading the YouTube player."));
			}, 12_000);

			win.onYouTubeIframeAPIReady = () => {
				previousReady?.();
				window.clearTimeout(timeout);
				const PlayerCtor = (window as YoutubeWindow).YT?.Player;
				if (PlayerCtor) {
					resolve(PlayerCtor);
				} else {
					iframeApiPromise = null;
					reject(
						new Error("YouTube IFrame API did not expose Player."),
					);
				}
			};

			const existing = document.querySelector<HTMLScriptElement>(
				`script[src="${YT_IFRAME_API_URL}"]`,
			);
			if (!existing) {
				const script = document.createElement("script");
				script.src = YT_IFRAME_API_URL;
				script.async = true;
				script.onerror = () => {
					window.clearTimeout(timeout);
					iframeApiPromise = null;
					reject(
						new Error("Could not load the YouTube player script."),
					);
				};
				document.head.appendChild(script);
			}
		},
	);
	return iframeApiPromise;
}

/** Resets cached loader state for unit tests using mocked `window.YT`. */
export function resetYoutubeIframeApiLoaderForTests(): void {
	iframeApiPromise = null;
}

export type YoutubePlaybackHandle = {
	readonly seekToMs: (ms: number) => void;
	readonly pauseForWordLookup: () => void;
};

type TimedSentenceRef = {
	readonly sentenceId: string;
	readonly timeSpan?: SentenceTimeSpan;
};

function embedErrorMessage(code: number): string {
	if (code === 101 || code === 150) {
		return "This creator disabled embedded playback — you can still read the synced transcript here.";
	}
	return "Embedded YouTube playback isn’t available for this video right now.";
}

function scrollSentenceIntoFollowBand(
	element: HTMLElement,
	dockHeight: number,
): void {
	const scroller = element.closest<HTMLElement>("[data-scroller]");
	if (!scroller) return;
	const scrollerRect = scroller.getBoundingClientRect();
	const elRect = element.getBoundingClientRect();
	const topEdge = scrollerRect.top + dockHeight + 24;
	const bottomEdge = scrollerRect.bottom - 96;
	if (elRect.top >= topEdge && elRect.bottom <= bottomEdge) return;
	const targetTop =
		scroller.scrollTop + (elRect.top - scrollerRect.top) - dockHeight - 48;
	scroller.scrollTo({ top: Math.max(0, targetTop), behavior: "smooth" });
}

/**
 * Sticky docked YouTube IFrame Player synced with a media-backed Scroll:
 * - tracks current time -> highlights the active Sentence and optionally follows it
 * - lets each Sentence seek the video directly via `seekToMs`
 * - pauses automatically when the learner taps a word to inspect its Note Card
 * - keeps audio alive when collapsed into a mini strip
 * - degrades cleanly to a timestamped YouTube link if embedding is disabled.
 */
export function YoutubePlayerDock({
	media,
	sentences,
	activeSentenceId,
	onActiveSentenceChange,
	sentenceElementsRef,
	controllerRef,
}: {
	readonly media: YoutubeScrollMedia;
	readonly sentences: readonly TimedSentenceRef[];
	readonly activeSentenceId: string | null;
	readonly onActiveSentenceChange: (sentenceId: string | null) => void;
	readonly sentenceElementsRef?: RefObject<Map<string, HTMLParagraphElement>>;
	readonly controllerRef?: RefObject<YoutubePlaybackHandle | null>;
}) {
	const dockRef = useRef<HTMLDivElement>(null);
	const playerHostRef = useRef<HTMLDivElement>(null);
	const playerRef = useRef<YoutubeIframePlayer | null>(null);
	const sentencesRef = useRef(sentences);
	sentencesRef.current = sentences;
	const onActiveChangeRef = useRef(onActiveSentenceChange);
	onActiveChangeRef.current = onActiveSentenceChange;

	const [ready, setReady] = useState(false);
	const [playing, setPlaying] = useState(false);
	const [currentTimeMs, setCurrentTimeMs] = useState(0);
	const [rateIndex, setRateIndex] = useState(0);
	const [follow, setFollow] = useState(true);
	const [autoPause, setAutoPause] = useState(true);
	const [pausedForWord, setPausedForWord] = useState(false);
	const [collapsed, setCollapsed] = useState(false);
	const [embedError, setEmbedError] = useState<string | null>(null);

	const playingRef = useRef(playing);
	playingRef.current = playing;
	const autoPauseRef = useRef(autoPause);
	autoPauseRef.current = autoPause;

	const syncTimeNow = useCallback((ms: number) => {
		setCurrentTimeMs(ms);
		const matched = activeSentenceIdAt(sentencesRef.current, ms);
		onActiveChangeRef.current(matched);
	}, []);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- owns external YouTube IFrame Player lifecycle for media.videoId
	useEffect(() => {
		let cancelled = false;
		setReady(false);
		setPlaying(false);
		setEmbedError(null);
		setPausedForWord(false);

		void loadYoutubeIframeApi()
			.then((PlayerCtor) => {
				if (cancelled || !playerHostRef.current) return;
				const mountPoint = document.createElement("div");
				mountPoint.className = "size-full";
				playerHostRef.current.replaceChildren(mountPoint);

				const instance = new PlayerCtor(mountPoint, {
					videoId: media.videoId,
					playerVars: {
						enablejsapi: 1,
						origin: window.location.origin,
						rel: 0,
						playsinline: 1,
						modestbranding: 1,
					},
					events: {
						onReady: ({ target }) => {
							if (cancelled) return;
							playerRef.current = target;
							setReady(true);
						},
						onStateChange: ({ data, target }) => {
							if (cancelled) return;
							const isNowPlaying = data === YT_PLAYING;
							setPlaying(isNowPlaying);
							if (isNowPlaying) setPausedForWord(false);
							if (isNowPlaying || data === YT_PAUSED) {
								const sec = target.getCurrentTime();
								if (Number.isFinite(sec)) {
									syncTimeNow(
										Math.max(0, Math.round(sec * 1000)),
									);
								}
							}
						},
						onError: ({ data }) => {
							if (cancelled) return;
							setPlaying(false);
							setEmbedError(embedErrorMessage(data));
						},
					},
				});
				playerRef.current = instance;
			})
			.catch((cause) => {
				if (cancelled) return;
				setEmbedError(
					cause instanceof Error
						? cause.message
						: "Could not load the embedded YouTube player.",
				);
			});

		return () => {
			cancelled = true;
			const current = playerRef.current;
			playerRef.current = null;
			try {
				current?.destroy();
			} catch {
				// Ignore teardown errors from unloaded iframes.
			}
			playerHostRef.current?.replaceChildren();
		};
	}, [media.videoId, syncTimeNow]);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- polls external YouTube iframe currentTime while playing
	useEffect(() => {
		if (!playing) return;
		const timer = window.setInterval(() => {
			const player = playerRef.current;
			if (!player) return;
			try {
				const seconds = player.getCurrentTime();
				if (Number.isFinite(seconds)) {
					syncTimeNow(Math.max(0, Math.round(seconds * 1000)));
				}
			} catch {
				// Ignore transient iframe bridge reads during unload.
			}
		}, PLAYBACK_POLL_MS);
		return () => window.clearInterval(timer);
	}, [playing, syncTimeNow]);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- scrolls the host scroller gently to follow the active spoken sentence
	useEffect(() => {
		if (!follow || !playing || !activeSentenceId) return;
		const element = sentenceElementsRef?.current.get(activeSentenceId);
		if (!element) return;
		const dockHeight = dockRef.current?.getBoundingClientRect().height ?? 0;
		scrollSentenceIntoFollowBand(element, dockHeight);
	}, [activeSentenceId, follow, playing, sentenceElementsRef]);

	const seekToMs = useCallback(
		(ms: number) => {
			const clamped = Math.max(0, Math.round(ms));
			syncTimeNow(clamped);
			setPausedForWord(false);
			const player = playerRef.current;
			if (!player || embedError) return;
			try {
				player.seekTo(clamped / 1000, true);
				player.playVideo();
			} catch {
				// Ignore seek errors before player finishes initializing.
			}
		},
		[embedError, syncTimeNow],
	);

	const pauseForWordLookup = useCallback(() => {
		if (!autoPauseRef.current || !playingRef.current) return;
		const player = playerRef.current;
		if (!player) return;
		try {
			player.pauseVideo();
			setPausedForWord(true);
		} catch {
			// Ignore transient pause errors.
		}
	}, []);

	useImperativeHandle(
		controllerRef,
		() => ({ seekToMs, pauseForWordLookup }),
		[seekToMs, pauseForWordLookup],
	);

	function togglePlayPause() {
		const player = playerRef.current;
		if (!player || embedError) return;
		if (playing) {
			player.pauseVideo();
			setPausedForWord(false);
		} else {
			setPausedForWord(false);
			player.playVideo();
		}
	}

	function cyclePlaybackRate() {
		const nextIndex = (rateIndex + 1) % PLAYBACK_RATES.length;
		const nextRate = PLAYBACK_RATES[nextIndex] ?? 1;
		setRateIndex(nextIndex);
		try {
			playerRef.current?.setPlaybackRate?.(nextRate);
		} catch {
			// Some browsers ignore setPlaybackRate before playback starts.
		}
	}

	const currentRate = PLAYBACK_RATES[rateIndex] ?? 1;
	const watchHref = youtubeWatchUrl(media.videoId, currentTimeMs);

	return (
		<div
			ref={dockRef}
			data-slot="youtube-player-dock"
			lang="en"
			dir="ltr"
			className="sticky top-0 z-20 mb-6 border-b border-line bg-paper/95 pt-3 pb-3 backdrop-blur-xs"
		>
			{embedError ? (
				<div
					role="status"
					className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-raised/60 px-3.5 py-2.5 text-xs text-ink-muted"
				>
					<p className="text-pretty">{embedError}</p>
					<a
						href={watchHref}
						target="_blank"
						rel="noopener noreferrer"
						className="inline-flex shrink-0 items-center gap-1 font-medium text-link underline-offset-2 hover:underline"
					>
						Watch on YouTube
						<ExternalLinkIcon
							className="size-3.5"
							aria-hidden="true"
						/>
					</a>
				</div>
			) : (
				<div
					className={
						collapsed
							? "sr-only"
							: "mx-auto aspect-video w-full max-w-[32rem] overflow-hidden rounded-lg bg-black/90 ring-1 ring-foreground/10"
					}
				>
					<div ref={playerHostRef} className="size-full" />
				</div>
			)}

			<div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs text-ink-muted">
				{!embedError ? (
					<button
						type="button"
						disabled={!ready}
						onClick={togglePlayPause}
						className="inline-flex cursor-pointer touch-manipulation items-center gap-1.5 rounded-full border border-line bg-raised/70 px-2.5 py-1 font-medium text-ink transition-[background-color,color,scale] duration-150 active:scale-[0.96] disabled:cursor-default disabled:opacity-50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised"
					>
						{playing ? (
							<PauseIcon className="size-3" aria-hidden="true" />
						) : (
							<PlayIcon className="size-3" aria-hidden="true" />
						)}
						<span>
							{pausedForWord
								? "Resume"
								: playing
									? "Pause"
									: "Play"}
						</span>
						<span className="font-mono text-[11px] tabular-nums text-ink-muted">
							{formatTimestampMs(currentTimeMs)}
						</span>
					</button>
				) : null}

				{!embedError ? (
					<button
						type="button"
						disabled={!ready}
						onClick={cyclePlaybackRate}
						aria-label={`Playback speed ${currentRate}x`}
						className="cursor-pointer touch-manipulation rounded-full border border-line px-2 py-1 font-mono text-[11px] tabular-nums text-ink-muted transition-[background-color,color,scale] duration-150 active:scale-[0.96] disabled:opacity-50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
					>
						{currentRate}×
					</button>
				) : null}

				{!embedError ? (
					<button
						type="button"
						aria-pressed={follow}
						onClick={() => setFollow((v) => !v)}
						className={`cursor-pointer touch-manipulation rounded-full border px-2.5 py-1 transition-[background-color,color,border-color,scale] duration-150 active:scale-[0.96] ${
							follow
								? "border-link/40 bg-raised text-ink"
								: "border-line text-ink-muted"
						}`}
					>
						Follow
					</button>
				) : null}

				{!embedError ? (
					<button
						type="button"
						aria-pressed={autoPause}
						onClick={() => setAutoPause((v) => !v)}
						className={`cursor-pointer touch-manipulation rounded-full border px-2.5 py-1 transition-[background-color,color,border-color,scale] duration-150 active:scale-[0.96] ${
							autoPause
								? "border-link/40 bg-raised text-ink"
								: "border-line text-ink-muted"
						}`}
					>
						Auto-pause
					</button>
				) : null}

				<div className="ms-auto flex items-center gap-2">
					{!embedError ? (
						<button
							type="button"
							aria-expanded={!collapsed}
							onClick={() => setCollapsed((v) => !v)}
							className="inline-flex cursor-pointer touch-manipulation items-center gap-1 rounded-full px-2 py-1 text-ink-muted transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
						>
							{collapsed ? (
								<>
									<ChevronDownIcon
										className="size-3.5"
										aria-hidden="true"
									/>
									<span>Show video</span>
								</>
							) : (
								<>
									<ChevronUpIcon
										className="size-3.5"
										aria-hidden="true"
									/>
									<span>Hide video</span>
								</>
							)}
						</button>
					) : null}
					<a
						href={watchHref}
						target="_blank"
						rel="noopener noreferrer"
						className="inline-flex items-center gap-1 rounded-full px-1.5 py-1 text-ink-muted transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
						aria-label="Open video on YouTube"
					>
						<span>YouTube</span>
						<ExternalLinkIcon
							className="size-3"
							aria-hidden="true"
						/>
					</a>
				</div>
			</div>
		</div>
	);
}

/** Compact inline timestamp button beside a timed transcript Sentence. */
export function SentenceSeekButton({
	timeSpan,
	active,
	onSeek,
}: {
	readonly timeSpan: SentenceTimeSpan;
	readonly active: boolean;
	readonly onSeek: (startMs: number) => void;
}) {
	const label = formatTimestampMs(timeSpan.startMs);
	return (
		<button
			type="button"
			data-slot="sentence-seek-button"
			aria-label={`Play video from ${label}`}
			aria-pressed={active}
			onClick={() => onSeek(timeSpan.startMs)}
			className={`relative ms-1 me-1.5 inline-flex cursor-pointer touch-manipulation select-none items-center gap-0.5 rounded-sm border-0 px-1 py-0.5 align-[0.06em] font-mono text-[0.68rem] leading-none tabular-nums transition-[opacity,color,background-color,scale] duration-150 after:absolute after:-inset-1 after:content-[''] focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 active:scale-[0.95] motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink ${
				active
					? "bg-raised text-link opacity-100"
					: "bg-transparent text-ink-faint opacity-70 group-hover/s:opacity-100"
			}`}
		>
			<PlayIcon className="size-2.5 fill-current" aria-hidden="true" />
			<span>{label}</span>
		</button>
	);
}
