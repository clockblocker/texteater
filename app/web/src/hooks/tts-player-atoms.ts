import * as Atom from "effect/reactivity/Atom";
import type { TtsScope } from "../../shared/spoken-citation";

export type TtsPlaybackStatus = "idle" | "loading" | "playing" | "error";

export type TtsPlaybackState = {
	readonly activeKey: string | null;
	readonly activeScope: TtsScope | null;
	readonly status: TtsPlaybackStatus;
	readonly error: string | null;
};

export const IDLE_TTS_PLAYBACK_STATE: TtsPlaybackState = Object.freeze({
	activeKey: null,
	activeScope: null,
	status: "idle",
	error: null,
});

/**
 * Shared TTS playback state for the active atom registry: which citation or
 * sentence is loading, playing, or errored. Kept alive for the registry's
 * lifetime so closing a Card never drops playback state, while each test's
 * `RegistryProvider` remains isolated.
 */
export const ttsPlaybackStateAtom = Atom.keepAlive(
	Atom.make<TtsPlaybackState>(IDLE_TTS_PLAYBACK_STATE),
);
