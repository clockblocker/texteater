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

function fakeLuna(answer: (input: Record<string, unknown>) => unknown) {
	const sent: Record<string, unknown>[] = [];
	const ask: LunaAsk = async (request) => {
		const input = request.input as Record<string, unknown>;
		sent.push(input);
		const output = answer(input);
		if (output instanceof Error) throw output;
		return { output, metadata: { usage: {} } };
	};
	restore = replaceModelTransports({
		jev: () =>
			JevTransport.fromAsk(async () => {
				throw Error("No jev call is expected.");
			}),
		luna: () => LunaTransport.fromAsk(ask),
	});
	return sent;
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

	const sent = fakeLuna((input) => {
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

	const sent = fakeLuna(() => ({ en: "the dog" }));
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
