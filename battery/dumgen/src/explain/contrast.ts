/**
 * Lexicon Comparator `explain.contrast` (ADR 0059): explicitly user-triggered
 * (ADR 0023) side-by-side comparison of 2–4 Readings in the learner's
 * Explanation Language (`en` or `ru`).
 *
 * - $0 curated-Guide short-circuit: when `matchingGuideId` is provided,
 *   immediately returns `{ kind: "LinkedGuide", guideId }` with zero model calls.
 * - Otherwise asks Luna once for structured distinctions, valency comparison,
 *   and script-safe minimal pairs whose `readingKey` values are strictly
 *   validated against the input Readings.
 */
import { isRecord } from "common-utils";
import { translationLanguageValues } from "dumrel";
import type * as Dumrel from "dumrel/types";
import * as Effect from "effect/Effect";
import { CallLog } from "../call.js";
import { InvalidModelOutput, type ProviderFailure } from "../errors.js";
import {
	languageModuleOf,
	unsupportedLanguageMessage,
} from "../language-module.js";
import { Languages } from "../languages.js";
import { askLuna, type Luna } from "../luna-call.js";
import type {
	ContrastExplanation,
	ContrastItem,
	ContrastMinimalPair,
	ExplainContrastInput,
} from "./types.js";

const stage = "contrast-explanation";
const MAX_OUTPUT_TOKENS = 900;

const CONTRAST_PROMPT = [
	"You are a sharp, concise lexicographer comparing 2 to 4 related Readings in `targetLanguage` for an adult learner reading real texts.",
	"Write all explanatory text in `language` (`en` or `ru`), keeping examples in `targetLanguage`.",
	"Focus strictly on what ACTUALLY separates these Readings: meaning boundaries, valency/preposition/case government differences, register/regional tone, and collocation patterns. Zero fluff or textbook filler.",
	"Return JSON with:",
	"- `headline`: crisp <= 80 char contrast title",
	"- `summary`: 1–2 sentences naming the core axis separating them",
	"- `items`: one entry per input `readingKey` with `readingKey` (exact input key), `coreDistinction` (1–2 crisp sentences), optional `registerNote`, optional `valencyNote`",
	"- `valencyComparison`: optional 1–2 sentence summary contrasting grammatical government/frames (empty string if identical or irrelevant)",
	"- `minimalPairs`: 2–4 short contrasting example sentences (one per Reading where helpful) with `readingKey`, natural `sentence` in `targetLanguage`, `translation` in `language`, and optional `highlight` (exact substring of `sentence` naming the contrasted word).",
].join("\n");

const CONTRAST_OUTPUT_SCHEMA = {
	type: "object",
	properties: {
		headline: { type: "string" },
		summary: { type: "string" },
		items: {
			type: "array",
			items: {
				type: "object",
				properties: {
					readingKey: { type: "string" },
					coreDistinction: { type: "string" },
					registerNote: { type: "string" },
					valencyNote: { type: "string" },
				},
				required: ["readingKey", "coreDistinction"],
				additionalProperties: false,
			},
		},
		valencyComparison: { type: "string" },
		minimalPairs: {
			type: "array",
			items: {
				type: "object",
				properties: {
					readingKey: { type: "string" },
					sentence: { type: "string" },
					translation: { type: "string" },
					highlight: { type: "string" },
				},
				required: ["readingKey", "sentence", "translation"],
				additionalProperties: false,
			},
		},
	},
	required: ["headline", "summary", "items", "minimalPairs"],
	additionalProperties: false,
} as const;

const isText = (value: unknown): value is string =>
	typeof value === "string" && value.trim() !== "";

const isTranslationLanguage = (
	value: unknown,
): value is Dumrel.TranslationLanguage =>
	typeof value === "string" &&
	translationLanguageValues.some((known) => known === value);

function parseContrastItems(
	raw: unknown,
	allowedKeys: ReadonlySet<string>,
): ContrastItem[] | undefined {
	if (!Array.isArray(raw)) return undefined;
	const items: ContrastItem[] = [];
	const seen = new Set<string>();
	for (const entry of raw) {
		if (!isRecord(entry)) return undefined;
		const { readingKey, coreDistinction, registerNote, valencyNote } =
			entry;
		if (
			!isText(readingKey) ||
			!allowedKeys.has(readingKey) ||
			seen.has(readingKey) ||
			!isText(coreDistinction)
		) {
			return undefined;
		}
		seen.add(readingKey);
		items.push({
			readingKey,
			coreDistinction: coreDistinction.trim(),
			...(isText(registerNote)
				? { registerNote: registerNote.trim() }
				: {}),
			...(isText(valencyNote) ? { valencyNote: valencyNote.trim() } : {}),
		});
	}
	return items.length === allowedKeys.size ? items : undefined;
}

function parseMinimalPairs(
	raw: unknown,
	allowedKeys: ReadonlySet<string>,
): ContrastMinimalPair[] | undefined {
	if (!Array.isArray(raw)) return undefined;
	const pairs: ContrastMinimalPair[] = [];
	for (const entry of raw) {
		if (!isRecord(entry)) return undefined;
		const { readingKey, sentence, translation, highlight } = entry;
		if (
			!isText(readingKey) ||
			!allowedKeys.has(readingKey) ||
			!isText(sentence) ||
			!isText(translation)
		) {
			return undefined;
		}
		const trimmedSentence = sentence.trim();
		const trimmedHighlight = isText(highlight)
			? highlight.trim()
			: undefined;
		pairs.push({
			readingKey,
			sentence: trimmedSentence,
			translation: translation.trim(),
			...(trimmedHighlight && trimmedSentence.includes(trimmedHighlight)
				? { highlight: trimmedHighlight }
				: {}),
		});
	}
	return pairs.length > 0 ? pairs : undefined;
}

export const explainContrast = Effect.fnUntraced(function* (
	input: ExplainContrastInput,
): Effect.fn.Return<
	ContrastExplanation,
	ProviderFailure | InvalidModelOutput,
	Luna | CallLog
> {
	const modules = yield* Languages;
	const module = languageModuleOf(modules, input.language);
	if (module === undefined) {
		return yield* Effect.die(
			Error(
				unsupportedLanguageMessage(
					"explain.contrast",
					modules,
					input.language,
				),
			),
		);
	}
	if (!isTranslationLanguage(input.into)) {
		return yield* Effect.die(
			Error(
				`explain.contrast writes in ${translationLanguageValues.join(" or ")}, not ${JSON.stringify(input.into)}`,
			),
		);
	}
	if (input.entries.length < 2 || input.entries.length > 4) {
		return yield* Effect.die(
			Error("explain.contrast compares between 2 and 4 Readings"),
		);
	}
	const allowedKeys = new Set(input.entries.map((entry) => entry.readingKey));
	if (allowedKeys.size !== input.entries.length) {
		return yield* Effect.die(
			Error("explain.contrast requires distinct readingKeys"),
		);
	}

	const log = yield* CallLog;
	if (isText(input.matchingGuideId)) {
		const guideId = input.matchingGuideId.trim();
		log.event({
			name: "ContrastLinkedGuide",
			data: { guideId },
		});
		return { kind: "LinkedGuide", guideId };
	}

	return yield* askLuna(
		stage,
		{
			systemPrompt: CONTRAST_PROMPT,
			input: {
				targetLanguage: input.language,
				language: input.into,
				readings: input.entries,
			},
			outputFormat: "json",
			outputSchema: CONTRAST_OUTPUT_SCHEMA,
			maxOutputTokens: MAX_OUTPUT_TOKENS,
		},
		(output): ContrastExplanation | InvalidModelOutput => {
			if (!isRecord(output)) {
				return new InvalidModelOutput({
					stage,
					message: `Luna answered no contrast explanation: ${JSON.stringify(output)?.slice(0, 80)}`,
				});
			}
			const {
				headline,
				summary,
				items,
				valencyComparison,
				minimalPairs,
			} = output;
			const parsedItems = parseContrastItems(items, allowedKeys);
			const parsedPairs = parseMinimalPairs(minimalPairs, allowedKeys);
			if (
				!isText(headline) ||
				!isText(summary) ||
				!parsedItems ||
				!parsedPairs
			) {
				return new InvalidModelOutput({
					stage,
					message: `Luna answered an incomplete contrast explanation: ${JSON.stringify(output)?.slice(0, 120)}`,
				});
			}
			return {
				kind: "Contrasted",
				headline: headline.trim(),
				summary: summary.trim(),
				items: parsedItems,
				...(isText(valencyComparison)
					? { valencyComparison: valencyComparison.trim() }
					: {}),
				minimalPairs: parsedPairs,
			};
		},
	);
});
