import { type ConvexReactClient, useConvex } from "convex/react";
import { useCallback, useSyncExternalStore } from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { visitorErrorMessage } from "@/lib/visitor-error";
import { api } from "../../convex/_generated/api";
import {
	normalizeTtsText,
	type TtsLanguage,
	type TtsScope,
	ttsCacheKey,
} from "../../shared/spoken-citation";

export type TtsPlaybackStatus = "idle" | "loading" | "playing" | "error";

export const SENTENCE_TTS_TONE_CLASSES: Readonly<
	Record<TtsPlaybackStatus, string>
> = {
	idle: "text-ink-faint opacity-30 group-hover/s:opacity-100",
	loading: "text-ink-muted opacity-100",
	playing: "bg-raised text-link opacity-100",
	error: "text-destructive opacity-100",
};

export const SENTENCE_TTS_BUTTON_CLASS =
	"relative ms-1 me-0.5 inline-flex size-[1.15em] shrink-0 cursor-pointer touch-manipulation select-none items-center justify-center rounded-sm border-0 bg-transparent p-0 align-[-0.18em] transition-[opacity,color,background-color] duration-150 after:absolute after:-inset-1.5 after:content-[''] hover:bg-raised hover:text-ink focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 motion-reduce:transition-none [&_svg]:size-[0.78em] [&_svg]:stroke-[1.85]";

export function ttsControlLabel(
	status: TtsPlaybackStatus,
	subject: string,
): string {
	if (status === "playing") return `Stop speaking ${subject}`;
	if (status === "loading") return `Loading audio for ${subject}`;
	return `Listen to ${subject}`;
}

export type TtsRequest = {
	readonly language: TtsLanguage;
	readonly scope: TtsScope;
	readonly text: string;
};

type TtsPlaybackState = {
	readonly activeKey: string | null;
	readonly status: TtsPlaybackStatus;
	readonly error: string | null;
};

const IDLE_STATE: TtsPlaybackState = Object.freeze({
	activeKey: null,
	status: "idle",
	error: null,
});

const MAX_URL_CACHE_ENTRIES = 500;
const urlCache = new Map<string, string>();
const listeners = new Set<() => void>();

let currentState: TtsPlaybackState = IDLE_STATE;
let audioElement: HTMLAudioElement | null = null;
let playbackSeq = 0;

function emitState(next: TtsPlaybackState): void {
	if (
		currentState.activeKey === next.activeKey &&
		currentState.status === next.status &&
		currentState.error === next.error
	) {
		return;
	}
	currentState = next;
	for (const listener of listeners) {
		listener();
	}
}

function subscribeTtsState(listener: () => void): () => void {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

function getTtsState(): TtsPlaybackState {
	return currentState;
}

function getServerTtsState(): TtsPlaybackState {
	return IDLE_STATE;
}

function writeUrlCache(key: string, url: string): void {
	if (urlCache.size >= MAX_URL_CACHE_ENTRIES && !urlCache.has(key)) {
		const oldest = urlCache.keys().next().value;
		if (oldest !== undefined) urlCache.delete(oldest);
	}
	urlCache.set(key, url);
}

function getAudioElement(): HTMLAudioElement | null {
	if (typeof Audio === "undefined") return null;
	if (!audioElement) {
		audioElement = new Audio();
		audioElement.preload = "auto";
	}
	return audioElement;
}

function pauseActiveAudio(): void {
	if (!audioElement) return;
	audioElement.onended = null;
	audioElement.onerror = null;
	audioElement.pause();
	try {
		audioElement.currentTime = 0;
	} catch {
		// Some browsers reject seeking before metadata loads.
	}
}

function stopPlayback(): void {
	playbackSeq += 1;
	pauseActiveAudio();
	emitState(IDLE_STATE);
}

function isErrorNamed(cause: unknown, name: string): boolean {
	return (
		typeof cause === "object" &&
		cause !== null &&
		"name" in cause &&
		cause.name === name
	);
}

function startAudioPlayback(
	key: string,
	url: string,
	seq: number,
	options: {
		readonly auto: boolean;
		readonly fromCache: boolean;
		readonly onCachedUrlFailed?: () => void;
	},
): void {
	if (seq !== playbackSeq) return;
	const audio = getAudioElement();
	if (!audio) {
		emitState({
			activeKey: key,
			status: "error",
			error: "Audio playback is unavailable in this browser.",
		});
		return;
	}

	pauseActiveAudio();
	emitState({ activeKey: key, status: "loading", error: null });

	audio.onended = () => {
		if (seq !== playbackSeq) return;
		emitState(IDLE_STATE);
	};
	audio.onerror = () => {
		if (seq !== playbackSeq) return;
		if (options.fromCache && options.onCachedUrlFailed) {
			urlCache.delete(key);
			options.onCachedUrlFailed();
			return;
		}
		emitState({
			activeKey: key,
			status: "error",
			error: "Audio playback failed.",
		});
	};

	audio.src = url;
	try {
		audio.currentTime = 0;
	} catch {
		// Ignore seek errors before metadata arrives.
	}

	const playPromise = audio.play();
	void Promise.resolve(playPromise).then(
		() => {
			if (seq !== playbackSeq) return;
			if (!audio.ended) {
				emitState({ activeKey: key, status: "playing", error: null });
			}
		},
		(cause: unknown) => {
			if (seq !== playbackSeq) return;
			if (isErrorNamed(cause, "AbortError")) {
				emitState(IDLE_STATE);
				return;
			}
			if (isErrorNamed(cause, "NotAllowedError")) {
				emitState({
					activeKey: key,
					status: "error",
					error: options.auto
						? "Browser blocked automatic audio. Click the speaker to listen."
						: "Browser blocked audio playback. Click the speaker again to play.",
				});
				return;
			}
			if (options.fromCache && options.onCachedUrlFailed) {
				urlCache.delete(key);
				options.onCachedUrlFailed();
				return;
			}
			emitState({
				activeKey: key,
				status: "error",
				error: "Audio could not be played right now.",
			});
		},
	);
}

async function fetchAndPlay(
	convex: ConvexReactClient,
	visitorId: string,
	request: TtsRequest,
	key: string,
	seq: number,
	auto: boolean,
): Promise<void> {
	if (seq !== playbackSeq) return;
	emitState({ activeKey: key, status: "loading", error: null });

	try {
		const result = await convex.action(api.ttsActions.synthesize, {
			visitorId,
			language: request.language,
			scope: request.scope,
			text: request.text,
		});
		if (result.kind === "Rejected") {
			if (seq === playbackSeq) {
				emitState({
					activeKey: key,
					status: "error",
					error: result.message,
				});
			}
			return;
		}
		writeUrlCache(key, result.url);
		if (seq !== playbackSeq) return;
		startAudioPlayback(key, result.url, seq, { auto, fromCache: false });
	} catch (cause) {
		if (seq !== playbackSeq) return;
		emitState({
			activeKey: key,
			status: "error",
			error: visitorErrorMessage(
				cause,
				"Audio pronunciation could not be loaded.",
			),
		});
	}
}

async function playTts(
	convex: ConvexReactClient,
	visitorId: string,
	request: TtsRequest,
	options: { readonly auto?: boolean } = {},
): Promise<void> {
	const normalized = normalizeTtsText(request.text);
	if (normalized.length === 0) return;

	const normalizedRequest: TtsRequest = { ...request, text: normalized };
	const key = ttsCacheKey(
		normalizedRequest.language,
		normalizedRequest.scope,
		normalized,
	);
	const auto = options.auto ?? false;

	if (
		auto &&
		currentState.activeKey === key &&
		(currentState.status === "loading" || currentState.status === "playing")
	) {
		return;
	}

	const seq = ++playbackSeq;
	pauseActiveAudio();

	// Play cached URLs synchronously before awaiting so strict browsers keep user-gesture activation.
	const cachedUrl = urlCache.get(key);
	if (cachedUrl) {
		startAudioPlayback(key, cachedUrl, seq, {
			auto,
			fromCache: true,
			onCachedUrlFailed: () => {
				void fetchAndPlay(
					convex,
					visitorId,
					normalizedRequest,
					key,
					seq,
					auto,
				);
			},
		});
		return;
	}

	await fetchAndPlay(convex, visitorId, normalizedRequest, key, seq, auto);
}

async function toggleTts(
	convex: ConvexReactClient,
	visitorId: string,
	request: TtsRequest,
): Promise<void> {
	const normalized = normalizeTtsText(request.text);
	if (normalized.length === 0) return;
	const key = ttsCacheKey(request.language, request.scope, normalized);
	if (
		currentState.activeKey === key &&
		(currentState.status === "loading" || currentState.status === "playing")
	) {
		stopPlayback();
		return;
	}
	await playTts(convex, visitorId, { ...request, text: normalized });
}

/**
 * Shared singleton TTS audio player backed by Convex cached synthesis and an
 * in-memory URL cache. Safely reports `available: false` outside a ConvexProvider.
 */
export function useTtsPlayer() {
	const convex: ConvexReactClient | undefined = useConvex();
	const visitorId = useAnonymousVisitorId();
	const state = useSyncExternalStore(
		subscribeTtsState,
		getTtsState,
		getServerTtsState,
	);

	const play = useCallback(
		async (request: TtsRequest, options?: { readonly auto?: boolean }) => {
			if (!convex) return;
			await playTts(convex, visitorId, request, options);
		},
		[convex, visitorId],
	);

	const toggle = useCallback(
		async (request: TtsRequest) => {
			if (!convex) return;
			await toggleTts(convex, visitorId, request);
		},
		[convex, visitorId],
	);

	const stop = useCallback(() => {
		stopPlayback();
	}, []);

	const statusFor = useCallback(
		(request: TtsRequest): TtsPlaybackStatus => {
			const normalized = normalizeTtsText(request.text);
			if (normalized.length === 0) return "idle";
			const key = ttsCacheKey(
				request.language,
				request.scope,
				normalized,
			);
			return state.activeKey === key ? state.status : "idle";
		},
		[state.activeKey, state.status],
	);

	const errorFor = useCallback(
		(request: TtsRequest): string | null => {
			const normalized = normalizeTtsText(request.text);
			if (normalized.length === 0) return null;
			const key = ttsCacheKey(
				request.language,
				request.scope,
				normalized,
			);
			return state.activeKey === key && state.status === "error"
				? state.error
				: null;
		},
		[state.activeKey, state.error, state.status],
	);

	return {
		available: convex !== undefined,
		activeKey: state.activeKey,
		status: state.status,
		error: state.error,
		play,
		toggle,
		stop,
		statusFor,
		errorFor,
	} as const;
}
