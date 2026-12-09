/**
 * Tier-2b `explain.usage` (ADR 0058): explains why a marked `<target>…</target>`
 * word or construction works the way it does in its sentence.
 *
 * - $0 dismissed-Guide resurfacing: when `dismissedMatchingGuideIds` is non-empty,
 *   immediately returns `{ kind: "ResurfacedGuide", guideId }` without calling Luna.
 * - Otherwise asks Luna in the learner's Explanation Language (`en` or `ru`),
 *   validating any `linkedGuideId` strictly against `catalogGuides` so the model
 *   can never hallucinate an invalid Guide deep-link.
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
import type { ExplainUsageInput, UsageExplanation } from "./types.js";

const stage = "usage-explanation";
const TARGET_OPEN = "<target>";
const TARGET_CLOSE = "</target>";
const MAX_OUTPUT_TOKENS = 420;

const USAGE_EXPLANATION_PROMPT = [
	"You are a concise, clear language coach explaining a specific word or grammatical construction inside a sentence.",
	"Focus strictly on the <target>…</target> span in `passage`, using `before`, `after`, and `targetUnit` only as context.",
	"Write `headline` (short, scannable, <= 80 chars) and `body` (1–3 crisp sentences explaining WHY this form/construction works this way here, with no filler or meta-commentary) in `language`.",
	"If one entry in `catalogGuides` clearly covers the broader rule behind <target>…</target>, set `linkedGuideId` to its exact `guideId`; otherwise set `linkedGuideId` to an empty string.",
].join("\n");

const USAGE_OUTPUT_SCHEMA = {
	type: "object",
	properties: {
		headline: { type: "string" },
		body: { type: "string" },
		linkedGuideId: { type: "string" },
	},
	required: ["headline", "body", "linkedGuideId"],
	additionalProperties: false,
} as const;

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

export const explainUsage = Effect.fnUntraced(function* (
	input: ExplainUsageInput,
): Effect.fn.Return<
	UsageExplanation,
	ProviderFailure | InvalidModelOutput,
	Luna | CallLog
> {
	const modules = yield* Languages;
	const module = languageModuleOf(modules, input.language);
	if (module === undefined) {
		return yield* Effect.die(
			Error(
				unsupportedLanguageMessage(
					"explain.usage",
					modules,
					input.language,
				),
			),
		);
	}
	if (!isText(input.markedPassage) || !hasMarkedTarget(input.markedPassage)) {
		return yield* Effect.die(
			Error(
				"explain.usage needs a markedPassage with a non-empty <target>…</target> span",
			),
		);
	}
	if (!isTranslationLanguage(input.into)) {
		return yield* Effect.die(
			Error(
				`explain.usage writes in ${translationLanguageValues.join(" or ")}, not ${JSON.stringify(input.into)}`,
			),
		);
	}
	const { before, after } = input.neighbours ?? {};
	for (const neighbour of [before, after]) {
		if (neighbour !== undefined && typeof neighbour !== "string") {
			return yield* Effect.die(
				Error("explain.usage needs each neighbouring Sentence as text"),
			);
		}
	}

	const log = yield* CallLog;
	const resurfaceId = input.dismissedMatchingGuideIds?.find((id) =>
		isText(id),
	);
	if (resurfaceId) {
		const trimmedId = resurfaceId.trim();
		log.event({
			name: "UsageResurfacedGuide",
			data: { guideId: trimmedId },
		});
		return { kind: "ResurfacedGuide", guideId: trimmedId };
	}

	const allowedGuideIds = new Set(
		(input.catalogGuides ?? []).map((entry) => entry.guideId),
	);

	return yield* askLuna(
		stage,
		{
			systemPrompt: USAGE_EXPLANATION_PROMPT,
			input: {
				targetLanguage: input.language,
				language: input.into,
				passage: input.markedPassage.trim(),
				...(input.targetUnit ? { targetUnit: input.targetUnit } : {}),
				...(isText(before) ? { before: before.trim() } : {}),
				...(isText(after) ? { after: after.trim() } : {}),
				...(input.catalogGuides && input.catalogGuides.length > 0
					? { catalogGuides: input.catalogGuides }
					: {}),
			},
			outputFormat: "json",
			outputSchema: USAGE_OUTPUT_SCHEMA,
			maxOutputTokens: MAX_OUTPUT_TOKENS,
		},
		(output): UsageExplanation | InvalidModelOutput => {
			if (!isRecord(output)) {
				return new InvalidModelOutput({
					stage,
					message: `Luna answered no usage explanation: ${JSON.stringify(output)?.slice(0, 80)}`,
				});
			}
			const { headline, body, linkedGuideId } = output;
			if (!isText(headline) || !isText(body)) {
				return new InvalidModelOutput({
					stage,
					message: `Luna answered an incomplete usage explanation: ${JSON.stringify(output)?.slice(0, 80)}`,
				});
			}
			if (
				linkedGuideId !== undefined &&
				typeof linkedGuideId !== "string"
			) {
				return new InvalidModelOutput({
					stage,
					message: `Luna answered a non-text linkedGuideId: ${JSON.stringify(output)?.slice(0, 80)}`,
				});
			}
			const candidateId = linkedGuideId?.trim();
			const verifiedGuideId =
				candidateId && allowedGuideIds.has(candidateId)
					? candidateId
					: undefined;
			return {
				kind: "Explained",
				headline: headline.trim(),
				body: body.trim(),
				...(verifiedGuideId ? { linkedGuideId: verifiedGuideId } : {}),
			};
		},
	);
});
