/**
 * Step-3 Bounded Shadow Promotion Verification (ADR 0023, ADR 0059):
 * verifies up to `K = 10` `(PendingSemanticRelation, CandidateReading)` pairs
 * in ONE batched `jev` request, feeding candidate `valency`, licensed Paradigm
 * variants, and gloss so open Tier-2 Shadows never auto-close blindly on
 * `readingCount === 1`.
 */
import type { EntryType, Question } from "@typesafe-ai/sdk";
import * as Effect from "effect/Effect";
import type { CallLog } from "../call.js";
import type { InvalidModelOutput, ProviderFailure } from "../errors.js";
import { type Jev, stageAsk } from "../jev-call.js";
import {
	languageModuleOf,
	unsupportedLanguageMessage,
} from "../language-module.js";
import { Languages } from "../languages.js";
import { choice, choiceOf } from "../segment/ask.js";
import type {
	ShadowPromotionDecision,
	ShadowPromotionPair,
	VerifyShadowPromotionsInput,
} from "./types.js";

const stage = "shadow-promotion-verification";
export const MAX_SHADOW_PROMOTION_BATCH = 10;

const decisionCriteria = {
	Promote:
		"The candidate Reading is the exact sense that bears the stated lexical relation to the source Reading (matching sense, valency, and paradigm).",
	Reject: "The candidate Reading is a different sense, incompatible valency/form, or does not bear that relation to the source Reading.",
	Unsure: "Insufficient evidence to accept or rule out this candidate Reading.",
} as const;

function summarizeUnit(
	unit: ShadowPromotionPair["source"] | ShadowPromotionPair["candidate"],
): EntryType {
	const paradigmForms =
		"paradigmForms" in unit ? unit.paradigmForms : undefined;
	return {
		canonicalForm: unit.canonicalForm,
		kind: unit.kind,
		...(unit.emojiDescription
			? { emojiDescription: unit.emojiDescription }
			: {}),
		...(unit.definition ? { definition: unit.definition } : {}),
		...(unit.translations?.length
			? { translations: [...unit.translations] }
			: {}),
		...(unit.valency?.length ? { valency: [...unit.valency] } : {}),
		...(paradigmForms?.length ? { paradigmForms: [...paradigmForms] } : {}),
	};
}

function summarizePair(pair: ShadowPromotionPair): EntryType {
	return {
		relation: pair.relation,
		source: summarizeUnit(pair.source),
		candidate: summarizeUnit(pair.candidate),
		...(pair.displayFormHint
			? { displayFormHint: pair.displayFormHint }
			: {}),
		...(pair.senseGlossHint ? { senseGlossHint: pair.senseGlossHint } : {}),
	};
}

export const verifyShadowPromotions = Effect.fnUntraced(function* (
	input: VerifyShadowPromotionsInput,
): Effect.fn.Return<
	readonly ShadowPromotionDecision[],
	ProviderFailure | InvalidModelOutput,
	Jev | CallLog
> {
	const modules = yield* Languages;
	const module = languageModuleOf(modules, input.language);
	if (module === undefined) {
		return yield* Effect.die(
			Error(
				unsupportedLanguageMessage(
					"knowledge.verifyShadowPromotions",
					modules,
					input.language,
				),
			),
		);
	}
	if (input.pairs.length === 0) return [];
	if (input.pairs.length > MAX_SHADOW_PROMOTION_BATCH) {
		return yield* Effect.die(
			Error(
				`knowledge.verifyShadowPromotions accepts at most ${MAX_SHADOW_PROMOTION_BATCH} pairs per batch, got ${input.pairs.length}`,
			),
		);
	}

	const questions: Record<string, Question> = {};
	const pairSummaries: Record<string, EntryType> = {};
	for (const [index, pair] of input.pairs.entries()) {
		const key = `pair_${index}`;
		pairSummaries[key] = summarizePair(pair);
		questions[key] = choice(
			{
				question:
					"Does the candidate Reading match the exact target sense for this source Reading's relation?",
				pair: key,
			},
			decisionCriteria,
		);
	}

	const ask = yield* stageAsk;
	const answers = yield* ask({
		stage,
		state: {
			language: input.language,
			policy: "Verify each pending semantic relation against a specific stored candidate Reading. Promote ONLY when the candidate's meaning, valency, and paradigm forms genuinely match the relation for the source Reading's Emoji Description sense; Reject false homographs or mismatched senses.",
			pairs: pairSummaries,
		},
		questions,
	});

	return input.pairs.map((pair, index): ShadowPromotionDecision => {
		const picked = choiceOf(answers, `pair_${index}`);
		const decision =
			picked.choice === "Promote" || picked.choice === "Reject"
				? picked.choice
				: "Unsure";
		return {
			id: pair.id,
			readingKey: pair.candidate.readingKey,
			decision,
			confidence: picked.confidence,
		};
	});
});
