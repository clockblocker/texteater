import { describe, expect, test } from "bun:test";
import { api, internal } from "../convex/_generated/api";
import { convexAuthoredCatalogPort } from "../convex/model/authoredCatalog";
import { inMemoryAuthoredCatalogPort } from "../server/inMemoryAuthoredCatalog";
import { createTestConvex } from "./support/convex";

describe("Convex Authored Guides sync, queries, and visitorGuideStates (#1417)", () => {
	test("syncAuthoredCatalog populates guides, guideTriggers, and usageTips with Convex/in-memory parity", async () => {
		const t = createTestConvex();
		const synced = await t.action(
			internal.authoredCatalogSync.syncAuthoredCatalog,
			{},
		);
		expect(synced.synced).toBe(true);
		expect(synced.counts.guides).toBe(18);
		expect(synced.counts.guideTriggers).toBeGreaterThanOrEqual(20);

		const mem = inMemoryAuthoredCatalogPort();
		const [dbGuide, memGuide, dbTriggers, memTriggers] = await t.run(
			async (ctx) => {
				const db = convexAuthoredCatalogPort(ctx);
				return Promise.all([
					db.guideById("de/es-gibt"),
					mem.guideById("de/es-gibt"),
					db.guideTriggersByKey("lemma:de:Lexeme:VERB:geben"),
					mem.guideTriggersByKey("lemma:de:Lexeme:VERB:geben"),
				]);
			},
		);
		expect(dbGuide).toEqual(memGuide);
		expect(dbTriggers).toEqual(memTriggers);
	});

	test("guides.get, guides.listForLanguage, Same-Scroll-Burn-proof recordSeen, dismiss, and reopen", async () => {
		const t = createTestConvex();
		await t.action(internal.authoredCatalogSync.syncAuthoredCatalog, {});

		const visitorId = "visitor-guides-test";
		const detail = await t.query(api.guides.get, {
			guideId: "de/es-gibt",
			visitorId,
		});
		expect(detail).not.toBeNull();
		expect(detail?.locale).toBe("en");
		expect(detail?.status).toBe("New");
		expect(detail?.seenCount).toBe(0);
		expect(detail?.relatedGuides.length).toBeGreaterThanOrEqual(1);

		// Switch visitor's explanationLanguage to Russian
		const currentSettings = await t.query(api.knowledgeSettings.get, {
			visitorId,
		});
		await t.mutation(api.knowledgeSettings.update, {
			visitorId,
			settings: { ...currentSettings, explanationLanguage: "ru" },
		});
		const ruDetail = await t.query(api.guides.get, {
			guideId: "de/es-gibt",
			visitorId,
		});
		expect(ruDetail?.locale).toBe("ru");
		expect(ruDetail?.oneLiner).toContain("Akkusativ");

		// Create a scroll to verify Same-Scroll-Burn protection
		const scrollId = await t.run(async (ctx) =>
			ctx.db.insert("scrolls", {
				title: "Test Scroll",
				language: "de",
				submissionKey: "test:guides-scroll",
				sourceText: "Es gab viele Könige.",
				owner: visitorId,
			}),
		);
		const seen1 = await t.mutation(api.guides.recordSeen, {
			guideId: "de/es-gibt",
			scrollId,
			visitorId,
		});
		expect(seen1).toEqual({ status: "Seen", seenCount: 1 });
		// Repeated click in same Scroll does NOT burn seenCount
		const seen2 = await t.mutation(api.guides.recordSeen, {
			guideId: "de/es-gibt",
			scrollId,
			visitorId,
		});
		expect(seen2).toEqual({ status: "Seen", seenCount: 1 });

		// Explicit mastery dismiss ("Got it ✓")
		await t.mutation(api.guides.dismiss, {
			guideId: "de/es-gibt",
			visitorId,
		});
		// Seeing again never downgrades Dismissed -> Seen
		const afterDismiss = await t.mutation(api.guides.recordSeen, {
			guideId: "de/es-gibt",
			visitorId,
		});
		expect(afterDismiss.status).toBe("Dismissed");

		// Reopen flips to Reopened
		await t.mutation(api.guides.reopen, {
			guideId: "de/es-gibt",
			visitorId,
		});
		const list = await t.query(api.guides.listForLanguage, {
			language: "de",
			visitorId,
		});
		expect(list.length).toBe(18);
		expect(list.find((g) => g.guideId === "de/es-gibt")?.status).toBe(
			"Reopened",
		);
	});
});
