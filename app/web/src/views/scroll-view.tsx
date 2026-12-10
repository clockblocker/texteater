import { convexQuery } from "@convex-dev/react-query";
import { useAtomSet } from "@effect/atom-react";
import { useQuery } from "@tanstack/react-query";
import { useMutation } from "convex/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { usePendingAction } from "@/hooks/use-pending-action";
import { useSegmentSelection } from "@/hooks/use-segment-selection";
import { visitorErrorMessage } from "@/lib/visitor-error";
import { HeadingSkeleton, PlainTitle } from "@/presentation/heading";
import {
	PresentationLayout,
	usePresentationHost,
} from "@/presentation/presentation-content";
import { FolioRequest, FolioRescueChip } from "@/views/folio-request";
import { NotFoundBody } from "@/views/not-found-view";
import { PronounExplainer } from "@/views/pronoun-explainer";
import {
	usePublishScrollInspector,
	usePublishScrollProgress,
} from "@/views/scroll-inspector-sync";
import {
	usePagedScrolling,
	useScrollPages,
	useStartPosition,
} from "@/views/scroll-pages";
import { ScrollPresentation, SentenceList } from "@/views/scroll-presentation";
import { ScrollEnd, useScrollReading } from "@/views/scroll-reading";
import { ScrollViewSkeleton } from "@/views/scroll-skeleton";
import { SelectionTranslation } from "@/views/selection-translation";
import { ScrollSentenceStyles } from "@/views/sentence-styles";
import type { SentenceView } from "@/views/timed-transcript-list";
import { useFolioActivation } from "@/views/use-folio-activation";
import { useOccurrenceFocus } from "@/views/use-occurrence-focus";
import {
	type YoutubePlaybackHandle,
	YoutubePlayerDock,
} from "@/views/youtube-player-dock";
import { paneChapterMenuAtom } from "@/workspace/compass/pane-header-atoms";
import {
	useDealtSelection,
	useGroundPlace,
	useWorkspaceInteraction,
} from "@/workspace/workspace-controller";
import type { ScrollSubjectTarget } from "@/workspace/workspace-subject";
import { api } from "../../convex/_generated/api";
import type { YoutubeBookPartLink } from "../../shared/youtube";

export { ScrollPresentation, SentenceList };

const MISSING_SOURCE_CONTEXT_NOTICE =
	"This Source Context is no longer available. The Text is still open, and no new resolution was started.";

function resolveScrollHeading(
	needsHeading: boolean,
	scrollTitle: string | undefined,
	isPending: boolean,
	hasDetail: boolean,
) {
	if (!needsHeading) return null;
	if (scrollTitle !== undefined)
		return <PlainTitle>{scrollTitle}</PlainTitle>;
	if (!isPending && !hasDetail)
		return <PlainTitle>Text not found</PlainTitle>;
	return <HeadingSkeleton />;
}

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
	const dealtSelection = useDealtSelection();
	const selection = useSegmentSelection(visitorId);
	const setChapterMenu = useAtomSet(paneChapterMenuAtom);
	const segmentText = usePendingAction(api.orchestration.submitText);
	const setDone = useMutation(api.library.setDone);
	const focus = useOccurrenceFocus(
		target.scrollId,
		target.focusAttestationId ?? null,
		() => setNotice(MISSING_SOURCE_CONTEXT_NOTICE),
	);

	const host = usePresentationHost();
	const needsHeading = host?.form === "cover" || Boolean(host?.inlineHeading);
	const titleQuery = useQuery(
		convexQuery(
			api.library.title,
			needsHeading && target.title === undefined
				? {
						kind: "Scroll",
						id: target.scrollId,
						visitorId,
					}
				: "skip",
		),
	);
	const scrollTitle = target.title ?? titleQuery.data ?? undefined;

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
	usePublishScrollProgress({
		ground,
		scrollId: scrollDetail?.scrollId,
		loaded: loadedSentences !== null,
		reader,
	});
	usePublishScrollInspector({
		ground,
		scrollId: scrollDetail?.scrollId,
		title: target.title ?? sentences[0]?.heading?.trim() ?? "Reading",
		language: scrollDetail?.language,
		originalUrl: scrollDetail?.originalUrl,
		sentences,
	});
	const folioActivation = useFolioActivation(
		positioned ?? undefined,
		scrollDetail?.folios,
		reader,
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
			{
				sentence,
				scrollId: target.scrollId,
				scrollTitle: target.title,
				language: scrollDetail?.language,
			},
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

	const isPending = Boolean(
		scrollQuery.isPending || (pages && !pages.sentences && !loadError),
	);
	const heading = resolveScrollHeading(
		needsHeading,
		scrollTitle,
		isPending,
		Boolean(scrollDetail),
	);
	const isYoutube = scrollDetail?.media?.kind === "youtube";
	const playbackHeld =
		selection.selectedSegmentKey !== null ||
		place.covered ||
		sentenceLiftOpen ||
		selectionGlossOpen;

	if (isPending) {
		return (
			<PresentationLayout heading={heading}>
				<ScrollViewSkeleton />
			</PresentationLayout>
		);
	}
	if (!scrollDetail) {
		return (
			<PresentationLayout heading={heading}>
				<NotFoundBody
					title="Text not found"
					description="This text does not exist, or it was removed."
				/>
			</PresentationLayout>
		);
	}

	return (
		<PresentationLayout heading={heading}>
			<PronounExplainer
				scrollId={scrollDetail.scrollId}
				reader={reader}
				onOpenGuide={(guideId) => follow({ kind: "Guide", guideId })}
			>
				<ScrollSentenceStyles
					scrollId={scrollDetail.scrollId}
					reader={reader}
				>
					<SelectionTranslation
						scrollId={scrollDetail.scrollId}
						reader={reader}
						sentences={sentences}
						onGlossOpenChange={handleGlossOpenChange}
						onOpenGuide={(guideId) =>
							follow({ kind: "Guide", guideId })
						}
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
								isYoutube
									? (startMs) =>
											youtubeControllerRef.current?.seekToMs(
												startMs,
											)
									: undefined
							}
							onSentenceLiftOpenChange={
								isYoutube
									? handleSentenceLiftOpenChange
									: undefined
							}
							companionMedia={
								scrollDetail.media?.kind === "youtube" ? (
									<YoutubePlayerDock
										scrollId={scrollDetail.scrollId}
										media={scrollDetail.media}
										sentences={sentences}
										pageTimeSpans={
											scrollDetail.pageTimeSpans
										}
										siblingParts={scrollDetail.siblingParts}
										activeSentenceId={
											activePlaybackSentenceId
										}
										deckOpen={
											dealtSelection !== null ||
											place.covered
										}
										playbackHeld={playbackHeld}
										onActiveSentenceChange={
											setActivePlaybackSentenceId
										}
										onPlayingChange={setIsPlaybackPlaying}
										onEnsurePositionLoaded={
											pages?.jumpToPosition
										}
										onOpenSiblingPart={
											handleOpenSiblingPart
										}
										sentenceElementsRef={
											sentenceElementsRef
										}
										controllerRef={youtubeControllerRef}
									/>
								) : null
							}
							leadIn={(sentence) => {
								const folio = folioActivation.openings.get(
									sentence.sentenceId,
								);
								return folio ? (
									<FolioRequest
										folio={folio}
										nudged={
											folioActivation.nudgedFolioId ===
											folio.folioId
										}
										onActivate={
											folioActivation.onActivateFolio
										}
										onAwakened={
											folioActivation.onFolioAwakened
										}
									/>
								) : null;
							}}
							isSentenceAwakened={(sentence) =>
								folioActivation.isSentenceAwakened(
									sentence.sentenceId,
								)
							}
							onUnprocessedSentenceTap={(sentence) =>
								folioActivation.onUnprocessedSentenceTap(
									sentence.sentenceId,
								)
							}
							floatingFooter={
								folioActivation.rescueFolio ? (
									<FolioRescueChip
										folio={folioActivation.rescueFolio}
										onActivate={
											folioActivation.onActivateFolio
										}
										onDismiss={
											folioActivation.dismissRescue
										}
									/>
								) : null
							}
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
				</ScrollSentenceStyles>
			</PronounExplainer>
		</PresentationLayout>
	);
}
