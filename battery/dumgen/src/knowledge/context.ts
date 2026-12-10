/**
 * What every Knowledge aspect works from across languages: the Reading,
 * the marked Sentence, jev's `Ask`, Luna's `Write` and the operation's log,
 * and the checks that turn an answer into Dumrel changes. An aspect fails
 * with a `ProviderFailure` or an `InvalidModelOutput` from its calls, or
 * with `KnowledgeUnresolved` when its judges or writer leave it undecided;
 * `produce-engine.ts` turns each into that aspect's failure value.
 */

import type { EntryType } from "@typesafe-ai/sdk";
import { lemmaIdentityKey } from "dumling";
import type * as Dumling from "dumling/types";
import {
	applyKnowledgeChange,
	applyParadigmChanges,
	paradigmChangesFor,
	parseKnowledgeChange,
	parseParadigmChange,
} from "dumrel";
import type * as Dumrel from "dumrel/types";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import { CallLog } from "../call.js";
import { InvalidModelOutput, type ProviderFailure } from "../errors.js";
import { type Jev, stageAsk } from "../jev-call.js";
import { type Luna, stageWrite, type Write } from "../luna-call.js";
import type { Ask } from "../segment/ask.js";
import type { SegmentLanguage } from "../segment/segmented-sentence.js";
import type { KnowledgeAspect, KnowledgeChange } from "./types.js";

/** An aspect its judges or writer left undecided (#883: `Unresolved`). */
export class KnowledgeUnresolved extends Data.TaggedError(
	"KnowledgeUnresolved",
)<{ readonly message: string; readonly leaf?: string }> {}

export type AspectError =
	| ProviderFailure
	| InvalidModelOutput
	| KnowledgeUnresolved;

/** The Reading as every prompt names it: the sense boundary (#623). */
type ReadingView = {
	readonly lemma: string;
	readonly kind: string;
	readonly family: string;
	readonly emojiDescription?: string;
};

export type AspectContext<L extends SegmentLanguage = SegmentLanguage> = {
	readonly log: CallLog["Service"];
	/** jev judges (#862). */
	readonly ask: Ask;
	/** Luna writes (#862). */
	readonly write: Write;
	readonly reading: Dumling.Reading<L>;
	readonly lemma: Dumling.Lemma<L>;
	readonly view: ReadingView;
	/** The Sentence with the occurrence's Segments marked `<TARGET>…</TARGET>`. */
	readonly markedSentence: string;
	/** Present in Occurrence mode; absent in Citation mode (ADR 0034, ADR 0050). */
	readonly attestation?: Dumling.Attestation<L>;
	/**
	 * The Lemma's stored Paradigm and its Readings, the produced one among
	 * them, that Paradigm Changes are checked against; an empty Paradigm
	 * and the Reading alone for a Lemma's first Reading.
	 */
	readonly paradigm: StoredParadigm<L>;
};

/** A Lemma's stored Paradigm and the Readings its Licences name. */
export type StoredParadigm<L extends SegmentLanguage = SegmentLanguage> = {
	readonly paradigm: Dumrel.LemmaParadigm;
	readonly readings: readonly Dumling.Reading<L>[];
};

/** Why an occurrence's Reading, Attestation, or target Segments are bad input, if they are. */
export function validateOccurrenceTarget<
	L extends SegmentLanguage = SegmentLanguage,
>(input: {
	readonly reading: Dumling.Reading<L>;
	readonly attestation: Dumling.Attestation<L>;
	readonly sentence: {
		readonly segments: readonly unknown[];
		readonly target: readonly number[];
	};
}): string | undefined {
	if (
		lemmaIdentityKey(input.attestation.surface.lemma) !==
		lemmaIdentityKey(input.reading.lemma)
	)
		return "The Attestation is of another Lemma than the Reading";
	const { segments, target } = input.sentence;
	if (
		target.length === 0 ||
		target.some(
			(index, at) =>
				!Number.isInteger(index) ||
				index < 0 ||
				index >= segments.length ||
				(at > 0 && index <= (target[at - 1] ?? -1)),
		)
	)
		return "The target is no ascending run of the Sentence's Segments";
	return undefined;
}

/**
 * Validates either Occurrence mode (requiring matching Attestation + ascending
 * target Segments) or Citation mode (omitting Attestation and forbidding
 * `valency`, ADR 0034).
 */
export function validateProduceTarget<
	L extends SegmentLanguage = SegmentLanguage,
>(input: {
	readonly reading: Dumling.Reading<L>;
	readonly attestation?: Dumling.Attestation<L>;
	readonly sentence?: {
		readonly segments: readonly unknown[];
		readonly target: readonly number[];
	};
	readonly request: Readonly<Record<string, unknown>>;
}): string | undefined {
	if (input.attestation !== undefined) {
		if (input.sentence === undefined)
			return "An occurrence Knowledge request requires its Sentence";
		return validateOccurrenceTarget({
			reading: input.reading,
			attestation: input.attestation,
			sentence: input.sentence,
		});
	}
	if ("valency" in input.request && input.request.valency !== undefined) {
		return "Citation-mode knowledge production cannot produce valency without an Attestation (ADR 0034)";
	}
	return undefined;
}

/** Formats a synthetic marked framing for Citation-mode prompts when no Scroll Sentence exists. */
export function markedCitationSentence<
	L extends SegmentLanguage = SegmentLanguage,
>(reading: Dumling.Reading<L>, contextHint?: string): string {
	const target = `<TARGET>${reading.lemma.canonicalForm}</TARGET>`;
	const trimmedHint = contextHint?.trim();
	return trimmedHint ? `${target} (${trimmedHint})` : target;
}

/** The aspects' context, with jev, Luna and the log of the running operation. */
export const aspectContext = <L extends SegmentLanguage = SegmentLanguage>(
	reading: Dumling.Reading<L>,
	attestation: Dumling.Attestation<L> | undefined,
	markedSentence: string,
	paradigm: StoredParadigm<L> = {
		paradigm: { dimensions: {} },
		readings: [reading],
	},
): Effect.Effect<AspectContext<L>, never, Jev | Luna | CallLog> =>
	Effect.gen(function* () {
		const { lemma } = reading;
		// A Foreign Reading has no Emoji Description (ADR 0045).
		const emojiDescription =
			"emojiDescription" in reading
				? reading.emojiDescription
				: undefined;
		return {
			log: yield* CallLog,
			ask: yield* stageAsk,
			write: yield* stageWrite,
			reading,
			lemma,
			view: {
				lemma: lemma.canonicalForm,
				kind: lemma.kind,
				family: lemma.family,
				...(emojiDescription === undefined ? {} : { emojiDescription }),
			},
			markedSentence,
			...(attestation === undefined ? {} : { attestation }),
			paradigm,
		};
	});

/**
 * One Luna request of an aspect: its system prompt, the Reading and the
 * marked Sentence with whatever the aspect adds, JSON back under `schema`.
 * Strict mode is off unless `strict` asks for it (the valency frame's
 * pattern): the check enforces the schema. The input names its `aspect`,
 * so a cached answer is keyed by it.
 */
export function write<Output, L extends SegmentLanguage = SegmentLanguage>(
	context: AspectContext<L>,
	stage: string,
	systemPrompt: string,
	extra: Readonly<Record<string, unknown>>,
	schema: Readonly<Record<string, unknown>>,
	check: (output: unknown) => Output | InvalidModelOutput,
	options: {
		readonly withSentence?: boolean;
		readonly strict?: boolean;
	} = {},
): Effect.Effect<Output, ProviderFailure | InvalidModelOutput> {
	return context.write(
		stage,
		{
			systemPrompt,
			input: {
				aspect: stage,
				reading: context.view,
				...(options.withSentence === false
					? {}
					: { markedSentence: context.markedSentence }),
				...extra,
			},
			outputFormat: "json",
			outputSchema: schema,
			...(options.strict ? { strict: true } : {}),
		},
		check,
	);
}

/** The jev state every judgment reads: the Reading and the marked Sentence. */
export const judgeState = <L extends SegmentLanguage = SegmentLanguage>(
	context: AspectContext<L>,
	extra: Readonly<Record<string, EntryType>> = {},
): Readonly<Record<string, EntryType>> => ({
	reading: { ...context.view },
	markedSentence: context.markedSentence,
	...extra,
});

export const unusable = (stage: string, message: string) =>
	new InvalidModelOutput({ stage, message });

/** A string answer, trimmed, or why it is none. */
export function textOf(
	stage: string,
	output: unknown,
): string | InvalidModelOutput {
	if (typeof output !== "string" || output.trim() === "")
		return unusable(
			stage,
			`Luna answered no text: ${JSON.stringify(output).slice(0, 80)}`,
		);
	return output.trim();
}

/** An array of strings, trimmed and distinct, of at most `max`, or why it is none. */
export function textsOf(
	stage: string,
	output: unknown,
	max: number,
): string[] | InvalidModelOutput {
	const strings = Array.isArray(output)
		? output.filter((value): value is string => typeof value === "string")
		: [];
	if (!Array.isArray(output) || strings.length !== output.length)
		return unusable(
			stage,
			`Luna answered no array of text: ${JSON.stringify(output).slice(0, 80)}`,
		);
	const texts = [
		...new Set(
			strings
				.map((value) => value.trim())
				.filter((value) => value !== ""),
		),
	];
	if (texts.length > max)
		return unusable(stage, `Luna answered ${texts.length}, past ${max}`);
	return texts;
}

/**
 * The changes Dumrel accepts for the Reading, as Dumrel answers them, each
 * checked on its own against empty Knowledge; one it refuses makes the
 * answer unusable, so the aspect contributes nothing from it (Dumgen ADR
 * 0003).
 */
export function checkedChanges<L extends SegmentLanguage = SegmentLanguage>(
	context: AspectContext<L>,
	aspect: KnowledgeAspect,
	changes: readonly unknown[],
): KnowledgeChange<L>[] | InvalidModelOutput {
	const accepted: KnowledgeChange<L>[] = [];
	for (const change of changes) {
		const applied = applyKnowledgeChange({
			source: context.reading,
			knowledge: {},
			change,
		});
		const parsed = applied.success
			? parseKnowledgeChange({ source: context.reading, change })
			: applied;
		if (!parsed.success)
			return unusable(
				aspect,
				`Dumrel refuses the ${aspect} change: ${parsed.error.message.slice(0, 200)}`,
			);
		accepted.push(parsed.value);
	}
	return accepted;
}

/** One Contribute change of a one-value `aspect`, checked by Dumrel. */
export function checked<L extends SegmentLanguage = SegmentLanguage>(
	context: AspectContext<L>,
	aspect: "source" | "locutionType" | "sayingType" | "formulaRole",
	value: unknown,
): Effect.Effect<KnowledgeChange<L>[], AspectError> {
	const changes = checkedChanges(context, aspect, [
		{ kind: "Contribute", aspect, value },
	]);
	return Array.isArray(changes)
		? Effect.succeed(changes)
		: Effect.fail(changes);
}

/**
 * The Paradigm Changes that give the Reading the forms written for one
 * Variation Dimension (ADR 0048): a Contribute per variant and a License
 * over them all, each checked by Dumrel, and the list checked whole on the
 * stored Paradigm. A form the Paradigm already holds contributes nothing
 * new and is licensed all the same. Dumrel refusing any of them makes the
 * answer unusable.
 */
export function checkedParadigmChanges<
	L extends SegmentLanguage = SegmentLanguage,
>(
	context: AspectContext<L>,
	dimension: Dumrel.DimensionId,
	values: readonly string[],
): Dumrel.ParadigmChange[] | InvalidModelOutput {
	return checkedOnStored(
		context,
		dimension,
		paradigmChangesFor({
			reading: context.reading,
			dimension,
			values,
			provenance: "Produced",
		}),
		"forms",
	);
}

/**
 * `changes` of one dimension, each checked by Dumrel and the list checked
 * whole on the stored Paradigm, or why Dumrel refuses them.
 */
export function checkedOnStored<L extends SegmentLanguage = SegmentLanguage>(
	context: AspectContext<L>,
	dimension: Dumrel.DimensionId,
	changes: readonly Dumrel.ParadigmChange[],
	what: string,
): Dumrel.ParadigmChange[] | InvalidModelOutput {
	const { lemma } = context.reading;
	const applied = applyParadigmChanges({
		lemma,
		readings: context.paradigm.readings,
		paradigm: context.paradigm.paradigm,
		changes,
	});
	if (!applied.success)
		return unusable(
			dimension,
			`Dumrel refuses the ${dimension} ${what}: ${applied.error.message.slice(0, 200)}`,
		);
	const accepted: Dumrel.ParadigmChange[] = [];
	for (const change of changes) {
		const parsed = parseParadigmChange({ lemma, change });
		if (!parsed.success)
			return unusable(
				dimension,
				`Dumrel refuses the ${dimension} change: ${parsed.error.message.slice(0, 200)}`,
			);
		accepted.push(parsed.value);
	}
	return accepted;
}
