/**
 * `segment.inUnits` as a host calls it at intake (Dumgen ADR 0007): a Text
 * already split into paragraphs and Sentences goes in, and each Sentence
 * comes back as its Segments and its biggest units, each with its route or
 * `Unresolved`. The Sentences' language module runs its Segment stage,
 * then its unit stage.
 *
 * Every jev request goes through `Jev`, split into chunks of at most
 * `tokensPerRequest` estimated tokens, each naming the pinned model, and each
 * Sentence's calls are placed under it as the `CurrentSentence`. The
 * Sentences run side by side and each fails alone: a chunk that brought no
 * answer, or one a different model gave, or one missing or mistyping an
 * answer, fails its Sentence at once, interrupts that Sentence's other
 * chunks, and marks it `failed`. A Defect or an interruption fails the
 * Text.
 *
 * Within its unit stage (`segment/engine/run.ts`, Dumgen ADR 0010), each
 * Sentence runs an optional Step 1 syntactic proposal (`propose`), a
 * deterministic hard-rule pre-pass, a single-batch jev audit/rescue/routing
 * request (`audit-rescue-route`), and deterministic contract assembly with
 * rare follow-up jev calls (`audit-rescued`, `route-extra`). Failures on
 * optional stages (`propose`, `audit-rescued`, `route-extra`) degrade cleanly
 * instead of failing the Sentence: a failed `propose` falls back to jev
 * rescue & routing, and a failed `route-extra` leaves only the affected routes
 * `Unresolved`. Only a core request the grouping cannot do without fails the
 * Sentence. A Sentence that degraded is `Segmented` and records a
 * `DegradedStages` event naming each stage and its failure.
 *
 * A Sentence whose Segment stage kept some runs unresolved (their spelling
 * kept, no plan for them) records an `UnresolvedSegments` event with their
 * indices; the raw-mode evaluation reads it.
 *
 * A Sentence the Text holds more than once, character for character, is
 * segmented once: each occurrence gets its Segmented Sentence, and the
 * trace records its outcome and events under each index and its calls
 * under the first.
 */
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as Result from "effect/Result";
import { CallLog, CurrentSentence, callFailureOf } from "../call.js";
import { type Jev, stageAsk } from "../jev-call.js";
import {
	type LanguageModule,
	languageModuleOf,
	type SentenceSegmentation,
	unsupportedLanguageMessage,
} from "../language-module.js";
import { Languages } from "../languages.js";
import { type SegmentProposer, stagePropose } from "../proposer-call.js";
import type { AskFailure } from "./ask.js";
import type {
	SegmentedSentence,
	SegmentedText,
	SegmentLanguage,
} from "./segmented-sentence.js";
import { stitchedText } from "./stitched-text.js";

/**
 * Optional signal allowing a host (such as `analyzeParagraphs`, once
 * `language.detect` finishes) to cancel Sentences that no longer need
 * segmentation while other Sentences continue unaffected.
 */
export type SentenceCancelSignal = {
	readonly isCancelled: (sentence: number) => boolean;
	readonly onCancel: (listener: (sentence: number) => void) => () => void;
};

export type InUnitsInput = {
	readonly language: SegmentLanguage;
	/** As `splitText` gives them: non-blank Sentences, paragraph by paragraph. */
	readonly paragraphs: readonly { readonly sentences: readonly string[] }[];
	/** Optional per-sentence cancellation signal (0-based across paragraphs). */
	readonly cancelSignal?: SentenceCancelSignal;
};

/**
 * One Sentence's segmentation, and what the trace records of it under the
 * index of each Sentence of the Text that reads it.
 */
type Outcome = {
	readonly segmented: SegmentedSentence;
	readonly report: (log: CallLog["Service"], sentence: number) => void;
};

/** A Sentence whose segmentation failed, marked so, with its reason in the trace. */
const failedSentence = (
	failure: AskFailure,
	segmentation: SentenceSegmentation,
	unresolved: readonly number[] = [],
): Outcome => ({
	segmented: {
		text: segmentation.text,
		segments: segmentation.segments,
		units: [],
		failed: true,
	},
	report: (log, sentence) => {
		reportUnresolved(log, sentence, unresolved);
		log.sentence({
			sentence,
			outcome: "Failed",
			failure: callFailureOf(failure),
		});
	},
});

function reportUnresolved(
	log: CallLog["Service"],
	sentence: number,
	segments: readonly number[],
) {
	if (segments.length > 0)
		log.event({
			name: "UnresolvedSegments",
			data: { sentence, segments: [...segments] },
		});
}

/** A Sentence skipped because the caller cancelled it (e.g. detected in another language). */
const cancelledSentence = (text: string): Outcome => ({
	segmented: {
		text: stitchedText(text),
		segments: [],
		units: [],
	},
	report: () => undefined,
});

/** One Sentence's body, its calls placed under its first index as the `CurrentSentence`. */
const segmentSentence = Effect.fnUntraced(function* (
	module: LanguageModule,
	text: string,
	preCut?: Effect.Effect<Result.Result<SentenceSegmentation, AskFailure>>,
): Effect.fn.Return<Outcome, never, Jev | SegmentProposer | CallLog> {
	const ask = yield* stageAsk;
	const propose = yield* stagePropose;
	const cut =
		preCut !== undefined
			? yield* preCut
			: yield* Effect.result(module.segment.segments(text, ask));
	if (Result.isFailure(cut))
		return failedSentence(
			cut.failure,
			module.segment.writtenSegments(text),
		);
	const { unresolved } = cut.success;
	const units = yield* Effect.result(
		module.segment.units(cut.success, ask, propose),
	);
	if (Result.isFailure(units))
		return failedSentence(units.failure, cut.success, unresolved);
	const { degraded } = units.success;
	return {
		segmented: {
			text: cut.success.text,
			segments: cut.success.segments,
			units: units.success.units,
		},
		report: (log, sentence) => {
			reportUnresolved(log, sentence, unresolved);
			if (degraded.length > 0)
				log.event({
					name: "DegradedStages",
					data: {
						sentence,
						stages: degraded.map(({ stage, failure }) => ({
							stage,
							failure: callFailureOf(failure),
						})),
					},
				});
			log.sentence({ sentence, outcome: "Segmented" });
		},
	};
});

/**
 * Runs one distinct Sentence's segmentation unless every occurrence of it has
 * been cancelled via `cancelSignal`, interrupting its in-flight fiber if
 * cancellation arrives mid-flight.
 */
const runCancellableSentence = Effect.fnUntraced(function* (
	module: LanguageModule,
	text: string,
	occurrences: readonly number[],
	cancelSignal: SentenceCancelSignal | undefined,
	preCut?: Effect.Effect<Result.Result<SentenceSegmentation, AskFailure>>,
): Effect.fn.Return<Outcome, never, Jev | SegmentProposer | CallLog> {
	const allCancelled = () =>
		cancelSignal !== undefined &&
		occurrences.every((index) => cancelSignal.isCancelled(index));
	if (allCancelled()) return cancelledSentence(text);
	if (cancelSignal === undefined) {
		return yield* segmentSentence(module, text, preCut);
	}
	const fiber = yield* Effect.forkChild(
		segmentSentence(module, text, preCut),
	);
	const waitCancelled = Effect.callback<void>((resume) => {
		let fired = false;
		const checkCancel = () => {
			if (!fired && allCancelled()) {
				fired = true;
				resume(Effect.void);
			}
		};
		const unsubscribe = cancelSignal.onCancel(checkCancel);
		checkCancel();
		return Effect.sync(unsubscribe);
	});
	const exit = yield* Effect.raceFirst(
		Fiber.await(fiber),
		waitCancelled.pipe(
			Effect.andThen(Fiber.interrupt(fiber)),
			Effect.as<Exit.Exit<Outcome, never> | undefined>(undefined),
		),
	);
	if (exit === undefined) return cancelledSentence(text);
	if (Exit.isSuccess(exit)) return exit.value;
	if (Cause.hasInterruptsOnly(exit.cause)) return cancelledSentence(text);
	return yield* Effect.failCause(exit.cause);
});

/**
 * The body of `segment.inUnits`. A language with no module, or a blank
 * Sentence, is a Defect raised before anything is asked.
 */
export const segmentText = Effect.fnUntraced(function* (
	input: InUnitsInput,
): Effect.fn.Return<SegmentedText, never, Jev | SegmentProposer | CallLog> {
	const modules = yield* Languages;
	const module = languageModuleOf(modules, input.language);
	if (module === undefined)
		return yield* Effect.die(
			Error(
				unsupportedLanguageMessage(
					"segment.inUnits",
					modules,
					input.language,
				),
			),
		);
	for (const [paragraph, { sentences }] of input.paragraphs.entries())
		for (const [index, sentence] of sentences.entries())
			if (stitchedText(sentence).length === 0)
				return yield* Effect.die(
					Error(
						`Sentence ${index} of paragraph ${paragraph} is blank`,
					),
				);
	let position = 0;
	const placed = input.paragraphs.map(({ sentences }) =>
		sentences.map((text) => ({ text, sentence: position++ })),
	);
	// Each distinct Sentence once, under the index it first has, dispatched
	// longest-first (LPT) so heavy tail Sentences start immediately instead of
	// queuing behind short Sentences, and reported as each finishes; a repeat
	// is reported once all have.
	const log = yield* CallLog;
	const first = new Map<string, number>();
	const occurrencesByText = new Map<string, number[]>();
	for (const { text, sentence } of placed.flat()) {
		if (!first.has(text)) first.set(text, sentence);
		const list = occurrencesByText.get(text);
		if (list) list.push(sentence);
		else occurrencesByText.set(text, [sentence]);
	}
	const distinct = [...first.entries()].map(([text, sentence], slot) => ({
		slot,
		text,
		sentence,
		occurrences: occurrencesByText.get(text) ?? [sentence],
	}));

	// Batch ambiguous Segment-stage questions across the window into one jev
	// call while unambiguous Sentences proceed immediately in parallel.
	const preparedBatch = module.segment.prepareSegmentsBatch?.(
		distinct.map(({ text }) => text),
	);
	const pendingSet = new Set(preparedBatch?.pending ?? []);
	let pendingBatchFiber:
		| Fiber.Fiber<
				Result.Result<
					ReadonlyMap<number, SentenceSegmentation>,
					AskFailure
				>
		  >
		| undefined;
	if (preparedBatch && preparedBatch.pending.length > 0) {
		const onlySlot =
			preparedBatch.pending.length === 1
				? preparedBatch.pending[0]
				: undefined;
		const onlySentence =
			onlySlot !== undefined ? distinct[onlySlot]?.sentence : undefined;
		const runBatch = Effect.gen(function* () {
			const ask = yield* stageAsk;
			return yield* Effect.result(preparedBatch.resolvePending(ask));
		});
		pendingBatchFiber = yield* Effect.forkChild(
			onlySentence !== undefined
				? runBatch.pipe(
						Effect.provideService(CurrentSentence, onlySentence),
					)
				: runBatch,
		);
	}

	// Longest-first order (unambiguous Sentences first among ties so the
	// prompt-cache primer starts at t=0 without waiting on batched `segments`).
	const ordered = [...distinct].sort(
		(a, b) =>
			Number(pendingSet.has(a.slot)) - Number(pendingSet.has(b.slot)) ||
			b.text.length - a.text.length ||
			a.sentence - b.sentence,
	);
	const preCutFor = (
		slot: number,
	):
		| Effect.Effect<Result.Result<SentenceSegmentation, AskFailure>>
		| undefined => {
		if (!preparedBatch) return undefined;
		const immediate = preparedBatch.immediate.get(slot);
		if (immediate !== undefined)
			return Effect.succeed(Result.succeed(immediate));
		const batchFiber = pendingBatchFiber;
		if (!batchFiber) return undefined;
		return Fiber.join(batchFiber).pipe(
			Effect.map(
				(
					batchResult,
				): Result.Result<SentenceSegmentation, AskFailure> => {
					if (Result.isFailure(batchResult))
						return Result.fail(batchResult.failure);
					const cut = batchResult.success.get(slot);
					return cut !== undefined
						? Result.succeed(cut)
						: Result.succeed(
								module.segment.writtenSegments(
									distinct[slot]?.text ?? "",
								),
							);
				},
			),
		);
	};

	const outcomes = new Map(
		yield* Effect.forEach(
			ordered,
			({ slot, text, sentence, occurrences }) =>
				runCancellableSentence(
					module,
					text,
					occurrences,
					input.cancelSignal,
					preCutFor(slot),
				).pipe(
					Effect.tap((outcome) =>
						Effect.sync(() => outcome.report(log, sentence)),
					),
					Effect.map((outcome) => [text, outcome] as const),
					Effect.provideService(CurrentSentence, sentence),
				),
			{ concurrency: "unbounded" },
		),
	);
	const segmentedOf = ({
		text,
		sentence,
	}: (typeof placed)[number][number]) => {
		const outcome = outcomes.get(text);
		if (!outcome) throw Error(`Sentence ${sentence} was not segmented`);
		if (first.get(text) !== sentence) outcome.report(log, sentence);
		return outcome.segmented;
	};
	return {
		language: input.language,
		paragraphs: placed.map((sentences) => ({
			sentences: sentences.map(segmentedOf),
		})),
	};
});
