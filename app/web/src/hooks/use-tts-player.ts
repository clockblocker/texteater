import { RegistryContext, useAtomValue } from "@effect/atom-react";
import { type ConvexReactClient, useConvex } from "convex/react";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { useCallback, useContext } from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { visitorErrorMessage } from "@/lib/visitor-error";
import { api } from "../../convex/_generated/api";
import {
	normalizeTtsText,
	type TtsLanguage,
	type TtsScope,
	ttsCacheKey,
} from "../../shared/spoken-citation";
import {
	IDLE_TTS_PLAYBACK_STATE,
	type TtsPlaybackState,
	type TtsPlaybackStatus,
	ttsPlaybackStateAtom,
} from "./tts-player-atoms";

export type { TtsPlaybackStatus };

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

type TtsPlayerRuntime = {
	readonly urlCache: Map<string, string>;
	audioElement: HTMLAudioElement | null;
	playbackSeq: number;
};

const MAX_URL_CACHE_ENTRIES = 500;
const runtimesByRegistry = new WeakMap<
	AtomRegistry.AtomRegistry,
	TtsPlayerRuntime
>();

function runtimeFor(registry: AtomRegistry.AtomRegistry): TtsPlayerRuntime {
	let runtime = runtimesByRegistry.get(registry);
	if (!runtime) {
		runtime = {
			urlCache: new Map<string, string>(),
			audioElement: null,
			playbackSeq: 0,
		};
		runtimesByRegistry.set(registry, runtime);
	}
	return runtime;
}

function setPlaybackState(
	registry: AtomRegistry.AtomRegistry,
	next: TtsPlaybackState,
): void {
	const current = registry.get(ttsPlaybackStateAtom);
	if (
		current.activeKey === next.activeKey &&
		current.activeScope === next.activeScope &&
		current.status === next.status &&
		current.error === next.error
	) {
		return;
	}
	registry.set(ttsPlaybackStateAtom, next);
}

function writeUrlCache(
	runtime: TtsPlayerRuntime,
	key: string,
	url: string,
): void {
	if (
		runtime.urlCache.size >= MAX_URL_CACHE_ENTRIES &&
		!runtime.urlCache.has(key)
	) {
		const oldest = runtime.urlCache.keys().next().value;
		if (oldest !== undefined) runtime.urlCache.delete(oldest);
	}
	runtime.urlCache.set(key, url);
}

function getAudioElement(runtime: TtsPlayerRuntime): HTMLAudioElement | null {
	if (typeof Audio === "undefined") return null;
	if (!runtime.audioElement) {
		runtime.audioElement = new Audio();
		runtime.audioElement.preload = "auto";
	}
	return runtime.audioElement;
}

function pauseActiveAudio(runtime: TtsPlayerRuntime): void {
	const audio = runtime.audioElement;
	if (!audio) return;
	audio.onended = null;
	audio.onerror = null;
	audio.pause();
	try {
		audio.currentTime = 0;
	} catch {
		// Some browsers reject seeking before metadata loads.
	}
}

function stopPlayback(
	runtime: TtsPlayerRuntime,
	registry: AtomRegistry.AtomRegistry,
): void {
	runtime.playbackSeq += 1;
	pauseActiveAudio(runtime);
	setPlaybackState(registry, IDLE_TTS_PLAYBACK_STATE);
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
	runtime: TtsPlayerRuntime,
	registry: AtomRegistry.AtomRegistry,
	key: string,
	scope: TtsScope,
	url: string,
	seq: number,
	options: {
		readonly auto: boolean;
		readonly fromCache: boolean;
		readonly onCachedUrlFailed?: () => void;
	},
): void {
	if (seq !== runtime.playbackSeq) return;
	const audio = getAudioElement(runtime);
	if (!audio) {
		setPlaybackState(registry, {
			activeKey: key,
			activeScope: scope,
			status: "error",
			error: "Audio playback is unavailable in this browser.",
		});
		return;
	}

	pauseActiveAudio(runtime);
	setPlaybackState(registry, {
		activeKey: key,
		activeScope: scope,
		status: "loading",
		error: null,
	});

	let retried = false;
	const retryCachedUrl = (): boolean => {
		if (!options.fromCache || !options.onCachedUrlFailed) return false;
		if (retried) return true;
		retried = true;
		runtime.urlCache.delete(key);
		pauseActiveAudio(runtime);
		options.onCachedUrlFailed();
		return true;
	};

	audio.onended = () => {
		if (retried || seq !== runtime.playbackSeq) return;
		setPlaybackState(registry, IDLE_TTS_PLAYBACK_STATE);
	};
	audio.onerror = () => {
		if (retried || seq !== runtime.playbackSeq) return;
		if (retryCachedUrl()) return;
		setPlaybackState(registry, {
			activeKey: key,
			activeScope: scope,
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
			if (retried || seq !== runtime.playbackSeq) return;
			if (!audio.ended) {
				setPlaybackState(registry, {
					activeKey: key,
					activeScope: scope,
					status: "playing",
					error: null,
				});
			}
		},
		(cause: unknown) => {
			if (retried || seq !== runtime.playbackSeq) return;
			if (isErrorNamed(cause, "AbortError")) {
				setPlaybackState(registry, IDLE_TTS_PLAYBACK_STATE);
				return;
			}
			if (isErrorNamed(cause, "NotAllowedError")) {
				setPlaybackState(registry, {
					activeKey: key,
					activeScope: scope,
					status: "error",
					error: options.auto
						? "Browser blocked automatic audio. Click the speaker to listen."
						: "Browser blocked audio playback. Click the speaker again to play.",
				});
				return;
			}
			if (retryCachedUrl()) return;
			setPlaybackState(registry, {
				activeKey: key,
				activeScope: scope,
				status: "error",
				error: "Audio could not be played right now.",
			});
		},
	);
}

async function fetchAndPlay(
	runtime: TtsPlayerRuntime,
	registry: AtomRegistry.AtomRegistry,
	convex: ConvexReactClient,
	visitorId: string,
	request: TtsRequest,
	key: string,
	seq: number,
	auto: boolean,
): Promise<void> {
	if (seq !== runtime.playbackSeq) return;
	setPlaybackState(registry, {
		activeKey: key,
		activeScope: request.scope,
		status: "loading",
		error: null,
	});

	try {
		const result = await convex.action(api.ttsActions.synthesize, {
			visitorId,
			language: request.language,
			scope: request.scope,
			text: request.text,
		});
		if (result.kind === "Rejected") {
			if (seq === runtime.playbackSeq) {
				setPlaybackState(registry, {
					activeKey: key,
					activeScope: request.scope,
					status: "error",
					error: result.message,
				});
			}
			return;
		}
		writeUrlCache(runtime, key, result.url);
		if (seq !== runtime.playbackSeq) return;
		startAudioPlayback(
			runtime,
			registry,
			key,
			request.scope,
			result.url,
			seq,
			{ auto, fromCache: false },
		);
	} catch (cause) {
		if (seq !== runtime.playbackSeq) return;
		setPlaybackState(registry, {
			activeKey: key,
			activeScope: request.scope,
			status: "error",
			error: visitorErrorMessage(
				cause,
				"Audio pronunciation could not be loaded.",
			),
		});
	}
}

async function playTts(
	runtime: TtsPlayerRuntime,
	registry: AtomRegistry.AtomRegistry,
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
	const current = registry.get(ttsPlaybackStateAtom);

	if (
		auto &&
		current.activeKey === key &&
		(current.status === "loading" || current.status === "playing")
	) {
		return;
	}

	const seq = ++runtime.playbackSeq;
	pauseActiveAudio(runtime);

	// Play cached URLs synchronously before awaiting so strict browsers keep user-gesture activation.
	const cachedUrl = runtime.urlCache.get(key);
	if (cachedUrl) {
		startAudioPlayback(
			runtime,
			registry,
			key,
			normalizedRequest.scope,
			cachedUrl,
			seq,
			{
				auto,
				fromCache: true,
				onCachedUrlFailed: () => {
					const retrySeq = ++runtime.playbackSeq;
					void fetchAndPlay(
						runtime,
						registry,
						convex,
						visitorId,
						normalizedRequest,
						key,
						retrySeq,
						auto,
					);
				},
			},
		);
		return;
	}

	await fetchAndPlay(
		runtime,
		registry,
		convex,
		visitorId,
		normalizedRequest,
		key,
		seq,
		auto,
	);
}

async function toggleTts(
	runtime: TtsPlayerRuntime,
	registry: AtomRegistry.AtomRegistry,
	convex: ConvexReactClient,
	visitorId: string,
	request: TtsRequest,
): Promise<void> {
	const normalized = normalizeTtsText(request.text);
	if (normalized.length === 0) return;
	const key = ttsCacheKey(request.language, request.scope, normalized);
	const current = registry.get(ttsPlaybackStateAtom);
	if (
		current.activeKey === key &&
		(current.status === "loading" || current.status === "playing")
	) {
		stopPlayback(runtime, registry);
		return;
	}
	await playTts(runtime, registry, convex, visitorId, {
		...request,
		text: normalized,
	});
}

/**
 * Shared TTS audio player backed by Effect atoms (`ttsPlaybackStateAtom`),
 * Convex cached synthesis, and a per-registry URL cache. Safely reports
 * `available: false` outside a ConvexProvider.
 */
export function useTtsPlayer() {
	const convex: ConvexReactClient | undefined = useConvex();
	const visitorId = useAnonymousVisitorId();
	const registry = useContext(RegistryContext);
	const state = useAtomValue(ttsPlaybackStateAtom);

	const play = useCallback(
		async (request: TtsRequest, options?: { readonly auto?: boolean }) => {
			if (!convex) return;
			await playTts(
				runtimeFor(registry),
				registry,
				convex,
				visitorId,
				request,
				options,
			);
		},
		[convex, registry, visitorId],
	);

	const toggle = useCallback(
		async (request: TtsRequest) => {
			if (!convex) return;
			await toggleTts(
				runtimeFor(registry),
				registry,
				convex,
				visitorId,
				request,
			);
		},
		[convex, registry, visitorId],
	);

	const stop = useCallback(() => {
		stopPlayback(runtimeFor(registry), registry);
	}, [registry]);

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
		activeScope: state.activeScope,
		status: state.status,
		error: state.error,
		play,
		toggle,
		stop,
		statusFor,
		errorFor,
	} as const;
}
