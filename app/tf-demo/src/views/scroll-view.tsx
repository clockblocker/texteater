import { convexQuery } from "@convex-dev/react-query";
import { useQuery } from "@tanstack/react-query";
import type { FunctionReturnType } from "convex/server";
import { Button, NoteLinesSkeleton } from "lego";
import { BookOpenIcon } from "lucide-react";
import {
	type ComponentProps,
	Fragment,
	type ReactNode,
	type Ref,
	type RefObject,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";

import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { usePendingAction } from "@/hooks/use-pending-action";
import { useSegmentSelection } from "@/hooks/use-segment-selection";
import { useTtsPlayer } from "@/hooks/use-tts-player";
import { visitorErrorMessage } from "@/lib/visitor-error";
import { FolioRequest, folioOpenings } from "@/views/folio-request";
import { NotFoundView } from "@/views/not-found-view";
import { PronounExplainer } from "@/views/pronoun-explainer";
import { ReaderSentence } from "@/views/reader-sentence";
import {
	usePagedScrolling,
	useScrollPages,
	useStartPosition,
} from "@/views/scroll-pages";
import { ScrollEnd, useScrollReading } from "@/views/scroll-reading";
import { SelectionTranslation } from "@/views/selection-translation";
import { SentenceAudioButton } from "@/views/sentence-audio-button";
import {
	type OccurrenceFocus,
	useOccurrenceFocus,
} from "@/views/use-occurrence-focus";
import {
	SentenceSeekButton,
	type YoutubePlaybackHandle,
	YoutubePlayerDock,
} from "@/views/youtube-player-dock";
import { GROUND_COLUMN_STYLE } from "@/workspace/compass/pane-chrome";
import { useGroundPlace } from "@/workspace/workspace-controller";
import type { ScrollSubjectTarget } from "@/workspace/workspace-subject";
import { api } from "../../convex/_generated/api";
import { isTtsLanguage } from "../../shared/spoken-citation";
import {
	isScrollLanguage,
	type ScrollLanguage,
} from "../../shared/supported-target-language";
import { dirOf } from "../../shared/text-direction";

/**
 * The reading column: the Ground column (`GROUND_COLUMN_STYLE`), so a
 * Scroll starts where its Pane bar's trail does. The Deck sits at one place
 * in its Pane, 12rem below its top (the battery's `DECK_TOP_REM`), so the
 * column's top leaves the first two lines above it under the Pane bar, and
 * its foot lets the last Sentence scroll clear of it.
 */
/** The reading passage's typography, shared with the Palette live view. */
export const READER_PROSE_CLASS =
	"text-lg leading-[1.52] font-[430] tracking-[-0.015em]";

const READER_BODY_CLASS =
	"mx-auto w-full pt-14 pb-[max(5rem,calc(100svh-12rem))] @max-md:pt-8";

const MISSING_SOURCE_CONTEXT_NOTICE =
	"This Source Context is no longer available. The Text is still open, and no new resolution was started.";

type SentenceView = NonNullable<
	FunctionReturnType<typeof api.scrollViews.get>
>["sentences"][number];

export function ScrollView({ target }: { target: ScrollSubjectTarget }) {
	const visitorId = useAnonymousVisitorId();
	const [notice, setNotice] = useState<string | null>(null);
	const [segmentationError, setSegmentationError] = useState<string | null>(
		null,
	);
	const [activePlaybackSentenceId, setActivePlaybackSentenceId] = useState<
		string | null
	>(null);
	const youtubeControllerRef = useRef<YoutubePlaybackHandle | null>(null);
	const sentenceElementsRef = useRef(new Map<string, HTMLParagraphElement>());
	const selection = useSegmentSelection(visitorId);
	const segmentText = usePendingAction(api.orchestration.submitText);
	const focus = useOccurrenceFocus(
		target.scrollId,
		target.focusAttestationId ?? null,
		() => setNotice(MISSING_SOURCE_CONTEXT_NOTICE),
	);

	const scrollQuery = useQuery(
		convexQuery(api.scrollViews.get, {
			scrollId: target.scrollId,
			visitorId,
		}),
	);

	const scrollDetail = scrollQuery.data;
	const { ground } = useGroundPlace();
	const startPosition = useStartPosition({
		scrollId: target.scrollId,
		visitorId,
		ground,
		focusing: target.focusAttestationId !== undefined,
		focusPosition: focus.position,
	});
	const pages = useScrollPages({
		scrollId: target.scrollId,
		visitorId,
		pages: scrollDetail?.pages,
		startPosition,
	});
	const reader = useRef<HTMLDivElement>(null);
	usePagedScrolling(reader, pages);
	const loadedSentences = pages
		? pages.sentences
		: (scrollDetail?.sentences ?? null);
	const sentences = loadedSentences ?? [];
	const positioned = useMemo(
		() =>
			loadedSentences?.map(({ sentenceId, position }) => ({
				sentenceId,
				position,
			})) ?? null,
		[loadedSentences],
	);
	useScrollReading({
		scrollId: target.scrollId,
		sentences: positioned,
		article: reader,
		focused: target.focusAttestationId !== undefined,
		startPosition,
	});
	const openings = useMemo(
		() => folioOpenings(positioned ?? [], scrollDetail?.folios),
		[positioned, scrollDetail?.folios],
	);
	const loadError = scrollQuery.error ?? pages?.error ?? null;
	const error =
		selection.error ??
		segmentationError ??
		(loadError ? visitorErrorMessage(loadError) : null);
	// Plain Sentences never have Segments; the others lose theirs to
	// Analysis Stripping. A book's are processed a Folio at a time, on request.
	const segmentable = sentences.filter((sentence) => !sentence.plain);
	const needsSegmentation =
		!pages &&
		segmentable.length > 0 &&
		segmentable.every((sentence) => sentence.segments.length === 0);

	async function handleSegmentSelection(
		sentence: SentenceView,
		clickedSegmentIndex: number,
		anchorElement: HTMLElement,
	) {
		youtubeControllerRef.current?.pauseForWordLookup();
		setNotice(null);
		await selection.select(
			sentence.sentenceId,
			clickedSegmentIndex,
			anchorElement,
		);
	}

	async function handleSegmentText() {
		if (!scrollDetail) return;
		setNotice(null);
		setSegmentationError(null);
		try {
			const result = await segmentText.run({
				visitorId,
				inspectionVisitorId: import.meta.env.DEV
					? visitorId
					: undefined,
				submissionKey: scrollDetail.submissionKey,
				sourceText: scrollDetail.sourceText,
				language: scrollDetail.language,
			});
			if (result.status === "Rejected") {
				setSegmentationError(result.message);
				return;
			}
			if (result.scrollId !== scrollDetail.scrollId) {
				setSegmentationError(
					"Segments were saved to a different Text.",
				);
				return;
			}
			setNotice("Text split into segments.");
		} catch (cause) {
			setSegmentationError(visitorErrorMessage(cause));
		}
	}

	if (scrollQuery.isPending || (pages && !pages.sentences && !loadError))
		return <ScrollViewSkeleton />;
	if (!scrollDetail) {
		return (
			<NotFoundView
				title="Text not found"
				description="This text does not exist, or it was removed from the demo."
			/>
		);
	}

	return (
		<PronounExplainer scrollId={scrollDetail.scrollId} reader={reader}>
			<SelectionTranslation
				scrollId={scrollDetail.scrollId}
				reader={reader}
			>
				<ScrollPresentation
					error={error}
					notice={notice}
					onSegmentClick={handleSegmentSelection}
					focus={focus.occurrence}
					selectedSegmentKey={selection.selectedSegmentKey}
					language={scrollDetail.language}
					sentences={sentences}
					sceneBreaks={scrollDetail.sceneBreaks}
					showSegmentAction={needsSegmentation}
					isSegmenting={segmentText.isPending}
					onSegmentText={() => void handleSegmentText()}
					readerRef={reader}
					sentenceElementsRef={sentenceElementsRef}
					activePlaybackSentenceId={activePlaybackSentenceId}
					onSeekSentence={
						scrollDetail.media?.kind === "youtube"
							? (startMs) =>
									youtubeControllerRef.current?.seekToMs(
										startMs,
									)
							: undefined
					}
					topMedia={
						scrollDetail.media?.kind === "youtube" ? (
							<YoutubePlayerDock
								media={scrollDetail.media}
								sentences={sentences}
								activeSentenceId={activePlaybackSentenceId}
								onActiveSentenceChange={
									setActivePlaybackSentenceId
								}
								sentenceElementsRef={sentenceElementsRef}
								controllerRef={youtubeControllerRef}
							/>
						) : null
					}
					leadIn={(sentence) => {
						const folio = openings.get(sentence.sentenceId);
						return folio ? <FolioRequest folio={folio} /> : null;
					}}
					end={
						pages?.hasNext ? null : (
							<ScrollEnd
								scrollId={scrollDetail.scrollId}
								originalUrl={scrollDetail.originalUrl}
							/>
						)
					}
				/>
			</SelectionTranslation>
		</PronounExplainer>
	);
}

export function ScrollPresentation({
	language,
	sentences,
	sceneBreaks,
	selectedSegmentKey,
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
	onSeekSentence,
	topMedia = null,
	leadIn,
	end = null,
}: {
	readonly language?: ScrollLanguage;
	readonly sentences: readonly SentenceView[];
	/** The paragraphs a Scene Break stands before. */
	readonly sceneBreaks?: readonly number[];
	readonly selectedSegmentKey: string | null;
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
	readonly onSeekSentence?: (startMs: number) => void;
	readonly topMedia?: ReactNode;
	/** What opens the paragraph a Sentence starts, such as a book passage's control. */
	readonly leadIn?: (sentence: SentenceView) => ReactNode;
	/** What follows the last Sentence, such as the way on to the next Scroll. */
	readonly end?: ReactNode;
}) {
	return (
		<div
			ref={readerRef}
			data-slot="text-reader"
			className="w-full min-h-full flex-auto bg-paper text-ink [overflow-anchor:none] motion-reduce:[&_*]:transition-none"
		>
			<div className={READER_BODY_CLASS} style={GROUND_COLUMN_STYLE}>
				{topMedia}
				<SentenceList
					language={language}
					sentences={sentences}
					sceneBreaks={sceneBreaks}
					selectedSegmentKey={selectedSegmentKey}
					onSegmentClick={onSegmentClick}
					focus={focus}
					sentenceElementsRef={sentenceElementsRef}
					activePlaybackSentenceId={activePlaybackSentenceId}
					onSeekSentence={onSeekSentence}
					leadIn={leadIn}
				/>
				{showSegmentAction ? (
					<div className="mt-8">
						<Button
							type="button"
							disabled={isSegmenting}
							onClick={onSegmentText}
						>
							<BookOpenIcon data-icon="inline-start" />
							{isSegmenting
								? "Splitting…"
								: "Split into segments"}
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
			</div>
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
	sentences,
	sceneBreaks = [],
	selectedSegmentKey,
	onSegmentClick,
	focus = null,
	sentenceElementsRef,
	activePlaybackSentenceId = null,
	onSeekSentence,
	leadIn,
}: {
	language?: ScrollLanguage;
	sentences: readonly SentenceView[];
	/** The paragraphs a Scene Break stands before. */
	sceneBreaks?: readonly number[];
	/** What opens the paragraph a Sentence starts, after any Scene Break. */
	leadIn?: (sentence: SentenceView) => ReactNode;
	selectedSegmentKey: string | null;
	onSegmentClick: (
		sentence: SentenceView,
		clickedSegmentIndex: number,
		anchorElement: HTMLElement,
	) => Promise<void>;
	/** The occurrence Go to source lands on: its Sentence is scrolled to once, its members lit. */
	focus?: OccurrenceFocus | null;
	sentenceElementsRef?: RefObject<Map<string, HTMLParagraphElement>>;
	activePlaybackSentenceId?: string | null;
	onSeekSentence?: (startMs: number) => void;
}) {
	const tts = useTtsPlayer();
	const localSentenceElements = useRef(
		new Map<string, HTMLParagraphElement>(),
	);
	const sentenceElements = sentenceElementsRef ?? localSentenceElements;
	const focusSentenceId = focus?.sentenceId ?? null;
	const landed = useRef<string | null>(null);
	const breaks = new Set(sceneBreaks);
	const drawn = new Set<number>();

	/* a book's page with the Sentence may come in after the focus */
	const sentenceCount = sentences.length;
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

	function sentenceSpeakLanguage(sentence: SentenceView) {
		if (!tts.available || sentence.plain) return null;
		if (sentence.stitchedText.trim().length === 0) return null;
		const lang =
			sentence.language && sentence.language !== "other"
				? sentence.language
				: scrollTargetLanguage;
		return lang && isTtsLanguage(lang) ? lang : null;
	}

	function renderSentenceItem(sentence: SentenceView, index: number) {
		const speakLang = sentenceSpeakLanguage(sentence);
		const isPlaybackActive =
			activePlaybackSentenceId !== null &&
			sentence.sentenceId === activePlaybackSentenceId;
		const sentenceNode = (
			<ReaderSentence
				sentence={sentence}
				scrollTargetLanguage={scrollTargetLanguage}
				selectedSegmentKey={selectedSegmentKey}
				focusMemberIndices={
					sentence.sentenceId === focusSentenceId
						? focus?.memberSegmentIndices
						: undefined
				}
				onSegmentClick={onSegmentClick}
				className={
					isPlaybackActive
						? "text-reader__sentence inline rounded-sm bg-raised/70 box-decoration-clone px-1 -mx-1"
						: "text-reader__sentence inline"
				}
				onSentenceElement={(element) => {
					if (element) {
						sentenceElements.current.set(
							sentence.sentenceId,
							element,
						);
					} else {
						sentenceElements.current.delete(sentence.sentenceId);
					}
				}}
			/>
		);
		const trailing =
			onSeekSentence && sentence.timeSpan ? (
				<SentenceSeekButton
					timeSpan={sentence.timeSpan}
					active={isPlaybackActive}
					onSeek={onSeekSentence}
				/>
			) : speakLang ? (
				<SentenceAudioButton
					language={speakLang}
					text={sentence.stitchedText}
					tts={tts}
				/>
			) : null;
		return (
			<Fragment key={sentence.sentenceId}>
				{index > 0 ? " " : null}
				{trailing ? (
					<div
						className="group/s inline"
						data-playback-active={isPlaybackActive || undefined}
					>
						{sentenceNode}
						{trailing}
					</div>
				) : (
					sentenceNode
				)}
			</Fragment>
		);
	}

	return (
		<article
			className={`space-y-7 ${READER_PROSE_CLASS} @max-md:space-y-6 @max-md:text-base`}
			aria-label="Text"
			lang={scrollLanguage}
			dir={scrollLanguage ? dirOf(scrollLanguage) : undefined}
		>
			{paragraphsOf(sentences).map((paragraph) => {
				const paragraphLanguage = paragraph.find(
					(sentence) =>
						sentence.language && sentence.language !== "other",
				)?.language;
				return (
					<section
						key={paragraph[0].sentenceId}
						lang={paragraphLanguage}
						dir={
							paragraphLanguage
								? dirOf(paragraphLanguage)
								: undefined
						}
					>
						{sceneBreakBefore(paragraph[0], breaks, drawn) ? (
							<SceneBreak />
						) : null}
						{leadIn?.(paragraph[0])}
						{paragraph[0].heading ? (
							<h2 className="mb-2 text-base font-semibold tracking-normal">
								{paragraph[0].heading}
							</h2>
						) : null}
						{paragraph.map(renderSentenceItem)}
					</section>
				);
			})}
			{tts.status === "error" &&
			tts.error &&
			tts.activeScope === "sentence" ? (
				<p role="status" className="text-xs text-destructive">
					{tts.error}
				</p>
			) : null}
		</article>
	);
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

/**
 * Scrolls the Sheet's own scroller, and only it, so the Sentence sits in
 * its middle; nothing around the Sheet moves.
 */
function centerInScroller(sentence: HTMLElement): void {
	const scroller = sentence.closest<HTMLElement>("[data-scroller]");
	if (!scroller) {
		sentence.scrollIntoView({ block: "center", behavior: "auto" });
		return;
	}
	const frame = scroller.getBoundingClientRect();
	const box = sentence.getBoundingClientRect();
	scroller.scrollTop += box.top - frame.top - (frame.height - box.height) / 2;
}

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

/** The reading column before its sentences arrive: two passages of bones set on the passage leading. */
export function ScrollViewSkeleton() {
	return (
		<div
			className="w-full min-h-full flex-auto bg-paper"
			role="status"
			aria-busy="true"
			aria-label="Loading Text"
		>
			<div
				aria-hidden="true"
				className={`${READER_BODY_CLASS} space-y-7 text-lg leading-[1.52] @max-md:space-y-6 @max-md:text-base`}
				style={GROUND_COLUMN_STYLE}
			>
				<NoteLinesSkeleton
					className="leading-[inherit]"
					widths={["w-full", "w-11/12", "w-full", "w-3/5"]}
				/>
				<NoteLinesSkeleton
					className="leading-[inherit]"
					widths={["w-full", "w-4/5", "w-2/5"]}
				/>
			</div>
		</div>
	);
}
