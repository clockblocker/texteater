import { describe, expect, test } from "bun:test";
import { api, internal } from "../convex/_generated/api";
import { createTestConvex } from "./support/convex";

describe("Unified Reader gestures, Tier-1 short-circuit, and Tier-2b usage resurfacing (#1419)", () => {
	test("Selection -> Context short-circuits on curated Guide at 0 ms / $0 without API keys", async () => {
		const t = createTestConvex();
		await t.action(internal.authoredCatalogSync.syncAuthoredCatalog, {});

		const visitorId = "visitor-short-circuit";
		const { sentenceId } = await t.run(async (ctx) => {
			const scrollId = await ctx.db.insert("scrolls", {
				language: "de",
				title: "Alltag",
				submissionKey: "test:guide-gestures",
				sourceText: "Heute gibt es Kaffee am Bahnhof.",
				owner: visitorId,
			});
			const sId = await ctx.db.insert("sentences", {
				segmentedSentenceId: "s-guide-gestures-0",
				scrollId,
				position: 0,
				paragraph: 0,
				language: "de",
				stitchedText: "Heute gibt es Kaffee am Bahnhof.",
				units: [
					{
						segments: [2, 4],
						route: {
							language: "de",
							family: "Lexeme",
							kind: "VERB",
						},
					},
				],
			});
			await ctx.db.insert("segments", {
				sentenceId: sId,
				index: 0,
				kind: "ResolvableText",
				text: "Heute",
			});
			await ctx.db.insert("segments", {
				sentenceId: sId,
				index: 2,
				kind: "ResolvableText",
				text: "gibt",
			});
			await ctx.db.insert("segments", {
				sentenceId: sId,
				index: 4,
				kind: "ResolvableText",
				text: "es",
			});
			await ctx.db.insert("segments", {
				sentenceId: sId,
				index: 8,
				kind: "ResolvableText",
				text: "am",
			});
			return { sentenceId: sId };
		});

		// 1. Selection -> Context on "gibt es" short-circuits at $0 without API keys.
		const resultEn = await t.action(
			api.selectionTranslationActions.provideContext,
			{
				visitorId,
				startSentenceId: sentenceId,
				endSentenceId: sentenceId,
				startOffset: 6,
				endOffset: 13,
				selectedText: "gibt es",
				language: "en",
			},
		);
		expect(resultEn.kind).toBe("Provided");
		if (resultEn.kind === "Provided") {
			expect(resultEn.guideId).toBe("de/es-gibt");
			expect(resultEn.language).toBe("en");
		}

		// Russian explanationLanguage returns localized Russian Guide copy.
		const resultRu = await t.action(
			api.selectionTranslationActions.provideContext,
			{
				visitorId,
				startSentenceId: sentenceId,
				endSentenceId: sentenceId,
				startOffset: 6,
				endOffset: 13,
				selectedText: "gibt es",
				language: "ru",
			},
		);
		expect(resultRu.kind).toBe("Provided");
		if (resultRu.kind === "Provided") {
			expect(resultRu.guideId).toBe("de/es-gibt");
			expect(resultRu.language).toBe("ru");
		}

		// 2. Cmd-click Explainer (`forSentenceSegment`) resolves both multi-segment unit ("gibt es") and fusion ("am").
		const cmdClickEsGibt = await t.query(api.guides.forSentenceSegment, {
			sentenceId,
			segmentIndex: 2,
			visitorId,
		});
		expect(cmdClickEsGibt).toEqual({ guideId: "de/es-gibt" });

		const cmdClickAm = await t.query(api.guides.forSentenceSegment, {
			sentenceId,
			segmentIndex: 8,
			visitorId,
		});
		expect(cmdClickAm).toEqual({
			guideId: "de/preposition-article-fusions",
		});

		const cmdClickPlain = await t.query(api.guides.forSentenceSegment, {
			sentenceId,
			segmentIndex: 0,
			visitorId,
		});
		expect(cmdClickPlain).toBeNull();
	});

	test("Tier-2b explainUsage resurfaces dismissed Guide at $0 and logs explanationDemandSignals", async () => {
		const t = createTestConvex();
		await t.action(internal.authoredCatalogSync.syncAuthoredCatalog, {});

		const visitorId = "visitor-resurface";
		await t.mutation(api.guides.dismiss, {
			guideId: "de/es-gibt",
			visitorId,
		});

		const result = await t.action(
			api.usageExplanationActions.explainUsage,
			{
				visitorId,
				language: "de",
				markedPassage: "Heute <target>gibt es</target> Kaffee.",
				surfacePattern: "gibt es",
				canonicalForm: "geben",
				family: "Lexeme",
				kind: "VERB",
			},
		);
		expect(result).toEqual({
			kind: "ResurfacedGuide",
			guideId: "de/es-gibt",
		});

		const signals = await t.run((ctx) =>
			ctx.db.query("explanationDemandSignals").collect(),
		);
		expect(signals).toHaveLength(1);
		expect(signals[0]).toMatchObject({
			language: "de",
			surfacePattern: "gibt es",
			canonicalForm: "geben",
			routeKey: "Lexeme:VERB",
			hitGuideId: "de/es-gibt",
			explanationLanguage: "en",
		});
	});
});
