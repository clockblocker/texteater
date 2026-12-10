import type { FunctionReturnType } from "convex/server";
import { Loader2Icon, PlayIcon, RotateCcwIcon, SquareIcon } from "lucide-react";
import type { ReactNode, RefObject } from "react";
import {
	type TtsPlaybackStatus,
	ttsControlLabel,
} from "@/hooks/use-tts-player";
import { ReaderSentence } from "@/views/reader-sentence";
import type {
	SentenceLiftRowHandlers,
	SentenceLiftRowMeta,
} from "@/views/use-sentence-lift-gesture";
import type { api } from "../../convex/_generated/api";
import type { ScrollLanguage } from "../../shared/supported-target-language";
import { formatTimestampMs, type SentenceTimeSpan } from "../../shared/youtube";

type CueSentence = NonNullable<
	FunctionReturnType<typeof api.scrollViews.get>
>["sentences"][number];

function proseSurfaceClassFor(
	isLifted: boolean,
	isCharging: boolean,
	isPlaybackActive: boolean,
): string {
	if (isLifted) {
		return isPlaybackActive
			? "-translate-y-px bg-[var(--cue-lifted-playing-bg)] shadow-[var(--shadow-lift-inline)] [--word-unknown:var(--ink)]"
			: "-translate-y-px bg-[var(--cue-lifted-bg)] shadow-[var(--shadow-lift-inline)]";
	}
	if (isCharging) return "scale-[0.988] bg-[var(--cue-charge-bg)]";
	if (isPlaybackActive) {
		return "bg-[var(--cue-playing-bg)] [--word-unknown:var(--ink)]";
	}
	return "";
}

export function TimedTranscriptCueRow({
	sentence,
	stanzaStart,
	sameSecondAsPrev,
	isPlaybackActive,
	isPlaybackPlaying,
	ttsStatus,
	onToggleTts,
	isCharging,
	isLifted,
	lang,
	dir,
	scrollTargetLanguage,
	selectedSegmentKey,
	pendingSegmentKey,
	focusMemberIndices,
	proseOffsetClass,
	sentenceLeadIn,
	folioAwakened = false,
	onUnprocessedClick,
	sentenceElements,
	onSegmentClick,
	onSeekSentence,
	lift,
}: {
	readonly sentence: CueSentence;
	readonly stanzaStart: boolean;
	readonly sameSecondAsPrev: boolean;
	readonly isPlaybackActive: boolean;
	readonly isPlaybackPlaying: boolean;
	readonly ttsStatus: TtsPlaybackStatus | null;
	readonly onToggleTts: (() => void) | null;
	readonly isCharging: boolean;
	readonly isLifted: boolean;
	readonly lang: string | undefined;
	readonly dir: "ltr" | "rtl";
	readonly scrollTargetLanguage: ScrollLanguage | undefined;
	readonly selectedSegmentKey: string | null;
	readonly pendingSegmentKey: string | null;
	readonly focusMemberIndices: readonly number[] | undefined;
	readonly proseOffsetClass: string;
	readonly sentenceLeadIn: ReactNode;
	readonly folioAwakened?: boolean;
	readonly onUnprocessedClick?: () => void;
	readonly sentenceElements: RefObject<Map<string, HTMLParagraphElement>>;
	readonly onSegmentClick: (
		sentence: CueSentence,
		clickedSegmentIndex: number,
		anchorElement: HTMLElement,
	) => Promise<void>;
	readonly onSeekSentence?: (startMs: number) => void;
	readonly lift: SentenceLiftRowHandlers;
}) {
	const playbackState = isPlaybackActive
		? isPlaybackPlaying
			? "playing"
			: "paused"
		: "idle";

	const proseMotionClass = isCharging
		? "duration-[265ms] ease-out"
		: "duration-150 ease-out";

	const proseSurfaceClass = proseSurfaceClassFor(
		isLifted,
		isCharging,
		isPlaybackActive,
	);

	const liftMeta: SentenceLiftRowMeta = {
		sentenceId: sentence.sentenceId,
		text: sentence.stitchedText,
		startMs: onSeekSentence ? sentence.timeSpan?.startMs : undefined,
		canPlay: Boolean((onSeekSentence && sentence.timeSpan) || onToggleTts),
		isPlaybackActive,
		isPlaybackPlaying,
		lang,
		dir,
	};

	return (
		<>
			{sentenceLeadIn ? (
				<div className={`${proseOffsetClass} pe-3`}>
					{sentenceLeadIn}
				</div>
			) : null}
			<div
				data-slot="transcript-cue"
				data-playback-active={isPlaybackActive || undefined}
				data-playback-state={playbackState}
				data-lift-charging={isCharging || undefined}
				data-lift-open={isLifted || undefined}
				onPointerDown={(event) =>
					lift.onRowPointerDown(event, liftMeta)
				}
				onPointerMove={lift.onRowPointerMove}
				onPointerUp={lift.onRowPointerUp}
				onPointerCancel={lift.onRowPointerCancel}
				onClickCapture={(event) => {
					lift.onRowClickCapture(event);
					if (
						onUnprocessedClick &&
						!event.defaultPrevented &&
						event.target instanceof Element &&
						event.target.closest(
							'[data-slot="transcript-cue-prose"]',
						) &&
						!event.target.closest("button, a") &&
						!window.getSelection?.()?.toString().trim()
					) {
						onUnprocessedClick();
					}
				}}
				className={`group/cue relative grid grid-cols-[var(--ts-col)_minmax(0,1fr)] gap-x-[var(--ts-gap)] ${
					isLifted ? "z-10" : ""
				}`}
			>
				{onSeekSentence && sentence.timeSpan ? (
					<TranscriptCueTimeButton
						timeSpan={sentence.timeSpan}
						active={isPlaybackActive}
						playing={isPlaybackPlaying}
						stanzaStart={stanzaStart}
						sameSecondAsPrev={sameSecondAsPrev}
						onSeek={onSeekSentence}
					/>
				) : onToggleTts && ttsStatus !== null ? (
					<SentenceTtsGutterButton
						status={ttsStatus}
						onToggle={onToggleTts}
					/>
				) : (
					<span aria-hidden="true" />
				)}
				<div
					data-slot="transcript-cue-prose"
					data-folio-awakened={folioAwakened || undefined}
					className={`relative min-w-0 rounded-lg px-3 py-[0.25rem] transition-[background-color,box-shadow,translate,scale,opacity] ${proseMotionClass}${proseSurfaceClass ? ` ${proseSurfaceClass}` : ""}`}
				>
					<ReaderSentence
						sentence={sentence}
						scrollTargetLanguage={scrollTargetLanguage}
						selectedSegmentKey={selectedSegmentKey}
						pendingSegmentKey={pendingSegmentKey}
						focusMemberIndices={focusMemberIndices}
						onSegmentClick={onSegmentClick}
						className="text-reader__sentence min-w-0 text-start"
						onSentenceElement={(element) => {
							if (element) {
								sentenceElements.current.set(
									sentence.sentenceId,
									element,
								);
							} else {
								sentenceElements.current.delete(
									sentence.sentenceId,
								);
							}
						}}
					/>
				</div>
			</div>
		</>
	);
}

function PlaybackEqualizer() {
	return (
		<span
			data-slot="playback-equalizer"
			aria-hidden="true"
			className="inline-flex h-2.5 shrink-0 items-end gap-[1.5px]"
		>
			<span className="tf-eq-bar tf-eq-bar-1 h-full w-[2px] rounded-full bg-primary" />
			<span className="tf-eq-bar tf-eq-bar-2 h-full w-[2px] rounded-full bg-primary" />
			<span className="tf-eq-bar tf-eq-bar-3 h-full w-[2px] rounded-full bg-primary" />
		</span>
	);
}

function SentenceTtsGutterButton({
	status,
	onToggle,
}: {
	readonly status: TtsPlaybackStatus;
	readonly onToggle: () => void;
}) {
	const isPlaying = status === "playing";
	const isLoading = status === "loading";
	const isError = status === "error";
	const active = isPlaying || isLoading;
	const label = ttsControlLabel(status, "sentence");

	return (
		<button
			type="button"
			data-slot="sentence-seek-button"
			data-playback-state={status}
			aria-label={label}
			aria-pressed={active}
			onClick={(event) => {
				event.stopPropagation();
				if (event.detail > 0) event.currentTarget.blur();
				onToggle();
			}}
			className="group/seek relative flex w-full self-stretch cursor-pointer touch-manipulation select-none items-start justify-end border-0 bg-transparent pt-[0.25rem] text-end focus-visible:outline-none [@media(pointer:coarse)]:before:absolute [@media(pointer:coarse)]:before:inset-x-0 [@media(pointer:coarse)]:before:-inset-y-1 [@media(pointer:coarse)]:before:content-['']"
		>
			<span className="relative grid h-6 w-full place-items-center justify-items-end @min-[30rem]:h-7">
				{isPlaying ? (
					<span
						data-seek-layer="rest"
						className="col-start-1 row-start-1 inline-flex size-7 items-center justify-center rounded-full text-primary transition-[opacity,scale] duration-150 ease-out [@media(hover:hover)_and_(pointer:fine)]:group-hover/seek:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover/seek:scale-95 group-focus-visible/seek:opacity-0"
					>
						<PlaybackEqualizer />
					</span>
				) : null}
				<span
					data-seek-layer="play"
					aria-hidden="true"
					className={[
						"col-start-1 row-start-1 inline-flex size-7 items-center justify-center rounded-full transition-[opacity,scale,background-color,color] duration-150 ease-out",
						"group-focus-visible/seek:opacity-100 group-focus-visible/seek:scale-100 group-focus-visible/seek:ring-2 group-focus-visible/seek:ring-primary/50",
						"group-active/seek:scale-[0.96]",
						isLoading
							? "opacity-100 scale-100 text-primary"
							: isPlaying
								? "opacity-0 scale-95 text-primary [@media(hover:hover)_and_(pointer:fine)]:group-hover/seek:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover/seek:scale-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover/seek:bg-[var(--cue-seek-active-hover-bg)] group-focus-visible/seek:bg-[var(--cue-seek-active-hover-bg)]"
								: isError
									? "opacity-100 scale-100 text-destructive [@media(hover:hover)_and_(pointer:fine)]:group-hover/seek:bg-[var(--cue-seek-hover-bg)]"
									: "opacity-0 scale-95 text-ink-muted/80 [@media(pointer:coarse)]:opacity-35 [@media(hover:hover)_and_(pointer:fine)]:group-hover/cue:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover/cue:scale-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover/seek:bg-[var(--cue-seek-hover-bg)] [@media(hover:hover)_and_(pointer:fine)]:group-hover/seek:text-ink group-focus-visible/seek:bg-[var(--cue-seek-hover-bg)] group-focus-visible/seek:text-ink",
					].join(" ")}
				>
					{isLoading ? (
						<Loader2Icon className="size-3.5 animate-spin stroke-[1.75] motion-reduce:animate-pulse" />
					) : isPlaying ? (
						<SquareIcon className="size-2.5 fill-current stroke-none" />
					) : (
						<PlayIcon className="size-3.5 translate-x-[0.06em] fill-none stroke-[1.65]" />
					)}
				</span>
			</span>
		</button>
	);
}

/**
 * Dedicated start-gutter play & timestamp control for timed transcript cue rows.
 * - Active & playing: living 3-bar equalizer + accent timestamp that stays visible
 *   while hovering prose and swaps to a quiet circular replay control only on direct
 *   gutter hover or keyboard focus.
 * - Active & paused: steady pause bars + timestamp, swapping to a circular resume
 *   control on direct gutter hover.
 * - Idle: calm paragraph-start timestamps (`0:00`); hovering the prose breathes a
 *   whisper-quiet borderless outlined play glyph into the margin, and hovering the
 *   gutter directly softly blooms a translucent circular hover surface — zero loud
 *   solid pills, zero native browser `title` tooltips.
 * - Full-gutter invisible hit area stays generous while visual chrome stays feather-light.
 */
export function TranscriptCueTimeButton({
	timeSpan,
	active,
	playing = false,
	stanzaStart,
	sameSecondAsPrev = false,
	onSeek,
}: {
	readonly timeSpan: SentenceTimeSpan;
	readonly active: boolean;
	readonly playing?: boolean;
	readonly stanzaStart: boolean;
	readonly sameSecondAsPrev?: boolean;
	readonly onSeek: (startMs: number) => void;
}) {
	const label = formatTimestampMs(timeSpan.startMs);
	const playbackState = active ? (playing ? "playing" : "paused") : "idle";
	const isPlaying = playbackState === "playing";
	const isPaused = playbackState === "paused";

	const restHideClass = active
		? "[@media(hover:hover)_and_(pointer:fine)]:group-hover/seek:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover/seek:scale-95 group-focus-visible/seek:opacity-0"
		: "[@media(hover:hover)_and_(pointer:fine)]:group-hover/cue:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover/cue:scale-95 group-focus-visible/seek:opacity-0";

	const restToneClass = isPlaying
		? "text-primary opacity-100 [@media(pointer:coarse)]:group-active/seek:bg-primary/14"
		: isPaused
			? "text-primary/85 opacity-100 [@media(pointer:coarse)]:group-active/seek:bg-primary/14"
			: stanzaStart
				? "text-ink-muted/75 opacity-100 [@media(pointer:coarse)]:group-active/seek:bg-raised"
				: "text-ink-muted/60 opacity-0 [@media(pointer:coarse)]:opacity-100 [@media(pointer:coarse)]:group-active/seek:bg-raised";

	const actionRevealClass = active
		? "text-primary [@media(hover:hover)_and_(pointer:fine)]:group-hover/seek:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover/seek:scale-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover/seek:bg-[var(--cue-seek-active-hover-bg)] group-focus-visible/seek:bg-[var(--cue-seek-active-hover-bg)]"
		: "bg-transparent text-ink-muted/80 [@media(hover:hover)_and_(pointer:fine)]:group-hover/cue:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover/cue:scale-100 [@media(hover:hover)_and_(pointer:fine)]:group-hover/seek:bg-[var(--cue-seek-hover-bg)] [@media(hover:hover)_and_(pointer:fine)]:group-hover/seek:text-ink group-focus-visible/seek:bg-[var(--cue-seek-hover-bg)] group-focus-visible/seek:text-ink";

	return (
		<button
			type="button"
			data-slot="sentence-seek-button"
			data-playback-state={playbackState}
			aria-label={
				isPlaying ? `Replay from ${label}` : `Play video from ${label}`
			}
			aria-pressed={active}
			onClick={(event) => {
				event.stopPropagation();
				if (event.detail > 0) event.currentTarget.blur();
				onSeek(timeSpan.startMs);
			}}
			className="group/seek relative flex w-full self-stretch cursor-pointer touch-manipulation select-none items-start justify-end border-0 bg-transparent pt-[0.25rem] text-end focus-visible:outline-none [@media(pointer:coarse)]:before:absolute [@media(pointer:coarse)]:before:inset-x-0 [@media(pointer:coarse)]:before:-inset-y-1 [@media(pointer:coarse)]:before:content-['']"
		>
			<span className="relative grid h-6 w-full place-items-center justify-items-end @min-[30rem]:h-7">
				{/* Resting gutter indicator: equalizer + timestamp (playing), pause bars + timestamp (paused), or calm timestamp (stanza start) */}
				<span
					data-seek-layer="rest"
					className={[
						"col-start-1 row-start-1 inline-flex items-center gap-1 rounded-md px-0.5 py-0.5 transition-[opacity,color,background-color,scale] duration-150 ease-out @min-[30rem]:gap-1.5 @min-[30rem]:px-1",
						"group-active/seek:scale-[0.96]",
						restHideClass,
						restToneClass,
					].join(" ")}
				>
					{isPlaying ? <PlaybackEqualizer /> : null}
					{isPaused ? (
						<span
							data-slot="playback-paused-mark"
							aria-hidden="true"
							className="inline-flex h-2 shrink-0 items-center gap-[2px]"
						>
							<span className="h-full w-[1.75px] rounded-full bg-primary/65" />
							<span className="h-full w-[1.75px] rounded-full bg-primary/65" />
						</span>
					) : null}
					<bdi
						dir="ltr"
						className={`font-mono text-[0.6875rem] leading-none tracking-[-0.01em] tabular-nums whitespace-nowrap ${
							active ? "font-medium" : "font-normal"
						}`}
					>
						{sameSecondAsPrev && !active ? "·" : label}
					</bdi>
				</span>

				{/* Whisper-quiet two-tier hover / focus control (never fires a solid pill or OS tooltip) */}
				<span
					data-seek-layer="play"
					aria-hidden="true"
					className={[
						"col-start-1 row-start-1 hidden size-7 items-center justify-center rounded-full transition-[opacity,scale,background-color,color] duration-150 ease-out",
						"[@media(hover:hover)_and_(pointer:fine)]:inline-flex",
						"pointer-events-none opacity-0 scale-95",
						"group-focus-visible/seek:inline-flex group-focus-visible/seek:opacity-100 group-focus-visible/seek:scale-100 group-focus-visible/seek:ring-2 group-focus-visible/seek:ring-primary/50",
						"group-active/seek:scale-[0.96]",
						actionRevealClass,
					].join(" ")}
				>
					{isPlaying ? (
						<RotateCcwIcon className="size-3.5 stroke-[1.65]" />
					) : isPaused ? (
						<PlayIcon className="size-3.5 translate-x-[0.06em] fill-current" />
					) : (
						<PlayIcon className="size-3.5 translate-x-[0.06em] fill-none stroke-[1.65]" />
					)}
				</span>
			</span>
		</button>
	);
}
