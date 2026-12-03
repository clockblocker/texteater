import { useAtom } from "@effect/atom-react";
import * as Atom from "effect/reactivity/Atom";
import * as Schema from "effect/Schema";
import { localStorageAtom } from "./local-storage-atoms";

const SPEAK_ON_CLICK_STORAGE_KEY = "tf-demo-speak-on-click";
const DEFAULT_SPEAK_ON_CLICK = false;

/**
 * Parses a stored JSON value for `speakOnClick`, defaulting to `false` when
 * missing or malformed.
 */
export function parseSpeakOnClick(stored: string | null): boolean {
	if (stored === null) return DEFAULT_SPEAK_ON_CLICK;
	try {
		const value: unknown = JSON.parse(stored);
		return typeof value === "boolean" ? value : DEFAULT_SPEAK_ON_CLICK;
	} catch {
		return DEFAULT_SPEAK_ON_CLICK;
	}
}

const storedSpeakOnClickAtom = localStorageAtom({
	key: SPEAK_ON_CLICK_STORAGE_KEY,
	schema: Schema.Boolean,
	defaultValue: () => DEFAULT_SPEAK_ON_CLICK,
});

/**
 * Whether opening a resolved Reading Note automatically speaks its citation,
 * kept in localStorage and synced across tabs via `storage` events.
 */
const speakOnClickAtom = Atom.writable(
	(get): boolean => {
		if (typeof window !== "undefined") {
			const onStorage = (event: StorageEvent) => {
				if (event.storageArea !== localStorage) return;
				if (event.key !== SPEAK_ON_CLICK_STORAGE_KEY) return;
				get.set(
					storedSpeakOnClickAtom,
					parseSpeakOnClick(event.newValue),
				);
			};
			window.addEventListener("storage", onStorage);
			get.addFinalizer(() =>
				window.removeEventListener("storage", onStorage),
			);
		}
		return get(storedSpeakOnClickAtom);
	},
	(ctx, enabled: boolean) => ctx.set(storedSpeakOnClickAtom, enabled),
);

/** The speak-on-click audio preference and a setter that persists it locally. */
export function useAudioPreferences(): {
	readonly speakOnClick: boolean;
	readonly setSpeakOnClick: (enabled: boolean) => void;
} {
	const [speakOnClick, setSpeakOnClick] = useAtom(speakOnClickAtom);
	return { speakOnClick, setSpeakOnClick };
}
