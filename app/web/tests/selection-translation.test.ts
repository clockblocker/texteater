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

test("markSelectionInPassage emits canonical nested <r> -> <b> -> <i> XML inside <target> and escapes raw &, <, > everywhere", () => {
	const text = "Du stimmst mir zu & bleibst < 5 min.";
	// "stimmst" [3..10], "zu" [15..17]; bold covers "mir zu" [11..17], italic covers "zu" [15..17].
	const marked = markSelectionInPassage({
		sentences: [
			{
				stitchedText: text,
				styles: [
					{ start: 11, end: 17, style: "bold" },
					{ start: 15, end: 17, style: "italic" },
				],
				resolvedSpans: [
					{ id: "1", start: 3, end: 10 },
					{ id: "1", start: 15, end: 17 },
				],
			},
		],
		startOffset: 0,
		endOffset: text.length,
		selectedText: text,
	});
	expect(marked).toBe(
		'<target>Du <r id="1">stimmst</r> <b>mir </b><r id="1"><b><i>zu</i></b></r> &amp; bleibst &lt; 5 min.</target>',
	);
});

test("sentenceStyles persist per Visitor and drive decorated + resolved selection translations with owned-article and familiar-hint guards", async () => {
	const t = createTestConvex();
	const { scrollId, sentenceIds, segmentIds } = await submitText(t, [
		[
			"Du",
			" ",
			"stimmst",
			" ",
			"mir",
			" ",
			"zu",
			",",
			" ",
			"die",
			" ",
			"Töchter",
			" ",
			"im",
			" ",
			"Schloss",
			".",
		],
	]);
	const sentenceId = sentenceIds[0];
	const segs = segmentIds[0];
	if (!sentenceId || !segs) throw Error("Expected sentence and segments.");

	// Seed 3 attestations:
	// 1) Locally encountered discontinuous separable verb `stimmst … zu` (indices 2, 6)
	// 2) Locally encountered noun with ADR 0040 Owned article `die Töchter` (indices 9, 11)
	// 3) Familiar-only noun `Schloss` (index 15 — encountered in another Scroll, NOT locally here)
	const seeded = await t.run(async (ctx) => {
		const otherScrollId = await ctx.db.insert("scrolls", {
			submissionKey: "other-scroll",
			sourceText: "Schloss",
			language: "de",
		});
		const otherSentenceId = await ctx.db.insert("sentences", {
			segmentedSentenceId: "other-s1",
			scrollId: otherScrollId,
			position: 0,
			paragraph: 0,
			language: "de",
			stitchedText: "Schloss",
		});
		const otherSegId = await ctx.db.insert("segments", {
			sentenceId: otherSentenceId,
			index: 0,
			kind: "ResolvableText",
			text: "Schloss",
		});

		const makeWord = async (opts: {
			lemma: string;
			kind: "VERB" | "NOUN";
			emoji: string;
			en: string;
			ru: string;
			articleEvidence?: { kind: "Owned"; member: number };
		}) => {
			const lemmaId = await ctx.db.insert("lemmas", {
				lemmaKey: `lemma:de:${opts.lemma}`,
				language: "de",
				family: "Lexeme",
				kind: opts.kind,
				canonicalForm: opts.lemma,
				foldedCanonicalForm: opts.lemma.toLowerCase(),
				coreFeatures: {},
			});
			const surfaceId = await ctx.db.insert("surfaces", {
				surfaceKey: `surface:de:${opts.lemma}`,
				lemmaId,
				language: "de",
				normalizedSurface: opts.lemma,
				spelling: { kind: "Canonical" },
				surfaceFeatures: {},
			});
			const readingKey = `reading:de:${opts.lemma}`;
			const readingId = await ctx.db.insert("readings", {
				readingKey,
				lemmaId,
				emojiDescription: opts.emoji,
			});
			await ctx.db.insert("accumulatedKnowledge", {
				ownerReadingKey: readingKey,
				status: "Full",
				knowledge: {
					translations: {
						en: [[{ kind: "Text", text: opts.en }]],
						ru: [[{ kind: "Text", text: opts.ru }]],
					},
				},
				updatedAt: 1,
			});
			const attestationId = await ctx.db.insert("attestations", {
				surfaceId,
				readingId,
				realizationCoverage: "Full",
				...(opts.articleEvidence
					? { articleEvidence: opts.articleEvidence }
					: {}),
			});
			return { readingId, attestationId };
		};

		const zustimmen = await makeWord({
			lemma: "zustimmen",
			kind: "VERB",
			emoji: "👍✅",
			en: "agree",
			ru: "соглашаться",
		});
		const tochter = await makeWord({
			lemma: "Tochter",
			kind: "NOUN",
			emoji: "👧",
			en: "daughter",
			ru: "дочь",
			articleEvidence: { kind: "Owned", member: 0 },
		});
		const schloss = await makeWord({
			lemma: "Schloss",
			kind: "NOUN",
			emoji: "🏰",
			en: "castle",
			ru: "замок",
		});

		// Attach memberships to segments in the current sentence.
		for (const idx of [2, 6]) {
			const segId = segs[idx];
			if (!segId) throw Error("Missing segment");
			await ctx.db.patch(segId, {
				attestationMembership: {
					attestationId: zustimmen.attestationId,
					orthography: "Standard",
				},
			});
			await ctx.db.insert("visitorEncounters", {
				requestId: `req-${idx}`,
				visitorId: VISITOR,
				scrollId,
				sentenceId,
				segmentId: segId,
				attestationId: zustimmen.attestationId,
				readingId: zustimmen.readingId,
				encounteredAt: 1,
			});
		}
		for (const idx of [9, 11]) {
			const segId = segs[idx];
			if (!segId) throw Error("Missing segment");
			await ctx.db.patch(segId, {
				attestationMembership: {
					attestationId: tochter.attestationId,
					orthography: "Standard",
				},
			});
			if (idx === 11) {
				await ctx.db.insert("visitorEncounters", {
					requestId: "req-tochter",
					visitorId: VISITOR,
					scrollId,
					sentenceId,
					segmentId: segId,
					attestationId: tochter.attestationId,
					readingId: tochter.readingId,
					encounteredAt: 2,
				});
			}
		}
		const schlossSegId = segs[15];
		if (!schlossSegId) throw Error("Missing Schloss segment");
		await ctx.db.patch(schlossSegId, {
			attestationMembership: {
				attestationId: schloss.attestationId,
				orthography: "Standard",
			},
		});
		// Encounter Schloss ONLY in the other Scroll -> familiar here, not locally encountered!
		await ctx.db.insert("visitorEncounters", {
			requestId: "req-schloss-other",
			visitorId: VISITOR,
			scrollId: otherScrollId,
			sentenceId: otherSentenceId,
			segmentId: otherSegId,
			readingId: schloss.readingId,
			encounteredAt: 3,
		});

		return { zustimmen, tochter };
	});

	// Persist learner italic on "zu" [15..17] via sentenceStyles.setForSentences.
	const saved = await t.mutation(api.sentenceStyles.setForSentences, {
		visitorId: VISITOR,
		updates: [
			{
				sentenceId,
				spans: [{ start: 15, end: 17, style: "italic" }],
			},
		],
	});
	expect(saved).toEqual([
		{ sentenceId, spans: [{ start: 15, end: 17, style: "italic" }] },
	]);
	expect(
		await t.query(api.sentenceStyles.forScroll, {
			scrollId,
			visitorId: VISITOR,
		}),
	).toEqual(saved);

	const { sent } = fakeLuna(() => ({
		en: 'You <r id="1">go <i>along</i></r> with me, the <r id="2">daughters</r> in the castle.',
		ru: 'Ты <r id="1"><i>под</i>держиваешь</r> меня, <r id="2">дочери</r> в замке.',
	}));

	const fullText = "Du stimmst mir zu, die Töchter im Schloss.";
	const translated = await t.action(
		api.selectionTranslationActions.translate,
		{
			visitorId: VISITOR,
			startSentenceId: sentenceId,
			endSentenceId: sentenceId,
			startOffset: 0,
			endOffset: fullText.length,
			selectedText: fullText,
		},
	);

	expect(translated).toEqual({
		kind: "Translated",
		translations: [
			{
				language: "en",
				translation:
					'You <r id="1">go <i>along</i></r> with me, the <r id="2">daughters</r> in the castle.',
			},
			{
				language: "ru",
				translation:
					'Ты <r id="1"><i>под</i>держиваешь</r> меня, <r id="2">дочери</r> в замке.',
			},
		],
		anchors: [
			{
				id: "1",
				sentenceId,
				attestationId: seeded.zustimmen.attestationId,
				memberSegmentIndices: [2, 6],
				lemma: "zustimmen",
				surface: "stimmst zu",
			},
			{
				id: "2",
				sentenceId,
				attestationId: seeded.tochter.attestationId,
				// Full occurrence including Owned article `die` (9) + `Töchter` (11) for Scroll hover!
				memberSegmentIndices: [9, 11],
				lemma: "Tochter",
				surface: "Töchter",
			},
		],
	});

	// Wire passage wraps `stimmst` and `zu` with <r id="1">, italicizes `zu`,
	// wraps ONLY `Töchter` (not Owned article `die`) with <r id="2">,
	// and sends familiar `Schloss` silently in `senseHints` (no <r id="3">)!
	expect(sent[0]).toEqual({
		passage:
			'<target>Du <r id="1">stimmst</r> mir <r id="1"><i>zu</i></r>, die <r id="2">Töchter</r> im Schloss.</target>',
		languages: ["en", "ru"],
		resolved: [
			{
				id: "1",
				lemma: "zustimmen",
				kind: "VERB",
				sense: "👍✅",
				gloss: { en: ["agree"], ru: ["соглашаться"] },
			},
			{
				id: "2",
				lemma: "Tochter",
				kind: "NOUN",
				sense: "👧",
				gloss: { en: ["daughter"], ru: ["дочь"] },
			},
		],
		senseHints: [
			{
				surface: "Schloss",
				lemma: "Schloss",
				kind: "NOUN",
				sense: "🏰",
				gloss: { en: ["castle"], ru: ["замок"] },
			},
		],
	});

	// Clearing spans deletes the row cleanly.
	await t.mutation(api.sentenceStyles.setForSentences, {
		visitorId: VISITOR,
		updates: [{ sentenceId, spans: [] }],
	});
	expect(
		await t.query(api.sentenceStyles.forScroll, {
			scrollId,
			visitorId: VISITOR,
		}),
	).toEqual([]);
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
