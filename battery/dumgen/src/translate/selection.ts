/**
 * `translate.selection`: one marked `<target>…</target>` span inside its
 * containing sentence(s) goes in — optionally carrying learner `<b>`/`<i>`
 * inline decorations, `<r id="…">` resolved-word anchors, and silent
 * `senseHints` — and its contextual translation into one or more Dumrel
 * translation languages comes out in one Luna call under the source language's
 * module prompt. Surrounding text and neighbours are plain-text context only.
 * Nothing of it is stored as Knowledge.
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
import {
	type LunaConfiguration as LunaConfig,
	LunaConfiguration,
} from "../luna.js";
import { askLuna, type Luna } from "../luna-call.js";
import { hasTargetStyleMarkup, stripTranslationMarkup } from "./markup.js";
import type {
	SelectionResolvedWord,
	SelectionSenseHint,
	SelectionTranslation,
	TranslateSelectionInput,
} from "./types.js";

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
	const inner = passage.slice(open + TARGET_OPEN.length, close);
	return stripTranslationMarkup(inner).trim().length > 0;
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

function normalizeGloss(
	gloss: SelectionResolvedWord["gloss"],
	languages: readonly Dumrel.TranslationLanguage[],
): Partial<Record<Dumrel.TranslationLanguage, string[]>> | undefined {
	if (!gloss) return undefined;
	const out: Partial<Record<Dumrel.TranslationLanguage, string[]>> = {};
	let count = 0;
	for (const lang of languages) {
		const raw = gloss[lang];
		if (!Array.isArray(raw)) continue;
		const cleaned = raw
			.map((item) => (typeof item === "string" ? item.trim() : ""))
			.filter((item) => item.length > 0);
		if (cleaned.length > 0) {
			out[lang] = cleaned;
			count += 1;
		}
	}
	return count > 0 ? out : undefined;
}

function serializeOptionalAnnotationFields(
	entry: {
		readonly reading?: string;
		readonly sense?: string;
		readonly definite?: string;
		readonly gloss?: SelectionResolvedWord["gloss"];
	},
	languages: readonly Dumrel.TranslationLanguage[],
): Record<string, unknown> {
	const gloss = normalizeGloss(entry.gloss, languages);
	return {
		...(isText(entry.reading) ? { reading: entry.reading.trim() } : {}),
		...(isText(entry.sense) ? { sense: entry.sense.trim() } : {}),
		...(isText(entry.definite) ? { definite: entry.definite.trim() } : {}),
		...(gloss ? { gloss } : {}),
	};
}

function serializeResolvedList(
	resolved: readonly SelectionResolvedWord[] | undefined,
	languages: readonly Dumrel.TranslationLanguage[],
): Record<string, unknown>[] | null {
	if (resolved === undefined) return [];
	const out: Record<string, unknown>[] = [];
	for (const entry of resolved) {
		if (!isText(entry.id) || !isText(entry.lemma) || !isText(entry.kind))
			return null;
		out.push({
			id: entry.id.trim(),
			lemma: entry.lemma.trim(),
			kind: entry.kind.trim(),
			...serializeOptionalAnnotationFields(entry, languages),
		});
	}
	return out;
}

function serializeSenseHintList(
	senseHints: readonly SelectionSenseHint[] | undefined,
	languages: readonly Dumrel.TranslationLanguage[],
): Record<string, unknown>[] | null {
	if (senseHints === undefined) return [];
	const out: Record<string, unknown>[] = [];
	for (const entry of senseHints) {
		if (
			!isText(entry.surface) ||
			!isText(entry.lemma) ||
			!isText(entry.kind)
		)
			return null;
		out.push({
			surface: entry.surface.trim(),
			lemma: entry.lemma.trim(),
			kind: entry.kind.trim(),
			...serializeOptionalAnnotationFields(entry, languages),
		});
	}
	return out;
}

function elevatedConfigurationFor(
	base: LunaConfig,
	trimmedPassage: string,
	resolvedCount: number,
): LunaConfig | undefined {
	const needsLow = hasTargetStyleMarkup(trimmedPassage) || resolvedCount > 0;
	if (!needsLow) return undefined;
	const reasoning = base.settings.reasoning;
	const effort =
		isRecord(reasoning) && typeof reasoning.effort === "string"
			? reasoning.effort
			: undefined;
	if (effort !== undefined && effort !== "none") return undefined;
	return {
		...base,
		settings: {
			...base.settings,
			reasoning: { effort: "low" },
		},
	};
}

function parseSelectionAnswer(
	output: unknown,
	languages: readonly Dumrel.TranslationLanguage[],
): readonly SelectionTranslation[] | InvalidModelOutput {
	if (!isRecord(output))
		return new InvalidModelOutput({
			stage,
			message: `Luna answered no selection translation: ${JSON.stringify(output)?.slice(0, 80)}`,
		});
	const translations: SelectionTranslation[] = [];
	for (const language of languages) {
		const value = output[language];
		if (!isText(value) || stripTranslationMarkup(value).trim().length === 0)
			return new InvalidModelOutput({
				stage,
				message: `Luna answered no ${language} translation: ${JSON.stringify(output)?.slice(0, 80)}`,
			});
		translations.push({ language, translation: value.trim() });
	}
	return translations;
}

function validateSelectionInput(input: TranslateSelectionInput):
	| {
			readonly trimmedPassage: string;
			readonly languages: readonly Dumrel.TranslationLanguage[];
			readonly resolvedPayload: Record<string, unknown>[];
			readonly senseHintsPayload: Record<string, unknown>[];
			readonly before?: string;
			readonly after?: string;
	  }
	| string {
	if (!isText(input.markedPassage) || !hasMarkedTarget(input.markedPassage))
		return "translate.selection needs a markedPassage with a non-empty <target>…</target> span";
	if (!Array.isArray(input.into) || input.into.length === 0)
		return `translate.selection needs at least one translation language (${translationLanguageValues.join(" or ")})`;
	const languages = uniqueLanguages(input.into);
	if (languages === null)
		return `translate.selection translates into ${translationLanguageValues.join(" or ")}, not ${JSON.stringify(input.into)}`;
	const { before, after } = input.neighbours ?? {};
	for (const neighbour of [before, after])
		if (neighbour !== undefined && typeof neighbour !== "string")
			return "translate.selection needs each neighbouring Sentence as text";
	const resolvedPayload = serializeResolvedList(input.resolved, languages);
	if (resolvedPayload === null)
		return "translate.selection resolved entries need non-empty id, lemma, and kind";
	const senseHintsPayload = serializeSenseHintList(
		input.senseHints,
		languages,
	);
	if (senseHintsPayload === null)
		return "translate.selection senseHints entries need non-empty surface, lemma, and kind";
	return {
		trimmedPassage: input.markedPassage.trim(),
		languages,
		resolvedPayload,
		senseHintsPayload,
		...(isText(before) ? { before: before.trim() } : {}),
		...(isText(after) ? { after: after.trim() } : {}),
	};
}

/**
 * Translates the `<target>…</target>` span of `markedPassage` into each
 * requested Dumrel translation language in one call. An unregistered
 * language, a passage without a non-empty `<target>…</target>` span, an
 * empty or unsupported target language list, invalid resolved/senseHints
 * entries, or a non-text neighbour is bad input, a Defect raised before
 * anything is asked.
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

	const validated = validateSelectionInput(input);
	if (typeof validated === "string")
		return yield* Effect.die(Error(validated));

	const {
		trimmedPassage,
		languages,
		resolvedPayload,
		senseHintsPayload,
		before,
		after,
	} = validated;
	const baseConfiguration = yield* LunaConfiguration;
	const configurationOverride = elevatedConfigurationFor(
		baseConfiguration,
		trimmedPassage,
		resolvedPayload.length,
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
				passage: trimmedPassage,
				languages,
				...(resolvedPayload.length > 0
					? { resolved: resolvedPayload }
					: {}),
				...(senseHintsPayload.length > 0
					? { senseHints: senseHintsPayload }
					: {}),
				...(before === undefined ? {} : { before }),
				...(after === undefined ? {} : { after }),
			},
			outputFormat: "json",
			outputSchema,
			...(configurationOverride === undefined
				? {}
				: { configuration: configurationOverride }),
		},
		(output) => parseSelectionAnswer(output, languages),
	);
});
