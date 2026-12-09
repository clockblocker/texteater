import type { Question } from "@typesafe-ai/sdk";
import * as Effect from "effect/Effect";
import type { Answer, Ask } from "../../src/segment/ask.js";
import type { Propose, SyntacticProposal } from "../../src/segment/proposer.js";
import type { Segment } from "../../src/segment/segmented-sentence.js";

export const picked = (
	choice: string,
	probabilities: Readonly<Record<string, number>> = { [choice]: 1 },
): Answer => ({
	type: "choice",
	choice,
	confidence: probabilities[choice] ?? 1,
	probabilities,
});

export const prob = (noul: number): Answer => ({ type: "noul", noul });

export function makeAsk(answersByKey: Readonly<Record<string, Answer>> = {}): {
	readonly ask: Ask;
	readonly stages: string[];
	readonly ids: string[];
	readonly askedQuestions: Record<string, Question>;
} {
	const stages: string[] = [];
	const ids: string[] = [];
	const askedQuestions: Record<string, Question> = {};
	const ask: Ask = ({ stage, questions }) =>
		Effect.sync(() => {
			stages.push(stage);
			const out: Record<string, Answer> = {};
			for (const [id, question] of Object.entries(questions)) {
				ids.push(id);
				askedQuestions[id] = question;
				const found = answersByKey[id];
				if (found) {
					out[id] = found;
				} else if (question.type === "noul") {
					out[id] = prob(0.1);
				} else if (
					question.type === "choice" ||
					question.type === "score"
				) {
					const keys = Object.keys(question.criteria);
					out[id] = picked(keys.at(-1) ?? "none");
				} else {
					out[id] = picked("none");
				}
			}
			return out;
		});
	return { ask, stages, ids, askedQuestions };
}

export const staticPropose =
	(proposal: SyntacticProposal): Propose =>
	() =>
		Effect.succeed(proposal);

export function simpleSegments(tokens: readonly string[]): Segment[] {
	const out: Segment[] = [];
	for (const [idx, text] of tokens.entries()) {
		if (idx > 0 && !/^[.,!?;:]$|^'s$|^'$/u.test(text)) {
			out.push({ kind: "Whitespace", text: " " });
		}
		out.push({
			kind: /^[.,!?;:]$/u.test(text) ? "Punctuation" : "ResolvableText",
			text,
		});
	}
	return out;
}

export function unitTexts(
	segments: readonly Segment[],
	units: readonly { readonly segments: readonly number[] }[],
): string[][] {
	return units.map((u) => u.segments.map((idx) => segments[idx]?.text ?? ""));
}
