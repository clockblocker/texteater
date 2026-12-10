import { afterEach, expect, test } from "bun:test";
import {
	defaultSegmentProposerConfiguration,
	JevTransport,
	type LunaAsk,
	type LunaRequest,
	LunaTransport,
	operations,
	SegmentProposer,
} from "dumgen";
import * as Effect from "effect/Effect";
import { internal } from "../convex/_generated/api";
import {
	clickDumgen,
	definitionSegmentProposerConfiguration,
	deploymentDumgen,
	intakeDumgen,
	replaceModelTransports,
	segmentProposerConfiguration,
} from "../convex/model/deploymentDumgen";
import { createTestConvex, submitText } from "./support/convex";

const ENV_KEYS = [
	"TF_SEGMENT_PROPOSER_MODEL",
	"TF_SEGMENT_PROPOSER_EFFORT",
	"TF_LUNA_AHEAD",
] as const;

const savedEnv = new Map<string, string | undefined>();
for (const key of ENV_KEYS) {
	savedEnv.set(key, process.env[key]);
}

afterEach(() => {
	for (const key of ENV_KEYS) {
		const prev = savedEnv.get(key);
		if (prev === undefined) delete process.env[key];
		else process.env[key] = prev;
	}
});

test("segmentProposerConfiguration returns undefined when unset and merges overrides onto default", () => {
	expect(segmentProposerConfiguration(undefined, undefined)).toBeUndefined();
	expect(segmentProposerConfiguration("  ", "")).toBeUndefined();

	expect(segmentProposerConfiguration("gpt-6-sol", "low")).toEqual({
		model: "gpt-6-sol",
		settings: {
			...defaultSegmentProposerConfiguration.settings,
			reasoning: { effort: "low" },
		},
	});

	expect(segmentProposerConfiguration("gpt-6-sol", undefined)).toEqual({
		model: "gpt-6-sol",
		settings: defaultSegmentProposerConfiguration.settings,
	});

	expect(() => segmentProposerConfiguration("gpt-6-sol", "ultra")).toThrow(
		/TF_SEGMENT_PROPOSER_EFFORT/u,
	);
});

test("deploymentDumgen passes TF_SEGMENT_PROPOSER_MODEL and TF_SEGMENT_PROPOSER_EFFORT to SegmentProposer with reasoningEnabled", async () => {
	process.env.TF_SEGMENT_PROPOSER_MODEL = "gpt-6-sol";
	process.env.TF_SEGMENT_PROPOSER_EFFORT = "low";

	const seenRequests: LunaRequest[] = [];
	const fakeLuna: LunaAsk = async (request) => {
		seenRequests.push(request);
		return {
			output: { clauses: [], proposals: [], borderline: [] },
			metadata: {
				model: "gpt-6-sol-2026-01-01",
				usage: { input_tokens: 10, output_tokens: 5 },
			},
		};
	};
	const restore = replaceModelTransports({
		jev: () =>
			JevTransport.fromAsk(async (request) => ({
				model: request.model,
				answers: Object.fromEntries(
					Object.entries(request.questions).map(([id, q]) => {
						if (q.type === "noul") {
							return [
								id,
								{
									type: "noul" as const,
									probability: 0.1,
									confidence: 0.9,
								},
							];
						}
						const firstChoice =
							"criteria" in q
								? (Object.keys(q.criteria)[0] ?? "")
								: "";
						return [
							id,
							{
								type: "choice" as const,
								choice: firstChoice,
								confidence: 1,
								probabilities: { [firstChoice]: 1 },
							},
						];
					}),
				),
				usage: { input_tokens: 10, output_tokens: 1 },
			})),
		luna: () => LunaTransport.fromAsk(fakeLuna),
	});

	try {
		const { reasoningEnabled } = await Effect.runPromise(
			Effect.gen(function* () {
				const proposer = yield* SegmentProposer;
				yield* operations.segment.inUnits({
					language: "nl",
					paragraphs: [{ sentences: ["De kat slaapt."] }],
				});
				return { reasoningEnabled: proposer.reasoningEnabled };
			}).pipe(Effect.provide(deploymentDumgen())),
		);

		expect(reasoningEnabled).toBe(true);
		expect(seenRequests.length).toBeGreaterThan(0);
		expect(seenRequests[0]?.configuration).toEqual({
			model: "gpt-6-sol",
			settings: {
				reasoning: { effort: "low" },
				service_tier: "default",
			},
		});
	} finally {
		restore();
	}
});

test("intakeDumgen defaults to gpt-6.1-terra/none while clickDumgen stays on gpt-6-luna/none, and env overrides still win", async () => {
	delete process.env.TF_SEGMENT_PROPOSER_MODEL;
	delete process.env.TF_SEGMENT_PROPOSER_EFFORT;

	const seenRequests: LunaRequest[] = [];
	const fakeLuna: LunaAsk = async (request) => {
		seenRequests.push(request);
		return {
			output: { clauses: [], proposals: [], borderline: [] },
			metadata: {
				model: request.configuration.model,
				usage: { input_tokens: 10, output_tokens: 5 },
			},
		};
	};
	const restore = replaceModelTransports({
		jev: () =>
			JevTransport.fromAsk(async (request) => ({
				model: request.model,
				answers: Object.fromEntries(
					Object.entries(request.questions).map(([id, q]) => {
						if (q.type === "noul") {
							return [
								id,
								{
									type: "noul" as const,
									probability: 0.1,
									confidence: 0.9,
								},
							];
						}
						const firstChoice =
							"criteria" in q
								? (Object.keys(q.criteria)[0] ?? "")
								: "";
						return [
							id,
							{
								type: "choice" as const,
								choice: firstChoice,
								confidence: 1,
								probabilities: { [firstChoice]: 1 },
							},
						];
					}),
				),
				usage: { input_tokens: 10, output_tokens: 1 },
			})),
		luna: () => LunaTransport.fromAsk(fakeLuna),
	});

	try {
		const runWith = (
			layer: typeof intakeDumgen,
		): Promise<{ readonly reasoningEnabled: boolean | undefined }> =>
			Effect.runPromise(
				Effect.gen(function* () {
					const proposer = yield* SegmentProposer;
					yield* operations.segment.inUnits({
						language: "nl",
						paragraphs: [{ sentences: ["De kat slaapt."] }],
					});
					return { reasoningEnabled: proposer.reasoningEnabled };
				}).pipe(Effect.provide(layer)),
			);

		// 1. Folio / Scroll intake defaults to gpt-6.1-terra / effort=none
		const intakeResult = await runWith(intakeDumgen);
		expect(intakeResult.reasoningEnabled).toBe(false);
		expect(seenRequests.at(-1)?.configuration).toEqual({
			model: "gpt-6.1-terra",
			settings: {
				reasoning: { effort: "none" },
				service_tier: "default",
			},
		});

		// 2. Click-side dumgen stays on gpt-6-luna / effort=none
		const clickResult = await runWith(clickDumgen());
		expect(clickResult.reasoningEnabled).toBe(false);
		expect(seenRequests.at(-1)?.configuration).toEqual(
			defaultSegmentProposerConfiguration,
		);

		// 3. Env override wins on intakeDumgen, while clickDumgen remains pinned to gpt-6-luna / none
		process.env.TF_SEGMENT_PROPOSER_MODEL = "gpt-6.1-sol";
		process.env.TF_SEGMENT_PROPOSER_EFFORT = "low";
		const overridden = await runWith(intakeDumgen);
		expect(overridden.reasoningEnabled).toBe(true);
		expect(seenRequests.at(-1)?.configuration).toEqual({
			model: "gpt-6.1-sol",
			settings: {
				reasoning: { effort: "low" },
				service_tier: "default",
			},
		});

		const clickUnderSolEnv = await runWith(clickDumgen());
		expect(clickUnderSolEnv.reasoningEnabled).toBe(false);
		expect(seenRequests.at(-1)?.configuration).toEqual(
			defaultSegmentProposerConfiguration,
		);

		// 4. Definition Text proposer stays pinned to gpt-6-luna / effort=none / fast tier
		const defTextUnderSolEnv = await runWith(
			deploymentDumgen({
				fixedSegmentProposer: definitionSegmentProposerConfiguration,
			}),
		);
		expect(defTextUnderSolEnv.reasoningEnabled).toBe(false);
		expect(seenRequests.at(-1)?.configuration).toEqual({
			model: "gpt-6-luna",
			settings: {
				reasoning: { effort: "none" },
				service_tier: "fast",
			},
		});
	} finally {
		restore();
	}
});

test("TF_LUNA_AHEAD=0 skips lunaAheadBatchActions.submit without calling Luna", async () => {
	process.env.TF_LUNA_AHEAD = "0";
	const t = createTestConvex();
	const { scrollId } = await submitText(t, [
		[{ kind: "ResolvableText", text: "kroeg" }],
	]);
	let called = false;
	const restore = replaceModelTransports({
		lunaBody: () => async () => {
			called = true;
			return "{}";
		},
		lunaBatch: () => ({
			submit: async () => {
				called = true;
				return {
					id: "batch-should-not-run",
					inputFileId: "file-should-not-run",
				};
			},
			check: async () => {
				throw new Error("unexpected check");
			},
			settle: async () => {
				throw new Error("unexpected settle");
			},
			lines: async () => [],
		}),
	});
	try {
		await t.action(internal.lunaAheadBatchActions.submit, { scrollId });
		expect(called).toBe(false);
		const rows = await t.run((ctx) =>
			ctx.db.query("lunaAheadBatches").collect(),
		);
		expect(rows).toEqual([]);
	} finally {
		restore();
	}
});
