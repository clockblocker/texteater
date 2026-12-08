import {
	type RefObject,
	useCallback,
	useEffect,
	useImperativeHandle,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import {
	EmbedErrorStrip,
	StackedFloatingFooter,
	YoutubePlayerSheet,
} from "@/views/youtube-dock-controls";
import {
	consumePendingYoutubeStart,
	embedErrorMessage,
	findUnloadedPageStart,
	isYoutubePlayerActive,
	loadYoutubeIframeApi,
	measureOffscreenDirection,
	measureStackedOverProse,
	type PageTimeSpan,
	type PendingStartHandoff,
	reconcileYoutubeBridgeTime,
	scrollSentenceIntoFollowBand,
	setPendingYoutubeStart,
	shouldIgnoreSpaceToggle,
	type TimedSentenceRef,
	type YoutubeIframePlayer,
	type YoutubeSeekFence,
	YT_BUFFERING,
	YT_PAUSED,
	YT_PLAYING,
} from "@/views/youtube-iframe-helpers";
import { useDeckReducedMotion } from "@/workspace/motion/reduced-motion";
import {
	activeSentenceIdAt,
	findPartAtTime,
	type YoutubeBookPartLink,
	type YoutubeScrollMedia,
	youtubeWatchUrl,
} from "../../shared/youtube";

const PLAYBACK_POLL_MS = 120;
const PART_BOUNDARY_GRACE_MS = 1_800;

export type YoutubePlaybackHandle = {
	readonly seekToMs: (ms: number) => void;
	readonly pauseForWordLookup: () => void;
};

/**
 * Ultra-minimal YouTube video companion synced with a book Scroll:
 * - Zero redundant buttons below the video (YouTube's embed owns play/pause/scrub/speed;
 *   tapping any sentence or paragraph play affordance in the prose syncs the video).
 * - Wide (`>= 58rem`): frameless sticky 16:9 video beside the book column (0 Deck collision).
 * - Stacked (`< 58rem`): flush full-bleed 16:9 video + 16px hairline tuck lip (tap or swipe up);
 *   GPU-slides out of the way with zero scroll jump whenever the Card Deck opens (`deckOpen`).
 * - Silent defaults: pauses automatically on word lookup, gently follows active spoken
 *   sentence while playing (yielding on manual scroll), queues pre-ready seeks, and hands
 *   off exact playback position across sibling chapters.
 */
export function YoutubePlayerDock({
	scrollId,
	media,
	sentences,
	pageTimeSpans,
	siblingParts,
	activeSentenceId,
	deckOpen = false,
	playbackHeld = deckOpen,
	onActiveSentenceChange,
	onPlayingChange,
	onEnsurePositionLoaded,
	onOpenSiblingPart,
	sentenceElementsRef,
	controllerRef,
}: {
	readonly scrollId: string;
	readonly media: YoutubeScrollMedia;
	readonly sentences: readonly TimedSentenceRef[];
	readonly pageTimeSpans?: readonly PageTimeSpan[];
	readonly siblingParts?: readonly YoutubeBookPartLink[];
	readonly activeSentenceId: string | null;
	readonly deckOpen?: boolean;
	/** Any active lookup/inspection overlay (Deck, Cover, Sentence Pill, Gloss) holding playback pause & auto-follow. */
	readonly playbackHeld?: boolean;
	readonly onActiveSentenceChange: (sentenceId: string | null) => void;
	readonly onPlayingChange?: (playing: boolean) => void;
	readonly onEnsurePositionLoaded?: (position: number) => void;
	readonly onOpenSiblingPart?: (
		part: YoutubeBookPartLink,
		markCurrentDone: boolean,
	) => void;
	readonly sentenceElementsRef?: RefObject<Map<string, HTMLParagraphElement>>;
	readonly controllerRef?: RefObject<YoutubePlaybackHandle | null>;
}) {
	const reduceMotion = useDeckReducedMotion();
	const pendingHandoffRef = useRef<PendingStartHandoff | null>(
		consumePendingYoutubeStart(scrollId),
	);
	const initialStartMs =
		pendingHandoffRef.current?.ms ??
		media.partStartMs ??
		sentences[0]?.timeSpan?.startMs ??
		0;

	const dockSlotRef = useRef<HTMLElement>(null);
	const stickySheetRef = useRef<HTMLDivElement>(null);
	const playerHostRef = useRef<HTMLDivElement>(null);
	const playerRef = useRef<YoutubeIframePlayer | null>(null);
	const readyRef = useRef(false);
	const pendingSeekMsRef = useRef<number | null>(null);
	const seekFenceRef = useRef<YoutubeSeekFence | null>(null);
	const pausedForLookupRef = useRef(false);
	const prevPlaybackHeldRef = useRef(playbackHeld);
	const sentencesRef = useRef(sentences);
	sentencesRef.current = sentences;
	const pageTimeSpansRef = useRef(pageTimeSpans);
	pageTimeSpansRef.current = pageTimeSpans;
	const onActiveChangeRef = useRef(onActiveSentenceChange);
	onActiveChangeRef.current = onActiveSentenceChange;
	const onPlayingChangeRef = useRef(onPlayingChange);
	onPlayingChangeRef.current = onPlayingChange;
	const onEnsurePosRef = useRef(onEnsurePositionLoaded);
	onEnsurePosRef.current = onEnsurePositionLoaded;
	const initialStartMsRef = useRef(initialStartMs);
	initialStartMsRef.current = initialStartMs;

	const [playing, setPlaying] = useState(false);
	const updatePlaying = useCallback((next: boolean) => {
		setPlaying(next);
		onPlayingChangeRef.current?.(next);
	}, []);
	const [currentTimeMs, setCurrentTimeMs] = useState(initialStartMs);
	const [detachedByScroll, setDetachedByScroll] = useState(false);
	const [offscreenDirection, setOffscreenDirection] = useState<
		"above" | "below" | null
	>(null);
	const [collapsed, setCollapsed] = useState(false);
	const [stacked, setStacked] = useState(false);
	const [dragOffsetY, setDragOffsetY] = useState(0);
	const [embedError, setEmbedError] = useState<string | null>(null);

	const playingRef = useRef(playing);
	playingRef.current = playing;
	const currentTimeMsRef = useRef(currentTimeMs);
	currentTimeMsRef.current = currentTimeMs;
	const activeSentenceIdRef = useRef(activeSentenceId);
	activeSentenceIdRef.current = activeSentenceId;
	const stackedRef = useRef(stacked);
	stackedRef.current = stacked;
	const programmaticScrollUntilRef = useRef(0);

	const videoHidden = stacked && (collapsed || deckOpen);

	const activeStickyHeader = useCallback(
		() =>
			stackedRef.current && !videoHidden ? stickySheetRef.current : null,
		[videoHidden],
	);

	// Track stacked vs side-by-side layout accurately against `[data-scroll-prose]`.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- observes container layout geometry via ResizeObserver to detect stacked vs side-by-side placement
	useLayoutEffect(() => {
		const slot = dockSlotRef.current;
		if (!slot) return;
		const reader = slot.closest<HTMLElement>('[data-slot="text-reader"]');
		const update = () => setStacked(measureStackedOverProse(slot));
		update();
		if (typeof ResizeObserver === "undefined" || !reader) return;
		const observer = new ResizeObserver(update);
		observer.observe(reader);
		return () => observer.disconnect();
	}, []);

	const syncTimeNow = useCallback((ms: number) => {
		setCurrentTimeMs(ms);
		const list = sentencesRef.current;
		const matched = activeSentenceIdAt(list, ms);
		onActiveChangeRef.current(matched);
		if (matched === null && onEnsurePosRef.current) {
			const missingStart = findUnloadedPageStart(
				ms,
				list,
				pageTimeSpansRef.current,
			);
			if (missingStart !== null) {
				onEnsurePosRef.current(missingStart);
			}
		}
	}, []);

	const syncFromPlayerTime = useCallback(
		(ms: number) => {
			const result = reconcileYoutubeBridgeTime({
				fence: seekFenceRef.current,
				reportedMs: ms,
				nowMs: performance.now(),
			});
			seekFenceRef.current = result.nextFence;
			if (result.accept) {
				syncTimeNow(ms);
			}
		},
		[syncTimeNow],
	);

	// Re-sync active sentence when lazily loaded page sentences mount after a scrub.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- re-evaluates active sentence once lazily loaded page sentences mount
	useEffect(() => {
		const matched = activeSentenceIdAt(sentences, currentTimeMsRef.current);
		if (matched !== null) {
			onActiveChangeRef.current(matched);
		}
	}, [sentences]);

	// Own external YouTube IFrame Player lifecycle for `media.videoId`.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- owns external YouTube IFrame Player lifecycle for media.videoId
	useEffect(() => {
		let cancelled = false;
		readyRef.current = false;
		seekFenceRef.current = null;
		updatePlaying(false);
		setEmbedError(null);
		setDetachedByScroll(false);
		const bootStartMs = initialStartMsRef.current;
		const handoffAutoPlay = pendingHandoffRef.current?.autoPlay ?? false;
		pendingHandoffRef.current = null;
		setCurrentTimeMs(bootStartMs);

		void loadYoutubeIframeApi()
			.then((PlayerCtor) => {
				if (cancelled || !playerHostRef.current) return;
				const mountPoint = document.createElement("div");
				mountPoint.className = "size-full";
				playerHostRef.current.replaceChildren(mountPoint);

				const startSeconds = Math.max(
					0,
					Math.floor(bootStartMs / 1000),
				);
				const instance = new PlayerCtor(mountPoint, {
					videoId: media.videoId,
					playerVars: {
						enablejsapi: 1,
						origin: window.location.origin,
						rel: 0,
						playsinline: 1,
						modestbranding: 1,
						...(startSeconds > 0 ? { start: startSeconds } : {}),
					},
					events: {
						onReady: ({ target }) => {
							if (cancelled) return;
							playerRef.current = target;
							readyRef.current = true;
							const queued = pendingSeekMsRef.current;
							pendingSeekMsRef.current = null;
							if (queued !== null) {
								seekFenceRef.current = {
									targetMs: queued,
									preSeekMs: currentTimeMsRef.current,
									issuedAtMs: performance.now(),
								};
								target.seekTo(queued / 1000, true);
								target.playVideo();
							} else if (handoffAutoPlay) {
								seekFenceRef.current = {
									targetMs: bootStartMs,
									preSeekMs: currentTimeMsRef.current,
									issuedAtMs: performance.now(),
								};
								target.seekTo(bootStartMs / 1000, true);
								target.playVideo();
							}
						},
						onStateChange: ({ data, target }) => {
							if (cancelled) return;
							if (data === YT_PLAYING) {
								pausedForLookupRef.current = false;
								updatePlaying(true);
							} else if (data !== YT_BUFFERING) {
								updatePlaying(false);
							}
							if (data === YT_PLAYING || data === YT_PAUSED) {
								const sec = target.getCurrentTime();
								if (Number.isFinite(sec)) {
									syncFromPlayerTime(
										Math.max(0, Math.round(sec * 1000)),
									);
								}
							}
						},
						onError: ({ data }) => {
							if (cancelled) return;
							updatePlaying(false);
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
			readyRef.current = false;
			seekFenceRef.current = null;
			pausedForLookupRef.current = false;
			onPlayingChangeRef.current?.(false);
			const current = playerRef.current;
			playerRef.current = null;
			try {
				current?.destroy();
			} catch {
				// Ignore teardown errors from unloaded iframes.
			}
			playerHostRef.current?.replaceChildren();
		};
	}, [media.videoId, syncFromPlayerTime, updatePlaying]);

	// Poll external YouTube iframe currentTime while playing.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- polls external YouTube iframe currentTime while playing
	useEffect(() => {
		if (!playing) {
			setOffscreenDirection(null);
			return;
		}
		const timer = window.setInterval(() => {
			const player = playerRef.current;
			if (!player) return;
			try {
				const seconds = player.getCurrentTime();
				if (Number.isFinite(seconds)) {
					syncFromPlayerTime(Math.max(0, Math.round(seconds * 1000)));
				}
			} catch {
				// Ignore transient iframe bridge reads during unload.
			}
			const activeId = activeSentenceIdRef.current;
			const el = activeId
				? sentenceElementsRef?.current.get(activeId)
				: undefined;
			setOffscreenDirection(
				measureOffscreenDirection(el, activeStickyHeader()),
			);
		}, PLAYBACK_POLL_MS);
		return () => window.clearInterval(timer);
	}, [activeStickyHeader, playing, sentenceElementsRef, syncFromPlayerTime]);

	// Yield gentle auto-follow if the reader manually scrolls the transcript.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- listens for manual wheel/touch scrolls on host scroller while playing
	useEffect(() => {
		if (!playing) return;
		const scroller =
			dockSlotRef.current?.closest<HTMLElement>("[data-scroller]");
		if (!scroller) return;
		const onManualScroll = () => {
			if (performance.now() < programmaticScrollUntilRef.current) return;
			setDetachedByScroll(true);
		};
		scroller.addEventListener("wheel", onManualScroll, { passive: true });
		scroller.addEventListener("touchmove", onManualScroll, {
			passive: true,
		});
		return () => {
			scroller.removeEventListener("wheel", onManualScroll);
			scroller.removeEventListener("touchmove", onManualScroll);
		};
	}, [playing]);

	// Gently scroll to follow the active spoken sentence unless the reader scrolled away.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- scrolls the host scroller gently to follow the active spoken sentence
	useEffect(() => {
		if (detachedByScroll || !playing || !activeSentenceId || playbackHeld) {
			return;
		}
		const element = sentenceElementsRef?.current.get(activeSentenceId);
		if (!element) return;
		programmaticScrollUntilRef.current = performance.now() + 700;
		scrollSentenceIntoFollowBand(
			element,
			activeStickyHeader(),
			reduceMotion,
		);
	}, [
		activeSentenceId,
		activeStickyHeader,
		detachedByScroll,
		playbackHeld,
		playing,
		reduceMotion,
		sentenceElementsRef,
	]);

	const seekToMs = useCallback(
		(ms: number) => {
			const clamped = Math.max(0, Math.round(ms));
			const preSeekMs = currentTimeMsRef.current;
			seekFenceRef.current = {
				targetMs: clamped,
				preSeekMs,
				issuedAtMs: performance.now(),
			};
			pausedForLookupRef.current = false;
			syncTimeNow(clamped);
			setDetachedByScroll(false);
			setOffscreenDirection(null);
			if (embedError) return;
			const player = playerRef.current;
			if (!player || !readyRef.current) {
				pendingSeekMsRef.current = clamped;
				return;
			}
			try {
				player.seekTo(clamped / 1000, true);
				player.playVideo();
			} catch {
				pendingSeekMsRef.current = clamped;
			}
		},
		[embedError, syncTimeNow],
	);

	// Pause playback on unit click and remember to resume once all lookup panes close.
	const pauseForWordLookup = useCallback(() => {
		const player = playerRef.current;
		if (!player) return;
		if (!isYoutubePlayerActive(player, playingRef.current)) return;
		pausedForLookupRef.current = true;
		try {
			player.pauseVideo();
		} catch {
			// Ignore transient pause errors.
		}
	}, []);

	const togglePlayback = useCallback(() => {
		if (embedError) return;
		const player = playerRef.current;
		if (!player || !readyRef.current) {
			pendingSeekMsRef.current = currentTimeMsRef.current;
			return;
		}
		const active = isYoutubePlayerActive(player, playingRef.current);
		pausedForLookupRef.current = false;
		try {
			if (active) {
				player.pauseVideo();
			} else {
				player.playVideo();
			}
		} catch {
			// Ignore transient toggle errors.
		}
	}, [embedError]);

	// Make Space always toggle Play/Pause while reading a synced video Scroll
	// (prevents focused sentence/paragraph play buttons from replaying, and prevents page scroll).
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- attaches window capture-phase Space play/pause shortcut for the active YouTube player
	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key !== " " && event.code !== "Space") return;
			if (shouldIgnoreSpaceToggle(event)) return;
			event.preventDefault();
			event.stopPropagation();
			if (event.repeat) return;
			togglePlayback();
		};
		window.addEventListener("keydown", onKeyDown, { capture: true });
		return () =>
			window.removeEventListener("keydown", onKeyDown, { capture: true });
	}, [togglePlayback]);

	// Automatically resume video when all Deck/Cover/Lift/Gloss overlays close after an auto-pause.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- resumes external YouTube IFrame Player playback once lookup overlays close
	useEffect(() => {
		const wasHeld = prevPlaybackHeldRef.current;
		prevPlaybackHeldRef.current = playbackHeld;
		if (!wasHeld || playbackHeld || !pausedForLookupRef.current) return;
		pausedForLookupRef.current = false;
		const player = playerRef.current;
		if (!player || !readyRef.current || embedError) return;
		try {
			player.playVideo();
		} catch {
			// Ignore transient resume errors.
		}
	}, [embedError, playbackHeld]);

	useImperativeHandle(
		controllerRef,
		() => ({ seekToMs, pauseForWordLookup }),
		[seekToMs, pauseForWordLookup],
	);

	function handleJumpBackToActive() {
		setDetachedByScroll(false);
		setOffscreenDirection(null);
		if (!activeSentenceId) return;
		const element = sentenceElementsRef?.current.get(activeSentenceId);
		if (!element) return;
		programmaticScrollUntilRef.current = performance.now() + 700;
		scrollSentenceIntoFollowBand(
			element,
			activeStickyHeader(),
			reduceMotion,
		);
	}

	function handleOpenSibling(part: YoutubeBookPartLink, pastEnd: boolean) {
		pausedForLookupRef.current = false;
		setPendingYoutubeStart(
			part.scrollId,
			currentTimeMsRef.current,
			playingRef.current,
		);
		onOpenSiblingPart?.(part, pastEnd);
	}

	const siblingSuggestion = useMemo(() => {
		if (!siblingParts || siblingParts.length <= 1) return null;
		const partStart = media.partStartMs;
		const partEnd = media.partEndMs;
		if (partStart === undefined || partEnd === undefined) return null;
		const pastEnd = currentTimeMs > partEnd + PART_BOUNDARY_GRACE_MS;
		const beforeStart = currentTimeMs < partStart - PART_BOUNDARY_GRACE_MS;
		if (!pastEnd && !beforeStart) return null;
		const target = findPartAtTime(siblingParts, currentTimeMs);
		if (!target || target.scrollId === scrollId) return null;
		return { part: target, pastEnd };
	}, [
		siblingParts,
		media.partStartMs,
		media.partEndMs,
		currentTimeMs,
		scrollId,
	]);

	const watchHref = youtubeWatchUrl(media.videoId, currentTimeMs);
	const showSyncPill =
		playing && detachedByScroll && offscreenDirection !== null && !deckOpen;

	if (embedError) {
		return (
			<aside
				ref={dockSlotRef}
				aria-label="Synced video player"
				data-slot="youtube-player-dock"
				lang="en"
				dir="ltr"
				className="@min-[58rem]:order-2 @min-[58rem]:sticky @min-[58rem]:top-6 @min-[58rem]:self-start"
			>
				<EmbedErrorStrip message={embedError} watchHref={watchHref} />
			</aside>
		);
	}

	const showFloatingFooter =
		stacked && !deckOpen && (collapsed || showSyncPill);

	return (
		<>
			<YoutubePlayerSheet
				dockSlotRef={dockSlotRef}
				stickySheetRef={stickySheetRef}
				playerHostRef={playerHostRef}
				stacked={stacked}
				collapsed={collapsed}
				videoHidden={videoHidden}
				reduceMotion={reduceMotion}
				dragOffsetY={dragOffsetY}
				currentTimeMs={currentTimeMs}
				offscreenDirection={offscreenDirection}
				showSyncPill={showSyncPill}
				siblingSuggestion={siblingSuggestion}
				onDragOffsetChange={setDragOffsetY}
				onCollapse={() => setCollapsed(true)}
				onJumpBack={handleJumpBackToActive}
				onOpenSibling={
					onOpenSiblingPart ? handleOpenSibling : undefined
				}
			/>

			<StackedFloatingFooter
				visible={showFloatingFooter}
				collapsed={collapsed}
				playing={playing}
				currentTimeMs={currentTimeMs}
				offscreenDirection={offscreenDirection}
				showSyncPill={showSyncPill}
				siblingSuggestion={siblingSuggestion}
				onJumpBack={handleJumpBackToActive}
				onOpenSibling={
					onOpenSiblingPart ? handleOpenSibling : undefined
				}
				onRestore={() => setCollapsed(false)}
			/>
		</>
	);
}
