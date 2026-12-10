/**
 * Language-neutral orchestration of `knowledge.accumulateValency` (ADR
 * 0034): a Reading's concrete Valency Patterns grow click by click,
 * parameterized by each language's pattern notation, coverage prompts,
 * optional fast-skip predicate, and pattern extractor.
 */
import type { EntryType } from "@typesafe-ai/sdk";
import { isRecord } from "common-utils";
import { routeOf } from "dumling";
import { allowedComplementKinds, selectKnowledge } from "dumrel";
import type * as Dumrel from "dumrel/types";
import * as Effect from "effect/Effect";
import type { CallLog } from "../call.js";
import { InvalidModelOutput } from "../errors.js";
import type { Jev } from "../jev-call.js";
import type { Luna } from "../luna-call.js";
import type { MarkTargetSegment } from "../resolve/reading-helpers.js";
import { choice, choiceOf } from "../segment/ask.js";
import type { SegmentLanguage } from "../segment/segmented-sentence.js";
import {
	type AspectContext,
	type AspectError,
	aspectContext,
	checkedChanges,
	judgeState,
	validateOccurrenceTarget,
} from "./context.js";
import type {
	AccumulateValencyInput,
	KnowledgeFailure,
	ValencyAccumulation,
} from "./types.js";

/** Language-owned notation, prompts and extractor for valency accumulation. */
export type ValencyAccumulationHooks<
	L extends SegmentLanguage = SegmentLanguage,
> = {
	readonly markTargetInSentence: (
		segments: readonly MarkTargetSegment[],
		target: readonly number[],
	) => string;
	readonly canFastSkip?: (input: AccumulateValencyInput<L>) => boolean;
	readonly patternKey: (pattern: Dumrel.ValencyPattern) => string;
	readonly printPattern: (
		pattern: Dumrel.ValencyPattern,
		context: AspectContext<L>,
	) => string;
	readonly evidenceSummary: (
		attestation: AccumulateValencyInput<L>["attestation"],
	) => readonly string[];
	readonly coveragePolicy: Readonly<Record<string, EntryType>>;
	readonly coverageQuestion: {
		readonly question: string;
		readonly noMatch: string;
	};
	readonly extractPattern: (
		context: AspectContext<L>,
		options: { readonly anchorEvidence: boolean; readonly stage: string },
	) => Effect.Effect<
		{
			readonly pattern: Dumrel.ValencyPattern | null;
			readonly failures: readonly KnowledgeFailure[];
		},
		AspectError
	>;
};

const judgeStage = "valencyCoverage";
const writerStage = "valencyAccumulation";

const optionId = (index: number) => `p${index}`;

/** Deduplicates stored patterns by canonical complement-set key, keeping first order. */
function distinctPatterns(
	patternKey: (pattern: Dumrel.ValencyPattern) => string,
	stored: readonly Dumrel.ValencyPattern[],
): Dumrel.ValencyPattern[] {
	const seen = new Set<string>();
	return stored.filter((pattern) => {
		const key = patternKey(pattern);
		if (seen.has(key)) return false;
		seen.add(key);
		return true;
	});
}

function badInput<L extends SegmentLanguage>(
	input: AccumulateValencyInput<L>,
): string | undefined {
	const occurrenceError = validateOccurrenceTarget(input);
	if (occurrenceError !== undefined) return occurrenceError;
	if (
		!Array.isArray(input.valency) ||
		input.valency.some(
			(pattern) =>
				!Array.isArray(pattern) ||
				pattern.length === 0 ||
				pattern.some(
					(complement) =>
						!isRecord(complement) ||
						typeof complement.kind !== "string",
				),
		)
	)
		return "valency is no list of Valency Patterns";
	return undefined;
}

const runAccumulation = <L extends SegmentLanguage>(
	hooks: ValencyAccumulationHooks<L>,
	context: AspectContext<L>,
	stored: readonly Dumrel.ValencyPattern[],
): Effect.Effect<ValencyAccumulation<L>, AspectError> =>
	Effect.gen(function* () {
		const options = distinctPatterns(hooks.patternKey, stored);
		if (options.length > 0) {
			const renderedOptions = options.map((pattern) =>
				hooks.printPattern(pattern, context),
			);
			const answers = yield* context.ask({
				stage: judgeStage,
				state: judgeState(context, {
					valencyEvidence: context.attestation
						? [...hooks.evidenceSummary(context.attestation)]
						: [],
					policy: { ...hooks.coveragePolicy },
				}),
				questions: {
					pattern: choice(hooks.coverageQuestion.question, {
						...Object.fromEntries(
							renderedOptions.map((text, index) => [
								optionId(index),
								text,
							]),
						),
						NoMatch: hooks.coverageQuestion.noMatch,
					}),
				},
			});
			const answer = choiceOf(answers, "pattern").choice;
			if (answer !== "NoMatch") {
				const matchedIndex = options.findIndex(
					(_, index) => optionId(index) === answer,
				);
				const matched = options[matchedIndex];
				if (matched === undefined)
					return yield* new InvalidModelOutput({
						stage: judgeStage,
						message: `jev answered the valency pattern with ${answer}, no option of it`,
					});
				context.log.event({
					name: "ValencyAccumulation",
					data: {
						outcome: "Covered",
						by: renderedOptions[matchedIndex],
					},
				});
				return {
					changes: [],
					realizedPattern: matched,
					failures: [],
				};
			}
		}

		const { pattern, failures } = yield* hooks.extractPattern(context, {
			anchorEvidence: true,
			stage: writerStage,
		});
		if (pattern === null) {
			context.log.event({
				name: "ValencyAccumulation",
				data: { outcome: "Empty" },
			});
			return { changes: [], realizedPattern: null, failures };
		}

		const key = hooks.patternKey(pattern);
		const existing = options.find((item) => hooks.patternKey(item) === key);
		const printed = hooks.printPattern(pattern, context);
		if (existing !== undefined) {
			context.log.event({
				name: "ValencyAccumulation",
				data: { outcome: "Contained", written: printed },
			});
			return {
				changes: [],
				realizedPattern: existing,
				failures,
			};
		}

		const changes = checkedChanges(context, "valency", [
			{ kind: "Contribute", aspect: "valency", value: [pattern] },
		]);
		if (changes instanceof InvalidModelOutput) return yield* changes;
		context.log.event({
			name: "ValencyAccumulation",
			data: { outcome: "Added", written: printed },
		});
		return {
			changes,
			realizedPattern: pattern,
			failures,
		};
	});

export const accumulateValencyWith = <
	L extends SegmentLanguage = SegmentLanguage,
>(
	hooks: ValencyAccumulationHooks<L>,
	input: AccumulateValencyInput<L>,
): Effect.Effect<ValencyAccumulation<L>, never, Jev | Luna | CallLog> =>
	Effect.gen(function* () {
		const problem = badInput(input);
		if (problem) return yield* Effect.die(Error(problem));
		const { reading, attestation, valency } = input;
		const selected = selectKnowledge({ route: routeOf(reading.lemma) });
		const applies =
			selected.success &&
			"valency" in selected.value &&
			allowedComplementKinds(reading.lemma).length > 0;
		if (!applies || hooks.canFastSkip?.(input) === true)
			return {
				changes: [],
				realizedPattern: null,
				failures: [],
			} satisfies ValencyAccumulation<L>;

		const context = yield* aspectContext(
			reading,
			attestation,
			hooks.markTargetInSentence(
				input.sentence.segments,
				input.sentence.target,
			),
		);
		return yield* runAccumulation(hooks, context, valency).pipe(
			Effect.catch((error: AspectError) =>
				Effect.succeed<ValencyAccumulation<L>>({
					changes: [],
					realizedPattern: null,
					failures: [
						{
							aspect: "valency",
							...(error._tag === "KnowledgeUnresolved" &&
							error.leaf !== undefined
								? { leaf: error.leaf }
								: {}),
							code:
								error._tag === "KnowledgeUnresolved"
									? "Unresolved"
									: error._tag,
							message: error.message,
						} satisfies KnowledgeFailure,
					],
				}),
			),
		);
	});
