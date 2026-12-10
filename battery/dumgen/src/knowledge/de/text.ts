/**
 * The text aspects Luna writes (#862): the transcription of the Lemma
 * headword as this Reading pronounces it, a German definition and a
 * translation per language. When both definition and translations are
 * requested together, `produceMeaning` writes them in one Beat 2 call
 * (cutting tail latency and input tokens while keeping `transcription`
 * separate, since #890 and A/Bs showed merging all four hurts reliability);
 * when multiple translation languages are requested without definition,
 * `produceTranslations` batches them in one call. A translation writes its
 * equivalents' own prepositions and slots as pieces (ADR 0055), in
 * parallel with the valency call. The Emoji Description bounds the
 * sense; the Sentence is evidence for the definition and translations
 * only (#623). No judge checks the text: a human spot-checks a sample
 * (#883 point 10).
 */
import { isRecord } from "common-utils";
import type * as Dumrel from "dumrel/types";
import type * as Effect from "effect/Effect";
import {
	type AspectContext,
	type AspectError,
	checkedChanges,
	textOf,
	write,
} from "../context.js";
import {
	checkMeaningOutput,
	checkMultiLanguageTranslations,
} from "../meaning-output.js";
import type { AspectOutput } from "../produce-engine.js";
import {
	meaningResponseSchema,
	multiLanguageTranslationResponseSchema,
	translationResponseSchema,
	translationsOf,
} from "../translation-output.js";
import type { KnowledgeChange } from "../types.js";
import { definition, shared, transcription } from "./prompts.js";
import { translation } from "./translation-prompts.js";

export const transcriptionPrompt = [
	shared.reading,
	transcription.task,
	transcription.output,
].join("\n");

export const definitionPrompt = [
	shared.reading,
	shared.evidence,
	definition.task,
	definition.multiword,
	definition.output,
].join("\n");

/** The one translation prompt; the language comes in the input (#697). */
export const translationPrompt = [
	shared.reading,
	shared.evidence,
	translation.task,
	translation.register,
	translation.citation,
	translation.form,
	translation.multiword,
	translation.valency,
	translation.output,
].join("\n");

/** Multi-language translation prompt when 2+ languages are requested without definition. */
export const translationsPrompt = [
	shared.reading,
	shared.evidence,
	translation.task,
	translation.register,
	translation.citation,
	translation.form,
	translation.multiword,
	translation.valency,
	translation.multiLanguageOutput,
].join("\n");

/** Combined Beat 2 primary meaning prompt (definition + requested translation languages). */
export const meaningPrompt = [
	shared.reading,
	shared.evidence,
	definition.task,
	definition.multiword,
	translation.task,
	translation.register,
	translation.citation,
	translation.form,
	translation.multiword,
	translation.valency,
	translation.meaningOutput,
].join("\n");

const stringSchema = { type: "string", minLength: 1 } as const;

/** The transcription of the Lemma's headword; it needs no Sentence. */
export const produceTranscription = (
	context: AspectContext<"de">,
): Effect.Effect<KnowledgeChange<"de">[], AspectError> =>
	write(
		context,
		"transcription",
		transcriptionPrompt,
		{},
		stringSchema,
		(output) => {
			const text = textOf("transcription", output);
			if (typeof text !== "string") return text;
			// The prompt asks for no delimiters; a pair around it says nothing.
			const bare = text.replace(/^[/[](.*)[/\]]$/u, "$1").trim();
			return checkedChanges(context, "transcription", [
				{ kind: "Contribute", aspect: "transcription", value: bare },
			]);
		},
		{ withSentence: false },
	);

export const produceDefinition = (
	context: AspectContext<"de">,
): Effect.Effect<KnowledgeChange<"de">[], AspectError> =>
	write(
		context,
		"definition",
		definitionPrompt,
		{},
		stringSchema,
		(output) => {
			const text = textOf("definition", output);
			if (typeof text !== "string") return text;
			return checkedChanges(context, "definition", [
				{ kind: "Contribute", aspect: "definition", value: text },
			]);
		},
	);

export const produceTranslation = (
	context: AspectContext<"de">,
	language: Dumrel.TranslationLanguage,
): Effect.Effect<KnowledgeChange<"de">[], AspectError> =>
	write(
		context,
		"translations",
		translationPrompt,
		{ language },
		translationResponseSchema(3),
		(output) => {
			const translations = translationsOf(
				"translations",
				isRecord(output) ? output.equivalents : undefined,
				3,
			);
			if (!Array.isArray(translations)) return translations;
			return checkedChanges(context, "translations", [
				{
					kind: "Contribute",
					aspect: "translations",
					language,
					value: translations,
				},
			]);
		},
	);

export const produceTranslations = (
	context: AspectContext<"de">,
	languages: readonly Dumrel.TranslationLanguage[],
): Effect.Effect<AspectOutput<"de">, AspectError> =>
	write(
		context,
		"translations",
		translationsPrompt,
		{ languages },
		multiLanguageTranslationResponseSchema(languages, 3),
		(output) => checkMultiLanguageTranslations(context, output, languages),
	);

export const produceMeaning = (
	context: AspectContext<"de">,
	languages: readonly Dumrel.TranslationLanguage[],
	options: { readonly definitionFirst: boolean },
): Effect.Effect<AspectOutput<"de">, AspectError> =>
	write(
		context,
		"meaning",
		meaningPrompt,
		{ languages },
		meaningResponseSchema(languages, 3),
		(output) => checkMeaningOutput(context, output, languages, options),
	);
