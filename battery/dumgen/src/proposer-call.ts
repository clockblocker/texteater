/**
 * How `segment.inUnits` reaches its syntactic proposer (Dumgen ADR 0010):
 * the `SegmentProposer` service, built from the host's `LunaTransport`, the
 * shared `RequestBudget`, and `SegmentProposerConfiguration` (kept apart from
 * resolution's `LunaConfiguration`, which runs reasoning off).
 *
 * Lives outside `src/segment/` so `src/segment/` never imports `luna.ts` or
 * any transport. Each request runs once with explicit prompt caching and strict
 * structured output, checks its model prefix and JSON shape, and logs its call
 * under `CallLog`.
 */
import { isRecord } from "common-utils";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { type CallLog, callContext, callModel, RequestBudget } from "./call.js";
import { InvalidModelOutput, type ProviderFailure } from "./errors.js";
import { type LunaConfiguration, lunaRequestOf } from "./luna.js";
import { LunaTransport, lunaTokens } from "./luna-call.js";
import {
	type Propose,
	type ProposeRequest,
	parseSyntacticProposal,
	type SyntacticProposal,
} from "./segment/proposer.js";

/**
 * Default syntactic proposer configuration for `segment.inUnits`: pinned
 * `gpt-6-luna` with reasoning turned off (`effort: "none"`) and standard tier
 * (Dumgen ADR 0010). Kept separate from resolution's `LunaConfiguration` so
 * segmentation can adopt its own model/effort independently.
 */
export const defaultSegmentProposerConfiguration: LunaConfiguration = {
	model: "gpt-6-luna",
	settings: {
		reasoning: { effort: "none" },
		service_tier: "default",
	},
};

/** The model and settings `SegmentProposer` sends unless the host overrides them. */
export const SegmentProposerConfiguration =
	Context.Reference<LunaConfiguration>(
		"dumgen/SegmentProposerConfiguration",
		{
			defaultValue: () => defaultSegmentProposerConfiguration,
		},
	);

function modelMismatchProblem(
	requestedModel: string,
	metadata: unknown,
): string | undefined {
	if (!isRecord(metadata) || typeof metadata.model !== "string") {
		return undefined;
	}
	const actual = metadata.model;
	if (actual === requestedModel || actual.startsWith(`${requestedModel}-`)) {
		return undefined;
	}
	return `SegmentProposer asked ${requestedModel} but ${actual} answered`;
}

/**
 * The syntactic proposer service `segment.inUnits` reads. `propose` is absent
 * when disabled (e.g., pure-jev fallback or tests without an OpenAI key).
 */
export class SegmentProposer extends Context.Service<
	SegmentProposer,
	{
		readonly reasoningEnabled?: boolean;
		readonly propose?: (
			request: ProposeRequest,
		) => Effect.Effect<
			SyntacticProposal,
			ProviderFailure | InvalidModelOutput,
			CallLog
		>;
	}
>()("dumgen/SegmentProposer") {
	static readonly disabled = Layer.succeed(SegmentProposer, {});

	static readonly layer = Layer.effect(
		SegmentProposer,
		Effect.gen(function* () {
			const transport = yield* LunaTransport;
			const budget = yield* RequestBudget;
			const configuration = yield* SegmentProposerConfiguration;
			const reasoning = configuration.settings?.reasoning;
			const effort =
				isRecord(reasoning) && typeof reasoning.effort === "string"
					? reasoning.effort
					: undefined;
			const reasoningEnabled = effort !== undefined && effort !== "none";
			return SegmentProposer.of({
				reasoningEnabled,
				propose: (proposeRequest) => {
					const { request, maxOutputTokens } = lunaRequestOf(
						{
							systemPrompt: proposeRequest.systemPrompt,
							input: proposeRequest.input,
							outputSchema: proposeRequest.outputSchema,
							strict: proposeRequest.strict,
							cachePrompt: proposeRequest.cachePrompt,
							maxOutputTokens: proposeRequest.maxOutputTokens,
						},
						configuration,
					);
					return callModel(budget, {
						stage: proposeRequest.stage,
						executor: "luna",
						request,
						send: (signal) =>
							transport.ask(request, {
								stage: proposeRequest.stage,
								signal,
								...(maxOutputTokens === undefined
									? {}
									: { maxOutputTokens }),
							}),
						tokens: (response) => lunaTokens(response.metadata),
						check: (response) => {
							const mismatch = modelMismatchProblem(
								configuration.model,
								response.metadata,
							);
							if (mismatch !== undefined) {
								return new InvalidModelOutput({
									stage: proposeRequest.stage,
									message: mismatch,
								});
							}
							const problem = isRecord(response.metadata)
								? response.metadata.problem
								: undefined;
							if (
								response.output === undefined &&
								typeof problem === "string"
							) {
								return new InvalidModelOutput({
									stage: proposeRequest.stage,
									message: problem,
								});
							}
							const parsed = parseSyntacticProposal(
								response.output,
							);
							if (parsed === undefined) {
								return new InvalidModelOutput({
									stage: proposeRequest.stage,
									message:
										"Syntactic proposer output did not match SyntacticProposal",
								});
							}
							return parsed;
						},
					});
				},
			});
		}),
	);
}

/**
 * The running operation's `Propose` bound to its `CallLog` and
 * `CurrentSentence`, or `undefined` when the proposer is disabled.
 */
export const stagePropose: Effect.Effect<
	Propose | undefined,
	never,
	SegmentProposer | CallLog
> = Effect.gen(function* () {
	const service = yield* SegmentProposer;
	const propose = service.propose;
	if (propose === undefined) return undefined;
	const context = yield* callContext;
	const bound: Propose = Object.assign(
		(request: ProposeRequest) =>
			propose(request).pipe(Effect.provideContext(context)),
		{ reasoningEnabled: service.reasoningEnabled ?? false },
	);
	return bound;
});
