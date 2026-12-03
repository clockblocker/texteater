import { useAtom } from "@effect/atom-react";
import { speakOnClickAtom } from "./audio-preferences-atoms";

/** The speak-on-click audio preference and a setter that persists it locally. */
export function useAudioPreferences(): {
	readonly speakOnClick: boolean;
	readonly setSpeakOnClick: (enabled: boolean) => void;
} {
	const [speakOnClick, setSpeakOnClick] = useAtom(speakOnClickAtom);
	return { speakOnClick, setSpeakOnClick };
}
