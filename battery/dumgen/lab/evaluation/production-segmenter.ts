/**
 * `segment.inUnits` as the evaluations run it: `operations.segment.inUnits`
 * under `DumgenCore`, the Layer `DumgenLive` builds Dumgen with, so an
 * evaluation sends the requests production sends, chunked, checked and
 * budgeted as production does. The evaluation supplies only the transport,
 * the lab's cached, retrying jev (`lab/segmentation/harness/jev-cache.ts`),
 * through `JevTransport.fromAsk`, as a host supplies `JevTransport.typeSafe`,
 * and the budget, its run's (`lab-runtime.ts`).
 *
 * - `segmentSentence`, raw mode: one Sentence as written goes into
 *   `segment.inUnits`. A Sentence production marks failed fails with its
 *   failure, so the run records its case as failed.
 * - `groupSegments`, gold mode: gold Segments skip the Segment stage and go
 *   into production's unit stage under the same operation, `Jev` and
 *   setting. `operations` offers no entry that takes Segments, since no
 *   host has them before intake.
 *
 * Either mode fails a case whose Sentence production degraded for a failed
 * request (`DegradedStages`), so a run scores no degraded output.
 */
import { isRecord } from "common-utils";
import * as Effect from "effect/Effect";
import { type RequestBudget, runOperation } from "../../src/call.js";
import { DumgenCore } from "../../src/dumgen-live.js";
import type { InvalidModelOutput, ProviderFailure } from "../../src/errors.js";
import { JevTransport, stageAsk } from "../../src/jev-call.js";
import {
	languageModuleOf,
	unsupportedLanguageMessage,
} from "../../src/language-module.js";
import { Languages } from "../../src/languages.js";
import type { LunaAsk, LunaConfiguration } from "../../src/luna.js";
import { LunaTransport } from "../../src/luna-call.js";
import type { OperationTrace } from "../../src/operation-trace.js";
import { operations } from "../../src/operations.js";
import { stagePropose } from "../../src/proposer-call.js";
import type { JevAsk } from "../../src/segment/jev.js";
import type {
	Segment,
	SegmentLanguage,
	Unit,
} from "../../src/segment/segmented-sentence.js";

/** Fallback Luna transport when no proposer is supplied. */
const noLuna: LunaAsk = () =>
	Promise.reject(Error("segment.inUnits has no proposer transport"));

export type ProductionJev = {
	readonly ask: JevAsk;
	/** The pinned jev version; `pinnedJevModel` by default. */
	readonly model?: string;
	/** Optional Step 1 syntactic proposer transport & model override. */
	readonly proposer?: {
		readonly ask: LunaAsk;
		readonly configuration?: LunaConfiguration;
	};
};

/** One Sentence as `segment.inUnits` segmented it, with what its trace adds. */
export type SegmentedRaw = {
	readonly segments: readonly Segment[];
	readonly units: readonly Unit[];
	/** Indices of the Segments the Segment stage kept unresolved. */
	readonly unresolved: readonly number[];
};

/**
 * The first stage a `DegradedStages` event names, as an error: the lab
 * scores a case whose request failed as failed, as it did before a late
 * failure degraded its Sentence instead (#1324).
 */
const degradedOf = (traces: readonly OperationTrace[]) => {
	const [event] = traces
		.flatMap((trace) => trace.events ?? [])
		.filter((event) => event.name === "DegradedStages");
	if (!event) return undefined;
	const stages = isRecord(event.data) ? event.data.stages : undefined;
	const [first] = Array.isArray(stages) ? stages : [];
	const failure = isRecord(first) ? first.failure : undefined;
	return Error(
		isRecord(failure)
			? `${String(failure.tag)} (${String(first?.stage)} degraded): ${String(failure.message)}`
			: "segment.inUnits degraded a stage of the Sentence",
	);
};

const unresolvedOf = (traces: readonly OperationTrace[]) =>
	traces
		.flatMap((trace) => trace.events ?? [])
		.filter((event) => event.name === "UnresolvedSegments")
		.flatMap(({ data }) => {
			const segments = isRecord(data) ? data.segments : undefined;
			if (
				!Array.isArray(segments) ||
				!segments.every((index) => typeof index === "number")
			)
				throw Error(
					"An UnresolvedSegments event names its Segments by index",
				);
			return segments;
		});

/** The cached jev (+ optional syntactic proposer) at one attempt, on the run's budget. */
const coreOver = (
	jev: ProductionJev,
	onOperation?: (trace: OperationTrace) => void,
) =>
	DumgenCore({
		jev: JevTransport.fromAsk(jev.ask),
		luna: LunaTransport.fromAsk(jev.proposer?.ask ?? noLuna),
		...(jev.proposer
			? jev.proposer.configuration
				? { segmentProposerConfiguration: jev.proposer.configuration }
				: {}
			: { segmentProposer: "disabled" as const }),
		...(jev.model ? { jevModel: jev.model } : {}),
		...(onOperation ? { onOperation } : {}),
	});

/** Raw mode: the Sentence as written, through `operations.segment.inUnits`. */
export const segmentSentence = (
	jev: ProductionJev,
	sentence: string,
	language: SegmentLanguage = "de",
): Effect.Effect<SegmentedRaw, Error, RequestBudget> =>
	Effect.gen(function* () {
		const traces: OperationTrace[] = [];
		const text = yield* operations.segment
			.inUnits({
				language,
				paragraphs: [{ sentences: [sentence] }],
			})
			.pipe(Effect.provide(coreOver(jev, (trace) => traces.push(trace))));
		const segmented = text.paragraphs[0]?.sentences[0];
		if (!segmented)
			return yield* Effect.fail(
				Error("segment.inUnits returned no Sentence"),
			);
		if (segmented.failed) {
			const failure = traces
				.flatMap((trace) => trace.sentences)
				.find((outcome) => outcome.outcome === "Failed");
			return yield* Effect.fail(
				Error(
					failure?.outcome === "Failed"
						? `${failure.failure.tag}: ${failure.failure.message}`
						: "segment.inUnits marked the Sentence failed",
				),
			);
		}
		const degraded = degradedOf(traces);
		if (degraded) return yield* Effect.fail(degraded);
		return {
			segments: segmented.segments,
			units: segmented.units,
			unresolved: unresolvedOf(traces),
		};
	});

/**
 * Gold mode: given Segments through production's unit stage, under the
 * `segment.inUnits` operation and the `Jev` `DumgenCore` builds, on the
 * run's budget. A failed request fails with its `ProviderFailure` or
 * `InvalidModelOutput`.
 */
export const groupSegments = (
	jev: ProductionJev,
	segments: readonly Segment[],
	language: SegmentLanguage = "de",
): Effect.Effect<Unit[], ProviderFailure | InvalidModelOutput, RequestBudget> =>
	runOperation(
		"segment.inUnits",
		Effect.gen(function* () {
			const modules = yield* Languages;
			const module = languageModuleOf(modules, language);
			if (!module)
				return yield* Effect.die(
					Error(
						unsupportedLanguageMessage(
							"segment.inUnits",
							modules,
							language,
						),
					),
				);
			const ask = yield* stageAsk;
			const propose = yield* stagePropose;
			const {
				units,
				degraded: [first],
			} = yield* module.segment.units(
				{
					text: segments.map(({ text }) => text).join(""),
					segments,
					unresolved: [],
				},
				ask,
				propose,
			);
			if (first) return yield* first.failure;
			return [...units];
		}),
	).pipe(Effect.provide(coreOver(jev)));
