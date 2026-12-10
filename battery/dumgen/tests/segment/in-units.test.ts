import { expect, test } from "bun:test";
import { testEffect } from "common-utils/effect-test";
import { splitText } from "dumtext";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import type { OperationTrace } from "../../src/operation-trace.js";
import { operations } from "../../src/operations.js";
import { defaultSegmentProposerConfiguration } from "../../src/proposer-call.js";
import {
	estimatedTokens,
	pinnedJevModel,
	tokensPerRequest,
} from "../../src/segment/jev.js";
import { parseSyntacticProposal } from "../../src/segment/proposer.js";
import type { Route } from "../../src/segment/segmented-sentence.js";
import { liveOver } from "../live-over.js";
import {
	fakeJev,
	fakeProposer,
	inUnits,
	noLuna,
	picked,
} from "./in-units-support.js";

test("inUnits runs Step 1 proposer + single-batch audit-rescue-route and routes units with ClosedClassIdentity", async () => {
	const proposer = fakeProposer({
		propose: (req) =>
			typeof req.input === "string" && req.input.includes("Er gibt auf.")
				? {
						clauses: [{ start: 1, end: 3 }],
						proposals: [
							{
								members: [2, 3],
								relation: "verbal-complex",
								head: 2,
								dependent: 3,
								verbSubkind: "separable-particle",
								subMembers: null,
							},
						],
						borderline: [],
					}
				: { clauses: [], proposals: [], borderline: [] },
	});
	const jev = fakeJev({
		answers: {
			id_1: picked("c0"),
			r_1: picked("Lexeme/PRON"),
		},
	});
	const { text, traces } = await inUnits(
		{ jev: jev.ask, luna: proposer.ask },
		{ language: "de", ...splitText("Er  gibt auf.\n\nJa!") },
	);
	expect(text.language).toBe("de");
	const [first, second] = text.paragraphs;
	const sentence = first?.sentences[0];
	expect(sentence?.text).toBe("Er gibt auf.");
	expect(sentence?.segments.map((segment) => segment.text).join("")).toBe(
		"Er gibt auf.",
	);
	expect(sentence?.units).toEqual([
		{
			segments: [0],
			route: { language: "de", family: "Lexeme", kind: "PRON" },
			identity: { kind: "PRON", canonicalForm: "er", pronType: "Prs" },
		},
		{
			segments: [2, 4],
			route: { language: "de", family: "Lexeme", kind: "VERB" },
		},
	]);
	expect(sentence).not.toHaveProperty("failed");
	expect(second?.sentences.map(({ text }) => text)).toEqual(["Ja!"]);
	// Every jev request names the pinned model; every proposer request names the pinned proposer model.
	expect(new Set(jev.sent.map(({ model }) => model))).toEqual(
		new Set([pinnedJevModel]),
	);
	expect(
		new Set(proposer.sent.map(({ configuration }) => configuration.model)),
	).toEqual(new Set([defaultSegmentProposerConfiguration.model]));
	expect(defaultSegmentProposerConfiguration).toEqual({
		model: "gpt-6-luna",
		settings: {
			reasoning: { effort: "none" },
			service_tier: "default",
		},
	});
	expect(proposer.sent.every((r) => r.stage === "propose")).toBe(true);
	// 1-piece sentence "Ja!" skips the LLM proposer; only multi-piece "Er gibt auf." calls it.
	expect(proposer.sent).toHaveLength(1);
	// The host hears of the operation once, with every call and outcome.
	expect(traces).toHaveLength(1);
	const [trace] = traces;
	expect(trace?.operation).toBe("segment.inUnits");
	expect(trace?.calls).toHaveLength(jev.sent.length + proposer.sent.length);
	expect(trace?.calls.find(({ stage }) => stage === "propose")).toMatchObject(
		{ sentence: 0, executor: "luna", outputTokens: 5 },
	);
	expect(
		trace?.calls.find(
			({ stage, sentence: idx }) =>
				stage === "audit-rescue-route" && idx === 0,
		),
	).toMatchObject({ sentence: 0, executor: "jev", outputTokens: 1 });
	expect(trace?.calls.every(({ failure }) => failure === undefined)).toBe(
		true,
	);
	expect(trace?.calls.every(({ payload }) => payload === undefined)).toBe(
		true,
	);
	expect(
		[...(trace?.sentences ?? [])].sort((a, b) => a.sentence - b.sentence),
	).toEqual([
		{ sentence: 0, outcome: "Segmented" },
		{ sentence: 1, outcome: "Segmented" },
	]);
	expect(trace?.waits).toEqual([]);
});

test("inUnits with segmentProposer disabled rescues separable particle via single-batch jev rescue", async () => {
	const jev = fakeJev({
		answers: {
			rs_part_3: picked("p2"),
			id_1: picked("c0"),
			r_1: picked("Lexeme/PRON"),
		},
	});
	const { text, traces } = await inUnits(
		{ jev: jev.ask },
		{ language: "de", ...splitText("Er gibt auf.") },
	);
	const sentence = text.paragraphs[0]?.sentences[0];
	expect(sentence?.failed).toBeUndefined();
	expect(sentence?.units).toEqual([
		{
			segments: [0],
			route: { language: "de", family: "Lexeme", kind: "PRON" },
			identity: { kind: "PRON", canonicalForm: "er", pronType: "Prs" },
		},
		{
			segments: [2, 4],
			route: { language: "de", family: "Lexeme", kind: "VERB" },
		},
	]);
	expect(traces[0]?.calls.map(({ stage }) => stage)).toEqual([
		"audit-rescue-route",
	]);
});

test("a request over its token size goes out in chunks of at most tokensPerRequest estimated tokens, in order, its answers merged, under the request budget", async () => {
	const words = Array.from({ length: 160 }, (_, index) => `wort${index}`);
	const jev = fakeJev();
	const { text, traces } = await inUnits(
		{ jev: jev.ask, requestBudget: 2 },
		{
			language: "de",
			paragraphs: [{ sentences: [`${words.join(" ")}.`] }],
		},
	);
	const [sentence] = text.paragraphs[0]?.sentences ?? [];
	expect(sentence?.failed).toBeUndefined();
	expect(sentence?.units).toHaveLength(160);
	const batch = jev.sent.filter(
		({ stage }) => stage === "audit-rescue-route",
	);
	expect(batch.length).toBeGreaterThan(1);
	const ids = batch.flatMap(({ questions }) => Object.keys(questions));
	expect(new Set(ids).size).toBe(ids.length);
	expect(ids.slice(0, 2)).toEqual(["ta_1", "r_1"]);
	expect(ids.at(-1)).toBe("r_160");
	for (const { state, questions } of jev.sent)
		expect(
			estimatedTokens(state) +
				Object.entries(questions).reduce(
					(sum, entry) => sum + estimatedTokens(entry),
					0,
				),
		).toBeLessThanOrEqual(tokensPerRequest);
	expect(jev.mostInFlight()).toBeLessThanOrEqual(2);
	expect(
		traces[0]?.calls
			.filter(({ stage }) => stage === "audit-rescue-route")
			.map(({ inputTokens }) => inputTokens),
	).toEqual(batch.map(({ questions }) => 10 * Object.keys(questions).length));
});

test("a Sentence the Text holds twice is asked about once, and each occurrence gets its units, outcome and events", async () => {
	const jev = fakeJev({
		answers: {
			id_1: picked("c0"),
			r_1: picked("Lexeme/PRON"),
			r_2: picked("Lexeme/VERB"),
		},
	});
	const { text, traces } = await inUnits(
		{ jev: jev.ask },
		{
			language: "de",
			paragraphs: [
				{ sentences: ["Er kam.", "Sie ging."] },
				{ sentences: ["Er kam."] },
			],
		},
	);
	const [first, other] = text.paragraphs[0]?.sentences ?? [];
	const [again] = text.paragraphs[1]?.sentences ?? [];
	expect(again).toEqual(first);
	expect(other?.text).toBe("Sie ging.");
	expect(first?.units.map(({ route }) => route)).toEqual([
		{ language: "de", family: "Lexeme", kind: "PRON" },
		{ language: "de", family: "Lexeme", kind: "VERB" },
	]);
	const [trace] = traces;
	const kam = jev.sent.filter(({ state }) =>
		JSON.stringify(state).includes("Er kam"),
	);
	expect(new Set(trace?.calls.map(({ sentence }) => sentence))).toEqual(
		new Set([0, 1]),
	);
	expect(
		[...(trace?.sentences ?? [])].sort((a, b) => a.sentence - b.sentence),
	).toEqual([
		{ sentence: 0, outcome: "Segmented" },
		{ sentence: 1, outcome: "Segmented" },
		{ sentence: 2, outcome: "Segmented" },
	]);
	const once = fakeJev();
	await inUnits(
		{ jev: once.ask },
		{ language: "de", paragraphs: [{ sentences: ["Er kam."] }] },
	);
	expect(kam.length).toBe(once.sent.length);
});

test("one request budget bounds every Sentence's calls together, and each wait is recorded", async () => {
	const jev = fakeJev();
	const { traces } = await inUnits(
		{ jev: jev.ask, requestBudget: 1 },
		{
			language: "de",
			paragraphs: [
				{ sentences: ["Der Hund bellt.", "Die Katze schläft."] },
				{ sentences: ["Er kam."] },
			],
		},
	);
	expect(jev.mostInFlight()).toBe(1);
	const [trace] = traces;
	if (!trace) throw Error("A trace expected");
	expect(trace.waits.length).toBeGreaterThan(0);
	for (const wait of trace.waits) {
		expect(trace.calls[wait.call]).toBeDefined();
		expect(wait.waitMs).toBeGreaterThanOrEqual(0);
	}
	expect(new Set(trace.calls.map(({ sentence }) => sentence))).toEqual(
		new Set([0, 1, 2]),
	);
});

test("with payloads asked for, each call's trace keeps its request and answer", async () => {
	const { traces } = await inUnits(
		{ jev: fakeJev().ask, tracePayloads: true },
		{ language: "de", paragraphs: [{ sentences: ["Er kam."] }] },
	);
	const [call] = traces[0]?.calls ?? [];
	expect(call?.payload?.request).toMatchObject({
		model: pinnedJevModel,
		state: expect.any(Object),
		questions: expect.any(Object),
	});
	expect(call?.payload?.response).toMatchObject({ model: pinnedJevModel });
});

testEffect(
	"another language or a blank Sentence is a Defect before anything is asked, and a floating model is refused",
	() =>
		Effect.gen(function* () {
			const jev = fakeJev();
			const traces: OperationTrace[] = [];
			const live = liveOver({
				jev: jev.ask,
				luna: noLuna,
				segmentProposer: "disabled",
				onOperation: (trace) => traces.push(trace),
			});
			const expectDefect = <A, E>(
				effect: Effect.Effect<A, E>,
				expectedMessage: string,
			) =>
				Effect.gen(function* () {
					const exit = yield* Effect.exit(effect);
					expect(Exit.isFailure(exit)).toBe(true);
					if (Exit.isFailure(exit)) {
						const err = Cause.squash(exit.cause);
						expect(
							err instanceof Error ? err.message : String(err),
						).toContain(expectedMessage);
					}
				});

			yield* expectDefect(
				operations.segment
					.inUnits({
						language: "en" as "de",
						paragraphs: [{ sentences: ["Hello."] }],
					})
					.pipe(Effect.provide(live)),
				'supports "de", "nl" only, not "en"',
			);
			yield* expectDefect(
				operations.segment
					.inUnits({
						language: "de",
						paragraphs: [{ sentences: ["Gut.", " \t "] }],
					})
					.pipe(Effect.provide(live)),
				"Sentence 1 of paragraph 0 is blank",
			);
			expect(jev.sent).toEqual([]);
			expect(traces.map(({ calls }) => calls.length)).toEqual([0, 0]);
			const once = operations.segment.inUnits({
				language: "de",
				paragraphs: [{ sentences: ["Er kam."] }],
			});
			yield* expectDefect(
				once.pipe(
					Effect.provide(
						liveOver({
							jev: jev.ask,
							luna: noLuna,
							segmentProposer: "disabled",
							jevModel: "jev-latest",
						}),
					),
				),
				"floats between jev versions",
			);
			yield* expectDefect(
				once.pipe(
					Effect.provide(
						liveOver({
							jev: jev.ask,
							luna: noLuna,
							segmentProposer: "disabled",
							requestBudget: 0,
						}),
					),
				),
				"requestBudget",
			);
		}),
);

testEffect(
	"an exception from onOperation is the host's, and inUnits passes it on",
	() =>
		Effect.gen(function* () {
			const exit = yield* Effect.exit(
				operations.segment
					.inUnits({
						language: "de",
						paragraphs: [{ sentences: ["Er kam."] }],
					})
					.pipe(
						Effect.provide(
							liveOver({
								jev: fakeJev().ask,
								luna: noLuna,
								segmentProposer: "disabled",
								onOperation: () => {
									throw Error("ledger is full");
								},
							}),
						),
					),
			);
			expect(Exit.isFailure(exit)).toBe(true);
			if (Exit.isFailure(exit)) {
				const err = Cause.squash(exit.cause);
				expect(
					err instanceof Error ? err.message : String(err),
				).toContain("ledger is full");
			}
		}),
);

test("routes are Dumling's: a Kind belongs to its Family", () => {
	const routes: Route[] = [
		{ language: "de", family: "Locution", kind: "ADV" },
		{ language: "de", family: "Saying", kind: "Saying" },
		{ language: "de", family: "Foreign", kind: "Foreign" },
	];
	// @ts-expect-error A Saying has no VERB Kind.
	routes.push({ language: "de", family: "Saying", kind: "VERB" });
	// @ts-expect-error A biggest unit never routes to a Morpheme.
	routes.push({ language: "de", family: "Morpheme", kind: "Root" });
	// @ts-expect-error German or Dutch only on segment.inUnits Route.
	routes.push({ language: "en", family: "Lexeme", kind: "NOUN" });
	expect(routes).toHaveLength(6);
});

test("inUnits batches German segments calls across multiple fused-word Sentences into one jev request", async () => {
	const jev = fakeJev({
		answers: {
			s0_source_4: picked("Fusion"),
			s1_source_4: picked("Fusion"),
		},
	});
	const { text } = await inUnits(
		{ jev: jev.ask },
		{
			language: "de",
			paragraphs: [
				{
					sentences: ["Er geht zum Haus.", "Sie ist beim Arzt."],
				},
			],
		},
	);
	expect(jev.sent.filter(({ stage }) => stage === "segments")).toHaveLength(
		1,
	);
	const [s0, s1] = text.paragraphs[0]?.sentences ?? [];
	expect(s0?.failed).toBeUndefined();
	expect(s1?.failed).toBeUndefined();
	expect(s0?.segments.some((seg) => seg.surface === "dem")).toBe(true);
	expect(s1?.segments.some((seg) => seg.surface === "dem")).toBe(true);
});

test("inUnits dispatches longest-first, warms the proposer prompt cache with one primer, and prunes dead singleton audit questions", async () => {
	const proposeOrder: string[] = [];
	const firstStarted = Promise.withResolvers<void>();
	const releaseFirst = Promise.withResolvers<void>();
	let inFlight = 0;
	let sawSecondBeforeFirstDone = false;

	const proposerAsk = async (
		request: Parameters<ReturnType<typeof fakeProposer>["ask"]>[0],
	) => {
		const input = String(request.input);
		proposeOrder.push(input);
		inFlight++;
		if (proposeOrder.length === 1) {
			firstStarted.resolve();
			await releaseFirst.promise;
		} else if (inFlight > 1) {
			sawSecondBeforeFirstDone = true;
		}
		inFlight--;
		const output = input.includes("langer deutscher Satz")
			? {
					clauses: [{ start: 1, end: 6 }],
					proposals: [
						{ relation: "article-head", head: 6, dependent: 1 },
					],
					borderline: [],
				}
			: {
					clauses: [{ start: 1, end: 3 }],
					proposals: [
						{
							relation: "verbal-complex",
							head: 2,
							dependent: 3,
							verbSubkind: "separable-particle",
						},
					],
					borderline: [],
				};
		return {
			output,
			metadata: {
				model: defaultSegmentProposerConfiguration.model,
				usage: {
					input_tokens: 100,
					output_tokens: 10,
					input_tokens_details: {
						cache_write_tokens: 0,
						cached_tokens: 0,
					},
				},
			},
		};
	};
	const jev = fakeJev();
	const running = inUnits(
		{ jev: jev.ask, luna: proposerAsk },
		{
			language: "de",
			paragraphs: [
				{
					sentences: [
						"Er gibt auf.",
						"Ein sehr langer deutscher Satz hier.",
					],
				},
			],
		},
	);
	await firstStarted.promise;
	await Promise.resolve();
	expect(proposeOrder).toHaveLength(1);
	expect(proposeOrder[0]).toContain("Ein sehr langer deutscher Satz hier.");
	releaseFirst.resolve();
	const { text } = await running;
	expect(sawSecondBeforeFirstDone).toBe(false);
	expect(proposeOrder).toHaveLength(2);
	expect(text.paragraphs[0]?.sentences.every((s) => !s.failed)).toBe(true);
	// Un-audited primary verbal-complex [2, 3] ("gibt auf") must not ask dead r_2 / r_3 questions.
	const erAudit = jev.sent.find(
		({ stage, state }) =>
			stage === "audit-rescue-route" &&
			JSON.stringify(state).includes("Er gibt auf."),
	);
	expect(erAudit).toBeDefined();
	expect(erAudit?.questions).not.toHaveProperty("r_2");
	expect(erAudit?.questions).not.toHaveProperty("r_3");
	expect(erAudit?.questions).toHaveProperty("r_1");
});

test("inUnits cancelSignal skips cancelled Sentences and aborts in-flight calls", async () => {
	const listeners = new Set<(sentence: number) => void>();
	const cancelled = new Set<number>([1]);
	const cancelSignal = {
		isCancelled: (sentence: number) => cancelled.has(sentence),
		onCancel: (listener: (sentence: number) => void) => {
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		},
	};
	const aborted: string[] = [];
	const jev = fakeJev();
	const ask: typeof jev.ask = (request, context) => {
		if (JSON.stringify(request.state).includes("Zweiter Satz")) {
			return new Promise((_, reject) => {
				context.signal.addEventListener("abort", () => {
					aborted.push("Zweiter Satz");
					reject(Error("aborted"));
				});
				cancelled.add(0);
				for (const listener of listeners) listener(0);
			});
		}
		return jev.ask(request, context);
	};
	const { text } = await inUnits(
		{ jev: ask },
		{
			language: "de",
			paragraphs: [
				{
					sentences: [
						"Zweiter Satz hier.",
						"Übersprungener Satz.",
						"Er kam.",
					],
				},
			],
			cancelSignal,
		},
	);
	expect(aborted).toEqual(["Zweiter Satz"]);
	expect(
		jev.sent.some(({ state }) =>
			JSON.stringify(state).includes("Übersprungener"),
		),
	).toBe(false);
	const [, , kept] = text.paragraphs[0]?.sentences ?? [];
	expect(kept?.failed).toBeUndefined();
	expect(kept?.units.length).toBeGreaterThan(0);
});

test("parseSyntacticProposal reads compact relation-discriminated items without null filler", () => {
	const parsed = parseSyntacticProposal({
		clauses: [{ start: 1, end: 6 }],
		proposals: [
			{ relation: "article-head", head: 2, dependent: 1 },
			{
				relation: "verbal-complex",
				head: 3,
				dependent: 6,
				verbSubkind: "separable-particle",
			},
			{
				relation: "locution",
				members: [4, 5],
				head: null,
				subMembers: [[4], [5]],
			},
			{ relation: "correlator", members: [1, 6] },
		],
		borderline: [{ relation: "governed-prep", head: 3, dependent: 4 }],
	});
	expect(parsed).toEqual({
		clauses: [{ start: 1, end: 6 }],
		proposals: [
			{
				members: [1, 2],
				relation: "article-head",
				head: 2,
				dependent: 1,
				verbSubkind: null,
				subMembers: null,
			},
			{
				members: [3, 6],
				relation: "verbal-complex",
				head: 3,
				dependent: 6,
				verbSubkind: "separable-particle",
				subMembers: null,
			},
			{
				members: [4, 5],
				relation: "locution",
				head: null,
				dependent: null,
				verbSubkind: null,
				subMembers: [[4], [5]],
			},
			{
				members: [1, 6],
				relation: "correlator",
				head: null,
				dependent: null,
				verbSubkind: null,
				subMembers: null,
			},
		],
		borderline: [
			{
				members: [3, 4],
				relation: "governed-prep",
				head: 3,
				dependent: 4,
				subMembers: null,
			},
		],
	});
});
