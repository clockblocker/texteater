import { afterEach, expect, test } from "bun:test";
import { JevTransport, type LunaAsk, LunaTransport } from "dumgen";
import { api } from "../convex/_generated/api";
import { replaceModelTransports } from "../convex/model/deploymentDumgen";
import {
	assembleSelectionNeighbours,
	MAX_SELECTION_CHARS,
	markSelectionInPassage,
} from "../server/selectionTranslation";
import { DEFAULT_KNOWLEDGE_SETTINGS } from "../shared/knowledge-preferences";
import { createTestConvex, submitText } from "./support/convex";

const VISITOR = "visitor-selection";

let restore: (() => void) | undefined;

afterEach(() => {
	restore?.();
	restore = undefined;
});

function fakeLuna(
	answer: (input: Record<string, unknown>) => unknown,
	jevGate?: {
		readonly needsContext: number;
		readonly depth?: number;
		readonly irony?: number;
	},
) {
	const sent: Record<string, unknown>[] = [];
	const models: string[] = [];
	const ask: LunaAsk = async (request) => {
		const input = request.input as Record<string, unknown>;
		sent.push(input);
		models.push(request.configuration.model);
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
	return { sent, models };
}

test("markSelectionInPassage marks the exact repeated occurrence via offsets and trims surrounding whitespace", () => {
	const text = "Die Geschichte ist seine Geschichte.";
	// Second "Geschichte" starts at index 25.
	const marked = markSelectionInPassage({
		sentences: [{ stitchedText: text }],
		startOffset: 24,
		endOffset: 35,
		selectedText: " Geschichte",
	});
	expect(marked).toBe(
		"Die Geschichte ist seine <target>Geschichte</target>.",
	);
});

test("markSelectionInPassage spans across multiple sentences and respects paragraph breaks", () => {
	const marked = markSelectionInPassage({
		sentences: [
			{ stitchedText: "Erster Satz.", paragraph: 0 },
			{ stitchedText: "Zweiter Satz.", paragraph: 1 },
		],
		startOffset: 7,
		endOffset: 7,
		selectedText: "Satz.\n\nZweiter",
	});
	expect(marked).toBe("Erster <target>Satz.\n\nZweiter</target> Satz.");
});

test("assembleSelectionNeighbours keeps closest context sentences within budget", () => {
	const neighbours = assembleSelectionNeighbours({
		before: ["Erster Satz.", "Zweiter Satz."],
		after: ["Vierter Satz."],
	});
	expect(neighbours).toEqual({
		before: "Erster Satz. Zweiter Satz.",
		after: "Vierter Satz.",
	});
});

test("selectionTranslationActions.translate sends surrounding context and respects Visitor language settings", async () => {
	const t = createTestConvex();
	const { sentenceIds } = await submitText(t, [
		["Es", " ", "war", " ", "einmal", "."],
		[
			"Nicht",
			" ",
			"um",
			" ",
			"seinetwillen",
			",",
			" ",
			"sondern",
			" ",
			"um",
			" ",
			"der",
			" ",
			"Geschichte",
			" ",
			"willen",
			".",
		],
		["Sie", " ", "ist", " ", "sehr", " ", "lange", " ", "her", "."],
	]);
	const targetSentenceId = sentenceIds[1];
	if (!targetSentenceId) throw Error("Expected target sentence.");

	const { sent } = fakeLuna((input) => {
		const langs = input.languages as string[];
		return Object.fromEntries(
			langs.map((lang) => [
				lang,
				lang === "ru"
					? "а ради самой истории"
					: "rather, for the story's own sake",
			]),
		);
	});

	// Default settings enable both en and ru.
	const both = await t.action(api.selectionTranslationActions.translate, {
		visitorId: VISITOR,
		startSentenceId: targetSentenceId,
		endSentenceId: targetSentenceId,
		startOffset: 25,
		endOffset: 56,
		selectedText: "sondern um der Geschichte willen",
	});
	expect(both).toEqual({
		kind: "Translated",
		translations: [
			{ language: "en", translation: "rather, for the story's own sake" },
			{ language: "ru", translation: "а ради самой истории" },
		],
	});
	expect(sent).toEqual([
		{
			passage:
				"Nicht um seinetwillen, <target>sondern um der Geschichte willen</target>.",
			languages: ["en", "ru"],
			before: "Es war einmal.",
			after: "Sie ist sehr lange her.",
		},
	]);

	// Disabling ru asks only for en.
	await t.mutation(api.knowledgeSettings.update, {
		visitorId: VISITOR,
		settings: {
			...DEFAULT_KNOWLEDGE_SETTINGS,
			translations: { en: true, ru: false },
		},
	});
	const englishOnly = await t.action(
		api.selectionTranslationActions.translate,
		{
			visitorId: VISITOR,
			startSentenceId: targetSentenceId,
			endSentenceId: targetSentenceId,
			startOffset: 25,
			endOffset: 56,
			selectedText: "sondern um der Geschichte willen",
		},
	);
	expect(englishOnly).toEqual({
		kind: "Translated",
		translations: [
			{ language: "en", translation: "rather, for the story's own sake" },
		],
	});
	expect(sent[1]?.languages).toEqual(["en"]);
});

test("selectionTranslationActions.translate rejects oversized selections and missing API key before calling Luna", async () => {
	const t = createTestConvex();
	const { sentenceIds } = await submitText(t, [["Der", " ", "Hund", "."]]);
	const sentenceId = sentenceIds[0];
	if (!sentenceId) throw Error("Expected sentence.");

	const { sent } = fakeLuna(() => ({ en: "the dog" }));
	const tooLong = await t.action(api.selectionTranslationActions.translate, {
		visitorId: VISITOR,
		startSentenceId: sentenceId,
		endSentenceId: sentenceId,
		startOffset: 0,
		endOffset: 8,
		selectedText: "a".repeat(MAX_SELECTION_CHARS + 1),
	});
	expect(tooLong).toEqual({
		kind: "Rejected",
		message: expect.stringContaining("1,500"),
	});
	expect(sent).toEqual([]);

	restore?.();
	restore = replaceModelTransports({});
	const unconfigured = await t.action(
		api.selectionTranslationActions.translate,
		{
			visitorId: VISITOR,
			startSentenceId: sentenceId,
			endSentenceId: sentenceId,
			startOffset: 0,
			endOffset: 8,
			selectedText: "Der Hund",
		},
	);
	expect(unconfigured).toEqual({
		kind: "Rejected",
		message: expect.stringContaining("OpenAI API key"),
	});
});

test("selectionTranslationActions.provideContext sends surrounding context, respects requested language, and handles missing API key", async () => {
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
		["Alle", " ", "tranken", " ", "Tee", "."],
	]);
	const targetSentenceId = sentenceIds[1];
	if (!targetSentenceId) throw Error("Expected target sentence.");

	const { sent, models } = fakeLuna(
		(input) => ({
			outcome: "Context",
			subject:
				input.language === "ru"
					? "Битва в Тевтобургском лесу"
					: "Battle of the Teutoburg Forest",
			paragraphs:
				input.language === "ru"
					? ["Три римских легиона попали в засаду."]
					: [
							"Three Roman legions walked into a *rain-soaked* ambush.",
							"Tea was not involved.",
						],
			aside:
				input.language === "ru"
					? ""
					: "Augustus reportedly wanted his legions back.",
			note: "",
		}),
		{ needsContext: 0.95, depth: 3.1, irony: 0.96 },
	);

	const enResult = await t.action(
		api.selectionTranslationActions.provideContext,
		{
			visitorId: VISITOR,
			startSentenceId: targetSentenceId,
			endSentenceId: targetSentenceId,
			startOffset: 0,
			endOffset: 31,
			selectedText: "Im Jahre 9 im Teutoburger Wald.",
		},
	);
	expect(enResult).toEqual({
		kind: "Provided",
		language: "en",
		difficulty: "Challenging",
		subject: "Battle of the Teutoburg Forest",
		body: "Three Roman legions walked into a *rain-soaked* ambush.\n\nTea was not involved.",
		aside: "Augustus reportedly wanted his legions back.",
	});
	expect(sent[0]).toMatchObject({
		passage: "<target>Im Jahre 9 im Teutoburger Wald.</target>",
		language: "en",
		difficulty: "Challenging",
		irony: true,
		before: "Es war einmal.",
		after: "Alle tranken Tee.",
	});
	expect(models[0]).toBe("gpt-6.1-terra");

	const ruResult = await t.action(
		api.selectionTranslationActions.provideContext,
		{
			visitorId: VISITOR,
			startSentenceId: targetSentenceId,
			endSentenceId: targetSentenceId,
			startOffset: 0,
			endOffset: 31,
			selectedText: "Im Jahre 9 im Teutoburger Wald.",
			language: "ru",
		},
	);
	expect(ruResult).toEqual({
		kind: "Provided",
		language: "ru",
		difficulty: "Challenging",
		subject: "Битва в Тевтобургском лесу",
		body: "Три римских легиона попали в засаду.",
	});
	expect(sent[1]?.language).toBe("ru");

	// When fast jev judges no hidden context, provideContext returns Nothing without calling Luna.
	restore?.();
	const { sent: emptySent } = fakeLuna(
		() => {
			throw Error("Luna must not be called when jev says Nothing.");
		},
		{ needsContext: 0.04, depth: 0.2, irony: 0.05 },
	);
	const nothingResult = await t.action(
		api.selectionTranslationActions.provideContext,
		{
			visitorId: VISITOR,
			startSentenceId: targetSentenceId,
			endSentenceId: targetSentenceId,
			startOffset: 0,
			endOffset: 31,
			selectedText: "Im Jahre 9 im Teutoburger Wald.",
		},
	);
	expect(nothingResult).toEqual({
		kind: "Nothing",
		language: "en",
	});
	expect(emptySent).toEqual([]);

	restore?.();
	restore = replaceModelTransports({});
	const unconfigured = await t.action(
		api.selectionTranslationActions.provideContext,
		{
			visitorId: VISITOR,
			startSentenceId: targetSentenceId,
			endSentenceId: targetSentenceId,
			startOffset: 0,
			endOffset: 31,
			selectedText: "Im Jahre 9 im Teutoburger Wald.",
		},
	);
	expect(unconfigured).toEqual({
		kind: "Rejected",
		message: expect.stringContaining("OpenAI API key"),
	});
});
