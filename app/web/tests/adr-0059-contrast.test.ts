import { describe, expect, test } from "bun:test";
import type { ExplainContrastInput } from "dumgen";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import type { ActionCtx } from "../convex/_generated/server";
import { runContrastExplanation } from "../convex/contrastExplanationActions";
import { createTestConvex } from "./support/convex";

async function seedReadingWithEncounter(
	t: ReturnType<typeof createTestConvex>,
	input: {
		readonly canonicalForm: string;
		readonly emoji: string;
		readonly gloss: string;
		readonly register?: "Formal" | "Neutral";
		readonly visitorId?: string;
		readonly sentenceText?: string;
		readonly scrollTitle?: string;
	},
): Promise<{
	readonly readingId: Id<"readings">;
	readonly readingKey: string;
}> {
	return t.run(async (ctx) => {
		const lemmaKey = `de:Lexeme:VERB:${input.canonicalForm}`;
		const readingKey = `${lemmaKey}:${input.emoji}`;
		const lemmaId = await ctx.db.insert("lemmas", {
			lemmaKey,
			language: "de",
			family: "Lexeme",
			kind: "VERB",
			canonicalForm: input.canonicalForm,
			foldedCanonicalForm: input.canonicalForm.toLowerCase(),
			coreFeatures: { hasSepPrefix: null },
		});
		const readingId = await ctx.db.insert("readings", {
			readingKey,
			lemmaId,
			emojiDescription: input.emoji,
		});
		await ctx.db.insert("accumulatedKnowledge", {
			ownerReadingKey: readingKey,
			status: "Full",
			updatedAt: 1_700_000_000_000,
			knowledge: {
				translations: { en: [[{ kind: "Text", text: input.gloss }]] },
				definition: input.gloss,
				...(input.register ? { register: input.register } : {}),
			},
		});
		if (input.visitorId && input.sentenceText) {
			const scrollId = await ctx.db.insert("scrolls", {
				title: input.scrollTitle ?? "Zauberberg",
				language: "de",
				submissionKey: `sub-${input.canonicalForm}-${input.visitorId}`,
				sourceText: input.sentenceText,
			});
			const sentenceId = await ctx.db.insert("sentences", {
				segmentedSentenceId: `seg-sent-${input.canonicalForm}-${input.visitorId}`,
				scrollId,
				position: 0,
				paragraph: 0,
				stitchedText: input.sentenceText,
			});
			const segmentId = await ctx.db.insert("segments", {
				sentenceId,
				index: 0,
				text: input.canonicalForm,
				kind: "ResolvableText",
			});
			await ctx.db.insert("visitorEncounters", {
				requestId: `req-${input.canonicalForm}-${input.visitorId}`,
				visitorId: input.visitorId,
				scrollId,
				sentenceId,
				segmentId,
				readingId,
				encounteredAt: 1_700_000_000_000,
			});
		}
		return { readingId, readingKey };
	});
}

function actionCtxOf(
	t: ReturnType<typeof createTestConvex>,
): Pick<ActionCtx, "runQuery" | "runMutation"> {
	return {
		runQuery: t.query.bind(t) as ActionCtx["runQuery"],
		runMutation: t.mutation.bind(t) as ActionCtx["runMutation"],
	};
}

describe("ADR 0059 explain.contrast backend (#1444)", () => {
	test("short-circuits at $0 to a matching ADR 0058 Contrast Guide", async () => {
		const t = createTestConvex();
		const stellen = await seedReadingWithEncounter(t, {
			canonicalForm: "stellen",
			emoji: "📍",
			gloss: "to put upright",
		});
		const stehen = await seedReadingWithEncounter(t, {
			canonicalForm: "stehen",
			emoji: "🧍",
			gloss: "to stand",
		});

		await t.run(async (ctx) => {
			await ctx.db.insert("authoredCatalogGuides", {
				guideId: "de-contrast-stellen-stehen",
				language: "de",
				scope: "Contrast",
				level: "A2",
				guideJson: JSON.stringify({
					content: {
						en: {
							title: "stellen vs. stehen",
							oneLiner:
								"Action (+Akk) vs. state (+Dat) for upright position.",
						},
					},
				}),
			});
			await ctx.db.insert("authoredCatalogGuideTriggers", {
				triggerKey: "lemma:de:Lexeme:VERB:stellen",
				guideId: "de-contrast-stellen-stehen",
				language: "de",
				noteScopes: ["Reading"],
			});
			await ctx.db.insert("authoredCatalogGuideTriggers", {
				triggerKey: "lemma:de:Lexeme:VERB:stehen",
				guideId: "de-contrast-stellen-stehen",
				language: "de",
				noteScopes: ["Reading"],
			});
		});

		const cached = await t.query(
			api.contrastExplanations.getCachedContrast,
			{
				readingIds: [stellen.readingId, stehen.readingId],
				visitorId: "visitor-a",
			},
		);
		expect(cached.kind).toBe("LinkedGuide");
		if (cached.kind === "LinkedGuide") {
			expect(cached.guideId).toBe("de-contrast-stellen-stehen");
			expect(cached.guideTitle).toBe("stellen vs. stehen");
		}

		let modelCalls = 0;
		const fromAction = await runContrastExplanation(
			actionCtxOf(t),
			{
				readingIds: [stellen.readingId, stehen.readingId],
				visitorId: "visitor-a",
			},
			async () => {
				modelCalls += 1;
				throw new Error("should not call model");
			},
		);
		expect(modelCalls).toBe(0);
		expect(fromAction.kind).toBe("LinkedGuide");
	});

	test("generates once, caches globally across visitors, and hydrates per-visitor quotes at $0", async () => {
		const t = createTestConvex();
		const kennen = await seedReadingWithEncounter(t, {
			canonicalForm: "kennen",
			emoji: "🤝",
			gloss: "to be familiar with",
			visitorId: "visitor-a",
			sentenceText: "Ich kenne dieses Buch gut.",
			scrollTitle: "Notizen A",
		});
		const wissen = await seedReadingWithEncounter(t, {
			canonicalForm: "wissen",
			emoji: "🧠",
			gloss: "to know a fact",
			visitorId: "visitor-b",
			sentenceText: "Er weiß die genaue Antwort.",
			scrollTitle: "Notizen B",
		});

		const before = await t.query(
			api.contrastExplanations.getCachedContrast,
			{
				readingIds: [kennen.readingId, wissen.readingId],
				visitorId: "visitor-a",
			},
		);
		expect(before.kind).toBe("Uncached");

		const receivedInputs: ExplainContrastInput[] = [];
		const first = await runContrastExplanation(
			actionCtxOf(t),
			{
				readingIds: [kennen.readingId, wissen.readingId],
				visitorId: "visitor-a",
			},
			async (input) => {
				receivedInputs.push(input);
				return {
					kind: "Contrasted",
					headline: "kennen vs. wissen",
					summary:
						"Use kennen for familiarity with nouns, wissen for facts and clauses.",
					valencyComparison:
						"kennen takes a direct NP; wissen frequently takes dass/ob/w-clauses.",
					items: [
						{
							readingKey: kennen.readingKey,
							coreDistinction:
								"Familiarity with people, places, or works.",
							valencyNote: "Always takes an accusative noun.",
						},
						{
							readingKey: wissen.readingKey,
							coreDistinction:
								"Knowing facts, information, or answers.",
							valencyNote: "Often takes a dass- or w-clause.",
						},
					],
					minimalPairs: [
						{
							readingKey: kennen.readingKey,
							sentence: "Ich kenne die Stadt.",
							translation: "I know the city.",
							highlight: "kenne",
						},
						{
							readingKey: wissen.readingKey,
							sentence: "Ich weiß, wo sie liegt.",
							translation: "I know where it is.",
							highlight: "weiß",
						},
					],
				};
			},
		);
		expect(receivedInputs).toHaveLength(1);
		expect(first.kind).toBe("Contrasted");
		if (first.kind === "Contrasted") {
			expect(first.cached).toBe(false);
			expect(first.items[0]?.visitorQuotes[0]?.sentenceText).toBe(
				"Ich kenne dieses Buch gut.",
			);
			expect(first.items[1]?.visitorQuotes).toEqual([]);
		}

		// Second visitor in reversed order hits the global cache at $0 and gets their own quotes!
		const second = await runContrastExplanation(
			actionCtxOf(t),
			{
				readingIds: [wissen.readingId, kennen.readingId],
				visitorId: "visitor-b",
			},
			async () => {
				throw new Error("cache should prevent a second model call");
			},
		);
		expect(second.kind).toBe("Contrasted");
		if (second.kind === "Contrasted") {
			expect(second.cached).toBe(true);
			expect(second.headline).toBe("kennen vs. wissen");
			const wissenItem = second.items.find(
				(i) => i.readingId === wissen.readingId,
			);
			const kennenItem = second.items.find(
				(i) => i.readingId === kennen.readingId,
			);
			expect(wissenItem?.visitorQuotes[0]?.sentenceText).toBe(
				"Er weiß die genaue Antwort.",
			);
			// Visitor A's quote never leaks into Visitor B's view.
			expect(kennenItem?.visitorQuotes).toEqual([]);
		}
	});
});
