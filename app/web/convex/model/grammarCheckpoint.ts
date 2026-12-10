import type { Infer } from "convex/values";
import {
	parseResolvedGrammar,
	type ResolvedGrammar,
	restoreStoredGrammar,
} from "../../server/resolutionGrammar";
import type { Doc } from "../_generated/dataModel";
import { surfaceValue } from "./occurrenceAttestations";
import type { resolvedGrammaticalValidator } from "./validators";

export type ResolvedGrammaticalActionResult = Infer<
	typeof resolvedGrammaticalValidator
>;

function toTransportShape(
	grammar: ResolvedGrammar,
): ResolvedGrammaticalActionResult {
	return {
		...grammar,
		attestation: {
			...grammar.attestation,
			surface: surfaceValue(
				grammar.attestation.surface,
				grammar.attestation.surface.lemma,
			),
		},
		encounter: {
			sentence: {
				...grammar.encounter.sentence,
				segments: grammar.encounter.sentence.segments.map(
					(segment) => ({ ...segment }),
				),
			},
			target: {
				...grammar.encounter.target,
				memberSegmentIndices: [
					...grammar.encounter.target.memberSegmentIndices,
				],
			},
		},
	};
}

/** Re-validates a Grammar result and copies it into the mutable Convex transport shape. */
export function resolvedGrammaticalActionResult(
	input: ResolvedGrammar,
): ResolvedGrammaticalActionResult {
	return toTransportShape(parseResolvedGrammar(input));
}

export function resolvedGrammaticalCheckpoint(
	input: ResolvedGrammaticalActionResult,
): ResolvedGrammar {
	return parseResolvedGrammar(input);
}

/**
 * Decodes a Resolution Session's stored Grammar checkpoint into the Convex
 * transport shape, or undefined when it no longer parses, so the run resolves
 * Grammar again.
 */
export function restoreGrammaticalCheckpoint(
	session: Pick<Doc<"resolutionSessions">, "_id" | "grammaticalCheckpoint">,
): ResolvedGrammaticalActionResult | undefined {
	if (!session.grammaticalCheckpoint) return undefined;
	const restoration = restoreStoredGrammar(session.grammaticalCheckpoint);
	if (!restoration.ok) {
		console.warn(
			JSON.stringify({
				event: "StaleGrammarCheckpoint",
				sessionId: session._id,
				reason: restoration.reason,
			}),
		);
		return undefined;
	}
	return toTransportShape(restoration.grammar);
}
