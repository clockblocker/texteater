import { describe, expect, test } from "bun:test";
import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";
import { api, internal } from "../convex/_generated/api";
import { lemmaTableFields } from "../convex/model/occurrenceAttestations";
import { replaceAccumulatedKnowledge } from "../convex/model/shadows";
import { loadBreakdownView } from "../convex/modules/notes/breakdown";
import { loadShadowNote } from "../convex/modules/notes/shadowNote";
import {
	lemmaIdentityKey,
	readingIdentityKey,
} from "../server/linguisticIdentity";
import { createTestConvex } from "./support/convex";

function deLexemeLemma(
	canonicalForm: string,
	kind: Dumling.Kind<"de", "Lexeme"> = "NOUN",
	coreFeatures: Record<string, unknown> = { gender: "Masc" },
): Dumling.Lemma<"de", "Lexeme"> {
	return {
		unitKind: "Lemma",
		language: "de",
		family: "Lexeme",
		kind,
		canonicalForm,
		coreFeatures,
	} as Dumling.Lemma<"de", "Lexeme">;
}

function deReading(
	lemma: Dumling.Lemma<"de">,
	emojiDescription: string,
): Dumling.Reading<"de"> {
	return {
		unitKind: "Reading",
		lemma,
		emojiDescription,
	} as Dumling.Reading<"de">;
}

async function seedReading(
	t: ReturnType<typeof createTestConvex>,
	lemma: Dumling.Lemma<"de">,
	emoji: string,
	knowledge: Record<string, unknown>,
) {
	const lemmaKey = lemmaIdentityKey(lemma);
	const reading = deReading(lemma, emoji);
	const readingKey = readingIdentityKey(reading);
	return t.run(async (ctx) => {
		let lemmaRow = await ctx.db
			.query("lemmas")
			.withIndex("by_lemma_key", (q) => q.eq("lemmaKey", lemmaKey))
			.unique();
		if (!lemmaRow) {
			const lemmaId = await ctx.db.insert(
				"lemmas",
				lemmaTableFields(lemma, lemmaKey),
			);
			lemmaRow = await ctx.db.get(lemmaId);
		}
		if (!lemmaRow) throw new Error("Failed to insert lemma");
		const existingDict = await ctx.db
			.query("dictionaryLemmas")
			.withIndex("by_lemma_id", (q) => q.eq("lemmaId", lemmaRow._id))
			.unique();
		if (!existingDict) {
			await ctx.db.insert("dictionaryLemmas", { lemmaId: lemmaRow._id });
		}
		const readingId = await ctx.db.insert("readings", {
			readingKey,
			lemmaId: lemmaRow._id,
			emojiDescription: emoji,
		});
		await ctx.db.insert("readingEntries", {
			readingId,
			record: { attestedTranslations: [], notes: "", knowledge },
		});
		await replaceAccumulatedKnowledge(ctx, readingKey, knowledge, {
			status: "Full",
		});
		return { lemmaId: lemmaRow._id, readingId, readingKey, reading };
	});
}

describe("Ticket #1464: Enriched loadBreakdownView & Unified Tier A / Tier B Hubs", () => {
	test("loadBreakdownView resolves Tier A Authored morphemes (incl. synthesized ∅ & POS-filtered -er), Tier B Roots, and Tier C 1-Reading/multi-Reading/Ambiguous Lexemes", async () => {
		const t = createTestConvex();
		await t.action(internal.authoredCatalogSync.syncAuthoredCatalog, {});

		// 1. Meteoritenhagel: unmet Meteorit + authored -en- + unmet Hagel + synthesized ∅ ending
		const meteorKnowledge: Dumrel.ReadingKnowledge = {
			breakdown: {
				constituents: [
					{
						letters: "Meteorit",
						target: {
							language: "de",
							family: "Lexeme",
							kind: "NOUN",
							canonicalForm: "Meteorit",
						},
					},
					{
						letters: "en",
						target: {
							language: "de",
							family: "Morpheme",
							kind: "Interfix",
							canonicalForm: "-en-",
						},
					},
					{
						letters: "hagel",
						target: {
							language: "de",
							family: "Lexeme",
							kind: "NOUN",
							canonicalForm: "Hagel",
						},
					},
				],
			},
		};
		const meteor = await seedReading(
			t,
			deLexemeLemma("Meteoritenhagel", "NOUN", { gender: "Masc" }),
			"☄️",
			meteorKnowledge as unknown as Record<string, unknown>,
		);

		const meteorView = await t.run((ctx) =>
			loadBreakdownView(ctx, meteor.reading, meteorKnowledge, {
				visitorId: "v-1",
				explanationLanguage: "en",
			}),
		);
		expect(meteorView?.constituents).toHaveLength(3);
		expect(meteorView?.constituents?.[0]?.target?.state).toBe("Unmet");
		expect(meteorView?.constituents?.[0]?.target?.link?.kind).toBe(
			"Shadow",
		);
		// `-en-` is Tier A Authored -> Hub Lens at $0!
		const enConstituent = meteorView?.constituents?.[1]?.target;
		expect(enConstituent?.state).toBe("Authored");
		expect(enConstituent?.gloss).toContain("linking element");
		expect(enConstituent?.link).toMatchObject({
			kind: "Lens",
			lensKind: "hub",
			language: "de",
			family: "Morpheme",
			formKind: "Interfix",
			canonicalForm: "-en-",
		});
		// Unsplit `Meteorit` and `hagel` remain Chunk pieces with Shadow links
		expect(meteorView?.morphemes?.map((m) => m.kind)).toEqual([
			"Chunk",
			"Interfix",
			"Chunk",
		]);

		// 2. Polysemous `-er` suffix filters gloss by owner POS (`VERB` steigern vs `NOUN` Lehrer)
		const steigernKnowledge: Dumrel.ReadingKnowledge = {
			breakdown: {
				morphemes: [
					{
						letters: "steig",
						target: {
							language: "de",
							family: "Morpheme",
							kind: "Root",
							canonicalForm: "steig",
						},
					},
					{
						letters: "er",
						target: {
							language: "de",
							family: "Morpheme",
							kind: "Suffix",
							canonicalForm: "-er",
						},
					},
					{
						letters: "n",
						target: {
							language: "de",
							family: "Morpheme",
							kind: "Ending",
							canonicalForm: "-en",
						},
					},
				],
			},
		};
		const lehrerKnowledge: Dumrel.ReadingKnowledge = {
			breakdown: {
				constituents: [
					{
						letters: "Lehr",
						target: {
							language: "de",
							family: "Lexeme",
							kind: "VERB",
							canonicalForm: "lehren",
						},
					},
					{
						letters: "er",
						target: {
							language: "de",
							family: "Morpheme",
							kind: "Suffix",
							canonicalForm: "-er",
						},
					},
				],
			},
		};
		const [steigernView, lehrerView] = await t.run((ctx) =>
			Promise.all([
				loadBreakdownView(
					ctx,
					deReading(
						deLexemeLemma("steigern", "VERB", {
							hasSepPrefix: null,
						}),
						"📈",
					),
					steigernKnowledge,
					{ explanationLanguage: "en" },
				),
				loadBreakdownView(
					ctx,
					deReading(
						deLexemeLemma("Lehrer", "NOUN", { gender: "Masc" }),
						"👩‍🏫",
					),
					lehrerKnowledge,
					{ explanationLanguage: "en" },
				),
			]),
		);
		const verbEr = steigernView?.morphemes?.[1]?.target;
		const nounEr = lehrerView?.constituents?.[1]?.target;
		expect(verbEr?.morphemeMeta?.derivedPos).toBe("VERB");
		expect(verbEr?.gloss).toContain("verb");
		expect(nounEr?.morphemeMeta?.derivedPos).toBe("NOUN");
		expect(nounEr?.morphemeMeta?.derivedGender).toBe("Masc");
		expect(nounEr?.gloss).toContain("agent");
		// Synthesized `∅` ending on `Lehrer` (not interned in `shadows`) is NEVER a dead null link!
		const zeroEnding = lehrerView?.morphemes?.find((m) => m.letters === "");
		expect(zeroEnding?.kind).toBe("Ending");
		expect(zeroEnding?.target?.state).toBe("Authored");
		expect(zeroEnding?.target?.morphemeMeta?.showFormations).toBe(false);
		expect(zeroEnding?.target?.link).toMatchObject({
			kind: "Lens",
			lensKind: "hub",
			formKind: "Ending",
			canonicalForm: "∅",
		});

		// 3. Tier C: 1-Reading -> direct Reading link; 2-Reading -> Lemma link; homograph Shadow -> Ambiguous
		const arztLemma = deLexemeLemma("Arzt", "NOUN", { gender: "Masc" });
		const arztSeed = await seedReading(t, arztLemma, "🩺", {
			translations: { en: [[{ kind: "Text", text: "doctor" }]] },
		});
		const bankLemma = deLexemeLemma("Bank", "NOUN", { gender: "Fem" });
		await seedReading(t, bankLemma, "🏦", {
			translations: { en: [[{ kind: "Text", text: "bank" }]] },
		});
		const bank2 = await seedReading(t, bankLemma, "🪑", {
			translations: { en: [[{ kind: "Text", text: "bench" }]] },
		});
		const derSee = deLexemeLemma("See", "NOUN", { gender: "Masc" });
		const derSeeSeed = await seedReading(t, derSee, "🏞", {
			translations: { en: [[{ kind: "Text", text: "lake" }]] },
			breakdown: {
				morphemes: [
					{
						letters: "See",
						target: {
							language: "de",
							family: "Morpheme",
							kind: "Root",
							canonicalForm: "see",
						},
					},
				],
			},
		});

		const mixedKnowledge: Dumrel.ReadingKnowledge = {
			breakdown: {
				constituents: [
					{ letters: "Arzt", target: arztLemma },
					{ letters: "bank", target: bankLemma },
					{
						letters: "see",
						target: {
							language: "de",
							family: "Lexeme",
							kind: "NOUN",
							canonicalForm: "See",
						},
					},
				],
			},
		};
		const mixedSeed = await seedReading(
			t,
			deLexemeLemma("Arztbanksee", "NOUN", { gender: "Masc" }),
			"🧪",
			mixedKnowledge as unknown as Record<string, unknown>,
		);

		const mixedView = await t.run((ctx) =>
			loadBreakdownView(ctx, mixedSeed.reading, mixedKnowledge, {
				visitorId: "v-1",
				explanationLanguage: "en",
			}),
		);
		const arztTarget = mixedView?.constituents?.[0]?.target;
		const bankTarget = mixedView?.constituents?.[1]?.target;
		const seeTarget = mixedView?.constituents?.[2]?.target;
		// 1-Reading Lemma opens Reading directly!
		expect(arztTarget?.state).toBe("Resolved");
		expect(arztTarget?.gender).toBe("Masc");
		expect(arztTarget?.gloss).toBe("doctor");
		expect(arztTarget?.isEncountered).toBe(false);
		expect(arztTarget?.link).toEqual({
			kind: "Reading",
			readingId: arztSeed.readingId,
			lemmaId: arztSeed.lemmaId,
		});
		// 2-Reading Lemma opens Lemma Note!
		expect(bankTarget?.state).toBe("Resolved");
		expect(bankTarget?.link).toEqual({
			kind: "Lemma",
			lemmaId: bank2.lemmaId,
		});
		// Unbound homograph-risk Shadow (`See`) is Ambiguous, never silently auto-bound to `der See`!
		expect(seeTarget?.state).toBe("Ambiguous");
		expect(seeTarget?.candidateCount).toBe(1);
		expect(seeTarget?.link?.kind).toBe("Shadow");
		// And `loadPartSources` did NOT walk `der See`'s breakdown into `Arztbanksee` (stays unsplit Chunk)!
		const seeMorpheme = mixedView?.morphemes?.find(
			(m) => m.letters.toLowerCase() === "see",
		);
		expect(seeMorpheme?.kind).toBe("Chunk");

		// Shadow Note inspection for `See` surfaces enriched candidate gender, gloss, and directReadingId
		if (seeTarget?.link?.kind === "Shadow") {
			const seeShadowId = seeTarget.link.shadowId;
			const shadowNote = await t.run((ctx) =>
				loadShadowNote(ctx, seeShadowId),
			);
			expect(shadowNote?.inspection.candidates[0]).toMatchObject({
				lemmaId: derSeeSeed.lemmaId,
				gender: "Masc",
				gloss: "lake",
				emojiDescription: "🏞",
				readingCount: 1,
				directReadingId: derSeeSeed.readingId,
			});
		}
	});

	test("getHubSpokeLens serves multi-sense Tier A Hubs (with parts, guide title, showFormations) and Tier B Root Hubs", async () => {
		const t = createTestConvex();
		await t.action(internal.authoredCatalogSync.syncAuthoredCatalog, {});

		const hinausHub = await t.query(api.lenses.getHubSpokeLens, {
			language: "de",
			canonicalForm: "hinaus-",
			family: "Morpheme",
			kind: "Prefix",
			visitorId: "v-1",
		});
		expect(hinausHub.defaultHeadedness).toBe("rightmost");
		expect(
			hinausHub.morphemeHeader?.parts?.map((p) => p.canonicalForm),
		).toEqual(["hin-", "aus-"]);
		expect(hinausHub.morphemeHeader?.seeGuideId).toBe("de/separable-verbs");
		expect(hinausHub.morphemeHeader?.seeGuideTitle).toBeDefined();

		// Ending `-en` suppresses formations cleanly (`showFormations: false`)
		const endingHub = await t.query(api.lenses.getHubSpokeLens, {
			language: "de",
			canonicalForm: "-en",
			family: "Morpheme",
			kind: "Ending",
			visitorId: "v-1",
		});
		expect(endingHub.morphemeHeader?.showFormations).toBe(false);
		expect(endingHub.morphemeHeader?.allomorphs).toEqual(["-n"]);
		expect(endingHub.formations).toEqual([]);

		// Tier B Root Hub for `spann`: baseLexeme `spannen` + Hop 2 `entspannen` + stored Root explanation
		const spannenLemma = deLexemeLemma("spannen", "VERB", {
			hasSepPrefix: null,
		});
		await seedReading(t, spannenLemma, "🏹", {
			translations: { en: [[{ kind: "Text", text: "to stretch" }]] },
			breakdown: {
				morphemes: [
					{
						letters: "spann",
						target: {
							language: "de",
							family: "Morpheme",
							kind: "Root",
							canonicalForm: "spann",
						},
					},
					{
						letters: "en",
						target: {
							language: "de",
							family: "Morpheme",
							kind: "Ending",
							canonicalForm: "-en",
						},
					},
				],
			},
		});
		await seedReading(
			t,
			deLexemeLemma("entspannen", "VERB", { hasSepPrefix: null }),
			"🧘",
			{
				translations: { en: [[{ kind: "Text", text: "to relax" }]] },
				breakdown: {
					constituents: [
						{
							letters: "ent",
							target: {
								language: "de",
								family: "Morpheme",
								kind: "Prefix",
								canonicalForm: "ent-",
							},
						},
						{ letters: "spannen", target: spannenLemma },
					],
				},
			},
		);
		await seedReading(
			t,
			{
				unitKind: "Lemma",
				language: "de",
				family: "Morpheme",
				kind: "Root",
				canonicalForm: "spann",
				coreFeatures: {},
			} as Dumling.Lemma<"de", "Morpheme">,
			"🧵",
			{
				translations: {
					en: [[{ kind: "Text", text: "tension / stretch" }]],
				},
				definition:
					"Germanic verbal root expressing pulling taut or spanning.",
			},
		);

		const spannHub = await t.query(api.lenses.getHubSpokeLens, {
			language: "de",
			canonicalForm: "spann",
			family: "Morpheme",
			kind: "Root",
			visitorId: "v-1",
		});
		expect(spannHub.rootHeader?.rootFamilyModel).toBe("concatenative");
		expect(spannHub.rootHeader?.storedReadings).toHaveLength(1);
		expect(spannHub.rootHeader?.storedReadings[0]?.gloss).toBe(
			"tension / stretch",
		);
		expect(
			spannHub.rootHeader?.baseLexemes.map((b) => b.canonicalForm),
		).toEqual(["spannen"]);
		expect(
			spannHub.formations.flatMap((g) =>
				g.formations.map((f) => f.canonicalForm),
			),
		).toEqual(["entspannen"]);
		expect(spannHub.totalCount).toBe(2);
	});
});
