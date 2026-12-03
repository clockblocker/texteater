import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { RegistryProvider } from "@effect/atom-react";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act, cleanup, render } from "@testing-library/react";
import { ConvexProvider, type ConvexReactClient } from "convex/react";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import {
	IDLE_TTS_PLAYBACK_STATE,
	ttsPlaybackStateAtom,
} from "./tts-player-atoms";
import { type TtsRequest, useTtsPlayer } from "./use-tts-player";

type FakeAudioInstance = {
	src: string;
	preload: string;
	currentTime: number;
	ended: boolean;
	onended: (() => void) | null;
	onerror: (() => void) | null;
	pauseCalls: number;
	playCalls: number;
	play: () => Promise<void>;
	pause: () => void;
};

const originalAudioDescriptor = Object.getOwnPropertyDescriptor(
	globalThis,
	"Audio",
);

beforeAll(() => {
	GlobalRegistrator.register({ url: "http://localhost/" });
});

afterAll(async () => {
	await GlobalRegistrator.unregister();
});

afterEach(() => {
	cleanup();
	if (originalAudioDescriptor) {
		Object.defineProperty(globalThis, "Audio", originalAudioDescriptor);
	} else {
		Reflect.deleteProperty(globalThis, "Audio");
	}
});

const flushMicrotasks = async () => {
	await Promise.resolve();
	await Promise.resolve();
	await Promise.resolve();
};

test("ttsPlaybackStateAtom isolates registries and tracks activeScope", () => {
	const first = AtomRegistry.make();
	const second = AtomRegistry.make();
	try {
		expect(first.get(ttsPlaybackStateAtom)).toEqual(
			IDLE_TTS_PLAYBACK_STATE,
		);
		first.set(ttsPlaybackStateAtom, {
			activeKey: "de:sentence:hallo",
			activeScope: "sentence",
			status: "error",
			error: "Network error",
		});
		expect(first.get(ttsPlaybackStateAtom).activeScope).toBe("sentence");
		expect(second.get(ttsPlaybackStateAtom)).toEqual(
			IDLE_TTS_PLAYBACK_STATE,
		);
	} finally {
		first.dispose();
		second.dispose();
	}
});

test("expired cached TTS URL retries at most once and intentional AbortError never clobbers loading to idle", async () => {
	const createdAudio: FakeAudioInstance[] = [];
	const pendingPlayRejects: ((cause: unknown) => void)[] = [];
	let nextPlayMode: "resolve" | "pending" = "resolve";

	class FakeAudio implements FakeAudioInstance {
		src = "";
		preload = "";
		currentTime = 0;
		ended = false;
		onended: (() => void) | null = null;
		onerror: (() => void) | null = null;
		pauseCalls = 0;
		playCalls = 0;

		constructor() {
			createdAudio.push(this);
		}

		play(): Promise<void> {
			this.playCalls += 1;
			if (nextPlayMode === "resolve") {
				return Promise.resolve();
			}
			return new Promise<void>((_resolve, reject) => {
				pendingPlayRejects.push(reject);
			});
		}

		pause(): void {
			this.pauseCalls += 1;
		}
	}

	Object.defineProperty(globalThis, "Audio", {
		configurable: true,
		value: FakeAudio,
	});

	let actionCalls = 0;
	let resolveRetryAction:
		| ((value: {
				kind: "Ready";
				url: string;
				mimeType: string;
				cached: boolean;
		  }) => void)
		| undefined;

	const convex = {
		action: () => {
			actionCalls += 1;
			if (actionCalls === 1) {
				return Promise.resolve({
					kind: "Ready",
					url: "https://example.test/stale.mp3",
					mimeType: "audio/mpeg",
					cached: false,
				});
			}
			return new Promise((resolve) => {
				resolveRetryAction = resolve;
			});
		},
	} as unknown as ConvexReactClient;

	let latestPlayer: ReturnType<typeof useTtsPlayer> | undefined;
	function Harness() {
		latestPlayer = useTtsPlayer();
		return null;
	}

	render(
		<RegistryProvider>
			<ConvexProvider client={convex}>
				<Harness />
			</ConvexProvider>
		</RegistryProvider>,
	);

	const request: TtsRequest = {
		language: "de",
		scope: "citation",
		text: "der Baum",
	};

	// First play populates the per-registry URL cache and finishes.
	await act(async () => {
		await latestPlayer?.play(request);
		await flushMicrotasks();
	});
	expect(actionCalls).toBe(1);
	expect(latestPlayer?.status).toBe("playing");
	expect(latestPlayer?.activeScope).toBe("citation");

	act(() => {
		createdAudio[0]?.onended?.();
	});
	expect(latestPlayer?.status).toBe("idle");
	expect(latestPlayer?.activeScope).toBeNull();

	// Second play uses the cached URL; stale URL triggers onerror AND play() AbortError.
	nextPlayMode = "pending";
	await act(async () => {
		await latestPlayer?.play(request);
	});
	expect(actionCalls).toBe(1);
	expect(latestPlayer?.status).toBe("loading");

	act(() => {
		createdAudio[0]?.onerror?.();
		const abortError = new Error("Aborted");
		abortError.name = "AbortError";
		pendingPlayRejects.shift()?.(abortError);
	});
	await act(async () => {
		await flushMicrotasks();
	});

	// Retried exactly once, and status remained "loading" (never reset to "idle").
	expect(actionCalls).toBe(2);
	expect(latestPlayer?.status).toBe("loading");
	expect(latestPlayer?.activeScope).toBe("citation");

	// Fresh URL resolves and plays cleanly.
	nextPlayMode = "resolve";
	await act(async () => {
		resolveRetryAction?.({
			kind: "Ready",
			url: "https://example.test/fresh.mp3",
			mimeType: "audio/mpeg",
			cached: false,
		});
		await flushMicrotasks();
	});
	expect(actionCalls).toBe(2);
	expect(latestPlayer?.status).toBe("playing");
	expect(createdAudio[0]?.src).toBe("https://example.test/fresh.mp3");
});
