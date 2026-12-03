/**
 * `translate.selection`: one marked span inside its containing sentence(s)
 * goes in, its contextual translation into one or more Dumrel translation
 * languages comes out in one Luna call under the source language's module
 * prompt. Surrounding text and neighbours are context only. Nothing of it
 * is stored as Knowledge.
 */
import { isRecord } from "common-utils";
import { translationLanguageValues } from "dumrel";
import type * as Dumrel from "dumrel/types";
import * as Effect from "effect/Effect";
import type { CallLog } from "../call.js";
import { InvalidModelOutput, type ProviderFailure } from "../errors.js";
import {
	languageModuleOf,
	unsupportedLanguageMessage,
} from "../language-module.js";
import { Languages } from "../languages.js";
import { askLuna, type Luna } from "../luna-call.js";
import type { SelectionTranslation, TranslateSelectionInput } from "./types.js";

const stage = "selection-translation";
const TARGET_OPEN = "<target>";
const TARGET_CLOSE = "</target>";

const isText = (value: unknown): value is string =>
	typeof value === "string" && value.trim() !== "";

const isTranslationLanguage = (
	value: unknown,
): value is Dumrel.TranslationLanguage =>
	typeof value === "string" &&
	translationLanguageValues.some((known) => known === value);

function hasMarkedTarget(passage: string): boolean {
	const open = passage.indexOf(TARGET_OPEN);
	if (open === -1) return false;
	const close = passage.indexOf(TARGET_CLOSE, open + TARGET_OPEN.length);
	if (close === -1) return false;
	return passage.slice(open + TARGET_OPEN.length, close).trim().length > 0;
}

function uniqueLanguages(
	input: readonly unknown[],
): Dumrel.TranslationLanguage[] | null {
	const seen = new Set<Dumrel.TranslationLanguage>();
	const result: Dumrel.TranslationLanguage[] = [];
	for (const candidate of input) {
		if (!isTranslationLanguage(candidate)) return null;
		if (!seen.has(candidate)) {
			seen.add(candidate);
			result.push(candidate);
		}
	}
	return result;
}

/**
 * Translates the `<target>…</target>` span of `markedPassage` into each
 * requested Dumrel translation language in one call. An unregistered
 * language, a passage without a non-empty `<target>…</target>` span, an
 * empty or unsupported target language list, or a non-text neighbour is
 * bad input, a Defect raised before anything is asked.
 */
export const translateSelection = Effect.fnUntraced(function* (
	input: TranslateSelectionInput,
): Effect.fn.Return<
	readonly SelectionTranslation[],
	ProviderFailure | InvalidModelOutput,
	Luna | CallLog
> {
	const modules = yield* Languages;
	const module = languageModuleOf(modules, input.language);
	if (module === undefined)
		return yield* Effect.die(
			Error(
				unsupportedLanguageMessage(
					"translate.selection",
					modules,
					input.language,
				),
			),
		);
	if (!isText(input.markedPassage) || !hasMarkedTarget(input.markedPassage))
		return yield* Effect.die(
			Error(
				"translate.selection needs a markedPassage with a non-empty <target>…</target> span",
			),
		);
	if (!Array.isArray(input.into) || input.into.length === 0)
		return yield* Effect.die(
			Error(
				`translate.selection needs at least one translation language (${translationLanguageValues.join(" or ")})`,
			),
		);
	const languages = uniqueLanguages(input.into);
	if (languages === null)
		return yield* Effect.die(
			Error(
				`translate.selection translates into ${translationLanguageValues.join(" or ")}, not ${JSON.stringify(input.into)}`,
			),
		);
	const { before, after } = input.neighbours ?? {};
	for (const neighbour of [before, after])
		if (neighbour !== undefined && typeof neighbour !== "string")
			return yield* Effect.die(
				Error(
					"translate.selection needs each neighbouring Sentence as text",
				),
			);

	const outputSchema = {
		type: "object",
		properties: Object.fromEntries(
			languages.map((language) => [
				language,
				{ type: "string", minLength: 1 },
			]),
		),
		required: [...languages],
		additionalProperties: false,
	} as const;

	return yield* askLuna(
		stage,
		{
			systemPrompt: module.translateSelectionPrompt,
			input: {
				passage: input.markedPassage.trim(),
				languages,
				...(isText(before) ? { before: before.trim() } : {}),
				...(isText(after) ? { after: after.trim() } : {}),
			},
			outputFormat: "json",
			outputSchema,
		},
		(output) => {
			if (!isRecord(output))
				return new InvalidModelOutput({
					stage,
					message: `Luna answered no selection translation: ${JSON.stringify(output)?.slice(0, 80)}`,
				});
			const translations: SelectionTranslation[] = [];
			for (const language of languages) {
				const value = output[language];
				if (!isText(value))
					return new InvalidModelOutput({
						stage,
						message: `Luna answered no ${language} translation: ${JSON.stringify(output)?.slice(0, 80)}`,
					});
				translations.push({ language, translation: value.trim() });
			}
			return translations;
		},
	);
});
