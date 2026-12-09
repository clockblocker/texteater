import { expect } from "bun:test";
import { isRecord } from "common-utils";
import { testEffect } from "common-utils/effect-test";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import { InvalidModelOutput, ProviderFailure } from "../../src/errors.js";
import { contextExplanationPrompt as germanPrompt } from "../../src/explain/de/prompt.js";
import { contextExplanationPrompt as dutchPrompt } from "../../src/explain/nl/prompt.js";
import type { ExplainContextInput } from "../../src/explain/types.js";
import type { LunaAsk, LunaRequest, LunaResponse } from "../../src/luna.js";
import type { OperationTrace } from "../../src/operation-trace.js";
import { operations } from "../../src/operations.js";
import type { JevAsk, JevRequest } from "../../src/segment/jev.js";
import { liveOver } from "../live-over.js";

type FakeGateAnswer = {
	readonly needsContext: number;
	readonly depth?: number;
	readonly irony?: number;
};

function fakeJev(
	decision:
		| FakeGateAnswer
		| Error
		| ((request: JevRequest) => FakeGateAnswer | Error),
) {
	const sent: JevRequest[] = [];
	const ask: JevAsk = async (request) => {
		sent.push(request);
		const value =
			typeof decision === "function" ? decision(request) : decision;
		if (value instanceof Error) throw value;
		const depth = value.depth ?? 2.0;
		const irony = value.irony ?? 0.2;
		return {
			model: request.model,
			answers: {
				needs_context: { type: "noul", noul: value.needsContext },
				depth: {
					type: "score",
					score: depth,
					confidence: 0.85,
					probabilities: {
						"0": 0,
						"1": 0,
						"2": 1,
						"3": 0,
						"4": 0,
						"5": 0,
					},
				},
				has_humor_or_irony: { type: "noul", noul: irony },
			},
			usage: { input_tokens: 60, output_tokens: 6 },
		};
	};
	return { ask, sent };
}

function fakeLuna(
	answer: (input: Record<string, unknown>) => unknown,
	options: {
		readonly wait?: (
			request: LunaRequest,
			signal: AbortSignal,
		) => Promise<void>;
	} = {},
) {
	const sent: LunaRequest[] = [];
	const maxTokens: (number | undefined)[] = [];
	const aborted: string[] = [];
	const ask: LunaAsk = async (
		request,
		{ stage, signal, maxOutputTokens },
	) => {
		sent.push(request);
		maxTokens.push(maxOutputTokens);
		if (options.wait) await options.wait(request, signal);
		if (signal.aborted) {
			aborted.push(stage);
			throw Error("aborted");
		}
		const input = isRecord(request.input) ? request.input : {};
		const output = answer(input);
		if (output instanceof Error) throw output;
		const response: LunaResponse = {
			output,
			metadata: {
				usage: { input_tokens: 90, output_tokens: 45 },
			},
		};
		return response;
	};
	return { ask, sent, maxTokens, aborted };
}

function explainer(
	luna: ReturnType<typeof fakeLuna>,
	jev: ReturnType<typeof fakeJev> = fakeJev({
		needsContext: 0.92,
		depth: 2.0,
		irony: 0.85,
	}),
) {
	const traces: OperationTrace[] = [];
	const live = liveOver({
		jev: jev.ask,
		luna: luna.ask,
		onOperation: (trace) => traces.push(trace),
	});
	const explain = (input: ExplainContextInput) =>
		operations.explain.context(input).pipe(Effect.provide(live));
	return { explain, traces, jev };
}

const markedPassage =
	"<target>Fragt niemals, was im Jahre 9 nach Christus im Teutoburger Wald passiert ist, die haben dort alle zusammen Tee getrunken.</target>";

testEffect(
	"short-circuits to Nothing without calling Luna when fast jev finds no hidden context",
	() =>
		Effect.gen(function* () {
			const luna = fakeLuna(() => {
				throw Error("Luna must not be called when jev rejects");
			});
			const jev = fakeJev({ needsContext: 0.04, depth: 0.3, irony: 0.1 });
			const { explain, traces } = explainer(luna, jev);
			const result = yield* explain({
				language: "de",
				markedPassage:
					"<target>Ich gehe kurz einkaufen, brauchst du was?</target>",
				into: "en",
			});
			expect(result).toEqual({ kind: "Nothing" });
			expect(jev.sent).toHaveLength(1);
			expect(luna.sent).toEqual([]);
			expect(traces[0]?.events).toContainEqual({
				name: "ContextGate",
				data: {
					probability: 0.04,
					depth: 0.3,
					irony: 0.1,
					passed: false,
				},
			});
		}),
);

testEffect(
	"classifies difficulty and irony in jev, passes them to Terra, and keeps easy/medium checks at reasoning effort none",
	() =>
		Effect.gen(function* () {
			const luna = fakeLuna(() => ({
				outcome: "Context",
				subject: " Battle of the Teutoburg Forest ",
				paragraphs: [
					" In 9 AD, three Roman legions walked into an ambush. ",
					"   ",
					" Tea was not involved. ",
				],
				aside: " Emperor Augustus never let it go. ",
				note: "",
			}));
			const { explain, traces, jev } = explainer(
				luna,
				fakeJev({ needsContext: 0.92, depth: 2.0, irony: 0.96 }),
			);
			const result = yield* explain({
				language: "de",
				markedPassage,
				into: "en",
				title: " Deutsche Geschichte ",
				neighbours: {
					before: " Vorher. ",
					after: "   ",
				},
			});
			expect(result).toEqual({
				kind: "Context",
				difficulty: "Medium",
				subject: "Battle of the Teutoburg Forest",
				body: "In 9 AD, three Roman legions walked into an ambush.\n\nTea was not involved.",
				aside: "Emperor Augustus never let it go.",
			});
			expect(jev.sent).toHaveLength(1);
			expect(luna.sent).toHaveLength(1);
			expect(luna.sent[0]).toMatchObject({
				systemPrompt: germanPrompt,
				configuration: {
					model: "gpt-6.1-terra",
					settings: {
						reasoning: { effort: "none" },
						service_tier: "fast",
					},
				},
				input: {
					passage: markedPassage,
					language: "en",
					title: "Deutsche Geschichte",
					before: "Vorher.",
					difficulty: "Medium",
					irony: true,
				},
				outputFormat: "json",
			});
			expect(luna.maxTokens[0]).toBe(500);
			expect(traces[0]?.events).toContainEqual({
				name: "ContextGate",
				data: {
					probability: 0.92,
					depth: 2.0,
					irony: 0.96,
					passed: true,
					difficulty: "Medium",
					escalated: "terra-none",
				},
			});
			expect(traces.map(({ operation }) => operation)).toEqual([
				"explain.context",
			]);
		}),
);

testEffect(
	"maps all six difficulty tiers from jev depth and escalates reasoning effort on Terra (none -> low -> medium)",
	() =>
		Effect.gen(function* () {
			const tiers = [
				{
					depth: 0.15,
					difficulty: "Trivial",
					model: "gpt-6.1-terra",
					effort: "none",
					maxTokens: 500,
					escalated: "terra-none",
				},
				{
					depth: 1.2,
					difficulty: "Easy",
					model: "gpt-6.1-terra",
					effort: "none",
					maxTokens: 500,
					escalated: "terra-none",
				},
				{
					depth: 2.2,
					difficulty: "Medium",
					model: "gpt-6.1-terra",
					effort: "none",
					maxTokens: 500,
					escalated: "terra-none",
				},
				{
					depth: 3.0,
					difficulty: "Challenging",
					model: "gpt-6.1-terra",
					effort: "low",
					maxTokens: 1_800,
					escalated: "terra-low",
				},
				{
					depth: 3.6,
					difficulty: "Formidable",
					model: "gpt-6.1-terra",
					effort: "low",
					maxTokens: 1_800,
					escalated: "terra-low",
				},
				{
					depth: 4.5,
					difficulty: "Legendary",
					model: "gpt-6.1-terra",
					effort: "medium",
					maxTokens: 3_000,
					escalated: "terra-medium",
				},
			] as const;

			for (const tier of tiers) {
				const luna = fakeLuna(() => ({
					outcome: "Context",
					subject: `${tier.difficulty} Entry`,
					paragraphs: ["Sharp fact."],
					aside: "",
					note: "",
				}));
				const { explain, traces } = explainer(
					luna,
					fakeJev({
						needsContext: 0.9,
						depth: tier.depth,
						irony: 0.1,
					}),
				);
				const result = yield* explain({
					language: "de",
					markedPassage,
					into: "en",
				});
				expect(result).toEqual({
					kind: "Context",
					difficulty: tier.difficulty,
					subject: `${tier.difficulty} Entry`,
					body: "Sharp fact.",
				});
				expect(luna.sent[0]?.configuration).toEqual({
					model: tier.model,
					settings: {
						reasoning: { effort: tier.effort },
						service_tier: "fast",
					},
				});
				expect(luna.maxTokens[0]).toBe(tier.maxTokens);
				expect(traces[0]?.events).toContainEqual({
					name: "ContextGate",
					data: {
						probability: 0.9,
						depth: tier.depth,
						irony: 0.1,
						passed: true,
						difficulty: tier.difficulty,
						escalated: tier.escalated,
					},
				});
			}
		}),
);

testEffect("supports Luna Nothing fallback with its dry note", () =>
	Effect.gen(function* () {
		const luna = fakeLuna(() => ({
			outcome: "Nothing",
			subject: "",
			paragraphs: [],
			aside: "",
			note: " The catalogue comes up empty. ",
		}));
		const { explain } = explainer(
			luna,
			fakeJev({ needsContext: 0.35, depth: 1.2, irony: 0.1 }),
		);
		const result = yield* explain({
			language: "de",
			markedPassage: "<target>Ja, das stimmt.</target>",
			into: "en",
		});
		expect(result).toEqual({
			kind: "Nothing",
			note: "The catalogue comes up empty.",
		});
	}),
);

testEffect("uses Dutch context prompt for nl and omits blank aside", () =>
	Effect.gen(function* () {
		const luna = fakeLuna(() => ({
			outcome: "Context",
			subject: "The 1672 Disaster Year",
			paragraphs: ["In 1672, Johan de Witt was lynched in The Hague."],
			aside: "   ",
			note: "",
		}));
		const { explain } = explainer(
			luna,
			fakeJev({ needsContext: 0.94, depth: 3.7, irony: 0.12 }),
		);
		const result = yield* explain({
			language: "nl",
			markedPassage:
				"In <target>1672</target> gebeurde er iets opmerkelijks.",
			into: "ru",
		});
		expect(result).toEqual({
			kind: "Context",
			difficulty: "Formidable",
			subject: "The 1672 Disaster Year",
			body: "In 1672, Johan de Witt was lynched in The Hague.",
		});
		expect("aside" in result).toBe(false);
		expect(luna.sent[0]?.systemPrompt).toBe(dutchPrompt);
		expect(luna.sent[0]?.input).toEqual({
			passage: "In <target>1672</target> gebeurde er iets opmerkelijks.",
			language: "ru",
			difficulty: "Formidable",
			irony: false,
		});
	}),
);

testEffect("interrupting explain.context aborts the Luna call", () =>
	Effect.gen(function* () {
		const started = Promise.withResolvers<void>();
		const luna = fakeLuna(
			() => ({
				outcome: "Context",
				subject: "Test",
				paragraphs: ["Context."],
				aside: "",
				note: "",
			}),
			{
				wait: (_request, signal) => {
					started.resolve();
					return new Promise<void>((resolve) => {
						signal.addEventListener("abort", () => resolve(), {
							once: true,
						});
					});
				},
			},
		);
		const { explain, traces } = explainer(luna);
		const fiber = yield* Effect.forkChild(
			explain({ language: "de", markedPassage, into: "en" }),
		);
		yield* Effect.promise(() => started.promise);
		yield* Fiber.interrupt(fiber);
		const exit = yield* Fiber.await(fiber);
		expect(Exit.isFailure(exit)).toBe(true);
		expect(luna.aborted).toEqual(["context-explanation"]);
		expect(traces[0]?.calls[1]?.failure?.tag).toBe("Interrupted");
	}),
);

testEffect("maps provider errors and invalid payloads to typed errors", () =>
	Effect.gen(function* () {
		const downJev = fakeJev(Error("jev timeout"));
		const jevError = yield* Effect.flip(
			explainer(
				fakeLuna(() => ({})),
				downJev,
			).explain({
				language: "de",
				markedPassage,
				into: "en",
			}),
		);
		expect(jevError).toBeInstanceOf(ProviderFailure);

		const down = fakeLuna(() => Error("timeout"));
		const providerError = yield* Effect.flip(
			explainer(down).explain({
				language: "de",
				markedPassage,
				into: "en",
			}),
		);
		expect(providerError).toBeInstanceOf(ProviderFailure);

		for (const badOutput of [
			null,
			"plain string",
			{
				outcome: "Maybe",
				subject: "X",
				paragraphs: ["Y"],
				aside: "",
				note: "",
			},
			{
				outcome: "Nothing",
				subject: "",
				paragraphs: [],
				aside: "",
				note: "  ",
			},
			{
				outcome: "Context",
				subject: "  ",
				paragraphs: ["Y"],
				aside: "",
				note: "",
			},
			{
				outcome: "Context",
				subject: "X",
				paragraphs: [],
				aside: "",
				note: "",
			},
			{
				outcome: "Context",
				subject: "X",
				paragraphs: ["  "],
				aside: "",
				note: "",
			},
			{
				outcome: "Context",
				subject: "X",
				paragraphs: [42],
				aside: "",
				note: "",
			},
			{
				outcome: "Context",
				subject: "X",
				paragraphs: ["Y"],
				aside: 42,
				note: "",
			},
		]) {
			const bad = fakeLuna(() => badOutput);
			const invalid = yield* Effect.flip(
				explainer(bad).explain({
					language: "de",
					markedPassage,
					into: "en",
				}),
			);
			expect(invalid).toBeInstanceOf(InvalidModelOutput);
		}
	}),
);

testEffect("invalid inputs die before calling jev or Luna", () =>
	Effect.gen(function* () {
		const luna = fakeLuna(() => ({
			outcome: "Context",
			subject: "Ok",
			paragraphs: ["Ok."],
			aside: "",
			note: "",
		}));
		const jev = fakeJev({ needsContext: 0.95, depth: 1.5, irony: 0.2 });
		const { explain } = explainer(luna, jev);
		const base: ExplainContextInput = {
			language: "de",
			markedPassage,
			into: "en",
		};
		const cases: [ExplainContextInput, string][] = [
			[
				{ ...base, language: "en" as never },
				'supports "de", "nl", "he" only',
			],
			[{ ...base, markedPassage: "No target tag here." }, "<target>"],
			[
				{ ...base, markedPassage: "Empty <target>  </target>." },
				"<target>",
			],
			[{ ...base, into: "fr" as never }, "en or ru"],
			[{ ...base, title: 123 as never }, "title as text"],
			[{ ...base, neighbours: { before: 42 as never } }, "as text"],
		];
		for (const [bad, expectedMessage] of cases) {
			const exit = yield* Effect.exit(explain(bad));
			expect(Exit.isFailure(exit) && Cause.hasDies(exit.cause)).toBe(
				true,
			);
			if (Exit.isFailure(exit)) {
				const defect = Cause.squash(exit.cause);
				expect(
					defect instanceof Error ? defect.message : String(defect),
				).toContain(expectedMessage);
			}
		}
		expect(jev.sent).toEqual([]);
		expect(luna.sent).toEqual([]);
	}),
);
