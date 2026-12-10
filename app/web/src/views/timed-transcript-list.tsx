import type { FunctionReturnType } from "convex/server";
import {
	type CSSProperties,
	Fragment,
	type ReactNode,
	type RefObject,
	useEffect,
} from "react";
import {
	type TtsPlaybackStatus,
	type TtsRequest,
	useTtsPlayer,
} from "@/hooks/use-tts-player";
import {
	useSentenceContextProvider,
	useSentenceTranslator,
} from "@/views/selection-translation";
import { SentenceLiftOverlay } from "@/views/sentence-lift-menu";
import { TimedTranscriptCueRow } from "@/views/transcript-cue-row";
import type { OccurrenceFocus } from "@/views/use-occurrence-focus";
import {
	type SentenceLiftRowMeta,
	useSentenceLiftGesture,
} from "@/views/use-sentence-lift-gesture";
import { shouldIgnoreSpaceToggle } from "@/views/youtube-iframe-helpers";
import type { api } from "../../convex/_generated/api";
import { isTtsLanguage } from "../../shared/spoken-citation";
import type { ScrollLanguage } from "../../shared/supported-target-language";
import { dirOf } from "../../shared/text-direction";
import { formatTimestampMs } from "../../shared/youtube";

export type SentenceView = NonNullable<
	FunctionReturnType<typeof api.scrollViews.get>
>["sentences"][number];

type Paragraph = readonly [SentenceView, ...SentenceView[]];

/**
 * Consecutive Sentences sharing a paragraph, in order. A Sentence opening
 * under a heading starts a paragraph of its own.
 */
function paragraphsOf(sentences: readonly SentenceView[]): Paragraph[] {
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
function sceneBreakBefore(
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
function SceneBreak() {
	return (
		<hr
			data-slot="scene-break"
			className="mb-7 h-auto border-0 text-center text-base leading-none text-ink-muted before:ps-[0.5em] before:tracking-[0.5em] before:content-['*_*_*'] @max-md:mb-6"
		/>
	);
}

function sentenceTtsRequest(
	sentence: SentenceView,
	scrollTargetLanguage: ScrollLanguage | undefined,
	ttsAvailable: boolean,
): TtsRequest | null {
	if (!ttsAvailable || sentence.plain) return null;
	if (sentence.stitchedText.trim().length === 0) return null;
	const lang =
		sentence.language && sentence.language !== "other"
			? sentence.language
			: scrollTargetLanguage;
	return lang && isTtsLanguage(lang)
		? { language: lang, scope: "sentence", text: sentence.stitchedText }
		: null;
}

function sameTimestampSecond(
	sentence: SentenceView,
	prev: SentenceView | undefined,
): boolean {
	if (!sentence.timeSpan || !prev?.timeSpan) return false;
	return (
		formatTimestampMs(sentence.timeSpan.startMs) ===
		formatTimestampMs(prev.timeSpan.startMs)
	);
}

function cuePlaybackState({
	sentence,
	isTimed,
	activePlaybackSentenceId,
	isPlaybackPlaying,
	scrollTargetLanguage,
	tts,
}: {
	readonly sentence: SentenceView;
	readonly isTimed: boolean;
	readonly activePlaybackSentenceId: string | null;
	readonly isPlaybackPlaying: boolean;
	readonly scrollTargetLanguage: ScrollLanguage | undefined;
	readonly tts: ReturnType<typeof useTtsPlayer>;
}) {
	if (isTimed) {
		return {
			ttsReq: null as TtsRequest | null,
			ttsStatus: null as TtsPlaybackStatus | null,
			rowActive:
				activePlaybackSentenceId !== null &&
				sentence.sentenceId === activePlaybackSentenceId,
			rowPlaying: isPlaybackPlaying,
		};
	}
	const ttsReq = sentenceTtsRequest(
		sentence,
		scrollTargetLanguage,
		tts.available,
	);
	const ttsStatus = ttsReq ? tts.statusFor(ttsReq) : null;
	return {
		ttsReq,
		ttsStatus,
		rowActive: ttsStatus === "playing" || ttsStatus === "loading",
		rowPlaying: ttsStatus === "playing",
	};
}

/**
 * Unified sentence-block reader for both timed video transcripts and prose
 * texts: paragraph-grouped sentence blocks with a whisper-subtle start gutter
 * (timestamp + video seek for videos, borderless hover play + TTS equalizer
 * for books/texts), active playback highlight, click-to-play on empty row
 * background, and an Apple-style long-press sentence lift capsule.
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
	isSentenceAwakened,
	onUnprocessedSentenceTap,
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
	readonly onSeekSentence?: (startMs: number) => void;
	readonly onSentenceLiftOpenChange?: (open: boolean) => void;
	readonly leadIn?: (sentence: SentenceView) => ReactNode;
	readonly isSentenceAwakened?: (sentence: SentenceView) => boolean;
	readonly onUnprocessedSentenceTap?: (sentence: SentenceView) => void;
}) {
	const isTimed = Boolean(onSeekSentence);
	const tts = useTtsPlayer();
	const translateSentence = useSentenceTranslator();
	const provideSentenceContext = useSentenceContextProvider();

	const sentenceTtsActive =
		!isTimed &&
		tts.activeScope === "sentence" &&
		(tts.status === "playing" || tts.status === "loading");

	// Space stops active sentence TTS in untimed Scrolls without hijacking normal page scroll when idle.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- attaches Space stop shortcut only while generated sentence audio is active
	useEffect(() => {
		if (!sentenceTtsActive) return;
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key !== " " && event.code !== "Space") return;
			if (shouldIgnoreSpaceToggle(event)) return;
			event.preventDefault();
			event.stopPropagation();
			if (event.repeat) return;
			tts.stop();
		};
		window.addEventListener("keydown", onKeyDown, { capture: true });
		return () =>
			window.removeEventListener("keydown", onKeyDown, { capture: true });
	}, [sentenceTtsActive, tts]);

	const handleSegmentClick = (
		sentence: SentenceView,
		clickedSegmentIndex: number,
		anchorElement: HTMLElement,
	) => {
		if (sentenceTtsActive) tts.stop();
		return onSegmentClick(sentence, clickedSegmentIndex, anchorElement);
	};

	const toggleSentenceTts = (sentence: SentenceView) => {
		const req = sentenceTtsRequest(
			sentence,
			scrollTargetLanguage,
			tts.available,
		);
		if (req) void tts.toggle(req);
	};

	const playSentenceById = (meta: SentenceLiftRowMeta) => {
		const target = sentences.find((s) => s.sentenceId === meta.sentenceId);
		if (target) toggleSentenceTts(target);
	};

	const resolveRowMeta = (sentenceId: string): SentenceLiftRowMeta | null => {
		const target = sentences.find((s) => s.sentenceId === sentenceId);
		if (!target) return null;
		const lang =
			target.language && target.language !== "other"
				? target.language
				: scrollLanguage;
		if (isTimed) {
			return {
				sentenceId: target.sentenceId,
				text: target.stitchedText,
				startMs: target.timeSpan?.startMs,
				canPlay: Boolean(target.timeSpan),
				isPlaybackActive:
					activePlaybackSentenceId !== null &&
					target.sentenceId === activePlaybackSentenceId,
				isPlaybackPlaying,
				lang,
				dir: lang ? dirOf(lang) : ("ltr" as const),
			};
		}
		const req = sentenceTtsRequest(
			target,
			scrollTargetLanguage,
			tts.available,
		);
		const status = req ? tts.statusFor(req) : "idle";
		return {
			sentenceId: target.sentenceId,
			text: target.stitchedText,
			canPlay: req !== null,
			isPlaybackActive: status === "playing" || status === "loading",
			isPlaybackPlaying: status === "playing",
			lang,
			dir: lang ? dirOf(lang) : ("ltr" as const),
		};
	};

	const lift = useSentenceLiftGesture({
		onSeek: onSeekSentence,
		onPlaySentence: isTimed ? undefined : playSentenceById,
		onLiftOpenChange: onSentenceLiftOpenChange,
		sentenceElements,
		resolveRowMeta,
	});
	const drawn = new Set<number>();
	const hasHours =
		isTimed &&
		sentences.some((s) => (s.timeSpan?.startMs ?? 0) >= 3_600_000);
	const transcriptStyle = (
		isTimed
			? {
					"--ts-col-mobile": hasHours ? "4.375rem" : "3.5rem",
					"--ts-col-wide": hasHours ? "4.875rem" : "4rem",
				}
			: {
					"--ts-col-mobile": "1.75rem",
					"--ts-col-wide": "1.75rem",
				}
	) as CSSProperties;
	const proseOffsetClass = "ps-[calc(var(--ts-col)+var(--ts-gap)+0.75rem)]";

	return (
		<>
			<article
				data-transcript={isTimed ? "timed" : "prose"}
				style={transcriptStyle}
				className={`space-y-6 [--ts-col:var(--ts-col-mobile)] @min-[30rem]:[--ts-col:var(--ts-col-wide)] @min-[48rem]:space-y-7 ${
					isTimed
						? "[--ts-gap:0.5rem] @min-[30rem]:[--ts-gap:0.75rem]"
						: "[--ts-gap:0.125rem] -ms-2 -me-2 @min-[40rem]:[--ts-gap:0.25rem] @min-[40rem]:-ms-8 @min-[40rem]:-me-3 @min-[52rem]:-ms-[calc(var(--ts-col)+var(--ts-gap)+0.75rem)]"
				} ${proseClassName}`}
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
									const sameSecondAsPrev =
										isTimed &&
										sIndex > 0 &&
										sameTimestampSecond(
											sentence,
											paragraph[sIndex - 1],
										);
									const {
										ttsReq,
										ttsStatus,
										rowActive,
										rowPlaying,
									} = cuePlaybackState({
										sentence,
										isTimed,
										activePlaybackSentenceId,
										isPlaybackPlaying,
										scrollTargetLanguage,
										tts,
									});
									return (
										<TimedTranscriptCueRow
											key={sentence.sentenceId}
											sentence={sentence}
											stanzaStart={sIndex === 0}
											sameSecondAsPrev={sameSecondAsPrev}
											isPlaybackActive={rowActive}
											isPlaybackPlaying={rowPlaying}
											ttsStatus={ttsStatus}
											onToggleTts={
												ttsReq
													? () =>
															void tts.toggle(
																ttsReq,
															)
													: null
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
											folioAwakened={
												isSentenceAwakened?.(
													sentence,
												) ?? false
											}
											onUnprocessedClick={
												onUnprocessedSentenceTap &&
												sentence.segments.length === 0
													? () =>
															onUnprocessedSentenceTap(
																sentence,
															)
													: undefined
											}
											sentenceElements={sentenceElements}
											onSegmentClick={handleSegmentClick}
											onSeekSentence={onSeekSentence}
											lift={lift}
										/>
									);
								})}
							</section>
						</Fragment>
					);
				})}
				{!isTimed &&
				tts.status === "error" &&
				tts.error &&
				tts.activeScope === "sentence" ? (
					<p
						role="status"
						className={`${proseOffsetClass} text-xs text-destructive`}
					>
						{tts.error}
					</p>
				) : null}
			</article>

			{typeof window !== "undefined" ? (
				<SentenceLiftOverlay
					lifted={lift.lifted}
					scrubbedAction={lift.scrubbedAction}
					onClose={lift.dismissLift}
					onPlay={onSeekSentence}
					onPlaySentence={isTimed ? undefined : playSentenceById}
					onTranslate={translateSentence ?? undefined}
					onContext={provideSentenceContext ?? undefined}
				/>
			) : null}
		</>
	);
}
