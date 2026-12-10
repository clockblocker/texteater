import { useAtomSet, useAtomValue } from "@effect/atom-react";
import { ReaderPlainSegment, ReaderSegment } from "lego";
import {
	type PointerEvent,
	type ReactNode,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";

import { segmentKey } from "@/hooks/use-segment-selection";
import {
	defaultLongPressScheduler,
	ExplainerBadge,
	explainerSegmentState,
	type LongPressScheduler,
	usePronounLongPress,
	useScrollExplainer,
} from "@/views/pronoun-explainer";
import {
	type ExplainerTarget,
	explainerHeldAtom,
	holdsExplainerModifier,
	hoveredPronounAtom,
	hoveredPronounInAtom,
	stickyPronounInAtom,
} from "@/views/pronoun-explainer-atoms";
import {
	combinedSegmentClass,
	displayStateForSegment,
	explainerSegmentClass,
	fusedRuns,
	isSegmentDisabled,
	pronounTargetOf,
	type SentenceSegmentView,
	segmentAccessibleLabel,
	segmentGroupAttr,
	segmentGroups,
	segmentInteraction,
	segmentTone,
} from "@/views/reader-sentence-segments";
import {
	groupPunctuationRuns,
	renderStyledSegmentText,
} from "@/views/reader-sentence-text";
import { useScrollSentenceStyles } from "@/views/sentence-styles";
import {
	isPlainSentence,
	type ScrollLanguage,
} from "../../shared/supported-target-language";
import { dirOf } from "../../shared/text-direction";

export type { LongPressScheduler };
export { segmentGroups };

/** What one Sentence needs to read and click, wherever it is shown. */
export type ReaderSentenceData = {
	readonly sentenceId: string;
	/** The Detected Language; absent when it stayed undetermined. */
	readonly language?: string;
	readonly stitchedText: string;
	readonly segments: readonly SentenceSegmentView[];
	/** Intake could not segment the Sentence, so its words have no units. */
	readonly segmentationFailed?: true;
};

/**
 * One Sentence of running text whose ResolvableText Segments select like
 * words in the reader. The same paragraph serves a Scroll and a Definition
 * block: hover and focus preview every member of the word's group (see
 * `segmentGroups`), a click selects that group, and the members of a
 * focused occurrence wear the selected rule. Selection outranks preview.
 * A Sentence intake could not segment shows as not segmented: hover and
 * focus preview no word, since none has a unit, and a click selects only
 * the word clicked. A Plain Sentence, in another language than the Scroll's
 * target or in none detected, has no Segments: it reads as plain text in
 * its own language and direction.
 *
 * In a Scroll's reader, holding the Explainer Modifier (Cmd, or Ctrl off
 * Apple platforms) turns hovers and clicks into the explainer's: a pronoun
 * unit under the pointer turns bold with a "?" on the chunk hovered, a
 * click asks what it refers to, and no other word previews or selects.
 */
/** Keeps `pressed` active across the pointerup -> click gap, clearing cleanly if no click follows. */
const PRESS_RELEASE_GRACE_MS = 80;

export function ReaderSentence<S extends ReaderSentenceData>({
	sentence,
	scrollTargetLanguage,
	focusMemberIndices = [],
	selectedSegmentKey,
	pendingSegmentKey = null,
	onSegmentClick,
	onSentenceElement,
	className = "text-reader__sentence",
	unitSeparator,
	underlineIdle = false,
	longPressScheduler = defaultLongPressScheduler,
}: {
	readonly sentence: S;
	readonly scrollTargetLanguage?: ScrollLanguage;
	readonly focusMemberIndices?: readonly number[];
	readonly selectedSegmentKey: string | null;
	readonly pendingSegmentKey?: string | null;
	readonly onSegmentClick: (
		sentence: S,
		clickedSegmentIndex: number,
		anchorElement: HTMLElement,
	) => Promise<void> | void;
	readonly onSentenceElement?: (element: HTMLParagraphElement | null) => void;
	readonly className?: string;
	/** Optional separator drawn in place of whitespace between two distinct units (e.g. `" · "` in a phraseme Breakdown). */
	readonly unitSeparator?: ReactNode;
	/** Draws a quiet resting underline on idle clickable segments (used in phraseme Breakdowns). */
	readonly underlineIdle?: boolean;
	readonly longPressScheduler?: LongPressScheduler;
}) {
	const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
	const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
	const [pressedIndex, setPressedIndex] = useState<number | null>(null);
	const pressOriginRef = useRef<{
		readonly pointerId: number;
		readonly x: number;
		readonly y: number;
	} | null>(null);
	const pressReleaseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
		null,
	);

	function clearPressReleaseTimer() {
		if (pressReleaseTimerRef.current !== null) {
			clearTimeout(pressReleaseTimerRef.current);
			pressReleaseTimerRef.current = null;
		}
	}

	function cancelPressed() {
		clearPressReleaseTimer();
		pressOriginRef.current = null;
		setPressedIndex(null);
	}

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- clears pending pointer-release grace timer on unmount
	useEffect(
		() => () => {
			if (pressReleaseTimerRef.current !== null) {
				clearTimeout(pressReleaseTimerRef.current);
				pressReleaseTimerRef.current = null;
			}
		},
		[],
	);
	const explainer = useScrollExplainer();
	const explaining = useAtomValue(explainerHeldAtom) && explainer !== null;
	const hoveredPronoun = useAtomValue(
		hoveredPronounInAtom(sentence.sentenceId),
	);
	const stickyPronoun = useAtomValue(
		stickyPronounInAtom(sentence.sentenceId),
	);
	const setHoveredPronoun = useAtomSet(hoveredPronounAtom);
	const longPress = usePronounLongPress(longPressScheduler);
	// Built once per Sentence view, so a hover reads a map and asks nobody.
	const groups = useMemo(
		() => segmentGroups(sentence.segments),
		[sentence.segments],
	);
	const notSegmented = sentence.segmentationFailed === true;
	const plain = isPlainSentence(sentence.language, scrollTargetLanguage);
	const previewIndex =
		notSegmented || explaining ? null : (hoveredIndex ?? focusedIndex);
	const previewGroup =
		previewIndex === null ? undefined : groups.get(previewIndex);
	const pressedGroup =
		pressedIndex === null || notSegmented || explaining
			? undefined
			: groups.get(pressedIndex);
	const selectedSegment = sentence.segments.find(
		(segment) =>
			segmentKey(sentence.sentenceId, segment.index) ===
			selectedSegmentKey,
	);
	const selectedGroup = selectedSegment
		? groups.get(selectedSegment.index)
		: undefined;
	const pendingSegment = pendingSegmentKey
		? sentence.segments.find(
				(segment) =>
					segmentKey(sentence.sentenceId, segment.index) ===
					pendingSegmentKey,
			)
		: undefined;
	const pendingGroup = pendingSegment
		? groups.get(pendingSegment.index)
		: undefined;

	const sentenceStylesHost = useScrollSentenceStyles();
	const sentenceStyleSpans =
		sentenceStylesHost?.stylesForSentence(sentence.sentenceId) ?? [];
	const activeTranslationAnchor =
		sentenceStylesHost?.activeAnchor?.sentenceId === sentence.sentenceId
			? sentenceStylesHost.activeAnchor
			: null;
	const openSentenceAnchors = useMemo(() => {
		if (!sentenceStylesHost || sentenceStylesHost.openAnchors.length === 0)
			return null;
		const matching = sentenceStylesHost.openAnchors.filter(
			(anchor) => anchor.sentenceId === sentence.sentenceId,
		);
		return matching.length > 0 ? matching : null;
	}, [sentence.sentenceId, sentenceStylesHost]);

	const segmentStartOffsets = useMemo(() => {
		const offsets = new Map<number, number>();
		let cursor = 0;
		for (const seg of sentence.segments) {
			offsets.set(seg.index, cursor);
			cursor += seg.text.length;
		}
		return offsets;
	}, [sentence.segments]);

	const sentenceLang =
		sentence.language && sentence.language !== "other"
			? sentence.language
			: undefined;

	const runs = groupPunctuationRuns(fusedRuns(sentence.segments));

	function renderRun(run: SentenceSegmentView[]) {
		if (run.length === 1) {
			return renderSegment(run[0] as SentenceSegmentView);
		}
		return (
			<span key={`fused-${run[0]?.index}`} className="whitespace-nowrap">
				{run.map(renderSegment)}
			</span>
		);
	}

	return (
		<p
			className={className}
			ref={onSentenceElement}
			data-sentence={sentence.sentenceId}
			data-segmentation={notSegmented ? "failed" : undefined}
			data-plain={plain || undefined}
			lang={sentenceLang}
			dir={
				sentenceLang ? dirOf(sentenceLang) : plain ? "auto" : undefined
			}
			title={notSegmented ? "Not segmented" : undefined}
		>
			{sentence.segments.length === 0 ? (
				<span>
					{renderStyledSegmentText(
						sentence.stitchedText,
						0,
						sentenceStyleSpans,
					)}
				</span>
			) : (
				runs.map(renderRun)
			)}
		</p>
	);

	function handleSegmentClick(
		event: React.MouseEvent<HTMLButtonElement>,
		segmentIndex: number,
		target: ExplainerTarget | null,
	) {
		cancelPressed();
		if (longPress.consumeSuppressedClick(segmentIndex)) {
			event.preventDefault();
			return;
		}
		// Finishing a text drag-selection never clicks the word under the pointer.
		const activeSelection = window.getSelection();
		if (activeSelection && !activeSelection.isCollapsed) return;
		// A pointer click leaves no focus ring behind; keyboard activation keeps its ring.
		if (event.detail > 0) event.currentTarget.blur();
		if (explainer && (explaining || holdsExplainerModifier(event))) {
			// An explainer click explains a pronoun or opens a curated Guide and opens no Deck.
			event.preventDefault();
			if (target) explainer.explain(target);
			else
				explainer.explainUnitGuide?.(sentence.sentenceId, segmentIndex);
			return;
		}
		void onSegmentClick(sentence, segmentIndex, event.currentTarget);
	}

	function isBetweenUnits(segmentIndex: number): boolean {
		if (unitSeparator === undefined) return false;
		const previous = sentence.segments[segmentIndex - 1];
		const next = sentence.segments[segmentIndex + 1];
		if (
			previous?.kind !== "ResolvableText" ||
			next?.kind !== "ResolvableText"
		) {
			return false;
		}
		return groups.get(previous.index) !== groups.get(next.index);
	}

	function renderPlainSegment(segment: SentenceSegmentView) {
		const startOffset = segmentStartOffsets.get(segment.index) ?? 0;
		if (segment.kind === "Whitespace" && isBetweenUnits(segment.index)) {
			return (
				<ReaderPlainSegment
					key={segment.index}
					className="text-ink-faint"
				>
					{unitSeparator}
				</ReaderPlainSegment>
			);
		}
		return (
			<ReaderPlainSegment key={segment.index}>
				{renderStyledSegmentText(
					segment.text,
					startOffset,
					sentenceStyleSpans,
				)}
			</ReaderPlainSegment>
		);
	}

	function handleSegmentPointerEnter(
		event: PointerEvent<HTMLButtonElement>,
		segmentIndex: number,
		target: ExplainerTarget | null,
		anchorId: string | undefined,
	) {
		if (event.pointerType === "touch") return;
		setHoveredIndex(segmentIndex);
		if (target) setHoveredPronoun(target);
		if (anchorId) sentenceStylesHost?.setActiveAnchorId(anchorId);
	}

	function handleSegmentPointerLeave(
		event: PointerEvent<HTMLButtonElement>,
		target: ExplainerTarget | null,
		anchorId: string | undefined,
	) {
		if (event.pointerType === "touch") return;
		setHoveredIndex(null);
		if (pressOriginRef.current?.pointerId === event.pointerId) {
			cancelPressed();
		}
		if (target) setHoveredPronoun(null);
		if (anchorId && sentenceStylesHost?.activeAnchorId === anchorId) {
			sentenceStylesHost.setActiveAnchorId(null);
		}
	}

	function handleSegmentPointerDown(
		event: PointerEvent<HTMLButtonElement>,
		segmentIndex: number,
		isDisabled: boolean,
		longPressTrigger: (() => void) | null,
	) {
		if (event.button === 0 && !isDisabled) {
			clearPressReleaseTimer();
			pressOriginRef.current = {
				pointerId: event.pointerId,
				x: event.clientX,
				y: event.clientY,
			};
			setPressedIndex(segmentIndex);
		}
		longPress.onPointerDown(event, segmentIndex, longPressTrigger);
	}

	function handleSegmentPointerMove(event: PointerEvent<HTMLButtonElement>) {
		const origin = pressOriginRef.current;
		if (
			origin &&
			origin.pointerId === event.pointerId &&
			Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > 4
		) {
			cancelPressed();
		}
		longPress.onPointerMove(event);
	}

	function handleSegmentPointerUp(event: PointerEvent<HTMLButtonElement>) {
		if (pressOriginRef.current?.pointerId === event.pointerId) {
			pressOriginRef.current = null;
			clearPressReleaseTimer();
			pressReleaseTimerRef.current = setTimeout(() => {
				pressReleaseTimerRef.current = null;
				setPressedIndex(null);
			}, PRESS_RELEASE_GRACE_MS);
		}
		longPress.onPointerEnd(event);
	}

	function handleSegmentPointerCancel(
		event: PointerEvent<HTMLButtonElement>,
	) {
		if (pressOriginRef.current?.pointerId === event.pointerId) {
			cancelPressed();
		}
		longPress.onPointerEnd(event);
	}

	function describeResolvableSegment(segment: SentenceSegmentView) {
		const isPreviewed = previewGroup?.includes(segment.index) ?? false;
		const isPressed = pressedGroup?.includes(segment.index) ?? false;
		const isPending = pendingGroup?.includes(segment.index) ?? false;
		/* The group of a word the reader picked, or the occurrence the
		   focused Note points at: both wear the selected rule. */
		const isSelected =
			focusMemberIndices.includes(segment.index) ||
			(selectedGroup?.includes(segment.index) ?? false);
		const isAnchorHighlighted =
			activeTranslationAnchor?.memberSegmentIndices.includes(
				segment.index,
			) ?? false;
		const matchingAnchorId = openSentenceAnchors?.find((anchor) =>
			anchor.memberSegmentIndices.includes(segment.index),
		)?.id;
		const displayState = displayStateForSegment(
			segment,
			isPreviewed,
			isSelected,
		);
		const target = pronounTargetOf(sentence.sentenceId, segment, explainer);
		const { explained, badgeTarget } = explainerSegmentState({
			explainer,
			explaining,
			pronounSegments: target?.pronoun,
			hoveredPronoun,
			stickyPronoun,
			segmentIndex: segment.index,
		});
		const isDisabled = isSegmentDisabled(
			segment,
			plain,
			explaining,
			target,
		);
		const longPressTrigger =
			explainer && target && !isDisabled && !explaining
				? () => explainer.explain(target, { sticky: true })
				: null;
		const baseSegmentClass = combinedSegmentClass(
			explainerSegmentClass(explaining, target, explained),
			underlineIdle &&
				!plain &&
				!isPreviewed &&
				!isPressed &&
				!isSelected &&
				displayState === undefined,
		);
		const anchorHighlightClass = isAnchorHighlighted
			? "bg-[var(--hl-bg-active)] shadow-[0_0_0_2px_var(--hl-bg-active)]"
			: undefined;
		const segmentClass =
			[baseSegmentClass, anchorHighlightClass]
				.filter(Boolean)
				.join(" ") || undefined;

		return {
			isPressed,
			isPending,
			isSelected,
			isAnchorHighlighted,
			matchingAnchorId,
			displayState,
			target,
			badgeTarget,
			isFamiliar: segment.familiar === true && !segment.encountered,
			isDisabled,
			longPressTrigger,
			visibleGender:
				segment.encountered || segment.familiar
					? segment.gender
					: undefined,
			segmentClass,
		};
	}

	function renderSegment(segment: SentenceSegmentView) {
		if (segment.kind !== "ResolvableText") {
			return renderPlainSegment(segment);
		}
		const startOffset = segmentStartOffsets.get(segment.index) ?? 0;
		const view = describeResolvableSegment(segment);

		return (
			<ReaderSegment
				key={segment.index}
				data-state={view.displayState}
				data-pending={view.isPending ? "true" : undefined}
				data-translation-anchor={
					view.isAnchorHighlighted ? "active" : undefined
				}
				pending={view.isPending}
				tone={segmentTone(view.displayState, segment)}
				gender={view.visibleGender}
				familiar={view.isFamiliar}
				interaction={segmentInteraction(
					view.displayState,
					view.isPressed,
					view.isSelected,
				)}
				data-segment={segment.index}
				data-pronoun-explainer={
					view.longPressTrigger ? "true" : undefined
				}
				data-segment-group={segmentGroupAttr(
					notSegmented,
					groups,
					segment.index,
				)}
				className={view.segmentClass}
				disabled={view.isDisabled}
				aria-pressed={view.isSelected}
				aria-label={segmentAccessibleLabel(segment, notSegmented)}
				onBlur={() => setFocusedIndex(null)}
				onFocus={() => setFocusedIndex(segment.index)}
				onPointerEnter={(event) =>
					handleSegmentPointerEnter(
						event,
						segment.index,
						view.target,
						view.matchingAnchorId,
					)
				}
				onPointerLeave={(event) =>
					handleSegmentPointerLeave(
						event,
						view.target,
						view.matchingAnchorId,
					)
				}
				onPointerDown={(event) =>
					handleSegmentPointerDown(
						event,
						segment.index,
						view.isDisabled,
						view.longPressTrigger,
					)
				}
				onPointerMove={handleSegmentPointerMove}
				onPointerUp={handleSegmentPointerUp}
				onPointerCancel={handleSegmentPointerCancel}
				onContextMenu={(event) =>
					longPress.onContextMenu(event, segment.index)
				}
				onKeyDown={() => longPress.clearSuppressedClick(segment.index)}
				onClick={(event) =>
					handleSegmentClick(event, segment.index, view.target)
				}
			>
				{renderStyledSegmentText(
					segment.text,
					startOffset,
					sentenceStyleSpans,
				)}
				{view.badgeTarget && explainer ? (
					<ExplainerBadge
						status={explainer.statusOf(
							view.badgeTarget.sentenceId,
							view.badgeTarget.pronoun,
						)}
					/>
				) : null}
			</ReaderSegment>
		);
	}
}
