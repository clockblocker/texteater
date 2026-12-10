import { afterEach, expect, test } from "bun:test";
import { JevTransport, type LunaAsk, LunaTransport } from "dumgen";
import { api } from "../convex/_generated/api";
import { replaceModelTransports } from "../convex/model/deploymentDumgen";
import { createTestConvex, submitText } from "./support/convex";
import { inspection, savedSteps } from "./support/inspection";

const VISITOR = "visitor-selection-inspection";

let restore: (() => void) | undefined;

afterEach(() => {
	restore?.();
	restore = undefined;
});

function fakeModels(
	answer: (input: Record<string, unknown>) => unknown,
	jevGate?: {
		readonly needsContext: number;
		readonly depth?: number;
		readonly irony?: number;
	},
) {
	const ask: LunaAsk = async (request) => {
		const input = request.input as Record<string, unknown>;
		const output = answer(input);
		if (output instanceof Error) throw output;
		return { output, metadata: { usage: {} } };
	};
	restore = replaceModelTransports({
		jev: () =>
			JevTransport.fromAsk(async (request) => {
				if (jevGate === undefined) {
					throw Error("No jev call is expected.");
				}
				return {
					model: request.model,
					answers: {
						needs_context: {
							type: "noul",
							noul: jevGate.needsContext,
						},
						depth: {
							type: "score",
							score: jevGate.depth ?? 2.0,
							confidence: 0.9,
							probabilities: {
								"0": 0,
								"1": 0,
								"2": 1,
								"3": 0,
								"4": 0,
								"5": 0,
							},
						},
						has_humor_or_irony: {
							type: "noul",
							noul: jevGate.irony ?? 0.2,
						},
					},
					usage: { input_tokens: 40, output_tokens: 6 },
				};
			}),
		luna: () => LunaTransport.fromAsk(ask),
	});
}

test("under TF_INSPECTION, inspected translation and context requests appear in the Resolution Inspector with full traces", async () => {
	const previous = process.env.TF_INSPECTION;
	process.env.TF_INSPECTION = "1";
	try {
		const t = createTestConvex();
		const { sentenceIds } = await submitText(t, [
			["Es", " ", "war", " ", "einmal", "."],
			[
				"Im",
				" ",
				"Jahre",
				" ",
				"9",
				" ",
				"im",
				" ",
				"Teutoburger",
				" ",
				"Wald",
				".",
			],
		]);
		const sentenceId = sentenceIds[1];
		if (!sentenceId) throw Error("Expected target sentence.");

		// 1) Inspected translation request
		fakeModels(() => ({
			en: "In the year 9 in the Teutoburg Forest.",
			ru: "В 9 году в Тевтобургском лесу.",
		}));
		const translateRequestId = "translate-req-1";
		const translated = await t.action(
			api.selectionTranslationActions.translate,
			{
				visitorId: VISITOR,
				startSentenceId: sentenceId,
				endSentenceId: sentenceId,
				startOffset: 0,
				endOffset: 31,
				selectedText: "Im Jahre 9 im Teutoburger Wald.",
				requestId: translateRequestId,
				inspect: true,
			},
		);
		expect(translated.kind).toBe("Translated");

		const translateDetail = await t.query(api.resolutionInspection.detail, {
			visitorId: VISITOR,
			requestId: translateRequestId,
		});
		expect(translateDetail).toMatchObject({
			state: "Complete",
			click: {
				requestId: translateRequestId,
				visitorId: VISITOR,
				sentenceId,
				selectedSegment: "Im Jahre 9 im Teutoburger Wald.",
				sentence: "Im Jahre 9 im Teutoburger Wald.",
				selectionKind: "SelectionTranslation",
				resolutionState: "Complete",
			},
		});
		expect(translateDetail?.finishedAt).toEqual(expect.any(Number));
		expect(await inspection(t, translateRequestId)).toEqual([
			"Translate selection > Check translation rate limit [Code · app/web · selectionTranslationActions · Success]",
			"Translate selection > Load selection context [Code · app/web · selectionTranslationActions · Success]",
			"Translate selection > translate.selection > selection-translation [LLM · battery/dumgen · luna · Success]",
			"Translate selection > translate.selection [Code · battery/dumgen · Success]",
			"Translate selection [Code · app/web · selectionTranslationActions · Success]",
		]);
		const translateSteps = await savedSteps(t, translateRequestId);
		expect(
			translateSteps.find((step) => step.name === "selection-translation")
				?.payload,
		).toMatchObject({
			stage: "selection-translation",
			executor: "luna",
			input: expect.objectContaining({
				input: expect.objectContaining({
					passage: "<target>Im Jahre 9 im Teutoburger Wald.</target>",
				}),
			}),
			output: expect.objectContaining({
				output: expect.objectContaining({
					en: "In the year 9 in the Teutoburg Forest.",
				}),
			}),
		});

		// 2) Inspected context request (Jev gate + Luna writer)
		restore?.();
		fakeModels(
			() => ({
				outcome: "Context",
				subject: "Battle of the Teutoburg Forest",
				paragraphs: ["Three Roman legions walked into an ambush."],
				aside: "",
				note: "",
			}),
			{ needsContext: 0.95, depth: 3.1, irony: 0.2 },
		);
		const contextRequestId = "context-req-1";
		const contextProvided = await t.action(
			api.selectionTranslationActions.provideContext,
			{
				visitorId: VISITOR,
				startSentenceId: sentenceId,
				endSentenceId: sentenceId,
				startOffset: 0,
				endOffset: 31,
				selectedText: "Im Jahre 9 im Teutoburger Wald.",
				requestId: contextRequestId,
				inspect: true,
			},
		);
		expect(contextProvided.kind).toBe("Provided");

		const contextDetail = await t.query(api.resolutionInspection.detail, {
			visitorId: VISITOR,
			requestId: contextRequestId,
		});
		expect(contextDetail).toMatchObject({
			state: "Complete",
			click: {
				requestId: contextRequestId,
				visitorId: VISITOR,
				sentenceId,
				selectedSegment: "Im Jahre 9 im Teutoburger Wald.",
				sentence: "Im Jahre 9 im Teutoburger Wald.",
				selectionKind: "SelectionContext",
				resolutionState: "Complete",
			},
		});
		expect(contextDetail?.finishedAt).toEqual(expect.any(Number));
		expect(await inspection(t, contextRequestId)).toEqual([
			"Provide selection context > Check context rate limit [Code · app/web · selectionTranslationActions · Success]",
			"Provide selection context > Load selection context [Code · app/web · selectionTranslationActions · Success]",
			"Provide selection context > explain.context > context-explanation [LLM · battery/dumgen · luna · Success]",
			"Provide selection context > explain.context > context-gate [TypeSafe · battery/dumgen · jev · Success]",
			"Provide selection context > explain.context [Code · battery/dumgen · Success]",
			"Provide selection context [Code · app/web · selectionTranslationActions · Success]",
		]);
		const contextSteps = await savedSteps(t, contextRequestId);
		expect(
			contextSteps.find((step) => step.name === "explain.context")
				?.payload,
		).toMatchObject({
			calls: 2,
			events: [
				{
					name: "ContextGate",
					data: expect.objectContaining({
						passed: true,
						difficulty: "Challenging",
					}),
				},
			],
		});

		// 3) Inspected context request short-circuited to Nothing by Jev
		restore?.();
		fakeModels(
			() => {
				throw Error("Luna must not be called when jev says Nothing.");
			},
			{ needsContext: 0.04, depth: 0.2, irony: 0.05 },
		);
		const nothingRequestId = "context-req-nothing";
		const contextNothing = await t.action(
			api.selectionTranslationActions.provideContext,
			{
				visitorId: VISITOR,
				startSentenceId: sentenceId,
				endSentenceId: sentenceId,
				startOffset: 0,
				endOffset: 31,
				selectedText: "Im Jahre 9 im Teutoburger Wald.",
				requestId: nothingRequestId,
				inspect: true,
			},
		);
		expect(contextNothing.kind).toBe("Nothing");
		expect(await inspection(t, nothingRequestId)).toEqual([
			"Provide selection context > Check context rate limit [Code · app/web · selectionTranslationActions · Success]",
			"Provide selection context > Load selection context [Code · app/web · selectionTranslationActions · Success]",
			"Provide selection context > explain.context > context-gate [TypeSafe · battery/dumgen · jev · Success]",
			"Provide selection context > explain.context [Code · battery/dumgen · Success]",
			"Provide selection context [Code · app/web · selectionTranslationActions · Success]",
		]);

		// 4) Failed/rejected inspected translation marks PermanentFailure and fails its root step
		restore?.();
		restore = replaceModelTransports({});
		const failedRequestId = "translate-req-fail";
		const rejected = await t.action(
			api.selectionTranslationActions.translate,
			{
				visitorId: VISITOR,
				startSentenceId: sentenceId,
				endSentenceId: sentenceId,
				startOffset: 0,
				endOffset: 31,
				selectedText: "Im Jahre 9 im Teutoburger Wald.",
				requestId: failedRequestId,
				inspect: true,
			},
		);
		expect(rejected.kind).toBe("Rejected");
		const failedDetail = await t.query(api.resolutionInspection.detail, {
			visitorId: VISITOR,
			requestId: failedRequestId,
		});
		expect(failedDetail?.state).toBe("PermanentFailure");
		expect(await inspection(t, failedRequestId)).toEqual([
			"Translate selection [Code · app/web · selectionTranslationActions · Failure]",
		]);

		// All recorded runs show up in the history list, including under generatingOnly.
		const history = await t.query(api.resolutionInspection.list, {
			visitorId: VISITOR,
			generatingOnly: true,
			paginationOpts: { numItems: 20, cursor: null },
		});
		expect(history.page.map((entry) => entry.requestId)).toEqual(
			expect.arrayContaining([
				translateRequestId,
				contextRequestId,
				nothingRequestId,
				failedRequestId,
			]),
		);
	} finally {
		if (previous === undefined) delete process.env.TF_INSPECTION;
		else process.env.TF_INSPECTION = previous;
	}
});

test("without TF_INSPECTION, inspected translation and context requests capture nothing", async () => {
	const previous = process.env.TF_INSPECTION;
	delete process.env.TF_INSPECTION;
	try {
		const t = createTestConvex();
		const { sentenceIds } = await submitText(t, [
			["Der", " ", "Hund", "."],
		]);
		const sentenceId = sentenceIds[0];
		if (!sentenceId) throw Error("Expected sentence.");

		fakeModels(
			() => ({
				en: "the dog",
				ru: "собака",
			}),
			{ needsContext: 0.04, depth: 0.2, irony: 0.05 },
		);

		await t.action(api.selectionTranslationActions.translate, {
			visitorId: VISITOR,
			startSentenceId: sentenceId,
			endSentenceId: sentenceId,
			startOffset: 0,
			endOffset: 8,
			selectedText: "Der Hund",
			requestId: "translate-off",
			inspect: true,
		});
		await t.action(api.selectionTranslationActions.provideContext, {
			visitorId: VISITOR,
			startSentenceId: sentenceId,
			endSentenceId: sentenceId,
			startOffset: 0,
			endOffset: 8,
			selectedText: "Der Hund",
			requestId: "context-off",
			inspect: true,
		});

		const clicks = await t.run((ctx) =>
			ctx.db.query("inspectionClicks").collect(),
		);
		expect(clicks).toEqual([]);
	} finally {
		if (previous === undefined) delete process.env.TF_INSPECTION;
		else process.env.TF_INSPECTION = previous;
	}
});
