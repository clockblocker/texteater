import { useAtomValue } from "@effect/atom-react";
import { Button } from "lego";
import { BookOpenIcon } from "lucide-react";
import {
	type ComponentProps,
	type ReactNode,
	type Ref,
	type RefObject,
	useEffect,
	useRef,
} from "react";
import {
	DEFAULT_READER_TYPOGRAPHY,
	readerColumnStyle,
	readerProseClass,
	readerTypographyAtom,
} from "@/lib/reader-typography-atoms";
import { centerInScroller } from "@/views/scroll-prose-list";
import { READER_BODY_CLASS } from "@/views/scroll-skeleton";
import {
	type SentenceView,
	TimedTranscriptList,
} from "@/views/timed-transcript-list";
import type { OccurrenceFocus } from "@/views/use-occurrence-focus";
import {
	isScrollLanguage,
	type ScrollLanguage,
} from "../../shared/supported-target-language";

/**
 * The reading column: matches the Ground column and adapts to the Learner's
 * chosen typography settings (`readerTypographyAtom`).
 */
const DEFAULT_READER_PROSE_CLASS = readerProseClass(DEFAULT_READER_TYPOGRAPHY);

const MEDIA_READER_LAYOUT_CLASS = [
	"mx-auto w-full pb-[max(5rem,calc(100svh-12rem))]",
	"@min-[58rem]:grid @min-[58rem]:max-w-[78rem] @min-[58rem]:justify-center",
	"@min-[58rem]:grid-cols-[minmax(0,42.5rem)_minmax(18rem,22rem)] @min-[58rem]:gap-8 @min-[58rem]:px-6 @min-[58rem]:pt-10",
	"@min-[80rem]:grid-cols-[minmax(0,42.5rem)_24rem] @min-[80rem]:gap-12 @min-[80rem]:px-10 @min-[80rem]:pt-12",
].join(" ");

export function ScrollPresentation({
	language,
	sentences,
	sceneBreaks,
	selectedSegmentKey,
	pendingSegmentKey = null,
	onSegmentClick,
	focus = null,
	notice = null,
	error = null,
	showSegmentAction = false,
	isSegmenting = false,
	onSegmentText,
	readerRef,
	sentenceElementsRef,
	activePlaybackSentenceId = null,
	isPlaybackPlaying = false,
	onSeekSentence,
	onSentenceLiftOpenChange,
	companionMedia = null,
	leadIn,
	isSentenceAwakened,
	onUnprocessedSentenceTap,
	floatingFooter = null,
	end = null,
}: {
	readonly language?: ScrollLanguage;
	readonly sentences: readonly SentenceView[];
	/** The paragraphs a Scene Break stands before. */
	readonly sceneBreaks?: readonly number[];
	readonly selectedSegmentKey: string | null;
	readonly pendingSegmentKey?: string | null;
	readonly onSegmentClick: (
		sentence: SentenceView,
		clickedSegmentIndex: number,
		anchorElement: HTMLElement,
	) => Promise<void>;
	readonly focus?: OccurrenceFocus | null;
	readonly notice?: string | null;
	readonly error?: string | null;
	readonly showSegmentAction?: boolean;
	readonly isSegmenting?: boolean;
	readonly onSegmentText?: () => void;
	readonly readerRef?: Ref<HTMLDivElement>;
	readonly sentenceElementsRef?: RefObject<Map<string, HTMLParagraphElement>>;
	readonly activePlaybackSentenceId?: string | null;
	readonly isPlaybackPlaying?: boolean;
	readonly onSeekSentence?: (startMs: number) => void;
	readonly onSentenceLiftOpenChange?: (open: boolean) => void;
	/** Synced media companion (sticky side column on wide panes, stacked top dock on narrow). */
	readonly companionMedia?: ReactNode;
	/** What opens the paragraph a Sentence starts, such as a book Folio's control. */
	readonly leadIn?: (sentence: SentenceView) => ReactNode;
	/** True briefly after a Sentence's Folio finishes processing in this session. */
	readonly isSentenceAwakened?: (sentence: SentenceView) => boolean;
	/** Called when a Learner taps an unprocessed Sentence inside a Folio. */
	readonly onUnprocessedSentenceTap?: (sentence: SentenceView) => void;
	/** Floating bottom affordance, such as the mid-folio rescue chip. */
	readonly floatingFooter?: ReactNode;
	/** What follows the last Sentence, such as the way on to the next Scroll. */
	readonly end?: ReactNode;
}) {
	const typography = useAtomValue(readerTypographyAtom);
	const proseClassName = readerProseClass(typography);
	const columnStyle = readerColumnStyle(typography.measure);
	const proseBody = (
		<>
			<SentenceList
				language={language}
				proseClassName={proseClassName}
				sentences={sentences}
				sceneBreaks={sceneBreaks}
				selectedSegmentKey={selectedSegmentKey}
				pendingSegmentKey={pendingSegmentKey}
				onSegmentClick={onSegmentClick}
				focus={focus}
				sentenceElementsRef={sentenceElementsRef}
				activePlaybackSentenceId={activePlaybackSentenceId}
				isPlaybackPlaying={isPlaybackPlaying}
				onSeekSentence={onSeekSentence}
				onSentenceLiftOpenChange={onSentenceLiftOpenChange}
				leadIn={leadIn}
				isSentenceAwakened={isSentenceAwakened}
				onUnprocessedSentenceTap={onUnprocessedSentenceTap}
			/>
			{showSegmentAction ? (
				<div className="mt-8">
					<Button
						type="button"
						disabled={isSegmenting}
						onClick={onSegmentText}
					>
						<BookOpenIcon data-icon="inline-start" />
						{isSegmenting ? "Splitting…" : "Split into segments"}
					</Button>
				</div>
			) : null}

			{notice ? (
				<ReaderStatus aria-live="polite">{notice}</ReaderStatus>
			) : null}
			{error ? (
				<ReaderStatus role="alert" className="text-destructive">
					{error}
				</ReaderStatus>
			) : null}
			{end}
		</>
	);

	return (
		<div
			ref={readerRef}
			data-slot="text-reader"
			className="@container w-full min-h-full flex-auto bg-paper text-ink [overflow-anchor:none]"
		>
			{companionMedia ? (
				<div className={MEDIA_READER_LAYOUT_CLASS}>
					{companionMedia}
					<div
						data-scroll-prose=""
						className="mx-auto w-full px-2.5 pt-3 @min-[30rem]:max-w-[46.5rem] @min-[30rem]:px-6 @min-[30rem]:pt-5 @min-[58rem]:order-1 @min-[58rem]:mx-0 @min-[58rem]:max-w-none @min-[58rem]:px-0 @min-[58rem]:pt-0"
					>
						{proseBody}
					</div>
				</div>
			) : (
				<div className={READER_BODY_CLASS} style={columnStyle}>
					{proseBody}
				</div>
			)}
			{floatingFooter}
		</div>
	);
}

function ReaderStatus({ className = "", ...props }: ComponentProps<"p">) {
	return (
		<p
			className={`mt-8 text-xs leading-snug text-ink-muted ${className}`}
			{...props}
		/>
	);
}

export function SentenceList({
	language,
	proseClassName = DEFAULT_READER_PROSE_CLASS,
	sentences,
	sceneBreaks = [],
	selectedSegmentKey,
	pendingSegmentKey = null,
	onSegmentClick,
	focus = null,
	sentenceElementsRef,
	activePlaybackSentenceId = null,
	isPlaybackPlaying = false,
	onSeekSentence,
	onSentenceLiftOpenChange,
	leadIn,
	isSentenceAwakened,
	onUnprocessedSentenceTap,
}: {
	language?: ScrollLanguage;
	proseClassName?: string;
	sentences: readonly SentenceView[];
	/** The paragraphs a Scene Break stands before. */
	sceneBreaks?: readonly number[];
	/** What opens the paragraph a Sentence starts, after any Scene Break. */
	leadIn?: (sentence: SentenceView) => ReactNode;
	/** True briefly after a Sentence's Folio finishes processing in this session. */
	isSentenceAwakened?: (sentence: SentenceView) => boolean;
	/** Called when a Learner taps an unprocessed Sentence inside a Folio. */
	onUnprocessedSentenceTap?: (sentence: SentenceView) => void;
	selectedSegmentKey: string | null;
	pendingSegmentKey?: string | null;
	onSegmentClick: (
		sentence: SentenceView,
		clickedSegmentIndex: number,
		anchorElement: HTMLElement,
	) => Promise<void>;
	/** The occurrence Go to source lands on: its Sentence is scrolled to once, its members lit. */
	focus?: OccurrenceFocus | null;
	sentenceElementsRef?: RefObject<Map<string, HTMLParagraphElement>>;
	activePlaybackSentenceId?: string | null;
	isPlaybackPlaying?: boolean;
	onSeekSentence?: (startMs: number) => void;
	onSentenceLiftOpenChange?: (open: boolean) => void;
}) {
	const localSentenceElements = useRef(
		new Map<string, HTMLParagraphElement>(),
	);
	const sentenceElements = sentenceElementsRef ?? localSentenceElements;
	const focusSentenceId = focus?.sentenceId ?? null;
	const landed = useRef<string | null>(null);
	const breaks = new Set(sceneBreaks);

	/* a book's page with the Sentence may come in after the focus */
	const sentenceCount = sentences.length;
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- scrolls once to the target occurrence Sentence after its page mounts
	useEffect(() => {
		if (
			!focusSentenceId ||
			landed.current === focusSentenceId ||
			sentenceCount === 0
		)
			return;
		const frame = window.requestAnimationFrame(() => {
			const sentence = sentenceElements.current.get(focusSentenceId);
			if (!sentence) return;
			landed.current = focusSentenceId;
			centerInScroller(sentence);
		});
		return () => window.cancelAnimationFrame(frame);
	}, [focusSentenceId, sentenceCount]);

	const scrollLanguage =
		language ??
		sentences.find(
			(sentence) =>
				!sentence.plain &&
				sentence.language &&
				sentence.language !== "other",
		)?.language ??
		sentences.find(
			(sentence) => sentence.language && sentence.language !== "other",
		)?.language;
	const scrollTargetLanguage = isScrollLanguage(scrollLanguage)
		? scrollLanguage
		: undefined;

	return (
		<TimedTranscriptList
			sentences={sentences}
			breaks={breaks}
			proseClassName={proseClassName}
			scrollLanguage={scrollLanguage}
			scrollTargetLanguage={scrollTargetLanguage}
			selectedSegmentKey={selectedSegmentKey}
			pendingSegmentKey={pendingSegmentKey}
			focus={focus}
			focusSentenceId={focusSentenceId}
			activePlaybackSentenceId={activePlaybackSentenceId}
			isPlaybackPlaying={isPlaybackPlaying}
			sentenceElements={sentenceElements}
			onSegmentClick={onSegmentClick}
			onSeekSentence={onSeekSentence}
			onSentenceLiftOpenChange={onSentenceLiftOpenChange}
			leadIn={leadIn}
			isSentenceAwakened={isSentenceAwakened}
			onUnprocessedSentenceTap={onUnprocessedSentenceTap}
		/>
	);
}
