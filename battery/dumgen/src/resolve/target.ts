/**
 * Generic unit-segment validation for grammatical and reading resolution:
 * verifies that a unit's Segments are ascending `ResolvableText` Segments
 * belonging to its Sentence, with no language-specific assumptions.
 */
import type { SegmentedSentence, Unit } from "../segment/segmented-sentence.js";

/** One validated member of a routed unit before language-specific enrichment. */
type ValidatedUnitMember = {
	/** Its index among the unit's members. */
	readonly position: number;
	/** Its Segment's index in the Sentence. */
	readonly segment: number;
	/** The Segment's letters, as the Attestation member attests them. */
	readonly text: string;
};

/**
 * Validates that `unit` names a non-empty ascending list of `ResolvableText`
 * Segments in `sentence`, throwing on bad input (a Defect).
 */
export function validateUnitSegments(
	sentence: SegmentedSentence,
	unit: Unit,
): readonly ValidatedUnitMember[] {
	const { segments } = sentence;
	if (unit.segments.length === 0) throw Error("A unit has a Segment");
	return unit.segments.map((segment, position) => {
		const value = segments[segment];
		if (
			value?.kind !== "ResolvableText" ||
			(position > 0 && segment <= (unit.segments[position - 1] ?? -1))
		)
			throw Error(
				"A unit's Segments are ascending ResolvableText Segments of its Sentence",
			);
		return {
			position,
			segment,
			text: value.text,
		};
	});
}
