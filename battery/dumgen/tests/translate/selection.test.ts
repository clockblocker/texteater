import { expect } from "bun:test";
import { isRecord } from "common-utils";
import { testEffect } from "common-utils/effect-test";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import { InvalidModelOutput, ProviderFailure } from "../../src/errors.js";
import type { LunaAsk, LunaRequest, LunaResponse } from "../../src/luna.js";
import type { OperationTrace } from "../../src/operation-trace.js";
import { operations } from "../../src/operations.js";
import type { JevAsk } from "../../src/segment/jev.js";
import { selectionTranslationPrompt as germanPrompt } from "../../src/translate/de/prompt.js";
import { selectionTranslationPrompt as dutchPrompt } from "../../src/translate/nl/prompt.js";
import type { TranslateSelectionInput } from "../../src/translate/types.js";
import { liveOver } from "../live-over.js";

const jev: JevAsk = async () => {
	throw Error("translate.selection never asks jev");
};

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
	const aborted: string[] = [];
	const ask: LunaAsk = async (request, { stage, signal }) => {
		sent.push(request);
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
				usage: { input_tokens: 60, output_tokens: 18 },
			},
		};
		return response;
	};
	return { ask, sent, aborted };
}

function translator(luna: ReturnType<typeof fakeLuna>) {
	const traces: OperationTrace[] = [];
	const live = liveOver({
		jev,
		luna: luna.ask,
		onOperation: (trace) => traces.push(trace),
	});
	const translate = (input: TranslateSelectionInput) =>
		operations.translate.selection(input).pipe(Effect.provide(live));
	return { translate, traces };
}

const markedPassage =
	"Die Geschichte Hans Castorps, – nicht um seinetwillen, <target>sondern um der Geschichte willen,</target> die uns erzählenswert scheint.";

testEffect(
	"translates a marked span into one or multiple languages in one traced Luna call",
	() =>
		Effect.gen(function* () {
			const luna = fakeLuna(() => ({
				en: " rather, for the story's own sake, ",
				ru: " а ради самой этой истории, ",
			}));
			const { translate, traces } = translator(luna);
			const result = yield* translate({
				language: "de",
				markedPassage,
				into: ["en", "ru"],
				neighbours: {
					before: " Vorsatz. ",
					after: "   ",
				},
			});
			expect(result).toEqual([
				{
					language: "en",
					translation: "rather, for the story's own sake,",
				},
				{ language: "ru", translation: "а ради самой этой истории," },
			]);
			expect(luna.sent).toHaveLength(1);
			expect(luna.sent[0]).toMatchObject({
				systemPrompt: germanPrompt,
				input: {
					passage: markedPassage,
					languages: ["en", "ru"],
					before: "Vorsatz.",
				},
				configuration: {
					settings: {
						reasoning: { effort: "none" },
					},
				},
				outputFormat: "json",
				outputSchema: {
					type: "object",
					properties: {
						en: { type: "string", minLength: 1 },
						ru: { type: "string", minLength: 1 },
					},
					required: ["en", "ru"],
					additionalProperties: false,
				},
			});
			expect(traces.map(({ operation }) => operation)).toEqual([
				"translate.selection",
			]);
		}),
);

testEffect(
	"forwards resolved anchors and senseHints, and elevates reasoning effort to low when decorated or >= 3 anchors",
	() =>
		Effect.gen(function* () {
			const luna = fakeLuna(() => ({
				en: 'You <r id="1">go <i>along</i></r> with me, right?',
				ru: 'Ты <r id="1"><i>под</i>держиваешь</r> меня, да?',
			}));
			const { translate } = translator(luna);
			const result = yield* translate({
				language: "de",
				markedPassage:
					'<target>Du <r id="1">stimmst</r> mir <r id="1"><i>zu</i></r>, richtig?</target>',
				into: ["en", "ru"],
				resolved: [
					{
						id: "1",
						lemma: "zustimmen",
						kind: "VERB",
						sense: "👍✅",
						gloss: {
							en: ["agree"],
							ru: ["соглашаться"],
						},
					},
				],
				senseHints: [
					{
						surface: "richtig",
						lemma: "richtig",
						kind: "ADV",
						gloss: { en: ["right"] },
					},
				],
			});
			expect(result).toEqual([
				{
					language: "en",
					translation:
						'You <r id="1">go <i>along</i></r> with me, right?',
				},
				{
					language: "ru",
					translation:
						'Ты <r id="1"><i>под</i>держиваешь</r> меня, да?',
				},
			]);
			expect(luna.sent[0]).toMatchObject({
				input: {
					passage:
						'<target>Du <r id="1">stimmst</r> mir <r id="1"><i>zu</i></r>, richtig?</target>',
					languages: ["en", "ru"],
					resolved: [
						{
							id: "1",
							lemma: "zustimmen",
							kind: "VERB",
							sense: "👍✅",
							gloss: { en: ["agree"], ru: ["соглашаться"] },
						},
					],
					senseHints: [
						{
							surface: "richtig",
							lemma: "richtig",
							kind: "ADV",
							gloss: { en: ["right"] },
						},
					],
				},
				configuration: {
					settings: {
						reasoning: { effort: "low" },
					},
				},
			});

			// Resolved `<r>` anchors without <b>/<i> also elevate reasoning effort to low
			// so tag placement stays clean without duplicating words.
			yield* translate({
				language: "de",
				markedPassage:
					'<target>Ich habe ein <r id="1">gelbes</r> Auto gesehen, <r id="2">saufen</r>.</target>',
				into: ["en", "ru"],
				resolved: [
					{ id: "1", lemma: "gelb", kind: "ADJ" },
					{ id: "2", lemma: "saufen", kind: "VERB" },
				],
			});
			expect(luna.sent[1]?.configuration).toMatchObject({
				settings: { reasoning: { effort: "low" } },
			});
		}),
);

testEffect("uses Dutch selection prompt for nl", () =>
	Effect.gen(function* () {
		const luna = fakeLuna(() => ({ en: "just wait a moment" }));
		const { translate } = translator(luna);
		const result = yield* translate({
			language: "nl",
			markedPassage: "Wacht <target>maar even</target> hier.",
			into: ["en", "en"],
		});
		expect(result).toEqual([
			{ language: "en", translation: "just wait a moment" },
		]);
		expect(luna.sent[0]?.systemPrompt).toBe(dutchPrompt);
		expect(luna.sent[0]?.input).toEqual({
			passage: "Wacht <target>maar even</target> hier.",
			languages: ["en"],
		});
	}),
);

testEffect("interrupting translate.selection aborts the Luna call", () =>
	Effect.gen(function* () {
		const started = Promise.withResolvers<void>();
		const luna = fakeLuna(() => ({ en: "ok" }), {
			wait: (_request, signal) => {
				started.resolve();
				return new Promise<void>((resolve) => {
					signal.addEventListener("abort", () => resolve(), {
						once: true,
					});
				});
			},
		});
		const { translate, traces } = translator(luna);
		const fiber = yield* Effect.forkChild(
			translate({ language: "de", markedPassage, into: ["en"] }),
		);
		yield* Effect.promise(() => started.promise);
		yield* Fiber.interrupt(fiber);
		const exit = yield* Fiber.await(fiber);
		expect(Exit.isFailure(exit)).toBe(true);
		expect(luna.aborted).toEqual(["selection-translation"]);
		expect(traces[0]?.calls[0]?.failure?.tag).toBe("Interrupted");
	}),
);

testEffect("maps provider errors and invalid payloads to typed errors", () =>
	Effect.gen(function* () {
		const down = fakeLuna(() => Error("timeout"));
		const providerError = yield* Effect.flip(
			translator(down).translate({
				language: "de",
				markedPassage,
				into: ["en"],
			}),
		);
		expect(providerError).toBeInstanceOf(ProviderFailure);

		for (const badOutput of [
			null,
			"plain string",
			{ en: "  " },
			{ ru: "x" },
		]) {
			const bad = fakeLuna(() => badOutput);
			const invalid = yield* Effect.flip(
				translator(bad).translate({
					language: "de",
					markedPassage,
					into: ["en"],
				}),
			);
			expect(invalid).toBeInstanceOf(InvalidModelOutput);
		}
	}),
);

testEffect("invalid inputs die before calling Luna", () =>
	Effect.gen(function* () {
		const luna = fakeLuna(() => ({ en: "ok" }));
		const { translate } = translator(luna);
		const base: TranslateSelectionInput = {
			language: "de",
			markedPassage,
			into: ["en"],
		};
		const cases: [TranslateSelectionInput, string][] = [
			[{ ...base, language: "en" as never }, 'supports "de", "nl" only'],
			[{ ...base, markedPassage: "No target tag here." }, "<target>"],
			[
				{ ...base, markedPassage: "Empty <target>  </target>." },
				"<target>",
			],
			[
				{ ...base, into: [] as never },
				"at least one translation language",
			],
			[{ ...base, into: ["fr" as never] }, "en or ru"],
			[{ ...base, neighbours: { before: 42 as never } }, "as text"],
		];
		for (const [bad, expectedMessage] of cases) {
			const exit = yield* Effect.exit(translate(bad));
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
		expect(luna.sent).toEqual([]);
	}),
);
