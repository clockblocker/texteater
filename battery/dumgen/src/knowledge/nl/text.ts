/**
 * Dutch text aspects Luna writes: IPA transcription, Dutch definition, and
 * en/ru translations with Translation Pieces (ADR 0055).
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
import {
	dutchDefinition,
	dutchShared,
	dutchTranscription,
	dutchTranslation,
} from "./prompts.js";

const transcriptionPrompt = [
	dutchShared.reading,
	dutchTranscription.task,
	dutchTranscription.output,
].join("\n");

const definitionPrompt = [
	dutchShared.reading,
	dutchShared.evidence,
	dutchDefinition.task,
	dutchDefinition.multiword,
	dutchDefinition.output,
].join("\n");

const translationPrompt = [
	dutchShared.reading,
	dutchShared.evidence,
	dutchTranslation.task,
	dutchTranslation.register,
	dutchTranslation.citation,
	dutchTranslation.form,
	dutchTranslation.multiword,
	dutchTranslation.valency,
	dutchTranslation.output,
].join("\n");

const translationsPrompt = [
	dutchShared.reading,
	dutchShared.evidence,
	dutchTranslation.task,
	dutchTranslation.register,
	dutchTranslation.citation,
	dutchTranslation.form,
	dutchTranslation.multiword,
	dutchTranslation.valency,
	dutchTranslation.multiLanguageOutput,
].join("\n");

const meaningPrompt = [
	dutchShared.reading,
	dutchShared.evidence,
	dutchDefinition.task,
	dutchDefinition.multiword,
	dutchTranslation.task,
	dutchTranslation.register,
	dutchTranslation.citation,
	dutchTranslation.form,
	dutchTranslation.multiword,
	dutchTranslation.valency,
	dutchTranslation.meaningOutput,
].join("\n");

const stringSchema = { type: "string", minLength: 1 } as const;

export const produceDutchTranscription = (
	context: AspectContext<"nl">,
): Effect.Effect<KnowledgeChange<"nl">[], AspectError> =>
	write(
		context,
		"transcription",
		transcriptionPrompt,
		{},
		stringSchema,
		(output) => {
			const text = textOf("transcription", output);
			if (typeof text !== "string") return text;
			const bare = text.replace(/^[/[](.*)[/\]]$/u, "$1").trim();
			return checkedChanges(context, "transcription", [
				{ kind: "Contribute", aspect: "transcription", value: bare },
			]);
		},
		{ withSentence: false },
	);

export const produceDutchDefinition = (
	context: AspectContext<"nl">,
): Effect.Effect<KnowledgeChange<"nl">[], AspectError> =>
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

export const produceDutchTranslation = (
	context: AspectContext<"nl">,
	language: Dumrel.TranslationLanguage,
): Effect.Effect<KnowledgeChange<"nl">[], AspectError> =>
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

export const produceDutchTranslations = (
	context: AspectContext<"nl">,
	languages: readonly Dumrel.TranslationLanguage[],
): Effect.Effect<AspectOutput<"nl">, AspectError> =>
	write(
		context,
		"translations",
		translationsPrompt,
		{ languages },
		multiLanguageTranslationResponseSchema(languages, 3),
		(output) => checkMultiLanguageTranslations(context, output, languages),
	);

export const produceDutchMeaning = (
	context: AspectContext<"nl">,
	languages: readonly Dumrel.TranslationLanguage[],
	options: { readonly definitionFirst: boolean },
): Effect.Effect<AspectOutput<"nl">, AspectError> =>
	write(
		context,
		"meaning",
		meaningPrompt,
		{ languages },
		meaningResponseSchema(languages, 3),
		(output) => checkMeaningOutput(context, output, languages, options),
	);
