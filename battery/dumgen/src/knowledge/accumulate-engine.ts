/**
 * Language-neutral orchestration of `knowledge.accumulateTranslations`
 * (ADR 0047): a Reading's translations grow click by click, one language at
 * a time, parameterized by the source language's sentence marker and
 * prompts.
 */
import type { EntryType } from "@typesafe-ai/sdk";
import { isRecord } from "common-utils";
import { normalizeForm, routeOf } from "dumling";
import {
	selectKnowledge,
	translationLanguageValues,
	translationText,
} from "dumrel";
import type * as Dumrel from "dumrel/types";
import * as Effect from "effect/Effect";
import type { CallLog } from "../call.js";
import { InvalidModelOutput } from "../errors.js";
import type { Jev } from "../jev-call.js";
import type { Luna } from "../luna-call.js";
import type { MarkTargetSegment } from "../resolve/reading-helpers.js";
import { choice, choiceOf, noul, noulOf } from "../segment/ask.js";
import type { SegmentLanguage } from "../segment/segmented-sentence.js";
import {
	type AspectContext,
	type AspectError,
	aspectContext,
	checkedChanges,
	judgeState,
	validateOccurrenceTarget,
	write,
} from "./context.js";
import {
	translationsOf,
	translationsOutputSchema,
} from "./translation-output.js";
import type {
	AccumulateTranslationsInput,
	KnowledgeChange,
	KnowledgeFailure,
	TranslationAccumulation,
} from "./types.js";

/** Language-owned prompts and sentence marker for translation accumulation. */
export type TranslationAccumulationHooks = {
	readonly markTargetInSentence: (
		segments: readonly MarkTargetSegment[],
		target: readonly number[],
	) => string;
	readonly coveragePolicy: Readonly<Record<string, EntryType>>;
	readonly coverageQuestion: {
		readonly question: string;
		readonly noMatch: string;
		readonly flattens: string;
		readonly flattensTrue: string;
		readonly flattensFalse: string;
	};
	readonly occurrenceTranslationPrompt: string;
};

/**
 * Threshold above which a batched `flattens_<index>` noul answer rejects a
 * picked stored translation as register/intensity-flattened (triggering Luna).
 */
const FLATTENING_REJECT_THRESHOLD = 0.72;

/** Optional stored Reading metadata that sharpens coverage judgment. */
type StoredReadingContext = {
	readonly definition?: string;
	readonly register?: Dumrel.Register;
	readonly attitude?: Dumrel.Attitude;
};

/** jev's request and Luna's, as the trace and a cache key them. */
const judgeStage = "translationCoverage";
const writerStage = "translationAccumulation";

/**
 * Luna writes the Sentence's translation before the equivalents it reads
 * off it, as the Emoji Description comes before the headword (ADR 0031):
 * written first, the equivalents named the meaning's most common sense.
 */
const occurrenceSchema = {
	type: "object",
	properties: {
		sentence: { type: "string", minLength: 1 },
		equivalents: translationsOutputSchema(3),
	},
	required: ["sentence", "equivalents"],
} as const;

/**
 * The key two translations share when they are the same one: their text,
 * in Dumrel's normalization, whitespace collapsed and case folded in their
 * language.
 */
function translationKey(
	translation: Dumrel.Translation,
	language: Dumrel.TranslationLanguage,
): string {
	return normalizeForm(translationText(translation))
		.replace(/\s+/gu, " ")
		.toLocaleLowerCase(language);
}

/**
 * How one language came out; the trace's `TranslationAccumulation` event,
 * each translation as its text.
 */
type LanguageOutcome =
	| { readonly outcome: "Covered"; readonly by: string }
	| { readonly outcome: "Contained"; readonly written: readonly string[] }
	| {
			readonly outcome: "Added";
			readonly written: readonly string[];
			readonly added: readonly string[];
	  };

const textsOf = (translations: readonly Dumrel.Translation[]) =>
	translations.map(translationText);

/** The option id of the stored translation at `index`. */
const optionId = (index: number) => `t${index}`;

/**
 * The language's stored translations, each once: jev's options, and what
 * Luna's answer is checked against.
 */
function distinctTranslations(
	stored: readonly Dumrel.Translation[],
	language: Dumrel.TranslationLanguage,
): Dumrel.Translation[] {
	const seen = new Set<string>();
	return stored.filter((translation) => {
		const key = translationKey(translation, language);
		if (key === "" || seen.has(key)) return false;
		seen.add(key);
		return true;
	});
}

const accumulateLanguage = <L extends SegmentLanguage>(
	hooks: TranslationAccumulationHooks,
	context: AspectContext<L>,
	language: Dumrel.TranslationLanguage,
	stored: readonly Dumrel.Translation[],
	storedContext: StoredReadingContext,
): Effect.Effect<
	{
		readonly outcome: LanguageOutcome;
		readonly changes: readonly KnowledgeChange<L>[];
	},
	AspectError
> =>
	Effect.gen(function* () {
		const options = distinctTranslations(stored, language);
		const baseState = judgeState(context, {
			language,
			policy: { ...hooks.coveragePolicy },
		});
		const readingView: Record<string, EntryType> = {
			...context.view,
			...(storedContext.definition !== undefined
				? { definition: storedContext.definition }
				: {}),
			...(storedContext.register !== undefined
				? { register: storedContext.register }
				: {}),
			...(storedContext.attitude !== undefined
				? { attitude: storedContext.attitude }
				: {}),
		};
		const flattenQuestions = Object.fromEntries(
			options.map((option, index) => {
				const text = translationText(option);
				return [
					`flattens_${index}`,
					noul(
						hooks.coverageQuestion.flattens.replaceAll(
							"{option}",
							text,
						),
						{
							true: hooks.coverageQuestion.flattensTrue.replaceAll(
								"{option}",
								text,
							),
							false: hooks.coverageQuestion.flattensFalse.replaceAll(
								"{option}",
								text,
							),
						},
					),
				];
			}),
		);
		const answers = yield* context.ask({
			stage: judgeStage,
			state: {
				...baseState,
				reading: readingView,
			},
			questions: {
				translation: choice(hooks.coverageQuestion.question, {
					...Object.fromEntries(
						options.map((option, index) => [
							optionId(index),
							translationText(option),
						]),
					),
					NoMatch: hooks.coverageQuestion.noMatch,
				}),
				...flattenQuestions,
			},
		});
		const answer = choiceOf(answers, "translation").choice;
		if (answer !== "NoMatch") {
			const pickedIndex = options.findIndex(
				(_, index) => optionId(index) === answer,
			);
			const by = pickedIndex >= 0 ? options[pickedIndex] : undefined;
			if (by === undefined)
				return yield* new InvalidModelOutput({
					stage: judgeStage,
					message: `jev answered the translation with ${answer}, no option of it`,
				});
			const flattensScore = noulOf(answers, `flattens_${pickedIndex}`);
			if (flattensScore < FLATTENING_REJECT_THRESHOLD) {
				return {
					outcome: { outcome: "Covered", by: translationText(by) },
					changes: [],
				};
			}
		}
		const written = yield* write(
			context,
			writerStage,
			hooks.occurrenceTranslationPrompt,
			{ language },
			occurrenceSchema,
			(output) =>
				translationsOf(
					writerStage,
					isRecord(output) ? output.equivalents : undefined,
					3,
				),
		);
		const held = new Set(
			options.map((option) => translationKey(option, language)),
		);
		const added = written.filter((translation) => {
			const key = translationKey(translation, language);
			if (held.has(key)) return false;
			held.add(key);
			return true;
		});
		if (added.length === 0)
			return {
				outcome: { outcome: "Contained", written: textsOf(written) },
				changes: [],
			};
		const changes = checkedChanges(context, "translations", [
			{
				kind: "Contribute",
				aspect: "translations",
				language,
				value: added,
			},
		]);
		if (changes instanceof InvalidModelOutput) return yield* changes;
		return {
			outcome: {
				outcome: "Added",
				written: textsOf(written),
				added: textsOf(added),
			},
			changes,
		};
	});

/** Why the input is bad, if it is: a Defect, raised before anything is asked. */
function badInput<L extends SegmentLanguage>(
	input: AccumulateTranslationsInput<L>,
): string | undefined {
	const occurrenceError = validateOccurrenceTarget(input);
	if (occurrenceError !== undefined) return occurrenceError;
	for (const [language, texts] of Object.entries(input.translations)) {
		if (!translationLanguageValues.some((known) => known === language))
			return `${JSON.stringify(language)} is no translation language`;
		if (
			!Array.isArray(texts) ||
			texts.some(
				(translation) =>
					!Array.isArray(translation) ||
					translation.length === 0 ||
					translation.some(
						(piece) =>
							!isRecord(piece) || typeof piece.text !== "string",
					),
			)
		)
			return `The ${language} translations are no list of Translations`;
	}
	return undefined;
}

export const accumulateTranslationsWith = <
	L extends SegmentLanguage = SegmentLanguage,
>(
	hooks: TranslationAccumulationHooks,
	input: AccumulateTranslationsInput<L>,
): Effect.Effect<TranslationAccumulation<L>, never, Jev | Luna | CallLog> =>
	Effect.gen(function* () {
		const problem = badInput(input);
		if (problem) return yield* Effect.die(Error(problem));
		const { reading, attestation, translations } = input;
		const selected = selectKnowledge({ route: routeOf(reading.lemma) });
		const applicable = selected.success
			? (selected.value.translations ?? {})
			: {};
		const languages = translationLanguageValues.filter(
			(language) =>
				language in applicable &&
				(translations[language]?.length ?? 0) > 0,
		);
		if (languages.length === 0)
			return {
				changes: [],
				failures: [],
			} satisfies TranslationAccumulation<L>;
		const context = yield* aspectContext(
			reading,
			attestation,
			hooks.markTargetInSentence(
				input.sentence.segments,
				input.sentence.target,
			),
		);
		const storedContext: StoredReadingContext = {
			...(input.definition !== undefined
				? { definition: input.definition }
				: {}),
			...(input.register !== undefined
				? { register: input.register }
				: {}),
			...(input.attitude !== undefined
				? { attitude: input.attitude }
				: {}),
		};
		// Effect.forEach keeps the input order, so the result reads in
		// language order however the calls finish.
		const outputs = yield* Effect.forEach(
			languages,
			(language) =>
				accumulateLanguage(
					hooks,
					context,
					language,
					translations[language] ?? [],
					storedContext,
				).pipe(
					Effect.map(({ outcome, changes }) => {
						context.log.event({
							name: "TranslationAccumulation",
							data: { language, ...outcome },
						});
						return { changes, failures: [] };
					}),
					Effect.catch((error: AspectError) =>
						Effect.succeed({
							changes: [],
							failures: [
								{
									aspect: "translations",
									leaf: language,
									code:
										error._tag === "KnowledgeUnresolved"
											? "Unresolved"
											: error._tag,
									message: error.message,
								} satisfies KnowledgeFailure,
							],
						}),
					),
				),
			{ concurrency: "unbounded" },
		);
		return {
			changes: outputs.flatMap((output) => output.changes),
			failures: outputs.flatMap((output) => output.failures),
		};
	});
