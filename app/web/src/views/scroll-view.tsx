import { convexQuery } from "@convex-dev/react-query";
import { useAtomSet } from "@effect/atom-react";
import { useQuery } from "@tanstack/react-query";
import { useMutation } from "convex/react";
import { Button, NoteLinesSkeleton } from "lego";
import { BookOpenIcon } from "lucide-react";
import {
	type ComponentProps,
	type ReactNode,
	type Ref,
	type RefObject,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";

import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { usePendingAction } from "@/hooks/use-pending-action";
import { useSegmentSelection } from "@/hooks/use-segment-selection";
import { visitorErrorMessage } from "@/lib/visitor-error";
import { FolioRequest, folioOpenings } from "@/views/folio-request";
import { NotFoundView } from "@/views/not-found-view";
import { PronounExplainer } from "@/views/pronoun-explainer";
import {
	usePagedScrolling,
	useScrollPages,
	useStartPosition,
} from "@/views/scroll-pages";
import { centerInScroller, ProseSentenceList } from "@/views/scroll-prose-list";
import { ScrollEnd, useScrollReading } from "@/views/scroll-reading";
import { SelectionTranslation } from "@/views/selection-translation";
import {
	type SentenceView,
	TimedTranscriptList,
} from "@/views/timed-transcript-list";
import {
	type OccurrenceFocus,
	useOccurrenceFocus,
} from "@/views/use-occurrence-focus";
import {
	type YoutubePlaybackHandle,
	YoutubePlayerDock,
} from "@/views/youtube-player-dock";
import { GROUND_COLUMN_STYLE } from "@/workspace/compass/pane-chrome";
import { paneChapterMenuAtom } from "@/workspace/compass/pane-header-meta";
import {
	useGroundPlace,
	useWorkspaceInteraction,
} from "@/workspace/workspace-controller";
import type { ScrollSubjectTarget } from "@/workspace/workspace-subject";
import { api } from "../../convex/_generated/api";
import {
	isScrollLanguage,
	type ScrollLanguage,
} from "../../shared/supported-target-language";
import type { YoutubeBookPartLink } from "../../shared/youtube";

/**
 * The reading column: the Ground column (`GROUND_COLUMN_STYLE`), so a
 * Scroll starts where its Pane bar's trail does. The Deck sits at one place
 * in its Pane, 12rem below its top (the battery's `DECK_TOP_REM`), so the
 * column's top leaves the first two lines above it under the Pane bar, and
 * its foot lets the last Sentence scroll clear of it.
 */
/** The reading passage's typography. */
const READER_PROSE_CLASS =
	"text-lg leading-[1.52] font-[430] tracking-[-0.015em]";

const READER_BODY_CLASS =
	"mx-auto w-full pt-8 pb-[max(5rem,calc(100svh-12rem))] sm:pt-12";

const MEDIA_READER_LAYOUT_CLASS = [
	"mx-auto w-full pb-[max(5rem,calc(100svh-12rem))]",
	"@min-[58rem]:grid @min-[58rem]:max-w-[78rem] @min-[58rem]:justify-center",
	"@min-[58rem]:grid-cols-[minmax(0,42.5rem)_minmax(18rem,22rem)] @min-[58rem]:gap-8 @min-[58rem]:px-6 @min-[58rem]:pt-10",
	"@min-[80rem]:grid-cols-[minmax(0,42.5rem)_24rem] @min-[80rem]:gap-12 @min-[80rem]:px-10 @min-[80rem]:pt-12",
].join(" ");

const MISSING_SOURCE_CONTEXT_NOTICE =
	"This Source Context is no longer available. The Text is still open, and no new resolution was started.";

export function ScrollView({ target }: { target: ScrollSubjectTarget }) {
	const visitorId = useAnonymousVisitorId();
	const { follow } = useWorkspaceInteraction();
	const [notice, setNotice] = useState<string | null>(null);
	const [segmentationError, setSegmentationError] = useState<string | null>(
		null,
	);
	const [activePlaybackSentenceId, setActivePlaybackSentenceId] = useState<
		string | null
	>(null);
	const [isPlaybackPlaying, setIsPlaybackPlaying] = useState(false);
	const [sentenceLiftOpen, setSentenceLiftOpen] = useState(false);
	const [selectionGlossOpen, setSelectionGlossOpen] = useState(false);
	const youtubeControllerRef = useRef<YoutubePlaybackHandle | null>(null);
	const handleSentenceLiftOpenChange = useCallback((open: boolean) => {
		setSentenceLiftOpen(open);
		if (open) youtubeControllerRef.current?.pauseForWordLookup();
	}, []);
	const handleGlossOpenChange = useCallback((open: boolean) => {
		setSelectionGlossOpen(open);
		if (open) youtubeControllerRef.current?.pauseForWordLookup();
	}, []);
	const sentenceElementsRef = useRef(new Map<string, HTMLParagraphElement>());
	const selection = useSegmentSelection(visitorId);
	const setChapterMenu = useAtomSet(paneChapterMenuAtom);
	const segmentText = usePendingAction(api.orchestration.submitText);
	const setDone = useMutation(api.library.setDone);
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
	const place = useGroundPlace();
	const { ground } = place;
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

	function handleOpenSiblingPart(
		part: YoutubeBookPartLink,
		markCurrentDone: boolean,
	) {
		if (!scrollDetail) return;
		if (markCurrentDone && place.ground) {
			void setDone({
				scrollId: scrollDetail.scrollId,
				visitorId,
				done: true,
			});
		}
		const targetScroll = {
			kind: "Scroll" as const,
			scrollId: part.scrollId,
			title: part.title,
		};
		if (place.line && place.line.length > 0) {
			place.walk(place.line.length - 1, [targetScroll]);
		} else {
			place.walk(0, [targetScroll]);
		}
	}

	const openSiblingRef = useRef(handleOpenSiblingPart);
	openSiblingRef.current = handleOpenSiblingPart;
	const siblingParts = scrollDetail?.siblingParts;
	const activeScrollId = scrollDetail?.scrollId;
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- publishes active book chapter list to the top bar's Location Popover while mounted
	useEffect(() => {
		if (
			!place.ground ||
			!activeScrollId ||
			!siblingParts ||
			siblingParts.length <= 1
		) {
			return;
		}
		setChapterMenu({
			currentScrollId: activeScrollId,
			parts: siblingParts,
			onSelectPart: (part) => openSiblingRef.current(part, false),
		});
		return () => setChapterMenu(null);
	}, [activeScrollId, place.ground, setChapterMenu, siblingParts]);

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
				description="This text does not exist, or it was removed."
			/>
		);
	}

	return (
		<PronounExplainer
			scrollId={scrollDetail.scrollId}
			reader={reader}
			onOpenGuide={(guideId) => follow({ kind: "Guide", guideId })}
		>
			<SelectionTranslation
				scrollId={scrollDetail.scrollId}
				reader={reader}
				onGlossOpenChange={handleGlossOpenChange}
				onOpenGuide={(guideId) => follow({ kind: "Guide", guideId })}
			>
				<ScrollPresentation
					error={error}
					notice={notice}
					onSegmentClick={handleSegmentSelection}
					focus={focus.occurrence}
					selectedSegmentKey={selection.selectedSegmentKey}
					pendingSegmentKey={selection.pendingSegmentKey}
					language={scrollDetail.language}
					sentences={sentences}
					sceneBreaks={scrollDetail.sceneBreaks}
					showSegmentAction={needsSegmentation}
					isSegmenting={segmentText.isPending}
					onSegmentText={() => void handleSegmentText()}
					readerRef={reader}
					sentenceElementsRef={sentenceElementsRef}
					activePlaybackSentenceId={activePlaybackSentenceId}
					isPlaybackPlaying={isPlaybackPlaying}
					onSeekSentence={
						scrollDetail.media?.kind === "youtube"
							? (startMs) =>
									youtubeControllerRef.current?.seekToMs(
										startMs,
									)
							: undefined
					}
					onSentenceLiftOpenChange={
						scrollDetail.media?.kind === "youtube"
							? handleSentenceLiftOpenChange
							: undefined
					}
					companionMedia={
						scrollDetail.media?.kind === "youtube" ? (
							<YoutubePlayerDock
								scrollId={scrollDetail.scrollId}
								media={scrollDetail.media}
								sentences={sentences}
								pageTimeSpans={scrollDetail.pageTimeSpans}
								siblingParts={scrollDetail.siblingParts}
								activeSentenceId={activePlaybackSentenceId}
								deckOpen={
									selection.selectedSegmentKey !== null ||
									place.covered
								}
								playbackHeld={
									selection.selectedSegmentKey !== null ||
									place.covered ||
									sentenceLiftOpen ||
									selectionGlossOpen
								}
								onActiveSentenceChange={
									setActivePlaybackSentenceId
								}
								onPlayingChange={setIsPlaybackPlaying}
								onEnsurePositionLoaded={pages?.jumpToPosition}
								onOpenSiblingPart={handleOpenSiblingPart}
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
	/** What opens the paragraph a Sentence starts, such as a book passage's control. */
	readonly leadIn?: (sentence: SentenceView) => ReactNode;
	/** What follows the last Sentence, such as the way on to the next Scroll. */
	readonly end?: ReactNode;
}) {
	const proseBody = (
		<>
			<SentenceList
				language={language}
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
			className="@container w-full min-h-full flex-auto bg-paper text-ink [overflow-anchor:none] motion-reduce:[&_*]:transition-none"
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
				<div className={READER_BODY_CLASS} style={GROUND_COLUMN_STYLE}>
					{proseBody}
				</div>
			)}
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
	pendingSegmentKey = null,
	onSegmentClick,
	focus = null,
	sentenceElementsRef,
	activePlaybackSentenceId = null,
	isPlaybackPlaying = false,
	onSeekSentence,
	onSentenceLiftOpenChange,
	leadIn,
}: {
	language?: ScrollLanguage;
	sentences: readonly SentenceView[];
	/** The paragraphs a Scene Break stands before. */
	sceneBreaks?: readonly number[];
	/** What opens the paragraph a Sentence starts, after any Scene Break. */
	leadIn?: (sentence: SentenceView) => ReactNode;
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

	if (onSeekSentence) {
		return (
			<TimedTranscriptList
				sentences={sentences}
				breaks={breaks}
				proseClassName={READER_PROSE_CLASS}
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
			/>
		);
	}

	return (
		<ProseSentenceList
			sentences={sentences}
			breaks={breaks}
			proseClassName={READER_PROSE_CLASS}
			scrollLanguage={scrollLanguage}
			scrollTargetLanguage={scrollTargetLanguage}
			selectedSegmentKey={selectedSegmentKey}
			pendingSegmentKey={pendingSegmentKey}
			focus={focus}
			focusSentenceId={focusSentenceId}
			sentenceElements={sentenceElements}
			onSegmentClick={onSegmentClick}
			leadIn={leadIn}
		/>
	);
}

/** The reading column before its sentences arrive: two passages of bones set on the passage leading. */
function ScrollViewSkeleton() {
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
