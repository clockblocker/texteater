import { useAtomSet, useAtomValue } from "@effect/atom-react";
import { ReaderPlainSegment, ReaderSegment } from "lego";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";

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
const WHITESPACE_ONLY = /^\s+$/u;
const PUNCTUATION_ONLY = /^[\p{P}\p{S}]+$/u;
const MAX_GLUED_RUN_CHARS = 32;
const MAX_ALWAYS_GLUED_PUNCT_CHARS = 4;
/** Keeps `pressed` active across the pointerup -> click gap, clearing cleanly if no click follows. */
const PRESS_RELEASE_GRACE_MS = 80;

function isWhitespaceRun(run: readonly SentenceSegmentView[]): boolean {
	return (
		run.length === 1 &&
		(run[0]?.kind === "Whitespace" ||
			WHITESPACE_ONLY.test(run[0]?.text ?? ""))
	);
}

function isPunctuationRun(run: readonly SentenceSegmentView[]): boolean {
	return (
		run.length === 1 &&
		run[0]?.kind !== "ResolvableText" &&
		PUNCTUATION_ONLY.test(run[0]?.text ?? "")
	);
}

function runCharLength(run: readonly SentenceSegmentView[]): number {
	return run.reduce((sum, seg) => sum + seg.text.length, 0);
}

/**
 * Keeps punctuation glued to its adjacent word (`„Nun,`, `totschlagen,`, `Packan?“`)
 * so `<button>` inline-block boundaries never strand a comma or quote on a new line.
 */
function groupPunctuationRuns(
	runs: readonly SentenceSegmentView[][],
): SentenceSegmentView[][] {
	const groups: SentenceSegmentView[][] = [];
	let pendingOpening = false;
	for (const run of runs) {
		if (isWhitespaceRun(run)) {
			groups.push(run);
			pendingOpening = false;
			continue;
		}
		if (isPunctuationRun(run)) {
			const previous = groups.at(-1);
			const punctLen = runCharLength(run);
			if (
				previous &&
				!isWhitespaceRun(previous) &&
				(punctLen <= MAX_ALWAYS_GLUED_PUNCT_CHARS ||
					runCharLength(previous) + punctLen <= MAX_GLUED_RUN_CHARS)
			) {
				previous.push(...run);
			} else {
				groups.push([...run]);
				pendingOpening = true;
			}
			continue;
		}
		const previous = groups.at(-1);
		if (
			pendingOpening &&
			previous &&
			(runCharLength(previous) <= MAX_ALWAYS_GLUED_PUNCT_CHARS ||
				runCharLength(previous) + runCharLength(run) <=
					MAX_GLUED_RUN_CHARS)
		) {
			previous.push(...run);
		} else {
			groups.push([...run]);
		}
		pendingOpening = false;
	}
	return groups;
}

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
				<span>{sentence.stitchedText}</span>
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
				{segment.text}
			</ReaderPlainSegment>
		);
	}

	function renderSegment(segment: SentenceSegmentView) {
		if (segment.kind !== "ResolvableText") {
			return renderPlainSegment(segment);
		}
		const isPreviewed = previewGroup?.includes(segment.index) ?? false;
		const isPressed = pressedGroup?.includes(segment.index) ?? false;
		const isPending = pendingGroup?.includes(segment.index) ?? false;
		/* The group of a word the reader picked, or the occurrence the
		   focused Note points at: both wear the selected rule. */
		const isSelected =
			focusMemberIndices.includes(segment.index) ||
			(selectedGroup?.includes(segment.index) ?? false);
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
		const isFamiliar = segment.familiar === true && !segment.encountered;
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
		const visibleGender =
			segment.encountered || segment.familiar
				? segment.gender
				: undefined;
		const segmentClass = combinedSegmentClass(
			explainerSegmentClass(explaining, target, explained),
			underlineIdle &&
				!plain &&
				!isPreviewed &&
				!isPressed &&
				!isSelected &&
				displayState === undefined,
		);

		return (
			<ReaderSegment
				key={segment.index}
				data-state={displayState}
				data-pending={isPending ? "true" : undefined}
				pending={isPending}
				tone={segmentTone(displayState, segment)}
				gender={visibleGender}
				familiar={isFamiliar}
				interaction={segmentInteraction(
					displayState,
					isPressed,
					isSelected,
				)}
				data-segment={segment.index}
				data-pronoun-explainer={longPressTrigger ? "true" : undefined}
				data-segment-group={segmentGroupAttr(
					notSegmented,
					groups,
					segment.index,
				)}
				className={segmentClass}
				disabled={isDisabled}
				aria-pressed={isSelected}
				aria-label={segmentAccessibleLabel(segment, notSegmented)}
				onBlur={() => setFocusedIndex(null)}
				onFocus={() => setFocusedIndex(segment.index)}
				onPointerEnter={(event) => {
					if (event.pointerType === "touch") return;
					setHoveredIndex(segment.index);
					if (target) setHoveredPronoun(target);
				}}
				onPointerLeave={(event) => {
					if (event.pointerType === "touch") return;
					setHoveredIndex(null);
					if (pressOriginRef.current?.pointerId === event.pointerId) {
						cancelPressed();
					}
					if (target) setHoveredPronoun(null);
				}}
				onPointerDown={(event) => {
					if (event.button === 0 && !isDisabled) {
						clearPressReleaseTimer();
						pressOriginRef.current = {
							pointerId: event.pointerId,
							x: event.clientX,
							y: event.clientY,
						};
						setPressedIndex(segment.index);
					}
					longPress.onPointerDown(
						event,
						segment.index,
						longPressTrigger,
					);
				}}
				onPointerMove={(event) => {
					const origin = pressOriginRef.current;
					if (
						origin &&
						origin.pointerId === event.pointerId &&
						Math.hypot(
							event.clientX - origin.x,
							event.clientY - origin.y,
						) > 4
					) {
						cancelPressed();
					}
					longPress.onPointerMove(event);
				}}
				onPointerUp={(event) => {
					if (pressOriginRef.current?.pointerId === event.pointerId) {
						pressOriginRef.current = null;
						clearPressReleaseTimer();
						pressReleaseTimerRef.current = setTimeout(() => {
							pressReleaseTimerRef.current = null;
							setPressedIndex(null);
						}, PRESS_RELEASE_GRACE_MS);
					}
					longPress.onPointerEnd(event);
				}}
				onPointerCancel={(event) => {
					if (pressOriginRef.current?.pointerId === event.pointerId) {
						cancelPressed();
					}
					longPress.onPointerEnd(event);
				}}
				onContextMenu={(event) =>
					longPress.onContextMenu(event, segment.index)
				}
				onKeyDown={() => longPress.clearSuppressedClick(segment.index)}
				onClick={(event) =>
					handleSegmentClick(event, segment.index, target)
				}
			>
				{segment.text}
				{badgeTarget && explainer ? (
					<ExplainerBadge
						status={explainer.statusOf(
							badgeTarget.sentenceId,
							badgeTarget.pronoun,
						)}
					/>
				) : null}
			</ReaderSegment>
		);
	}
}
