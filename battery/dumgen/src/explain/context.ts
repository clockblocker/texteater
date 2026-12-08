/**
 * `explain.context`: one marked `<target>…</target>` span inside its
 * containing sentence(s) goes in. Fast `jev` judges first whether the span
 * actually holds cultural, historical, ironic, idiomatic, or pragmatic
 * context worth unpacking; when it doesn't, the operation returns `Nothing`
 * immediately without calling Luna. When it does, Luna writes a multi-beat
 * Encyclopedia-style entry (`subject`, `body`, and optional `aside`) under
 * the source language's module prompt. Nothing of it is stored as Knowledge.
 */
import { isRecord } from "common-utils";
import { translationLanguageValues } from "dumrel";
import type * as Dumrel from "dumrel/types";
import * as Effect from "effect/Effect";
import { CallLog } from "../call.js";
import { InvalidModelOutput, type ProviderFailure } from "../errors.js";
import { type Jev, stageAsk } from "../jev-call.js";
import {
	languageModuleOf,
	unsupportedLanguageMessage,
} from "../language-module.js";
import { Languages } from "../languages.js";
import { askLuna, type Luna } from "../luna-call.js";
import { noul, noulOf } from "../segment/ask.js";
import {
	type ContextDifficulty,
	contextDifficultyValues,
	type ExplainContextInput,
	type PassageContext,
} from "./types.js";

const gateStage = "context-gate";
const stage = "context-explanation";
const TARGET_OPEN = "<target>";
const TARGET_CLOSE = "</target>";
/** Room for a concise multi-beat Encyclopedia entry (subject + 2–3 short beats + optional aside). */
const MAX_OUTPUT_TOKENS = 450;
/**
 * Calibrated Noul cutoff between plain face-value lines (observed <= 0.09)
 * and spans with genuine cultural/historical/idiomatic context (observed >= 0.30).
 */
const CONTEXT_GATE_THRESHOLD = 0.25;

const CONTEXT_GATE_QUESTION = noul(
	"Does the `<target>…</target>` span in `passage` contain real-world background, cultural/national concepts, history, irony, humor, wordplay, or non-transparent idiom that an outsider reading only a literal translation would miss? Judge ONLY `<target>…</target>`, using `before`, `after`, and `title` only as background.",
	{
		true: "An international learner who translates `<target>…</target>` literally would still miss real background: a historical event, date, public figure, institution, national/regional habit or cultural concept (e.g. a country-specific daily ritual, legal/housing/social custom, or untranslatable cultural term), pop-culture or meme reference, joke, deadpan irony, sarcasm, pun/wordplay, non-transparent idiom, or loaded slang.",
		false: "Plain, literal, self-explanatory speech or narrative where a normal translation already conveys the whole meaning: ordinary errands, greetings, video intros/outros, routine transitions, simple actions, straightforward personal statements, or passing mentions of ordinary places/years with no deeper allusion, joke, or cultural quirk.",
	},
);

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

const isDifficulty = (value: unknown): value is ContextDifficulty =>
	typeof value === "string" &&
	contextDifficultyValues.some((known) => known === value);

const CONTEXT_OUTPUT_SCHEMA = {
	type: "object",
	properties: {
		outcome: {
			type: "string",
			enum: ["Context", "Nothing"],
		},
		difficulty: {
			type: "string",
			enum: [...contextDifficultyValues],
		},
		subject: { type: "string" },
		paragraphs: {
			type: "array",
			items: { type: "string", minLength: 1 },
			maxItems: 4,
		},
		aside: { type: "string" },
		note: { type: "string" },
	},
	required: [
		"outcome",
		"difficulty",
		"subject",
		"paragraphs",
		"aside",
		"note",
	],
	additionalProperties: false,
} as const;

function normalizedParagraphs(value: unknown): readonly string[] | undefined {
	if (!Array.isArray(value) || value.length === 0) return undefined;
	const beats: string[] = [];
	for (const item of value) {
		if (!isText(item)) return undefined;
		for (const part of item.split(/\n{2,}/)) {
			const trimmed = part.trim();
			if (trimmed.length > 0) beats.push(trimmed);
		}
	}
	return beats.length > 0 ? beats : undefined;
}

/**
 * Provides Encyclopedia-style cultural, historical, ironic, or pragmatic
 * context for the `<target>…</target>` span of `markedPassage`. Fast `jev`
 * gates whether context exists before Luna is asked. Bad input is a Defect
 * raised before anything is asked.
 */
export const explainContext = Effect.fnUntraced(function* (
	input: ExplainContextInput,
): Effect.fn.Return<
	PassageContext,
	ProviderFailure | InvalidModelOutput,
	Jev | Luna | CallLog
> {
	const modules = yield* Languages;
	const module = languageModuleOf(modules, input.language);
	if (module === undefined)
		return yield* Effect.die(
			Error(
				unsupportedLanguageMessage(
					"explain.context",
					modules,
					input.language,
				),
			),
		);
	if (!isText(input.markedPassage) || !hasMarkedTarget(input.markedPassage))
		return yield* Effect.die(
			Error(
				"explain.context needs a markedPassage with a non-empty <target>…</target> span",
			),
		);
	if (!isTranslationLanguage(input.into))
		return yield* Effect.die(
			Error(
				`explain.context writes in ${translationLanguageValues.join(" or ")}, not ${JSON.stringify(input.into)}`,
			),
		);
	if (input.title !== undefined && typeof input.title !== "string")
		return yield* Effect.die(
			Error("explain.context needs title as text when present"),
		);
	const { before, after } = input.neighbours ?? {};
	for (const neighbour of [before, after])
		if (neighbour !== undefined && typeof neighbour !== "string")
			return yield* Effect.die(
				Error(
					"explain.context needs each neighbouring Sentence as text",
				),
			);

	const passage = input.markedPassage.trim();
	const sharedContext = {
		passage,
		...(isText(input.title) ? { title: input.title.trim() } : {}),
		...(isText(before) ? { before: before.trim() } : {}),
		...(isText(after) ? { after: after.trim() } : {}),
	};

	const ask = yield* stageAsk;
	const log = yield* CallLog;
	const gateAnswers = yield* ask({
		stage: gateStage,
		state: sharedContext,
		questions: { needs_context: CONTEXT_GATE_QUESTION },
	});
	const probability = noulOf(gateAnswers, "needs_context");
	const passed = probability >= CONTEXT_GATE_THRESHOLD;
	log.event({ name: "ContextGate", data: { probability, passed } });
	if (!passed) return { kind: "Nothing" };

	return yield* askLuna(
		stage,
		{
			systemPrompt: module.explainContextPrompt,
			input: {
				...sharedContext,
				language: input.into,
			},
			outputFormat: "json",
			outputSchema: CONTEXT_OUTPUT_SCHEMA,
			maxOutputTokens: MAX_OUTPUT_TOKENS,
		},
		(output): PassageContext | InvalidModelOutput => {
			if (!isRecord(output))
				return new InvalidModelOutput({
					stage,
					message: `Luna answered no context entry: ${JSON.stringify(output)?.slice(0, 80)}`,
				});
			const { outcome, difficulty, subject, paragraphs, aside, note } =
				output;
			if (outcome === "Nothing") {
				if (!isText(note))
					return new InvalidModelOutput({
						stage,
						message: `Luna answered Nothing without a note: ${JSON.stringify(output)?.slice(0, 80)}`,
					});
				return { kind: "Nothing", note: note.trim() };
			}
			if (outcome !== "Context")
				return new InvalidModelOutput({
					stage,
					message: `Luna answered an unknown context outcome: ${JSON.stringify(output)?.slice(0, 80)}`,
				});
			const beats = normalizedParagraphs(paragraphs);
			if (!isDifficulty(difficulty) || !isText(subject) || !beats)
				return new InvalidModelOutput({
					stage,
					message: `Luna answered an incomplete context entry: ${JSON.stringify(output)?.slice(0, 80)}`,
				});
			if (aside !== undefined && typeof aside !== "string")
				return new InvalidModelOutput({
					stage,
					message: `Luna answered a non-text context aside: ${JSON.stringify(output)?.slice(0, 80)}`,
				});
			const trimmedAside = aside?.trim();
			return {
				kind: "Context",
				difficulty,
				subject: subject.trim(),
				body: beats.join("\n\n"),
				...(trimmedAside ? { aside: trimmedAside } : {}),
			};
		},
	);
});
