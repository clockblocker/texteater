import type { FunctionReturnType } from "convex/server";
import type { ReaderSegmentInteraction, ReaderSegmentTone } from "lego";

import type { useScrollExplainer } from "@/views/pronoun-explainer";
import type { ExplainerTarget } from "@/views/pronoun-explainer-atoms";
import type { api } from "../../convex/_generated/api";
import { isPronounUnit } from "../../shared/pronoun-explanation";

/** A stored Segment as a Visitor sees it in the reader. */
export type SentenceSegmentView = NonNullable<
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

export function isSegmentDisabled(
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

export function pronounTargetOf(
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

/** Adds a quiet resting underline for idle breakdown segments without clashing with explainer classes. */
export function combinedSegmentClass(
	explainerClass: string | undefined,
	showIdleUnderline: boolean,
): string | undefined {
	if (!showIdleUnderline) return explainerClass;
	return explainerClass ? `${explainerClass} underline` : "underline";
}

/** Multi-segment unit membership for DOM scroll clearing; omitted for single words. */
export function segmentGroupAttr(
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
export function explainerSegmentClass(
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
export function fusedRuns(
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
 * Reports a Segment's display state (`data-state` and `tone`). A running
 * resolution reports `"resolving"` and a dead word reports `"failed"`, while
 * `segmentInteraction` keeps `"selected"` orthogonal to `"resolving"` so a
 * clicked word holds its steady underline from click through active resolution.
 */
export function displayStateForSegment(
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

export function segmentTone(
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

export function segmentInteraction(
	state: SegmentDisplayState | undefined,
	pressed = false,
	selected = false,
): ReaderSegmentInteraction {
	if (state === "failed") return "idle";
	if (state === "failed-preview") return "previewed";
	if (state === "selected" || selected) return "selected";
	if (pressed) return "pressed";
	switch (state) {
		case "unknown-preview":
		case "unresolved-preview":
		case "known-preview":
			return "previewed";
		default:
			return "idle";
	}
}

export function segmentAccessibleLabel(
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
