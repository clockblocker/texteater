import { describe, expect, test } from "bun:test";
import { api, internal } from "../convex/_generated/api";
import { insertSection, placeScroll } from "../convex/model/codex";
import {
	SHELF_SUBMISSION_KEY_PREFIX,
	STARTER_SHELF_ITEMS,
} from "../convex/starterShelfData";
import { createTestConvex, submitText } from "./support/convex";

const VISITOR = "visitor-1";

describe("starter Shelf (#1378)", () => {
	test("curated corpus covers German and Dutch with unique shelf:v1 keys", () => {
		expect(STARTER_SHELF_ITEMS).toHaveLength(4);
		const keys = STARTER_SHELF_ITEMS.map((item) => item.submissionKey);
		expect(new Set(keys).size).toBe(STARTER_SHELF_ITEMS.length);
		for (const item of STARTER_SHELF_ITEMS) {
			expect(
				item.submissionKey.startsWith(SHELF_SUBMISSION_KEY_PREFIX),
			).toBe(true);
			expect(item.title.length).toBeGreaterThan(0);
			expect(item.author.length).toBeGreaterThan(0);
			expect(item.sourceText.length).toBeGreaterThan(500);
		}
		expect(
			STARTER_SHELF_ITEMS.filter((item) => item.language === "de"),
		).toHaveLength(2);
		expect(
			STARTER_SHELF_ITEMS.filter((item) => item.language === "nl"),
		).toHaveLength(2);
	});

	test("ensureStarterShelf seeds all 4 German and Dutch works through Intake with zero paid model calls", async () => {
		const t = createTestConvex({ transactionLimits: true });

		const first = await t.mutation(api.starterShelf.ensureStarterShelf, {});
		expect(first).toEqual({ seeded: 4, total: 4 });

		const counts = await t.run(async (ctx) => ({
			sections: await ctx.db.query("sections").collect(),
			scrolls: await ctx.db.query("scrolls").collect(),
			sentences: await ctx.db.query("sentences").collect(),
			folios: await ctx.db.query("folios").collect(),
			segments: await ctx.db.query("segments").collect(),
			scheduled: await ctx.db.system
				.query("_scheduled_functions")
				.collect(),
		}));

		// De kleine Johannes has 2 chapters (1 Section + 2 placed Scrolls);
		// Vor dem Gesetz, Die Bremer Stadtmusikanten, and Saïdjah en Adinda are single Scrolls.
		expect(counts.sections).toHaveLength(1);
		expect(counts.scrolls).toHaveLength(5);
		expect(counts.sentences.length).toBeGreaterThan(50);
		expect(counts.folios.length).toBeGreaterThanOrEqual(5);
		// Zero paid model work at seed time: no Segments and no scheduled jobs.
		expect(counts.segments).toEqual([]);
		expect(counts.scheduled).toEqual([]);
		expect(
			counts.sentences.every(
				(sentence) =>
					sentence.units === undefined &&
					sentence.language === undefined,
			),
		).toBe(true);
		expect(counts.folios.every((folio) => folio.state === undefined)).toBe(
			true,
		);
	});

	test("ensureStarterShelf and seedStarterShelf are strictly idempotent and recover missing items", async () => {
		const t = createTestConvex();

		expect(
			await t.mutation(api.starterShelf.ensureStarterShelf, {}),
		).toEqual({ seeded: 4, total: 4 });

		const snapshot = () =>
			t.run(async (ctx) => ({
				sections: (await ctx.db.query("sections").collect()).length,
				scrolls: (await ctx.db.query("scrolls").collect()).length,
				sentences: (await ctx.db.query("sentences").collect()).length,
				folios: (await ctx.db.query("folios").collect()).length,
			}));
		const afterFirst = await snapshot();

		expect(
			await t.mutation(api.starterShelf.ensureStarterShelf, {}),
		).toEqual({ seeded: 0, total: 4 });
		expect(
			await t.mutation(internal.starterShelf.seedStarterShelf, {}),
		).toEqual({ seeded: 0, total: 4 });
		expect(await snapshot()).toEqual(afterFirst);

		// Removing one starter Scroll and re-running seeds only that missing item.
		const kafkaKey = STARTER_SHELF_ITEMS[0]?.submissionKey;
		if (!kafkaKey) throw new Error("Expected first starter item.");
		await t.run(async (ctx) => {
			const kafka = await ctx.db
				.query("scrolls")
				.withIndex("by_submission_key", (q) =>
					q.eq("submissionKey", kafkaKey),
				)
				.first();
			if (!kafka) throw new Error("Expected seeded Kafka Scroll.");
			const sentences = await ctx.db
				.query("sentences")
				.withIndex("by_scroll_id_and_position", (q) =>
					q.eq("scrollId", kafka._id),
				)
				.collect();
			for (const sentence of sentences) await ctx.db.delete(sentence._id);
			const folios = await ctx.db
				.query("folios")
				.withIndex("by_scroll_id_and_start", (q) =>
					q.eq("scrollId", kafka._id),
				)
				.collect();
			for (const folio of folios) await ctx.db.delete(folio._id);
			await ctx.db.delete(kafka._id);
		});

		expect(
			await t.mutation(api.starterShelf.ensureStarterShelf, {}),
		).toEqual({ seeded: 1, total: 4 });
		expect(await snapshot()).toEqual(afterFirst);
	});

	test("library.list tags Shelf entries with shelf: true and language apart from user texts and fixtures", async () => {
		const t = createTestConvex();
		await t.mutation(api.starterShelf.ensureStarterShelf, {});
		const userScroll = await submitText(t, [["Haus", "."]], {
			submissionKey: "text:v1:Haus.",
		});
		const fixtureScroll = await submitText(t, [["Baum", "."]], {
			submissionKey: "e2e:starter-shelf-check",
		});

		// A legacy Section with no explicit language field derives it from its first Scroll.
		const legacyDutch = await submitText(t, [["Water", "."]], {
			submissionKey: "text:v1:nl:Water.",
		});
		const legacySectionId = await t.run(async (ctx) => {
			await ctx.db.patch(legacyDutch.scrollId, { language: "nl" });
			const sectionId = await insertSection(ctx, { title: "Legacy NL" });
			await ctx.db.patch(sectionId, { language: undefined });
			await placeScroll(ctx, legacyDutch.scrollId, {
				sectionId,
				order: 0,
			});
			return sectionId;
		});

		const listed = await t.query(api.library.list, { visitorId: VISITOR });
		const shelfEntries = listed.filter(
			(entry) => entry.shelf === true && !entry.fixture,
		);
		const storedEntries = listed.filter(
			(entry) => !entry.shelf && !entry.fixture,
		);
		const fixtureEntries = listed.filter((entry) => entry.fixture === true);

		expect(shelfEntries).toHaveLength(4);
		expect(
			shelfEntries.filter((entry) => entry.language === "de"),
		).toHaveLength(2);
		expect(
			shelfEntries.filter((entry) => entry.language === "nl"),
		).toHaveLength(2);
		expect(
			shelfEntries.find((entry) => entry.kind === "Section"),
		).toMatchObject({
			kind: "Section",
			title: "De kleine Johannes — Frederik van Eeden",
			language: "nl",
			shelf: true,
		});
		for (const entry of shelfEntries) {
			expect(entry).not.toHaveProperty("fixture");
		}

		const userEntry = storedEntries.find(
			(entry) =>
				entry.kind === "Scroll" &&
				entry.scrollId === userScroll.scrollId,
		);
		expect(userEntry).toBeDefined();
		expect(userEntry).not.toHaveProperty("shelf");
		expect(userEntry).not.toHaveProperty("fixture");

		const legacySectionEntry = storedEntries.find(
			(entry) =>
				entry.kind === "Section" && entry.sectionId === legacySectionId,
		);
		expect(legacySectionEntry).toMatchObject({
			kind: "Section",
			language: "nl",
		});
		expect(legacySectionEntry).not.toHaveProperty("shelf");

		expect(fixtureEntries).toEqual([
			expect.objectContaining({
				kind: "Scroll",
				scrollId: fixtureScroll.scrollId,
				fixture: true,
			}),
		]);
		expect(fixtureEntries[0]).not.toHaveProperty("shelf");
	});

	test("opening a Shelf Scroll and a Shelf Section chapter returns plain Sentences and unprocessed Folios", async () => {
		const t = createTestConvex();
		await t.mutation(api.starterShelf.ensureStarterShelf, {});

		const listed = await t.query(api.library.list, { visitorId: VISITOR });
		const kafkaEntry = listed.find(
			(entry) =>
				entry.kind === "Scroll" &&
				entry.title === "Vor dem Gesetz — Franz Kafka",
		);
		if (kafkaEntry?.kind !== "Scroll") {
			throw new Error("Expected Kafka Scroll in Shelf.");
		}

		const kafkaView = await t.query(api.scrollViews.get, {
			scrollId: kafkaEntry.scrollId,
			visitorId: VISITOR,
		});
		expect(kafkaView).not.toBeNull();
		expect(kafkaView?.language).toBe("de");
		expect(kafkaView?.sentences).toEqual([]);
		expect(kafkaView?.folios?.length).toBeGreaterThanOrEqual(1);
		expect(
			kafkaView?.folios?.every((folio) => folio.state === "Unprocessed"),
		).toBe(true);
		const firstPage = kafkaView?.pages?.[0];
		if (!firstPage)
			throw new Error("Expected reader pages on Shelf Scroll.");
		const kafkaSentences = await t.query(api.scrollViews.page, {
			scrollId: kafkaEntry.scrollId,
			visitorId: VISITOR,
			start: firstPage.start,
			end: firstPage.end,
		});
		expect(kafkaSentences?.[0]?.stitchedText).toBe(
			"Vor dem Gesetz steht ein Türhüter.",
		);
		expect(kafkaSentences?.every((sentence) => sentence.plain)).toBe(true);
		expect(
			kafkaSentences?.every((sentence) => sentence.segments.length === 0),
		).toBe(true);

		// Multi-chapter Dutch Shelf Section opens into a 2-chapter Codex.
		const johannesEntry = listed.find(
			(entry) =>
				entry.kind === "Section" &&
				entry.title === "De kleine Johannes — Frederik van Eeden",
		);
		if (johannesEntry?.kind !== "Section") {
			throw new Error("Expected De kleine Johannes Section in Shelf.");
		}
		const codex = await t.query(api.library.codex, {
			sectionId: johannesEntry.sectionId,
			visitorId: VISITOR,
		});
		expect(codex?.entries.map(({ kind, title }) => [kind, title])).toEqual([
			["Scroll", "Hoofdstuk 1"],
			["Scroll", "Hoofdstuk 2"],
		]);
		const chapter1 = codex?.entries[0];
		if (chapter1?.kind !== "Scroll") {
			throw new Error("Expected Hoofdstuk 1 Scroll in Codex.");
		}
		const chapter1View = await t.query(api.scrollViews.get, {
			scrollId: chapter1.scrollId,
			visitorId: VISITOR,
		});
		expect(chapter1View?.language).toBe("nl");
		expect(chapter1View?.folios?.length).toBeGreaterThanOrEqual(1);
		expect(chapter1View?.folios?.[0]?.state).toBe("Unprocessed");
		const chapter1PageRange = chapter1View?.pages?.[0];
		if (!chapter1PageRange) {
			throw new Error("Expected reader pages on Hoofdstuk 1.");
		}
		const chapter1Sentences = await t.query(api.scrollViews.page, {
			scrollId: chapter1.scrollId,
			visitorId: VISITOR,
			start: chapter1PageRange.start,
			end: chapter1PageRange.end,
		});
		expect(chapter1Sentences?.[0]?.stitchedText).toBe("Hoofdstuk 1");
		expect(chapter1Sentences?.[1]?.stitchedText).toBe(
			"Ik zal u iets van de kleine Johannes vertellen.",
		);
		expect(chapter1Sentences?.every((sentence) => sentence.plain)).toBe(
			true,
		);
	});
});
