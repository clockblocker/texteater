import { describe, expect, test } from "bun:test";
import type * as Dumling from "dumling/types";
import { api, internal } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { lemmaTableFields } from "../convex/model/occurrenceAttestations";
import { replaceAccumulatedKnowledge } from "../convex/model/shadows";
import {
	lemmaIdentityKey,
	readingIdentityKey,
} from "../server/linguisticIdentity";
import { createTestConvex, submitText } from "./support/convex";

function nounLemma<L extends "de" | "nl">(
	language: L,
	canonicalForm: string,
	gender: string,
): Dumling.Lemma<L> {
	return {
		unitKind: "Lemma",
		language,
		family: "Lexeme",
		kind: "NOUN",
		canonicalForm,
		coreFeatures: { gender },
	} as unknown as Dumling.Lemma<L>;
}

function verbLemma(
	language: "de" | "nl",
	canonicalForm: string,
	hasSepPrefix: string | null,
): Dumling.Lemma<"de"> {
	return {
		unitKind: "Lemma",
		language,
		family: "Lexeme",
		kind: "VERB",
		canonicalForm,
		coreFeatures: { hasSepPrefix },
	} as unknown as Dumling.Lemma<"de">;
}

function morphPiece(
	language: "de" | "nl",
	kind: string,
	letters: string,
	canonicalForm: string,
) {
	return {
		kind,
		letters,
		target: {
			unitKind: "Lemma",
			language,
			family: "Morpheme",
			kind,
			canonicalForm,
			coreFeatures: {},
		},
	};
}

async function seedEncounteredWord(
	t: ReturnType<typeof createTestConvex>,
	input: {
		readonly visitorId: string;
		readonly scrollId: Id<"scrolls">;
		readonly sentenceId: Id<"sentences">;
		readonly segmentId: Id<"segments">;
		readonly lemma: Dumling.Lemma;
		readonly emoji: string;
		readonly glossEn: string;
		readonly morphemes?: readonly Record<string, unknown>[];
		readonly encounteredAt?: number;
		readonly publishBreakdownAfterEncounter?: boolean;
	},
) {
	const lemmaKey = lemmaIdentityKey(input.lemma);
	const reading = {
		unitKind: "Reading" as const,
		lemma: input.lemma,
		emojiDescription: input.emoji,
	};
	const readingKey = readingIdentityKey(reading);

	const { readingId, attestationId, encounterId } = await t.run(
		async (ctx) => {
			let lemmaRow = await ctx.db
				.query("lemmas")
				.withIndex("by_lemma_key", (q) => q.eq("lemmaKey", lemmaKey))
				.unique();
			if (!lemmaRow) {
				const lemmaId = await ctx.db.insert(
					"lemmas",
					lemmaTableFields(input.lemma, lemmaKey),
				);
				lemmaRow = await ctx.db.get(lemmaId);
			}
			if (!lemmaRow) throw new Error("Failed to insert lemma");

			const readingId = await ctx.db.insert("readings", {
				readingKey,
				lemmaId: lemmaRow._id,
				emojiDescription: input.emoji,
			});
			const surfaceId = await ctx.db.insert("surfaces", {
				surfaceKey: `surface:${readingKey}`,
				lemmaId: lemmaRow._id,
				language: input.lemma.language,
				normalizedSurface: input.lemma.canonicalForm,
				spelling: { kind: "Canonical" },
				surfaceFeatures: {},
			});
			const attestationId = await ctx.db.insert("attestations", {
				surfaceId,
				readingId,
				realizationCoverage: "Full",
			});

			const knowledge = {
				translations: { en: [[{ text: input.glossEn }]] },
				...(input.morphemes && !input.publishBreakdownAfterEncounter
					? { breakdown: { morphemes: [...input.morphemes] } }
					: {}),
			};
			await replaceAccumulatedKnowledge(ctx, readingKey, knowledge, {
				status: "Full",
			});

			const encounterId = await ctx.db.insert("visitorEncounters", {
				requestId: `req:${readingKey}:${input.visitorId}`,
				visitorId: input.visitorId,
				scrollId: input.scrollId,
				sentenceId: input.sentenceId,
				segmentId: input.segmentId,
				attestationId,
				readingId,
				surfaceId,
				encounteredAt: input.encounteredAt ?? 1_700_000_000_000,
			});
			return { readingId, attestationId, encounterId };
		},
	);

	await t.mutation(internal.encounterFacets.syncForEncounters, {
		encounterIds: [encounterId],
		attestationId,
	});

	if (input.morphemes && input.publishBreakdownAfterEncounter) {
		const morphemes = input.morphemes;
		await t.run(async (ctx) => {
			await replaceAccumulatedKnowledge(
				ctx,
				readingKey,
				{
					translations: { en: [[{ text: input.glossEn }]] },
					breakdown: { morphemes: [...morphemes] },
				},
				{ status: "Full" },
			);
		});
		await t.mutation(internal.visitorMorphemeFormations.syncForReading, {
			ownerReadingKey: readingKey,
		});
	}

	return { readingId, readingKey };
}

describe("Grammar Guide Pattern Accumulator & Morpheme Hub formalCues (ADR 0061)", () => {
	test("accumulates visitor-scoped words, splits $0 exceptions, enforces outermost/POS guards, and gates skeleton vs earned slots", async () => {
		const t = createTestConvex();
		await t.action(internal.authoredCatalogSync.syncAuthoredCatalog, {});

		const { scrollId, sentenceIds, segmentIds } = await submitText(t, [
			[
				"Bierchen",
				" ",
				"Irrtum",
				" ",
				"Lehrerin",
				" ",
				"Mädchenschule",
				" ",
				"steigern",
				" ",
				"Möglichkeit",
				" ",
				"gehören",
				" ",
				"Gebirge",
			],
		]);
		const sentenceId = sentenceIds[0];
		const segs = segmentIds[0];
		if (!sentenceId || !segs) throw new Error("Expected seeded sentence");
		const segAt = (wordIdx: number) => {
			const id = segs[wordIdx * 2];
			if (!id) throw new Error(`Missing segment ${wordIdx}`);
			return id;
		};

		// 1. das Bierchen (async Beat 2/3 Breakdown arrival after Beat 1 Encounter!)
		await seedEncounteredWord(t, {
			visitorId: "visitor-a",
			scrollId,
			sentenceId,
			segmentId: segAt(0),
			lemma: nounLemma("de", "Bierchen", "Neut"),
			emoji: "🍺",
			glossEn: "little beer",
			morphemes: [
				morphPiece("de", "Root", "Bier", "Bier"),
				morphPiece("de", "Suffix", "chen", "-chen"),
				{ kind: "Ending", letters: "" },
			],
			encounteredAt: 1000,
			publishBreakdownAfterEncounter: true,
		});

		// 2. der Irrtum (genuine Masc exception under -tum usually das!)
		await seedEncounteredWord(t, {
			visitorId: "visitor-a",
			scrollId,
			sentenceId,
			segmentId: segAt(1),
			lemma: nounLemma("de", "Irrtum", "Masc"),
			emoji: "❌",
			glossEn: "mistake, error",
			morphemes: [
				morphPiece("de", "Root", "Irr", "irr"),
				morphPiece("de", "Suffix", "tum", "-tum"),
			],
			encounteredAt: 2000,
		});

		// 3. die Lehrerin (-er is INNER, -in is OUTERMOST: must light up -in Fem, NEVER -er Masc!)
		await seedEncounteredWord(t, {
			visitorId: "visitor-a",
			scrollId,
			sentenceId,
			segmentId: segAt(2),
			lemma: nounLemma("de", "Lehrerin", "Fem"),
			emoji: "👩‍🏫",
			glossEn: "female teacher",
			morphemes: [
				morphPiece("de", "Root", "Lehr", "lehr"),
				morphPiece("de", "Suffix", "er", "-er"),
				morphPiece("de", "Suffix", "in", "-in"),
			],
			encounteredAt: 3000,
		});

		// 4. die Mädchenschule (-chen is inside compound modifier: must NOT pollute -chen Neut!)
		await seedEncounteredWord(t, {
			visitorId: "visitor-a",
			scrollId,
			sentenceId,
			segmentId: segAt(3),
			lemma: nounLemma("de", "Mädchenschule", "Fem"),
			emoji: "🏫",
			glossEn: "girls' school",
			morphemes: [
				morphPiece("de", "Root", "Mäd", "Mäd"),
				morphPiece("de", "Suffix", "chen", "-chen"),
				morphPiece("de", "Root", "schul", "Schul"),
				{ kind: "Ending", letters: "e" },
			],
			encounteredAt: 4000,
		});

		// 5. steigern (VERB with -er: must NOT pollute de/gender#masc!)
		await seedEncounteredWord(t, {
			visitorId: "visitor-a",
			scrollId,
			sentenceId,
			segmentId: segAt(4),
			lemma: verbLemma("de", "steigern", null),
			emoji: "📈",
			glossEn: "increase",
			morphemes: [
				morphPiece("de", "Root", "steig", "steig"),
				morphPiece("de", "Suffix", "er", "-er"),
				{ kind: "Ending", letters: "n" },
			],
			encounteredAt: 5000,
		});

		// 6. die Möglichkeit (allomorph -keit normalizes to canonical -heit!)
		await seedEncounteredWord(t, {
			visitorId: "visitor-a",
			scrollId,
			sentenceId,
			segmentId: segAt(5),
			lemma: nounLemma("de", "Möglichkeit", "Fem"),
			emoji: "✨",
			glossEn: "possibility",
			morphemes: [
				morphPiece("de", "Root", "Möglich", "möglich"),
				morphPiece("de", "Suffix", "keit", "-keit"),
			],
			encounteredAt: 6000,
		});

		// 7. gehören (VERB ge-) vs das Gebirge (NOUN ge-)
		await seedEncounteredWord(t, {
			visitorId: "visitor-a",
			scrollId,
			sentenceId,
			segmentId: segAt(6),
			lemma: verbLemma("de", "gehören", null),
			emoji: "🏷️",
			glossEn: "belong",
			morphemes: [
				morphPiece("de", "Prefix", "ge", "ge-"),
				morphPiece("de", "Root", "hör", "hör"),
				{ kind: "Ending", letters: "en" },
			],
			encounteredAt: 7000,
		});
		await seedEncounteredWord(t, {
			visitorId: "visitor-a",
			scrollId,
			sentenceId,
			segmentId: segAt(7),
			lemma: nounLemma("de", "Gebirge", "Neut"),
			emoji: "⛰️",
			glossEn: "mountain range",
			morphemes: [
				morphPiece("de", "Prefix", "Ge", "ge-"),
				morphPiece("de", "Root", "birg", "berg"),
				{ kind: "Ending", letters: "e" },
			],
			encounteredAt: 8000,
		});

		// Check Visitor A on de/gender
		const accA = await t.query(api.guides.getMorphemeAccumulator, {
			guideId: "de/gender",
			visitorId: "visitor-a",
		});
		expect(accA).not.toBeNull();
		const neut = accA?.bands.find((b) => b.bandId === "neut");
		const fem = accA?.bands.find((b) => b.bandId === "fem");
		const masc = accA?.bands.find((b) => b.bandId === "masc");

		// Neut band: -chen (Bierchen, NO Mädchenschule!), -tum (exception Irrtum!), ge- (Gebirge, NO gehören!)
		// Plus unmet skeleton (-lein, -nis) and hidden earned (-sal -> hiddenEarnedCount === 1).
		expect(neut?.metSlotCount).toBe(3);
		expect(neut?.skeletonSlotCount).toBe(5);
		expect(neut?.hiddenEarnedCount).toBe(1);
		expect(neut?.exceptionCount).toBe(1);
		const chenSlot = neut?.slots.find((s) => s.canonicalForm === "-chen");
		expect(chenSlot?.words.map((w) => w.canonicalForm)).toEqual([
			"Bierchen",
		]);
		expect(chenSlot?.exceptions).toEqual([]);
		const tumSlot = neut?.slots.find((s) => s.canonicalForm === "-tum");
		expect(tumSlot?.words).toEqual([]);
		expect(tumSlot?.exceptions.map((w) => w.canonicalForm)).toEqual([
			"Irrtum",
		]);
		const geNeutSlot = neut?.slots.find((s) => s.canonicalForm === "ge-");
		expect(geNeutSlot?.words.map((w) => w.canonicalForm)).toEqual([
			"Gebirge",
		]);
		expect(neut?.slots.some((s) => s.canonicalForm === "-sal")).toBe(false);

		// Fem band: -in (Lehrerin) + -heit (Möglichkeit via -keit allomorph!)
		expect(fem?.metSlotCount).toBe(2);
		expect(
			fem?.slots
				.find((s) => s.canonicalForm === "-in")
				?.words.map((w) => w.canonicalForm),
		).toEqual(["Lehrerin"]);
		expect(
			fem?.slots
				.find((s) => s.canonicalForm === "-heit")
				?.words.map((w) => w.canonicalForm),
		).toEqual(["Möglichkeit"]);

		// Masc band: 0 met (neither Lehrerin nor steigern leaked into -er!)
		expect(masc?.metSlotCount).toBe(0);
		expect(masc?.exceptionCount).toBe(0);

		// Multi-tenant isolation: Visitor B sees 0 met on de/gender!
		const accB = await t.query(api.guides.getMorphemeAccumulator, {
			guideId: "de/gender",
			visitorId: "visitor-b",
		});
		const neutB = accB?.bands.find((b) => b.bandId === "neut");
		expect(neutB?.metSlotCount).toBe(0);
		expect(neutB?.totalWordCount).toBe(0);
		expect(neutB?.slots.length).toBe(5); // 5 core skeleton slots visible Day 1

		// de/participles#no-ge: gehören (VERB) lights up ge-, Gebirge (NOUN) does not!
		const partAcc = await t.query(api.guides.getMorphemeAccumulator, {
			guideId: "de/participles",
			visitorId: "visitor-a",
		});
		const noGe = partAcc?.bands.find((b) => b.bandId === "no-ge");
		expect(
			noGe?.slots
				.find((s) => s.canonicalForm === "ge-")
				?.words.map((w) => w.canonicalForm),
		).toEqual(["gehören"]);
	});

	test("Dutch nl/gender splits het vonnis as a $0 exception under -nis (usually de)", async () => {
		const t = createTestConvex();
		await t.action(internal.authoredCatalogSync.syncAuthoredCatalog, {});

		const { scrollId, sentenceIds, segmentIds } = await submitText(t, [
			["vonnis", " ", "kennis"],
		]);
		const sentenceId = sentenceIds[0];
		const segs = segmentIds[0];
		if (!sentenceId || !segs?.[0] || !segs[2]) {
			throw new Error("Expected seeded NL segments");
		}

		await seedEncounteredWord(t, {
			visitorId: "visitor-nl",
			scrollId,
			sentenceId,
			segmentId: segs[0],
			lemma: nounLemma("nl", "vonnis", "Neut"),
			emoji: "⚖️",
			glossEn: "verdict",
			morphemes: [
				morphPiece("nl", "Root", "von", "von"),
				morphPiece("nl", "Suffix", "nis", "-nis"),
			],
		});
		await seedEncounteredWord(t, {
			visitorId: "visitor-nl",
			scrollId,
			sentenceId,
			segmentId: segs[2],
			lemma: nounLemma("nl", "kennis", "Com"),
			emoji: "🧠",
			glossEn: "knowledge",
			morphemes: [
				morphPiece("nl", "Root", "ken", "ken"),
				morphPiece("nl", "Suffix", "nis", "-nis"),
			],
		});

		const nlGender = await t.query(api.guides.getMorphemeAccumulator, {
			guideId: "nl/gender",
			visitorId: "visitor-nl",
		});
		const common = nlGender?.bands.find((b) => b.bandId === "common");
		const nisSlot = common?.slots.find((s) => s.canonicalForm === "-nis");
		expect(nisSlot?.words.map((w) => w.canonicalForm)).toEqual(["kennis"]);
		expect(nisSlot?.exceptions.map((w) => w.canonicalForm)).toEqual([
			"vonnis",
		]);
	});

	test("loadHubSpokeLens projects per-sense formalCues with deep-link targets and never leaks gender cues onto verb senses", async () => {
		const t = createTestConvex();
		await t.action(internal.authoredCatalogSync.syncAuthoredCatalog, {});

		const chen = await t.query(api.lenses.getHubSpokeLens, {
			language: "de",
			canonicalForm: "-chen",
			family: "Morpheme",
			kind: "Suffix",
			visitorId: "visitor-a",
		});
		expect(chen.morphemeHeader?.formalCues).toHaveLength(1);
		expect(chen.morphemeHeader?.formalCues?.[0]).toMatchObject({
			guideId: "de/gender",
			bandId: "neut",
			certainty: "always",
			label: "always das (Neut)",
			tone: "neuter",
			target: {
				kind: "Guide",
				guideId: "de/gender",
				bandId: "neut",
			},
		});

		// -ist carries 2 distinct cues: de/gender#masc AND de/n-deklination#weak-masc
		const ist = await t.query(api.lenses.getHubSpokeLens, {
			language: "de",
			canonicalForm: "-ist",
			family: "Morpheme",
			kind: "Suffix",
			visitorId: "visitor-a",
		});
		expect(
			ist.morphemeHeader?.formalCues?.map(
				(c) => `${c.guideId}#${c.bandId}`,
			),
		).toEqual(["de/gender#masc", "de/n-deklination#weak-masc"]);

		// -er carries gender cue ONLY on Sense 1 (NOUN), zero cues on Sense 2 (VERB)
		const er = await t.query(api.lenses.getHubSpokeLens, {
			language: "de",
			canonicalForm: "-er",
			family: "Morpheme",
			kind: "Suffix",
			visitorId: "visitor-a",
		});
		expect(er.morphemeHeader?.senses?.[0]?.formalCues?.[0]).toMatchObject({
			guideId: "de/gender",
			bandId: "masc",
			label: "always der (Masc)",
		});
		expect(er.morphemeHeader?.senses?.[1]?.formalCues).toBeUndefined();
	});
});
