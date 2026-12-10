/**
 * Unified `segment.inUnits` unit-stage runner (Dumgen ADR 0010):
 *   Step 1  : Typed Syntactic Proposer (`propose`, optional — degrades cleanly
 *             via `DegradedStages` into Jev rescue & routing on failure);
 *   Step 2a : Deterministic hard-rule pre-pass (`runHardRulePrePass`);
 *   Step 2b : Single-batch Jev Rule-Auditor, Symmetric Rescue & Speculative
 *             Router (`audit-rescue-route`);
 *   Step 3  : Deterministic contract assembly, rare rule-verified rescue
 *             (`audit-rescued`), and rare `route-extra` (`assembleAndRoute`).
 */
import type * as Dumling from "dumling/types";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import type { Answers, Ask, AskFailure } from "../ask.js";
import {
	EMPTY_PROPOSAL,
	formatProposerInput,
	PROPOSAL_JSON_SCHEMA,
	type Propose,
	type SyntacticProposal,
} from "../proposer.js";
import { PROPOSER_SYSTEM_PROMPT } from "../proposer-prompt.js";
import type { Segment } from "../segmented-sentence.js";
import type { Degraded } from "../stage-graph.js";
import { assembleAndRoute } from "./assemble.js";
import { buildStep2bPlan } from "./audit-plan.js";
import { runHardRulePrePass } from "./prepass.js";
import type { LanguageSegmentationProfile } from "./profile.js";
import type { EngineUnitsResult } from "./types.js";

const PROPOSER_MAX_OUTPUT_TOKENS = 4096;

/**
 * Segments one Sentence's Stage-0 segments into its biggest units and routes
 * using the generic engine parameterized by `profile`.
 */
export const segmentUnitsWithEngine = Effect.fnUntraced(function* <
	L extends Dumling.Language,
	PlanState = undefined,
>(
	profile: LanguageSegmentationProfile<L, PlanState>,
	segmentation: { readonly segments: readonly Segment[] },
	ask: Ask,
	propose?: Propose,
): Effect.fn.Return<EngineUnitsResult<L>, AskFailure> {
	const sentence = profile.buildSentence(segmentation.segments);
	if (sentence.pieces.length === 0) {
		return { units: [], degraded: [] };
	}

	const degraded: Degraded[] = [];
	let proposal: SyntacticProposal = EMPTY_PROPOSAL;
	let proposerSucceeded = false;

	if (sentence.pieces.length === 1) {
		// A 1-piece sentence can never form a multi-piece unit (length >= 2),
		// so skip the Step 1 LLM proposer call and proceed directly to routing.
		proposal = {
			clauses: [{ start: 1, end: 1 }],
			proposals: [],
			borderline: [],
		};
		proposerSucceeded = propose !== undefined;
	} else if (propose !== undefined) {
		const proposed = yield* Effect.result(
			propose({
				stage: "propose",
				systemPrompt: PROPOSER_SYSTEM_PROMPT,
				input: formatProposerInput(
					profile.language,
					sentence.text,
					sentence.pieces,
				),
				outputSchema: PROPOSAL_JSON_SCHEMA,
				strict: true,
				cachePrompt: true,
				maxOutputTokens: PROPOSER_MAX_OUTPUT_TOKENS,
			}),
		);
		if (Result.isSuccess(proposed)) {
			proposal = proposed.success;
			proposerSucceeded = true;
		} else {
			degraded.push({ stage: "propose", failure: proposed.failure });
		}
	}

	const prePass = runHardRulePrePass(profile, sentence, proposal);
	const plan = buildStep2bPlan(profile, sentence, prePass, {
		skipGovPrepRescue:
			proposerSucceeded && (propose?.reasoningEnabled ?? false),
	});

	const answers: Answers =
		Object.keys(plan.questions).length === 0
			? {}
			: yield* ask({
					stage: "audit-rescue-route",
					state: plan.state,
					questions: plan.questions,
				});

	return yield* assembleAndRoute({
		profile,
		sentence,
		prePass,
		plan,
		answers,
		ask,
		degraded,
	});
});
