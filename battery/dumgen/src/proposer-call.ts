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
import * as Clock from "effect/Clock";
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
 * How long concurrent cold-cache proposer calls wait behind the first primer
 * request so OpenAI's prefill populates the explicit prompt cache once instead
 * of stampeding N parallel cold writes. OpenAI's explicit cache writes during
 * prefill (~250–300 ms in production traces) and lives 30 minutes (`ttl_30m`).
 */
const PROPOSER_CACHE_WARMUP_MS = 350;
const PROPOSER_CACHE_WARM_TTL_MS = 20 * 60_000;

/** Process-wide warm-cache expiry timestamps keyed by `${model}:${promptLen}`. */
const warmProposerCacheUntil = new Map<string, number>();

type WarmingEntry = {
	readonly startedAt: number;
	done: boolean;
	readonly waiters: Set<() => void>;
};

function awaitWarmingEntry(entry: WarmingEntry): Effect.Effect<void> {
	return Effect.callback<void>((resume) => {
		if (entry.done) {
			resume(Effect.void);
			return;
		}
		const notify = () => resume(Effect.void);
		entry.waiters.add(notify);
		return Effect.sync(() => {
			entry.waiters.delete(notify);
		});
	});
}

function releaseWarmingEntry(entry: WarmingEntry): void {
	if (entry.done) return;
	entry.done = true;
	for (const notify of entry.waiters) notify();
	entry.waiters.clear();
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
			const warmingByKey = new Map<string, WarmingEntry>();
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
					const cacheKey = `${configuration.model}:${proposeRequest.systemPrompt.length}`;
					let sawCacheActivity = false;
					const runCall = () =>
						callModel(budget, {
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
							tokens: (response) => {
								const tok = lunaTokens(response.metadata);
								if (
									proposeRequest.cachePrompt &&
									(tok.cachedInputTokens > 0 ||
										tok.cacheWriteTokens > 0)
								) {
									sawCacheActivity = true;
								}
								return tok;
							},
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

					if (!proposeRequest.cachePrompt) return runCall();
					return Effect.gen(function* () {
						const now = yield* Clock.currentTimeMillis;
						const warmUntil =
							warmProposerCacheUntil.get(cacheKey) ?? 0;
						const runAndRecordWarm = () =>
							runCall().pipe(
								Effect.tap(() =>
									sawCacheActivity
										? Effect.map(
												Clock.currentTimeMillis,
												(finishedAt) => {
													warmProposerCacheUntil.set(
														cacheKey,
														finishedAt +
															PROPOSER_CACHE_WARM_TTL_MS,
													);
												},
											)
										: Effect.void,
								),
							);
						if (warmUntil > now) return yield* runAndRecordWarm();
						const existing = warmingByKey.get(cacheKey);
						if (existing !== undefined) {
							const remaining =
								PROPOSER_CACHE_WARMUP_MS -
								(now - existing.startedAt);
							if (remaining > 0) {
								yield* awaitWarmingEntry(existing).pipe(
									Effect.timeoutOrElse({
										duration: remaining,
										orElse: () => Effect.void,
									}),
								);
							}
							return yield* runAndRecordWarm();
						}
						const entry: WarmingEntry = {
							startedAt: now,
							done: false,
							waiters: new Set(),
						};
						warmingByKey.set(cacheKey, entry);
						return yield* runAndRecordWarm().pipe(
							Effect.ensuring(
								Effect.sync(() => {
									if (warmingByKey.get(cacheKey) === entry) {
										warmingByKey.delete(cacheKey);
									}
									releaseWarmingEntry(entry);
								}),
							),
						);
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
