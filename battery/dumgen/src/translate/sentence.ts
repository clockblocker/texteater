/**
 * `translate.sentence` (#1210): one Sentence goes in, its translation into
 * a Dumrel translation language comes out, written by Luna in one call
 * under the source language's module prompt. The Sentences around it are
 * context only. No judge checks the text (ADR 0023), and nothing of it is
 * Knowledge: the `translations` aspect gives a Reading's dictionary
 * equivalents, never a Sentence's.
 */
import { translationLanguageValues } from "dumrel";
import * as Effect from "effect/Effect";
import type { CallLog } from "../call.js";
import { InvalidModelOutput, type ProviderFailure } from "../errors.js";
import {
	languageModuleOf,
	unsupportedLanguageMessage,
} from "../language-module.js";
import { Languages } from "../languages.js";
import { askLuna, type Luna } from "../luna-call.js";
import type { TranslateSentenceInput } from "./types.js";

const stage = "translation";

const translationSchema = { type: "string", minLength: 1 } as const;

const isText = (value: unknown): value is string =>
	typeof value === "string" && value.trim() !== "";

/**
 * Translates one Sentence. An unregistered language, a blank Sentence, a
 * language outside Dumrel's translation languages or a neighbour that is
 * no text is bad input, a Defect raised before anything is asked.
 */
export const translateSentence = Effect.fnUntraced(function* (
	input: TranslateSentenceInput,
): Effect.fn.Return<
	string,
	ProviderFailure | InvalidModelOutput,
	Luna | CallLog
> {
	const modules = yield* Languages;
	const module = languageModuleOf(modules, input.language);
	if (module === undefined)
		return yield* Effect.die(
			Error(
				unsupportedLanguageMessage(
					"translate.sentence",
					modules,
					input.language,
				),
			),
		);
	if (!isText(input.sentence))
		return yield* Effect.die(Error("translate.sentence needs a Sentence"));
	const into: string = input.into;
	if (!translationLanguageValues.some((known) => known === into))
		return yield* Effect.die(
			Error(
				`translate.sentence translates into ${translationLanguageValues.join(" or ")}, not ${JSON.stringify(into)}`,
			),
		);
	const { before, after } = input.neighbours ?? {};
	for (const neighbour of [before, after])
		if (neighbour !== undefined && typeof neighbour !== "string")
			return yield* Effect.die(
				Error(
					"translate.sentence needs each neighbouring Sentence as text",
				),
			);
	return yield* askLuna(
		stage,
		{
			systemPrompt: module.translateSentencePrompt,
			input: {
				sentence: input.sentence.trim(),
				language: into,
				...(isText(before) ? { before: before.trim() } : {}),
				...(isText(after) ? { after: after.trim() } : {}),
			},
			outputFormat: "json",
			outputSchema: translationSchema,
		},
		(output) =>
			isText(output)
				? output.trim()
				: new InvalidModelOutput({
						stage,
						message: `Luna answered no translation: ${JSON.stringify(output)?.slice(0, 80)}`,
					}),
	);
});
