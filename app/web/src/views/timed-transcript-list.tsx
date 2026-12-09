import type { FunctionReturnType } from "convex/server";
import { PlayIcon, RotateCcwIcon } from "lucide-react";
import {
	type CSSProperties,
	Fragment,
	type ReactNode,
	type RefObject,
} from "react";
import { ReaderSentence } from "@/views/reader-sentence";
import {
	useSentenceContextProvider,
	useSentenceTranslator,
} from "@/views/selection-translation";
import { SentenceLiftOverlay } from "@/views/sentence-lift-menu";
import type { OccurrenceFocus } from "@/views/use-occurrence-focus";
import { useSentenceLiftGesture } from "@/views/use-sentence-lift-gesture";
import type { api } from "../../convex/_generated/api";
import type { ScrollLanguage } from "../../shared/supported-target-language";
import { dirOf } from "../../shared/text-direction";
import { formatTimestampMs, type SentenceTimeSpan } from "../../shared/youtube";

export type SentenceView = NonNullable<
	FunctionReturnType<typeof api.scrollViews.get>
>["sentences"][number];

type Paragraph = readonly [SentenceView, ...SentenceView[]];

/**
 * Consecutive Sentences sharing a paragraph, in order. A Sentence opening
 * under a heading starts a paragraph of its own.
 */
export function paragraphsOf(sentences: readonly SentenceView[]): Paragraph[] {
	const paragraphs: Paragraph[] = [];
	let current: [SentenceView, ...SentenceView[]] | undefined;
	for (const sentence of sentences) {
		if (
			current &&
			sentence.paragraph === current[0].paragraph &&
			!sentence.heading
		) {
			current.push(sentence);
		} else {
			current = [sentence];
			paragraphs.push(current);
		}
	}
	return paragraphs;
}

/**
 * Whether a Scene Break stands before this paragraph, drawn once even when
 * the paragraph's Sentences come as several runs.
 */
export function sceneBreakBefore(
	first: SentenceView,
	breaks: ReadonlySet<number>,
	drawn: Set<number>,
): boolean {
	const { paragraph } = first;
	if (
		paragraph === undefined ||
		!breaks.has(paragraph) ||
		drawn.has(paragraph)
	)
		return false;
	drawn.add(paragraph);
	return true;
}

/** A Scene Break: a row of stars between two stretches of a Scroll. */
export function SceneBreak() {
	return (
		<hr
			data-slot="scene-break"
			className="mb-7 h-auto border-0 text-center text-base leading-none text-ink-muted before:ps-[0.5em] before:tracking-[0.5em] before:content-['*_*_*'] @max-md:mb-6"
		/>
	);
}

function TimedTranscriptCueRow({
	sentence,
	stanzaStart,
	sameSecondAsPrev,
	isPlaybackActive,
	isPlaybackPlaying,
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
	sentenceElements,
	onSegmentClick,
	onSeekSentence,
	lift,
}: {
	readonly sentence: SentenceView;
	readonly stanzaStart: boolean;
	readonly sameSecondAsPrev: boolean;
	readonly isPlaybackActive: boolean;
	readonly isPlaybackPlaying: boolean;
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
	readonly sentenceElements: RefObject<Map<string, HTMLParagraphElement>>;
	readonly onSegmentClick: (
		sentence: SentenceView,
		clickedSegmentIndex: number,
		anchorElement: HTMLElement,
	) => Promise<void>;
	readonly onSeekSentence: (startMs: number) => void;
	readonly lift: ReturnType<typeof useSentenceLiftGesture>;
}) {
	const playbackState = isPlaybackActive
		? isPlaybackPlaying
			? "playing"
			: "paused"
		: "idle";

	const proseMotionClass = isCharging
		? "duration-[265ms] ease-[cubic-bezier(0.45,0.05,0.55,0.95)]"
		: "duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]";

	const proseSurfaceClass = isLifted
		? isPlaybackActive
			? "-translate-y-px bg-[var(--cue-lifted-playing-bg)] shadow-[var(--shadow-lift-inline)] [--word-unknown:var(--ink)]"
			: "-translate-y-px bg-[var(--cue-lifted-bg)] shadow-[var(--shadow-lift-inline)]"
		: isCharging
			? "scale-[0.988] bg-[var(--cue-charge-bg)]"
			: isPlaybackActive
				? "bg-[var(--cue-playing-bg)] [--word-unknown:var(--ink)]"
				: "[@media(hover:hover)_and_(pointer:fine)]:group-hover/cue:bg-[var(--cue-hover-bg)]";

	const liftMeta = {
		sentenceId: sentence.sentenceId,
		text: sentence.stitchedText,
		startMs: sentence.timeSpan?.startMs,
		isPlaybackActive,
		isPlaybackPlaying,
		lang,
		dir,
	} as const;

	return (
		<>
			{sentenceLeadIn ? (
				<div className={proseOffsetClass}>{sentenceLeadIn}</div>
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
				onClickCapture={lift.onRowClickCapture}
				className={`group/cue relative grid grid-cols-[var(--ts-col)_minmax(0,1fr)] gap-x-[var(--ts-gap)] ${
					isLifted ? "z-10" : ""
				}`}
			>
				{sentence.timeSpan ? (
					<TranscriptCueTimeButton
						timeSpan={sentence.timeSpan}
						active={isPlaybackActive}
						playing={isPlaybackPlaying}
						stanzaStart={stanzaStart}
						sameSecondAsPrev={sameSecondAsPrev}
						onSeek={onSeekSentence}
					/>
				) : (
					<span aria-hidden="true" />
				)}
				<div
					data-slot="transcript-cue-prose"
					className={`relative min-w-0 rounded-lg px-3 py-[0.25rem] transition-[background-color,box-shadow,transform,opacity] motion-reduce:transition-none ${proseMotionClass} ${proseSurfaceClass}`}
				>
					<ReaderSentence
						sentence={sentence}
						scrollTargetLanguage={scrollTargetLanguage}
						selectedSegmentKey={selectedSegmentKey}
						pendingSegmentKey={pendingSegmentKey}
						focusMemberIndices={focusMemberIndices}
						onSegmentClick={onSegmentClick}
						trailing={null}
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

/**
 * Timed transcript ledger: paragraph-grouped cue rows with a whisper-subtle
 * start gutter, clean framed prose band for active playback, click-to-play on
 * empty row background, and an Apple-style long-press sentence lift menu.
 */
export function TimedTranscriptList({
	sentences,
	breaks,
	proseClassName,
	scrollLanguage,
	scrollTargetLanguage,
	selectedSegmentKey,
	pendingSegmentKey = null,
	focus,
	focusSentenceId,
	activePlaybackSentenceId,
	isPlaybackPlaying,
	sentenceElements,
	onSegmentClick,
	onSeekSentence,
	onSentenceLiftOpenChange,
	leadIn,
}: {
	readonly sentences: readonly SentenceView[];
	readonly breaks: ReadonlySet<number>;
	readonly proseClassName: string;
	readonly scrollLanguage: string | undefined;
	readonly scrollTargetLanguage: ScrollLanguage | undefined;
	readonly selectedSegmentKey: string | null;
	readonly pendingSegmentKey?: string | null;
	readonly focus: OccurrenceFocus | null;
	readonly focusSentenceId: string | null;
	readonly activePlaybackSentenceId: string | null;
	readonly isPlaybackPlaying: boolean;
	readonly sentenceElements: RefObject<Map<string, HTMLParagraphElement>>;
	readonly onSegmentClick: (
		sentence: SentenceView,
		clickedSegmentIndex: number,
		anchorElement: HTMLElement,
	) => Promise<void>;
	readonly onSeekSentence: (startMs: number) => void;
	readonly onSentenceLiftOpenChange?: (open: boolean) => void;
	readonly leadIn?: (sentence: SentenceView) => ReactNode;
}) {
	const translateSentence = useSentenceTranslator();
	const provideSentenceContext = useSentenceContextProvider();
	const resolveRowMeta = (sentenceId: string) => {
		const target = sentences.find((s) => s.sentenceId === sentenceId);
		if (!target) return null;
		const lang =
			target.language && target.language !== "other"
				? target.language
				: scrollLanguage;
		return {
			sentenceId: target.sentenceId,
			text: target.stitchedText,
			startMs: target.timeSpan?.startMs,
			isPlaybackActive:
				activePlaybackSentenceId !== null &&
				target.sentenceId === activePlaybackSentenceId,
			isPlaybackPlaying,
			lang,
			dir: lang ? dirOf(lang) : ("ltr" as const),
		};
	};
	const lift = useSentenceLiftGesture({
		onSeek: onSeekSentence,
		onLiftOpenChange: onSentenceLiftOpenChange,
		sentenceElements,
		resolveRowMeta,
	});
	const drawn = new Set<number>();
	const hasHours = sentences.some(
		(s) => (s.timeSpan?.startMs ?? 0) >= 3_600_000,
	);
	const transcriptStyle = {
		"--ts-col-mobile": hasHours ? "4.375rem" : "3.5rem",
		"--ts-col-wide": hasHours ? "4.875rem" : "4rem",
	} as CSSProperties;
	const proseOffsetClass = "ps-[calc(var(--ts-col)+var(--ts-gap)+0.75rem)]";

	return (
		<>
			<article
				data-transcript="timed"
				style={transcriptStyle}
				className={`space-y-6 [--ts-col:var(--ts-col-mobile)] [--ts-gap:0.5rem] @min-[30rem]:[--ts-col:var(--ts-col-wide)] @min-[30rem]:[--ts-gap:0.75rem] @min-[48rem]:space-y-7 ${proseClassName}`}
				aria-label="Text"
				lang={scrollLanguage}
				dir={scrollLanguage ? dirOf(scrollLanguage) : undefined}
			>
				{paragraphsOf(sentences).map((paragraph) => {
					const paragraphLanguage = paragraph.find(
						(sentence) =>
							sentence.language && sentence.language !== "other",
					)?.language;
					const paragraphDir = paragraphLanguage
						? dirOf(paragraphLanguage)
						: scrollLanguage
							? dirOf(scrollLanguage)
							: "ltr";
					return (
						<Fragment key={paragraph[0].sentenceId}>
							{sceneBreakBefore(paragraph[0], breaks, drawn) ? (
								<div
									className={`${proseOffsetClass} pe-3 py-1 [&>hr]:mb-0`}
								>
									<SceneBreak />
								</div>
							) : null}
							<section
								data-slot="transcript-stanza"
								lang={paragraphLanguage}
								dir={
									paragraphLanguage
										? dirOf(paragraphLanguage)
										: undefined
								}
								className="flex flex-col gap-y-0.5"
							>
								{paragraph[0].heading ? (
									<h2
										data-scroll-heading={
											paragraph[0].sentenceId
										}
										className={`mb-2 text-[1.15em] leading-[1.3] font-semibold tracking-[-0.015em] text-ink text-balance hyphens-none ${proseOffsetClass}`}
									>
										{paragraph[0].heading}
									</h2>
								) : null}
								{paragraph.map((sentence, sIndex) => {
									const prevSpan =
										sIndex > 0
											? paragraph[sIndex - 1]?.timeSpan
											: undefined;
									const sameSecondAsPrev = Boolean(
										sentence.timeSpan &&
											prevSpan &&
											formatTimestampMs(
												sentence.timeSpan.startMs,
											) ===
												formatTimestampMs(
													prevSpan.startMs,
												),
									);
									return (
										<TimedTranscriptCueRow
											key={sentence.sentenceId}
											sentence={sentence}
											stanzaStart={sIndex === 0}
											sameSecondAsPrev={sameSecondAsPrev}
											isPlaybackActive={
												activePlaybackSentenceId !==
													null &&
												sentence.sentenceId ===
													activePlaybackSentenceId
											}
											isPlaybackPlaying={
												isPlaybackPlaying
											}
											isCharging={
												lift.chargingSentenceId ===
												sentence.sentenceId
											}
											isLifted={
												lift.lifted?.sentenceId ===
												sentence.sentenceId
											}
											lang={
												paragraphLanguage ??
												scrollLanguage
											}
											dir={paragraphDir}
											scrollTargetLanguage={
												scrollTargetLanguage
											}
											selectedSegmentKey={
												selectedSegmentKey
											}
											pendingSegmentKey={
												pendingSegmentKey
											}
											focusMemberIndices={
												sentence.sentenceId ===
												focusSentenceId
													? focus?.memberSegmentIndices
													: undefined
											}
											proseOffsetClass={proseOffsetClass}
											sentenceLeadIn={leadIn?.(sentence)}
											sentenceElements={sentenceElements}
											onSegmentClick={onSegmentClick}
											onSeekSentence={onSeekSentence}
											lift={lift}
										/>
									);
								})}
							</section>
						</Fragment>
					);
				})}
			</article>

			<SentenceLiftOverlay
				lifted={lift.lifted}
				scrubbedAction={lift.scrubbedAction}
				onClose={lift.dismissLift}
				onPlay={onSeekSentence}
				onTranslate={translateSentence ?? undefined}
				onContext={provideSentenceContext ?? undefined}
			/>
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
						"col-start-1 row-start-1 inline-flex items-center gap-1 rounded-md px-0.5 py-0.5 transition-[opacity,color,background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none @min-[30rem]:gap-1.5 @min-[30rem]:px-1",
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
						"col-start-1 row-start-1 hidden size-7 items-center justify-center rounded-full transition-[opacity,transform,background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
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
