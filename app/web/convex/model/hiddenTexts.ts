import type { Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { loadStoredSegments } from "./storedSegments";

const MAX_SENTENCES_PER_HIDDEN_TEXT = 8;

/**
 * Deletes a hidden Definition or Breakdown Text's Segments, Sentences, and
 * Scroll after confirming none of its Segments still carry analysis.
 */
export async function deleteHiddenTextScrollRows(
	ctx: MutationCtx,
	scrollId: Id<"scrolls">,
	label: "Definition" | "Breakdown",
): Promise<void> {
	const sentences = await ctx.db
		.query("sentences")
		.withIndex("by_scroll_id_and_position", (q) =>
			q.eq("scrollId", scrollId),
		)
		.take(MAX_SENTENCES_PER_HIDDEN_TEXT + 1);
	if (sentences.length > MAX_SENTENCES_PER_HIDDEN_TEXT) {
		throw new Error(`A ${label} Text holds at most one Sentence.`);
	}
	const [sentenceChecks, scroll] = await Promise.all([
		Promise.all(
			sentences.map(async (sentence) => {
				const [segments, session, explanation] = await Promise.all([
					loadStoredSegments(ctx, sentence._id),
					ctx.db
						.query("resolutionSessions")
						.withIndex("by_sentence_id", (q) =>
							q.eq("sentenceId", sentence._id),
						)
						.first(),
					ctx.db
						.query("pronounExplanations")
						.withIndex("by_sentence_id_and_pronoun_key", (q) =>
							q.eq("sentenceId", sentence._id),
						)
						.first(),
				]);
				return { segments, session, explanation };
			}),
		),
		ctx.db.get(scrollId),
	]);
	for (const { segments, session, explanation } of sentenceChecks) {
		if (
			session !== null ||
			explanation !== null ||
			segments.some(
				(segment) =>
					segment.attestationMembership !== undefined ||
					segment.resolutionState !== undefined,
			)
		) {
			throw new Error(
				`Strip the ${label} Text's analysis before deleting its rows.`,
			);
		}
	}
	await Promise.all([
		...sentenceChecks.flatMap(({ segments }) =>
			segments.map((segment) => ctx.db.delete(segment._id)),
		),
		...sentences.map((sentence) => ctx.db.delete(sentence._id)),
		...(scroll ? [ctx.db.delete(scrollId)] : []),
	]);
}

/**
 * Whether a hidden Definition or Breakdown Text Scroll has any stored
 * analysis (Resolution Sessions, Pronoun Explanations, or Segments carrying
 * Attestation Membership or Resolution State).
 */
export async function hiddenTextScrollHasAnalysis(
	ctx: QueryCtx | MutationCtx,
	scrollId: Id<"scrolls">,
): Promise<boolean> {
	const sentences = await ctx.db
		.query("sentences")
		.withIndex("by_scroll_id_and_position", (q) =>
			q.eq("scrollId", scrollId),
		)
		.take(MAX_SENTENCES_PER_HIDDEN_TEXT);
	if (sentences.length === 0) return false;
	const checks = await Promise.all(
		sentences.map(async (sentence) => {
			const [segments, session, explanation] = await Promise.all([
				loadStoredSegments(ctx, sentence._id),
				ctx.db
					.query("resolutionSessions")
					.withIndex("by_sentence_id", (q) =>
						q.eq("sentenceId", sentence._id),
					)
					.first(),
				ctx.db
					.query("pronounExplanations")
					.withIndex("by_sentence_id_and_pronoun_key", (q) =>
						q.eq("sentenceId", sentence._id),
					)
					.first(),
			]);
			return (
				session !== null ||
				explanation !== null ||
				segments.some(
					(segment) =>
						segment.attestationMembership !== undefined ||
						segment.resolutionState !== undefined,
				)
			);
		}),
	);
	return checks.some(Boolean);
}
