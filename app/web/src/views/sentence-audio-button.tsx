import { Loader2Icon, Volume2Icon } from "lucide-react";

import {
	type TtsPlaybackStatus,
	ttsControlLabel,
	type useTtsPlayer,
} from "@/hooks/use-tts-player";
import type { TtsLanguage } from "../../shared/spoken-citation";

const SENTENCE_TTS_TONE_CLASSES: Readonly<Record<TtsPlaybackStatus, string>> = {
	idle: "text-ink-faint opacity-30 group-focus-within/s:opacity-80 group-focus-within/s:focus-visible:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover/s:opacity-80 [@media(hover:hover)_and_(pointer:fine)]:group-hover/s:hover:opacity-100",
	loading: "text-ink-muted opacity-100",
	playing: "bg-raised text-link opacity-100",
	error: "text-destructive opacity-100",
};

const SENTENCE_TTS_BUTTON_CLASS =
	"relative ms-1 me-0.5 inline-flex size-[1.15em] shrink-0 cursor-pointer touch-manipulation select-none items-center justify-center rounded-sm border-0 bg-transparent p-0 align-[-0.18em] transition-[opacity,color,background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] after:absolute after:-inset-1.5 after:content-[''] focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 active:scale-[0.95] active:opacity-100 motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink [&_svg]:size-[0.78em] [&_svg]:stroke-[1.85]";

export function SentenceAudioButton({
	language,
	text,
	tts,
}: {
	readonly language: TtsLanguage;
	readonly text: string;
	readonly tts: ReturnType<typeof useTtsPlayer>;
}) {
	const req = { language, scope: "sentence" as const, text };
	const status = tts.statusFor(req);
	const label = ttsControlLabel(status, "sentence");
	return (
		<button
			type="button"
			data-slot="tts-sentence-button"
			data-state={status}
			aria-label={label}
			aria-pressed={status === "loading" || status === "playing"}
			title={tts.errorFor(req) ?? label}
			onPointerDown={(e) => e.stopPropagation()}
			onClick={(e) => {
				e.stopPropagation();
				void tts.toggle(req);
			}}
			className={`${SENTENCE_TTS_BUTTON_CLASS} ${SENTENCE_TTS_TONE_CLASSES[status]}`}
		>
			{status === "loading" ? (
				<Loader2Icon
					aria-hidden="true"
					className="animate-spin motion-reduce:animate-none"
				/>
			) : (
				<Volume2Icon aria-hidden="true" />
			)}
		</button>
	);
}
