import { describe, expect, test } from "bun:test";
import {
	extractTextFile,
	parseScroll,
	splitScroll,
	stitchedText,
} from "dumgen";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { api, internal } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { insertSection, placeScroll } from "../convex/model/codex";
import { buildStarterScroll, shelfDisplayTitle } from "../convex/starterShelf";
import {
	SHELF_SUBMISSION_KEY_PREFIX,
	STARTER_SHELF_ITEMS,
	STARTER_SHELF_KEY_PREFIX,
} from "../convex/starterShelfData";
import { planTextFile } from "../server/textFileIntake";
import { type CodexEntry, CodexEntryList } from "../src/views/codex-entries";
import { STARTER_SHELF_COUNT } from "../src/views/library-view";
import { createTestConvex, submitText } from "./support/convex";

const VISITOR = "visitor-1";
const encoder = new TextEncoder();

describe("starter Shelf (#1378)", () => {
	test("curated corpus covers German and Dutch with unique shelf:v1 keys and prose continuity", () => {
		expect(STARTER_SHELF_ITEMS).toHaveLength(STARTER_SHELF_COUNT);
		expect(
			STARTER_SHELF_KEY_PREFIX.startsWith(SHELF_SUBMISSION_KEY_PREFIX),
		).toBe(true);
		const keys = STARTER_SHELF_ITEMS.map((item) => item.submissionKey);
		expect(new Set(keys).size).toBe(STARTER_SHELF_ITEMS.length);
		for (const item of STARTER_SHELF_ITEMS) {
			expect(
				item.submissionKey.startsWith(STARTER_SHELF_KEY_PREFIX),
			).toBe(true);
			expect(item.title.length).toBeGreaterThan(0);
			expect(item.author.length).toBeGreaterThan(0);
			const totalChars = item.scrolls
				.map((scroll) => buildStarterScroll(scroll).sourceText.length)
				.reduce((sum, length) => sum + length, 0);
			expect(totalChars).toBeGreaterThan(500);
		}
		expect(
			STARTER_SHELF_ITEMS.filter((item) => item.language === "de"),
		).toHaveLength(2);
		expect(
			STARTER_SHELF_ITEMS.filter((item) => item.language === "nl"),
		).toHaveLength(2);

		// De kleine Johannes introduces Presto in Hoofdstuk 1 before Hoofdstuk 2 references him.
		const johannes = STARTER_SHELF_ITEMS.find((item) =>
			item.submissionKey.endsWith("de-kleine-johannes"),
		);
		expect(johannes?.scrolls).toHaveLength(2);
		const chapter1 = johannes?.scrolls[0];
		const chapter2 = johannes?.scrolls[1];
		if (!chapter1 || !chapter2) {
			throw new Error("Expected two chapters on De kleine Johannes.");
		}
		expect(buildStarterScroll(chapter1).sourceText).toContain("Presto");
		expect(buildStarterScroll(chapter2).sourceText).toContain("Presto");
	});

	test("pre-split starter Shelf data matches extractTextFile, splitScroll, and planTextFile output", () => {
		for (const item of STARTER_SHELF_ITEMS) {
			const displayTitle = shelfDisplayTitle(item);
			const rawText = item.scrolls
				.map((scroll) => buildStarterScroll(scroll).sourceText)
				.join("\n\n");
			const file = {
				name: `${displayTitle}.txt`,
				bytes: encoder.encode(rawText),
				mimeType: "text/plain",
			};

			const extracted = extractTextFile(file);
			const planned = planTextFile(file);
			expect(planned.kind).toBe("Planned");
			if (planned.kind !== "Planned") continue;

			expect(extracted.contents).toHaveLength(1);
			expect(planned.plan.sections).toEqual([
				{ title: displayTitle, parent: null, order: 0 },
			]);
			expect(planned.plan.scrolls).toHaveLength(item.scrolls.length);

			for (const [index, rawScroll] of item.scrolls.entries()) {
				const built = buildStarterScroll(rawScroll);
				const plannedScroll = planned.plan.scrolls[index];
				if (!plannedScroll) {
					throw new Error(
						`Missing planned scroll ${index} for ${item.submissionKey}`,
					);
				}

				expect(parseScroll(built.extractedText)).toEqual(
					plannedScroll.extractedText,
				);
				expect(built.title).toBe(plannedScroll.title);
				expect(built.sourceText).toBe(plannedScroll.sourceText);
				expect(built.sentences).toEqual(plannedScroll.sentences);
				expect(plannedScroll.sceneBreaks).toEqual([]);

				const splitSentences = splitScroll(
					built.extractedText,
				).paragraphs.flatMap((paragraph) =>
					paragraph.sentences.map(stitchedText),
				);
				expect(
					built.sentences.map((sentence) => sentence.stitchedText),
				).toEqual(splitSentences);
			}
		}
	});

	test("ensureStarterShelf seeds all 4 German and Dutch works with zero paid model calls", async () => {
		const t = createTestConvex({ transactionLimits: true });

		const first = await t.mutation(api.starterShelf.ensureStarterShelf, {});
		expect(first).toEqual({
			seeded: STARTER_SHELF_COUNT,
			total: STARTER_SHELF_COUNT,
		});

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

	test("library.list tags Shelf entries, resolves nested legacy Section language, and never evicts Shelf past 100 entries", async () => {
		const t = createTestConvex();
		await t.mutation(api.starterShelf.ensureStarterShelf, {});
		const userScroll = await submitText(t, [["Haus", "."]], {
			submissionKey: "text:v1:Haus.",
		});
		const fixtureScroll = await submitText(t, [["Baum", "."]], {
			submissionKey: "e2e:starter-shelf-check",
		});

		// A nested legacy Section (Book -> Empty Front + Part 1 -> SubPart -> Dutch Scroll)
		// with no explicit language field derives "nl" recursively; an empty one stays undefined.
		const legacyDutch = await submitText(t, [["Water", "."]], {
			submissionKey: "text:v1:nl:Water.",
		});
		const { nestedLegacySectionId, emptyLegacySectionId } = await t.run(
			async (ctx) => {
				await ctx.db.patch(legacyDutch.scrollId, { language: "nl" });
				const bookId = await insertSection(ctx, {
					title: "Nested Legacy NL",
				});
				const emptyFrontId = await insertSection(ctx, {
					title: "Empty Front",
					placement: { sectionId: bookId, order: 0 },
				});
				const partId = await insertSection(ctx, {
					title: "Part 1",
					placement: { sectionId: bookId, order: 1 },
				});
				const subPartId = await insertSection(ctx, {
					title: "SubPart A",
					placement: { sectionId: partId, order: 0 },
				});
				for (const id of [bookId, emptyFrontId, partId, subPartId]) {
					await ctx.db.patch(id, { language: undefined });
				}
				await placeScroll(ctx, legacyDutch.scrollId, {
					sectionId: subPartId,
					order: 0,
				});

				const emptyBookId = await insertSection(ctx, {
					title: "Empty Legacy",
				});
				const emptyChildId = await insertSection(ctx, {
					title: "Empty Child",
					placement: { sectionId: emptyBookId, order: 0 },
				});
				await ctx.db.patch(emptyBookId, { language: undefined });
				await ctx.db.patch(emptyChildId, { language: undefined });
				return {
					nestedLegacySectionId: bookId,
					emptyLegacySectionId: emptyBookId,
				};
			},
		);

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
			title: "De kleine Johannes (Fragment) — Frederik van Eeden",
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

		expect(
			storedEntries.find(
				(entry) =>
					entry.kind === "Section" &&
					entry.sectionId === nestedLegacySectionId,
			),
		).toMatchObject({ kind: "Section", language: "nl" });
		const emptyLegacyEntry = storedEntries.find(
			(entry) =>
				entry.kind === "Section" &&
				entry.sectionId === emptyLegacySectionId,
		);
		expect(emptyLegacyEntry).toBeDefined();
		expect(emptyLegacyEntry?.language).toBeUndefined();

		expect(fixtureEntries).toEqual([
			expect.objectContaining({
				kind: "Scroll",
				scrollId: fixtureScroll.scrollId,
				fixture: true,
			}),
		]);
		expect(fixtureEntries[0]).not.toHaveProperty("shelf");

		// Creating > 100 newer loose Scrolls and > 100 top-level Sections never evicts Shelf entries.
		await t.run(async (ctx) => {
			for (let index = 0; index < 105; index += 1) {
				await ctx.db.insert("scrolls", {
					language: "de",
					submissionKey: `text:v1:bulk-${index}`,
					sourceText: `Satz ${index}.`,
				});
				await insertSection(ctx, {
					title: `AAA Bulk ${String(index).padStart(3, "0")}`,
					language: "de",
				});
			}
		});

		const afterBulk = await t.query(api.library.list, {
			visitorId: VISITOR,
		});
		const bulkShelf = afterBulk.filter(
			(entry) => entry.shelf === true && !entry.fixture,
		);
		expect(bulkShelf).toHaveLength(4);
		const bulkScrollIds = afterBulk
			.filter((entry) => entry.kind === "Scroll")
			.map((entry) => entry.scrollId);
		expect(new Set(bulkScrollIds).size).toBe(bulkScrollIds.length);
		const bulkSectionIds = afterBulk
			.filter((entry) => entry.kind === "Section")
			.map((entry) => entry.sectionId);
		expect(new Set(bulkSectionIds).size).toBe(bulkSectionIds.length);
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
				entry.title ===
					"De kleine Johannes (Fragment) — Frederik van Eeden",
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

	test("CodexEntryList renders language badge on Section entries when language is defined", () => {
		const entries: readonly CodexEntry[] = [
			{
				kind: "Section",
				sectionId: "section-nl" as Id<"sections">,
				language: "nl",
				title: "De kleine Johannes (Fragment) — Frederik van Eeden",
				status: "NotStarted",
				shelf: true,
			},
			{
				kind: "Section",
				sectionId: "section-unlabeled" as Id<"sections">,
				title: "Legacy Without Language",
				status: "InProgress",
			},
			{
				kind: "Scroll",
				scrollId: "scroll-de" as Id<"scrolls">,
				language: "de",
				title: "Vor dem Gesetz — Franz Kafka",
				preview: "Vor dem Gesetz — Franz Kafka",
				createdAt: 1,
				status: "NotStarted",
				shelf: true,
			},
		];

		const markup = renderToStaticMarkup(
			createElement(CodexEntryList, { entries, onOpen: () => {} }),
		);
		expect(markup).toContain(
			'<abbr data-slot="scroll-language" title="Dutch" aria-label="Dutch" class="uppercase no-underline">nl</abbr>',
		);
		expect(markup).toContain(
			'<abbr data-slot="scroll-language" title="German" aria-label="German" class="uppercase no-underline">de</abbr>',
		);
		// Exactly two language badges (one for the nl Section, one for the de Scroll, none for unlabeled Section).
		expect(markup.match(/data-slot="scroll-language"/gu)).toHaveLength(2);
	});
});
