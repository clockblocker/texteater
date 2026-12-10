import type { Questions } from "@typesafe-ai/sdk";
import * as Effect from "effect/Effect";
import { type Answers, type Ask, type AskFailure, askAny } from "../ask.js";
import { stitchedText } from "../stitched-text.js";
import {
	type GermanSegmentation,
	type PreparedSegments,
	prepareGermanSegments,
	resolveGermanSegments,
} from "./segments.js";

/**
 * Prepares a batch of German Sentences synchronously: Sentences with no
 * ambiguous runs resolve immediately, and the remaining ones share one
 * combined `segments` jev request instead of one round-trip per Sentence.
 */
export function prepareGermanSegmentsBatch(sentences: readonly string[]): {
	readonly immediate: ReadonlyMap<number, GermanSegmentation>;
	readonly pending: readonly number[];
	readonly resolvePending: (
		ask: Ask,
	) => Effect.Effect<ReadonlyMap<number, GermanSegmentation>, AskFailure>;
} {
	const immediate = new Map<number, GermanSegmentation>();
	const needingAsk: {
		readonly index: number;
		readonly prepared: PreparedSegments;
	}[] = [];
	for (const [index, sentence] of sentences.entries()) {
		const prepared = prepareGermanSegments(stitchedText(sentence));
		if (Object.keys(prepared.questions).length === 0) {
			immediate.set(index, resolveGermanSegments(prepared, {}));
		} else {
			needingAsk.push({ index, prepared });
		}
	}
	return {
		immediate,
		pending: needingAsk.map(({ index }) => index),
		resolvePending: (ask) => {
			if (needingAsk.length === 0) {
				return Effect.succeed(new Map<number, GermanSegmentation>());
			}
			if (needingAsk.length === 1) {
				const only = needingAsk[0];
				if (!only) {
					return Effect.succeed(
						new Map<number, GermanSegmentation>(),
					);
				}
				return askAny(ask, {
					stage: "segments",
					state: only.prepared.state,
					questions: only.prepared.questions,
				}).pipe(
					Effect.map(
						(answers) =>
							new Map([
								[
									only.index,
									resolveGermanSegments(
										only.prepared,
										answers,
									),
								],
							]),
					),
				);
			}
			const batchSentences: Record<string, string> = {};
			const batchWritten: Record<string, string> = {};
			const batchQuestions: Questions = {};
			for (const { index, prepared } of needingAsk) {
				const prefix = `s${index}`;
				batchSentences[prefix] = prepared.text;
				const written = prepared.state.written as Readonly<
					Record<string, string>
				>;
				for (const [wKey, wVal] of Object.entries(written)) {
					batchWritten[`${prefix}_${wKey}`] = wVal;
				}
				for (const [qId, question] of Object.entries(
					prepared.questions,
				)) {
					batchQuestions[`${prefix}_${qId}`] = {
						...question,
						...(typeof question.instructions === "string"
							? {
									instructions: question.instructions
										.replaceAll(
											"`written.",
											`\`written.${prefix}_`,
										)
										.replaceAll(
											"`sentence`",
											`\`sentences.${prefix}\``,
										),
								}
							: {}),
					};
				}
			}
			return askAny(ask, {
				stage: "segments",
				state: { sentences: batchSentences, written: batchWritten },
				questions: batchQuestions,
			}).pipe(
				Effect.map((answers) => {
					const resolved = new Map<number, GermanSegmentation>();
					for (const { index, prepared } of needingAsk) {
						const prefix = `s${index}_`;
						const perSentenceAnswers: Record<
							string,
							Answers[string]
						> = {};
						for (const qId of Object.keys(prepared.questions)) {
							const answer = answers[`${prefix}${qId}`];
							if (answer !== undefined) {
								perSentenceAnswers[qId] = answer;
							}
						}
						resolved.set(
							index,
							resolveGermanSegments(prepared, perSentenceAnswers),
						);
					}
					return resolved;
				}),
			);
		},
	};
}
