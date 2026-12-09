import { afterEach, beforeEach, describe, expect, jest, test } from "bun:test";
import { api } from "../convex/_generated/api";
import {
	DEFAULT_DE_READING_LANGUAGE_LAYOUT,
	type ReadingBlockKind,
	type ReadingBlockRoute,
	type SerializedReadingBlockLayout,
} from "../shared/reading-block-layout";
import { createTestConvex, type TestConvexDb } from "./support/convex";

beforeEach(() => {
	// Scheduled work, such as Definition Text materialization, never runs here.
	jest.useFakeTimers();
});

afterEach(() => {
	jest.useRealTimers();
});

const VISITOR_ID = "visitor-1";
const VERB_ROUTE = {
	targetLanguage: "de",
	family: "Lexeme",
	kind: "VERB",
} as const satisfies ReadingBlockRoute;
const LOCUTION_ROUTE = {
	targetLanguage: "de",
	family: "Locution",
	kind: "VERB",
} as const satisfies ReadingBlockRoute;
const PUNCT_ROUTE = {
	targetLanguage: "de",
	family: "Lexeme",
	kind: "PUNCT",
} as const satisfies ReadingBlockRoute;

const {
	getFamilyKind,
	getLanguage,
	setFamilyKindBlockOrder,
	setFamilyKindBlockVisibility,
	setLanguageBlockOrder,
	setLanguageBlockVisibility,
} = api.readingBlockLayouts;

function layoutRows(
	t: TestConvexDb,
	table: "readingLanguageLayouts" | "readingFamilyKindLayouts",
) {
	return t.run((ctx) => ctx.db.query(table).collect());
}

const LANGUAGE_ORDER: ReadingBlockKind[] = [
	"Definition",
	"Relations",
	"Translations",
	"Valency",
	"PersonalAnnotation",
	"Breakdown",
];
const LOCAL_VERB_ORDER: ReadingBlockKind[] = [
	"Translations",
	"Definition",
	"Valency",
	"Relations",
	"PersonalAnnotation",
	"Breakdown",
];

describe("Reading Block layout persistence", () => {
	test("Hebrew language layout saves Paradigm order and visibility independently", async () => {
		const t = createTestConvex();
		const args = { visitorId: VISITOR_ID, targetLanguage: "he" } as const;
		await t.mutation(setLanguageBlockOrder, {
			...args,
			order: [
				"Paradigm",
				...LANGUAGE_ORDER.filter((kind) => kind !== "Breakdown"),
			],
		});
		await t.mutation(setLanguageBlockVisibility, {
			...args,
			blockKind: "Paradigm",
			visible: false,
		});
		expect(await t.query(getLanguage, args)).toEqual({
			order: [
				"Paradigm",
				...LANGUAGE_ORDER.filter((kind) => kind !== "Breakdown"),
			],
			hidden: ["Paradigm"],
		});
		expect(
			await t.query(getLanguage, { ...args, targetLanguage: "de" }),
		).toEqual({
			order: [...DEFAULT_DE_READING_LANGUAGE_LAYOUT.order],
			hidden: [...DEFAULT_DE_READING_LANGUAGE_LAYOUT.hidden],
		});
	});
	test("Hebrew route layout persists and stays separate from German", async () => {
		const t = createTestConvex();
		const route = { ...VERB_ROUTE, targetLanguage: "he" } as const;
		await t.mutation(setFamilyKindBlockOrder, {
			visitorId: VISITOR_ID,
			route,
			order: LOCAL_VERB_ORDER.filter((kind) => kind !== "Breakdown"),
		});
		expect(
			await t.query(getFamilyKind, { visitorId: VISITOR_ID, route }),
		).toEqual({
			order: LOCAL_VERB_ORDER.filter((kind) => kind !== "Breakdown"),
			hidden: [],
		});
		expect(
			await t.query(getFamilyKind, {
				visitorId: VISITOR_ID,
				route: VERB_ROUTE,
			}),
		).toEqual({
			order: [...DEFAULT_DE_READING_LANGUAGE_LAYOUT.order],
			hidden: [...DEFAULT_DE_READING_LANGUAGE_LAYOUT.hidden],
		});
		expect(await layoutRows(t, "readingFamilyKindLayouts")).toEqual([
			expect.objectContaining({
				targetLanguage: "he",
				order: LOCAL_VERB_ORDER.filter((kind) => kind !== "Breakdown"),
			}),
		]);
	});

	test("returns safe catalog defaults without materializing visitor state", async () => {
		const t = createTestConvex();

		expect<SerializedReadingBlockLayout>(
			await t.query(getLanguage, {
				visitorId: VISITOR_ID,
				targetLanguage: "de",
			}),
		).toEqual({
			order: [...DEFAULT_DE_READING_LANGUAGE_LAYOUT.order],
			hidden: [...DEFAULT_DE_READING_LANGUAGE_LAYOUT.hidden],
		});
		expect<SerializedReadingBlockLayout>(
			await t.query(getFamilyKind, {
				visitorId: VISITOR_ID,
				route: VERB_ROUTE,
			}),
		).toEqual({
			order: [...DEFAULT_DE_READING_LANGUAGE_LAYOUT.order],
			hidden: [...DEFAULT_DE_READING_LANGUAGE_LAYOUT.hidden],
		});
		expect(await layoutRows(t, "readingLanguageLayouts")).toEqual([]);
		expect(await layoutRows(t, "readingFamilyKindLayouts")).toEqual([]);
	});

	test("language order remains a fallback without materializing route availability", async () => {
		const t = createTestConvex();

		expect(
			await t.mutation(setLanguageBlockOrder, {
				visitorId: VISITOR_ID,
				targetLanguage: "de",
				order: LANGUAGE_ORDER,
			}),
		).toEqual({ order: LANGUAGE_ORDER, hidden: [] });

		expect(await layoutRows(t, "readingLanguageLayouts")).toHaveLength(1);
		expect(await layoutRows(t, "readingFamilyKindLayouts")).toEqual([]);
		for (const route of [VERB_ROUTE, LOCUTION_ROUTE, PUNCT_ROUTE]) {
			expect(
				await t.query(getFamilyKind, {
					visitorId: VISITOR_ID,
					route,
				}),
			).toEqual({ order: LANGUAGE_ORDER, hidden: [] });
		}
	});

	test("a later local edit wins only for its route and keeps facets independent", async () => {
		const t = createTestConvex();
		await t.mutation(setLanguageBlockOrder, {
			visitorId: VISITOR_ID,
			targetLanguage: "de",
			order: LANGUAGE_ORDER,
		});
		await t.mutation(setLanguageBlockVisibility, {
			visitorId: VISITOR_ID,
			targetLanguage: "de",
			blockKind: "Relations",
			visible: false,
		});

		await t.mutation(setFamilyKindBlockOrder, {
			visitorId: VISITOR_ID,
			route: VERB_ROUTE,
			order: LOCAL_VERB_ORDER,
		});
		await t.mutation(setFamilyKindBlockVisibility, {
			visitorId: VISITOR_ID,
			route: VERB_ROUTE,
			blockKind: "Relations",
			visible: true,
		});
		await t.mutation(setFamilyKindBlockVisibility, {
			visitorId: VISITOR_ID,
			route: VERB_ROUTE,
			blockKind: "Definition",
			visible: false,
		});

		expect(
			await t.query(getFamilyKind, {
				visitorId: VISITOR_ID,
				route: VERB_ROUTE,
			}),
		).toEqual({ order: LOCAL_VERB_ORDER, hidden: ["Definition"] });
		expect(
			await t.query(getFamilyKind, {
				visitorId: VISITOR_ID,
				route: LOCUTION_ROUTE,
			}),
		).toEqual({ order: LANGUAGE_ORDER, hidden: ["Relations"] });
		expect(
			await t.query(getLanguage, {
				visitorId: VISITOR_ID,
				targetLanguage: "de",
			}),
		).toEqual({ order: LANGUAGE_ORDER, hidden: ["Relations"] });
	});

	test("a later language edit replaces the matching local facet but preserves all others", async () => {
		const t = createTestConvex();
		await t.mutation(setFamilyKindBlockOrder, {
			visitorId: VISITOR_ID,
			route: VERB_ROUTE,
			order: LOCAL_VERB_ORDER,
		});
		await t.mutation(setFamilyKindBlockVisibility, {
			visitorId: VISITOR_ID,
			route: VERB_ROUTE,
			blockKind: "Definition",
			visible: false,
		});
		await t.mutation(setFamilyKindBlockVisibility, {
			visitorId: VISITOR_ID,
			route: VERB_ROUTE,
			blockKind: "Translations",
			visible: false,
		});
		expect(await layoutRows(t, "readingLanguageLayouts")).toEqual([]);
		expect(await layoutRows(t, "readingFamilyKindLayouts")).toHaveLength(1);
		expect<SerializedReadingBlockLayout>(
			await t.query(getFamilyKind, {
				visitorId: VISITOR_ID,
				route: LOCUTION_ROUTE,
			}),
		).toEqual({
			order: [...DEFAULT_DE_READING_LANGUAGE_LAYOUT.order],
			hidden: [...DEFAULT_DE_READING_LANGUAGE_LAYOUT.hidden],
		});

		await t.mutation(setLanguageBlockOrder, {
			visitorId: VISITOR_ID,
			targetLanguage: "de",
			order: LANGUAGE_ORDER,
		});
		let verb = await t.query(getFamilyKind, {
			visitorId: VISITOR_ID,
			route: VERB_ROUTE,
		});
		expect(verb).toEqual({
			order: LANGUAGE_ORDER,
			hidden: ["Definition", "Translations"],
		});

		await t.mutation(setFamilyKindBlockOrder, {
			visitorId: VISITOR_ID,
			route: VERB_ROUTE,
			order: LOCAL_VERB_ORDER,
		});
		await t.mutation(setLanguageBlockVisibility, {
			visitorId: VISITOR_ID,
			targetLanguage: "de",
			blockKind: "Definition",
			visible: true,
		});
		verb = await t.query(getFamilyKind, {
			visitorId: VISITOR_ID,
			route: VERB_ROUTE,
		});
		expect(verb).toEqual({
			order: LOCAL_VERB_ORDER,
			hidden: ["Translations"],
		});
	});

	test("rejects malformed order while route availability remains renderer-owned", async () => {
		const t = createTestConvex();

		await expect(
			t.mutation(setFamilyKindBlockOrder, {
				visitorId: VISITOR_ID,
				route: VERB_ROUTE,
				order: ["Definition", "Relations", "Definition"],
			}),
		).rejects.toThrow(
			"Reading Block order must contain configured Blocks at most once.",
		);
		await t.mutation(setFamilyKindBlockVisibility, {
			visitorId: VISITOR_ID,
			route: PUNCT_ROUTE,
			blockKind: "Relations",
			visible: false,
		});
		expect<SerializedReadingBlockLayout>(
			await t.query(getFamilyKind, {
				visitorId: VISITOR_ID,
				route: { ...VERB_ROUTE, kind: "NOT_A_KIND" },
			}),
		).toEqual({
			order: [...DEFAULT_DE_READING_LANGUAGE_LAYOUT.order],
			hidden: [...DEFAULT_DE_READING_LANGUAGE_LAYOUT.hidden],
		});
		expect(await layoutRows(t, "readingLanguageLayouts")).toEqual([]);
		expect(await layoutRows(t, "readingFamilyKindLayouts")).toHaveLength(1);
	});

	test.each(["Heading", "SourceContexts"])(
		"cannot store the pinned %s Block",
		async (anchor) => {
			const t = createTestConvex();
			const blockKind = anchor as never;

			await expect(
				t.mutation(setFamilyKindBlockOrder, {
					visitorId: VISITOR_ID,
					route: VERB_ROUTE,
					order: [blockKind, "Definition"],
				}),
			).rejects.toThrow();
			await expect(
				t.mutation(setFamilyKindBlockVisibility, {
					visitorId: VISITOR_ID,
					route: VERB_ROUTE,
					blockKind,
					visible: false,
				}),
			).rejects.toThrow();
			await expect(
				t.mutation(setLanguageBlockOrder, {
					visitorId: VISITOR_ID,
					targetLanguage: "de",
					order: [blockKind, "Definition"],
				}),
			).rejects.toThrow();
			await expect(
				t.mutation(setLanguageBlockVisibility, {
					visitorId: VISITOR_ID,
					targetLanguage: "de",
					blockKind,
					visible: false,
				}),
			).rejects.toThrow();
			expect(await layoutRows(t, "readingLanguageLayouts")).toEqual([]);
			expect(await layoutRows(t, "readingFamilyKindLayouts")).toEqual([]);
		},
	);
});
