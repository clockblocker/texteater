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
	// The host hears of the operation once, with every call and outcome.
	expect(traces).toHaveLength(1);
	const [trace] = traces;
	expect(trace?.operation).toBe("segment.inUnits");
	expect(trace?.calls).toHaveLength(jev.sent.length + proposer.sent.length);
	expect(trace?.calls.find(({ stage }) => stage === "propose")).toMatchObject(
		{ sentence: 0, executor: "luna", outputTokens: 5 },
	);
	expect(
		trace?.calls.find(({ stage }) => stage === "audit-rescue-route"),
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
				'supports "de", "nl", "he" only, not "en"',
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
