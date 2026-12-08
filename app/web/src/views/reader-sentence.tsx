import { useAtomSet, useAtomValue } from "@effect/atom-react";
import type { FunctionReturnType } from "convex/server";
import {
	ReaderPlainSegment,
	ReaderSegment,
	type ReaderSegmentInteraction,
	type ReaderSegmentTone,
} from "lego";
import { type ReactNode, useMemo, useRef, useState } from "react";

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
import type { api } from "../../convex/_generated/api";
import { isPronounUnit } from "../../shared/pronoun-explanation";
import {
	isPlainSentence,
	type ScrollLanguage,
} from "../../shared/supported-target-language";
import { dirOf } from "../../shared/text-direction";

export type { LongPressScheduler };

/** A stored Segment as a Visitor sees it in the reader. */
type SentenceSegmentView = NonNullable<
	FunctionReturnType<typeof api.scrollViews.get>
>["sentences"][number]["segments"][number];

type SegmentDisplayState =
	| "unknown-preview"
	| "resolving"
	| "unresolved"
	| "unresolved-preview"
	| "failed"
	| "failed-preview"
	| "known-preview"
	| "selected"
	| "retained";

function isSegmentDisabled(
	segment: SentenceSegmentView,
	plain: boolean,
	explaining: boolean,
	target: ExplainerTarget | null,
): boolean {
	if (plain) return true;
	if (explaining && target) return false;
	return (
		segment.resolutionState === "Active" ||
		segment.resolutionState === "PermanentFailure"
	);
}

function pronounTargetOf(
	sentenceId: string,
	segment: SentenceSegmentView,
	explainer: ReturnType<typeof useScrollExplainer>,
): ExplainerTarget | null {
	if (!explainer || !isPronounUnit(segment.unit) || !segment.unit)
		return null;
	return {
		sentenceId,
		pronoun: segment.unit.segments,
		segmentIndex: segment.index,
	};
}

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
export function ReaderSentence<S extends ReaderSentenceData>({
	sentence,
	scrollTargetLanguage,
	focusMemberIndices = [],
	selectedSegmentKey,
	pendingSegmentKey = null,
	onSegmentClick,
	onSentenceElement,
	className = "text-reader__sentence",
	trailing = null,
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
	/** Optional inline control (e.g. sentence play icon) glued to the final word so it never orphans onto a new line. */
	readonly trailing?: ReactNode;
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

	const runs = fusedRuns(sentence.segments);

	function renderPlainWithTrailing(text: string): ReactNode {
		if (!trailing) return <span>{text}</span>;
		const trimmedEnd = text.trimEnd();
		const lastSpace = trimmedEnd.lastIndexOf(" ");
		const head = lastSpace >= 0 ? trimmedEnd.slice(0, lastSpace + 1) : "";
		const tail =
			lastSpace >= 0 ? trimmedEnd.slice(lastSpace + 1) : trimmedEnd;
		if (tail.length > 24) {
			return (
				<>
					<span>{text}</span>
					{"\u2060"}
					{trailing}
				</>
			);
		}
		return (
			<>
				{head ? <span>{head}</span> : null}
				<span className="whitespace-nowrap">
					<span>{tail}</span>
					{trailing}
				</span>
			</>
		);
	}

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

	function renderRunsWithTrailing(): ReactNode {
		if (!trailing || runs.length === 0) {
			return runs.map(renderRun);
		}
		// Walk backward from the end to find the last word run + any trailing punctuation attached to it.
		let glueStart = runs.length - 1;
		while (glueStart > 0) {
			const run = runs[glueStart];
			const onlyPlainPunct =
				run?.length === 1 &&
				run[0]?.kind !== "ResolvableText" &&
				!/^\s/u.test(run[0]?.text ?? "");
			if (!onlyPlainPunct) break;
			glueStart -= 1;
		}
		const tailChars = runs
			.slice(glueStart)
			.flat()
			.reduce((sum, seg) => sum + seg.text.length, 0);
		if (tailChars > 24) {
			return (
				<>
					{runs.map(renderRun)}
					{"\u2060"}
					{trailing}
				</>
			);
		}
		const leadRuns = runs.slice(0, glueStart);
		const gluedRuns = runs.slice(glueStart);
		return (
			<>
				{leadRuns.map(renderRun)}
				<span className="whitespace-nowrap">
					{gluedRuns.map(renderRun)}
					{trailing}
				</span>
			</>
		);
	}

	return (
		<p
			className={trailing ? `group/s ${className}` : className}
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
			{sentence.segments.length === 0
				? renderPlainWithTrailing(sentence.stitchedText)
				: renderRunsWithTrailing()}
		</p>
	);

	function handleSegmentClick(
		event: React.MouseEvent<HTMLButtonElement>,
		segmentIndex: number,
		target: ExplainerTarget | null,
	) {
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
			// An explainer click explains a pronoun and opens nothing.
			event.preventDefault();
			if (target) explainer.explain(target);
			return;
		}
		void onSegmentClick(sentence, segmentIndex, event.currentTarget);
	}

	function renderSegment(segment: SentenceSegmentView) {
		if (segment.kind !== "ResolvableText") {
			return (
				<ReaderPlainSegment key={segment.index}>
					{segment.text}
				</ReaderPlainSegment>
			);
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

		return (
			<ReaderSegment
				key={segment.index}
				data-state={displayState}
				data-pending={isPending ? "true" : undefined}
				tone={segmentTone(displayState, segment)}
				gender={visibleGender}
				familiar={isFamiliar}
				interaction={segmentInteraction(displayState, isPressed)}
				data-segment={segment.index}
				data-pronoun-explainer={longPressTrigger ? "true" : undefined}
				data-segment-group={segmentGroupAttr(
					notSegmented,
					groups,
					segment.index,
				)}
				className={explainerSegmentClass(explaining, target, explained)}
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
					if (target) setHoveredPronoun(null);
				}}
				onPointerDown={(event) => {
					if (event.button === 0 && !isDisabled) {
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
						pressOriginRef.current = null;
						setPressedIndex(null);
					}
					longPress.onPointerMove(event);
				}}
				onPointerUp={(event) => {
					if (pressOriginRef.current?.pointerId === event.pointerId) {
						pressOriginRef.current = null;
						setPressedIndex(null);
					}
					longPress.onPointerEnd(event);
				}}
				onPointerCancel={(event) => {
					if (pressOriginRef.current?.pointerId === event.pointerId) {
						pressOriginRef.current = null;
						setPressedIndex(null);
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

/** Multi-segment unit membership for DOM scroll clearing; omitted for single words. */
function segmentGroupAttr(
	notSegmented: boolean,
	groups: ReadonlyMap<number, readonly number[]>,
	index: number,
): string | undefined {
	if (notSegmented) return undefined;
	const group = groups.get(index);
	return group && group.length > 1 ? group.join(",") : undefined;
}

/**
 * How a word looks under the explainer: a pronoun takes the help cursor
 * and, while explained, a bold drawn with text shadows, which keeps its
 * width, so the line never reflows under the pointer; any other word looks
 * unclickable.
 */
function explainerSegmentClass(
	explaining: boolean,
	pronoun: object | null,
	explained: boolean,
): string | undefined {
	if (!explaining) {
		return explained
			? "[text-shadow:0.03em_0_0_currentColor,-0.03em_0_0_currentColor]"
			: undefined;
	}
	if (!pronoun) return "cursor-default";
	return explained
		? "cursor-help [text-shadow:0.03em_0_0_currentColor,-0.03em_0_0_currentColor]"
		: "cursor-help";
}

/**
 * What a hover, focus or click on each ResolvableText Segment lights up in
 * its Sentence, by Segment index. An attested Segment groups with its
 * occurrence's members. Any other Segment groups with the members of the
 * biggest unit intake stored for it that no occurrence claimed, which may be
 * discontinuous (`gibt … auf`); without a unit it stands alone. Groups never
 * overlap, so hovering any member lights up the same Segments.
 */
export function segmentGroups(
	segments: readonly SentenceSegmentView[],
): ReadonlyMap<number, readonly number[]> {
	const resolvable = segments.filter(
		(segment) => segment.kind === "ResolvableText",
	);
	const occurrenceOf = new Map(
		resolvable.map((segment) => [segment.index, segment.attestationId]),
	);
	const groups = new Map<number, readonly number[]>();
	for (const segment of resolvable) {
		if (groups.has(segment.index)) continue;
		const { attestationId } = segment;
		const members = attestationId
			? resolvable
					.filter((other) => other.attestationId === attestationId)
					.map(({ index }) => index)
			: (segment.unit?.segments ?? []).filter(
					(index) =>
						occurrenceOf.has(index) && !occurrenceOf.get(index),
				);
		// A Segment its stored unit does not name stands alone.
		const group = members.includes(segment.index)
			? members
			: [segment.index];
		for (const index of group) groups.set(index, group);
	}
	return groups;
}

function sameFusedRun(
	previous: SentenceSegmentView | undefined,
	segment: SentenceSegmentView,
): boolean {
	if (!previous) return false;
	if (previous.fusionGroup !== undefined || segment.fusionGroup !== undefined)
		return (
			previous.fusionGroup !== undefined &&
			previous.fusionGroup === segment.fusionGroup
		);
	return previous.surface !== undefined && segment.surface !== undefined;
}

/** Segments in reading order, a fused word's components grouped into one run. */
function fusedRuns(
	segments: readonly SentenceSegmentView[],
): SentenceSegmentView[][] {
	const runs: SentenceSegmentView[][] = [];
	for (const segment of segments) {
		const last = runs.at(-1);
		if (last && sameFusedRun(last.at(-1), segment)) last.push(segment);
		else runs.push([segment]);
	}
	return runs;
}

/**
 * A running resolution and a dead word show only that. Otherwise selection
 * outranks preview, and a selected or previewed group wears one look
 * whichever member was clicked or hovered.
 */
function displayStateForSegment(
	segment: SentenceSegmentView,
	isPreviewed: boolean,
	isSelected: boolean,
): SegmentDisplayState | undefined {
	if (segment.resolutionState === "Active") return "resolving";
	if (segment.resolutionState === "PermanentFailure")
		return isPreviewed ? "failed-preview" : "failed";
	if (isSelected) return "selected";
	if (isPreviewed && segment.attestationId) return "known-preview";
	if (isPreviewed)
		return segment.resolutionState === "Unresolved"
			? "unresolved-preview"
			: "unknown-preview";
	if (segment.resolutionState === "Unresolved") return "unresolved";
	return segment.encountered && segment.attestationId
		? "retained"
		: undefined;
}

function segmentTone(
	state: SegmentDisplayState | undefined,
	segment: SentenceSegmentView,
): ReaderSegmentTone {
	switch (state) {
		case "unknown-preview":
			return "unknown";
		case "resolving":
			return "resolving";
		case "unresolved":
		case "unresolved-preview":
			return "unknown";
		case "failed":
		case "failed-preview":
			return "failed";
		case "selected":
			// A selected unit no occurrence owns yet is still unknown.
			return segment.attestationId ? "known" : "unknown";
		case "known-preview":
		case "retained":
			return "known";
		default:
			return "plain";
	}
}

function segmentInteraction(
	state: SegmentDisplayState | undefined,
	pressed = false,
): ReaderSegmentInteraction {
	if (state === "selected") return "selected";
	if (pressed && state !== "failed" && state !== "failed-preview") {
		return "pressed";
	}
	switch (state) {
		case "unknown-preview":
		case "unresolved-preview":
		case "failed-preview":
		case "known-preview":
			return "previewed";
		default:
			return "idle";
	}
}

function segmentAccessibleLabel(
	segment: SentenceSegmentView,
	notSegmented: boolean,
): string {
	if (notSegmented) {
		return `${segment.text}, in a sentence that is not segmented`;
	}
	if (segment.familiar && !segment.encountered) {
		return `${segment.text}, met before`;
	}
	if (segment.attestationId) {
		return `${segment.text}, part of a known occurrence`;
	}
	switch (segment.resolutionState) {
		case "Active":
			return `${segment.text}, resolution in progress`;
		case "Unresolved":
			return `${segment.text}, unresolved, click to try again`;
		case "PermanentFailure":
			return `${segment.text}, could not be resolved`;
		default:
			return `${segment.text}, click to resolve`;
	}
}
