import type { SentenceTimeSpan } from "../../shared/youtube";

/** Minimal subset of the official YouTube IFrame Player API we drive. */
export type YoutubeIframePlayer = {
	playVideo: () => void;
	pauseVideo: () => void;
	seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
	getCurrentTime: () => number;
	getPlayerState: () => number;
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
	};
	onYouTubeIframeAPIReady?: () => void;
};

export const YT_PLAYING = 1;
export const YT_PAUSED = 2;
export const YT_BUFFERING = 3;
const YT_IFRAME_API_URL = "https://www.youtube.com/iframe_api";
const PENDING_HANDOFF_TTL_MS = 12_000;
const SEEK_FENCE_TIMEOUT_MS = 2_500;
const SEEK_FORWARD_ARRIVAL_MS = 2_500;
const SEEK_KEYFRAME_LEAD_IN_MS = 1_500;
const SEEK_STALE_PRE_WINDOW_MS = 2_500;
const SEEK_RAPID_RETARGET_GUARD_MS = 600;

/**
 * Authoritative seek fence held briefly after a user-initiated `seekTo` while
 * YouTube's cross-origin IFrame `postMessage` bridge catches up.
 */
export type YoutubeSeekFence = {
	readonly targetMs: number;
	readonly preSeekMs: number;
	readonly issuedAtMs: number;
};

/**
 * Reconciles an incoming YouTube IFrame `getCurrentTime()` sample against an
 * active seek fence so stale pre-seek echoes, keyframe lead-in undershoots,
 * rapid double-seeks, or buffering `0` blips never flicker the active sentence
 * back to the previous cue.
 */
export function reconcileYoutubeBridgeTime({
	fence,
	reportedMs,
	nowMs,
}: {
	readonly fence: YoutubeSeekFence | null;
	readonly reportedMs: number;
	readonly nowMs: number;
}): {
	readonly accept: boolean;
	readonly nextFence: YoutubeSeekFence | null;
} {
	if (!fence) return { accept: true, nextFence: null };
	const elapsed = nowMs - fence.issuedAtMs;
	if (elapsed >= SEEK_FENCE_TIMEOUT_MS) {
		return { accept: true, nextFence: null };
	}
	if (
		reportedMs >= fence.targetMs &&
		reportedMs <= fence.targetMs + SEEK_FORWARD_ARRIVAL_MS
	) {
		return { accept: true, nextFence: null };
	}
	if (
		reportedMs >= fence.targetMs - SEEK_KEYFRAME_LEAD_IN_MS &&
		reportedMs < fence.targetMs
	) {
		return { accept: false, nextFence: fence };
	}
	const nearPreSeek =
		reportedMs >= fence.preSeekMs - 500 &&
		reportedMs <= fence.preSeekMs + SEEK_STALE_PRE_WINDOW_MS;
	const zeroResetNoise = reportedMs === 0 && fence.targetMs > 1_500;
	if (
		nearPreSeek ||
		zeroResetNoise ||
		elapsed < SEEK_RAPID_RETARGET_GUARD_MS
	) {
		return { accept: false, nextFence: fence };
	}
	return { accept: true, nextFence: null };
}

let iframeApiPromise: Promise<YoutubeIframePlayerConstructor> | null = null;

export type PendingStartHandoff = {
	readonly ms: number;
	readonly autoPlay: boolean;
	readonly at: number;
};

const pendingStartByScrollId = new Map<string, PendingStartHandoff>();

/** Records a cross-chapter handoff so switching parts lands at the exact playback time. */
export function setPendingYoutubeStart(
	scrollId: string,
	ms: number,
	autoPlay: boolean,
): void {
	pendingStartByScrollId.set(scrollId, {
		ms: Math.max(0, Math.round(ms)),
		autoPlay,
		at: Date.now(),
	});
}

export function consumePendingYoutubeStart(
	scrollId: string,
): PendingStartHandoff | null {
	const entry = pendingStartByScrollId.get(scrollId);
	if (!entry) return null;
	pendingStartByScrollId.delete(scrollId);
	if (Date.now() - entry.at > PENDING_HANDOFF_TTL_MS) return null;
	return entry;
}

export function loadYoutubeIframeApi(): Promise<YoutubeIframePlayerConstructor> {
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

/** Resets cached loader and handoff state for unit tests using mocked `window.YT`. */
export function resetYoutubeIframeApiLoaderForTests(): void {
	iframeApiPromise = null;
	pendingStartByScrollId.clear();
}

export type TimedSentenceRef = {
	readonly sentenceId: string;
	readonly position: number;
	readonly timeSpan?: SentenceTimeSpan;
};

export type PageTimeSpan = {
	readonly start: number;
	readonly end: number;
	readonly startMs: number;
	readonly endMs: number;
};

export function isYoutubePlayerActive(
	player: YoutubeIframePlayer,
	playingFallback: boolean,
): boolean {
	let state: number | null = null;
	try {
		state = player.getPlayerState?.() ?? null;
	} catch {
		state = null;
	}
	return playingFallback || state === YT_PLAYING || state === YT_BUFFERING;
}

const SPACE_IGNORE_SELECTOR = [
	"input",
	"textarea",
	"select",
	'[contenteditable=""]',
	'[contenteditable="true"]',
	'[contenteditable="plaintext-only"]',
	'[role="textbox"]',
	'[role="combobox"]',
	'[role="dialog"]',
	'[role="alertdialog"]',
	'[role="menu"]',
	'[role="listbox"]',
	"[data-nav-popover]",
].join(", ");

export function shouldIgnoreSpaceToggle(event: KeyboardEvent): boolean {
	if (
		event.defaultPrevented ||
		event.metaKey ||
		event.ctrlKey ||
		event.altKey ||
		event.shiftKey ||
		event.isComposing
	) {
		return true;
	}
	if (document.querySelector("[data-swiping]")) {
		return true;
	}
	const target =
		event.target instanceof Element ? event.target : document.activeElement;
	return Boolean(target?.closest(SPACE_IGNORE_SELECTOR));
}

export function embedErrorMessage(code: number): string {
	if (code === 101 || code === 150) {
		return "Embedded playback disabled by creator.";
	}
	return "Embedded YouTube playback isn’t available right now.";
}

/**
 * Checks whether the untransformed dock layout slot overlaps the prose column
 * horizontally (stacked mobile/portrait mode) vs sitting beside it on desktop.
 */
export function measureStackedOverProse(dockSlot: HTMLElement | null): boolean {
	if (!dockSlot) return false;
	const reader = dockSlot.closest<HTMLElement>('[data-slot="text-reader"]');
	const prose = reader?.querySelector<HTMLElement>("[data-scroll-prose]");
	if (!prose) return false;
	const dockRect = dockSlot.getBoundingClientRect();
	const proseRect = prose.getBoundingClientRect();
	if (dockRect.width === 0 || proseRect.width === 0) return false;
	return (
		dockRect.left < proseRect.right - 8 &&
		dockRect.right > proseRect.left + 8
	);
}

function visibleBandOf(
	scroller: HTMLElement,
	stickyHeader: HTMLElement | null,
): {
	readonly topEdge: number;
	readonly bottomEdge: number;
	readonly clearance: number;
} {
	const scrollerRect = scroller.getBoundingClientRect();
	const clearance = stickyHeader
		? stickyHeader.getBoundingClientRect().height
		: 0;
	return {
		topEdge: scrollerRect.top + clearance + 20,
		bottomEdge: scrollerRect.bottom - 88,
		clearance,
	};
}

export function scrollSentenceIntoFollowBand(
	element: HTMLElement,
	stickyHeader: HTMLElement | null,
	reduceMotion: boolean,
): void {
	const scroller = element.closest<HTMLElement>("[data-scroller]");
	if (!scroller) return;
	const scrollerRect = scroller.getBoundingClientRect();
	const elRect = element.getBoundingClientRect();
	const { topEdge, bottomEdge, clearance } = visibleBandOf(
		scroller,
		stickyHeader,
	);
	if (elRect.top >= topEdge && elRect.bottom <= bottomEdge) return;
	const targetTop =
		scroller.scrollTop + (elRect.top - scrollerRect.top) - clearance - 48;
	scroller.scrollTo({
		top: Math.max(0, targetTop),
		behavior: reduceMotion ? "auto" : "smooth",
	});
}

export function measureOffscreenDirection(
	element: HTMLElement | undefined,
	stickyHeader: HTMLElement | null,
): "above" | "below" | null {
	if (!element) return null;
	const scroller = element.closest<HTMLElement>("[data-scroller]");
	if (!scroller) return null;
	const elRect = element.getBoundingClientRect();
	const { topEdge, bottomEdge } = visibleBandOf(scroller, stickyHeader);
	if (elRect.bottom < topEdge) return "above";
	if (elRect.top > bottomEdge) return "below";
	return null;
}

export function findUnloadedPageStart(
	ms: number,
	list: readonly TimedSentenceRef[],
	spans: readonly PageTimeSpan[] | undefined,
): number | null {
	if (!spans || spans.length === 0) return null;
	const targetPage = spans.find(
		(p) => ms >= p.startMs - 700 && ms <= p.endMs + 700,
	);
	if (!targetPage) return null;
	const alreadyLoaded = list.some(
		(s) => s.position >= targetPage.start && s.position < targetPage.end,
	);
	return alreadyLoaded ? null : targetPage.start;
}
