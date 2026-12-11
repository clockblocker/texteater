import { describe, expect, test } from "bun:test";
import { api, internal } from "../convex/_generated/api";
import { convexAuthoredCatalogPort } from "../convex/model/authoredCatalog";
import {
	advanceMemberEncounters,
	ensureVisitorEncounter,
} from "../convex/model/visitorEncounters";
import { inMemoryAuthoredCatalogPort } from "../server/inMemoryAuthoredCatalog";
import { foldedCanonicalForm } from "../server/linguisticIdentity";
import { createTestConvex, submitText } from "./support/convex";

describe("Convex Authored Guides, Reference Graph, Facets & Concept Notes (#1417 + #1451)", () => {
	test("syncAuthoredCatalog populates all 51 DE guides with taxonomy/tables/links and Convex/in-memory parity", async () => {
		const t = createTestConvex();
		const synced = await t.action(
			internal.authoredCatalogSync.syncAuthoredCatalog,
			{},
		);
		expect(synced.synced).toBe(true);
		expect(synced.counts.guides).toBeGreaterThanOrEqual(48);
		expect(synced.counts.guideTriggers).toBeGreaterThanOrEqual(20);

		const mem = inMemoryAuthoredCatalogPort();
		const [dbGuide, memGuide, dbCat, memCat, dbTriggers, memTriggers] =
			await t.run(async (ctx) => {
				const db = convexAuthoredCatalogPort(ctx);
				return Promise.all([
					db.guideById("de/es-gibt"),
					mem.guideById("de/es-gibt"),
					db.guideById("de/cat-case"),
					mem.guideById("de/cat-case"),
					db.guideTriggersByKey("lemma:de:Lexeme:VERB:geben"),
					mem.guideTriggersByKey("lemma:de:Lexeme:VERB:geben"),
				]);
			});
		expect(dbGuide).toEqual(memGuide);
		expect(dbCat).toEqual(memCat);
		expect(dbCat?.taxonomy?.role).toBe("category");
		expect(dbCat?.copy.en.tables?.length).toBeGreaterThanOrEqual(1);
		expect(dbTriggers).toEqual(memTriggers);
	});

	test("guides.get returns breadcrumb/siblings/tables/externalLinks/personalAnnotation and gates recordSeen on hasAnchors", async () => {
		const t = createTestConvex();
		await t.action(internal.authoredCatalogSync.syncAuthoredCatalog, {});

		const visitorId = "visitor-guides-test";
		const accDetail = await t.query(api.guides.get, {
			guideId: "de/case-acc",
			visitorId,
		});
		expect(accDetail).not.toBeNull();
		expect(accDetail?.hasAnchors).toBe(false);
		expect(accDetail?.breadcrumb.map((b) => b.guideId)).toEqual([
			"de/cat-case",
		]);
		expect(accDetail?.siblings.map((s) => s.guideId)).toContain(
			"de/case-dat",
		);
		expect(accDetail?.tables?.length).toBeGreaterThanOrEqual(1);
		expect(accDetail?.externalLinks?.length).toBeGreaterThanOrEqual(1);

		// Passive guide recordSeen must be a no-op and never write visitorGuideStates
		const passiveSeen = await t.mutation(api.guides.recordSeen, {
			guideId: "de/case-acc",
			visitorId,
		});
		expect(passiveSeen.seenCount).toBe(0);
		const statesAfterPassive = await t.run((ctx) =>
			ctx.db.query("visitorGuideStates").collect(),
		);
		expect(statesAfterPassive).toEqual([]);

		// Concept personal annotations round-trip and delete on blank
		await t.mutation(api.conceptAnnotations.update, {
			visitorId,
			guideId: "de/case-acc",
			text: "Only masculine singular changes: der -> den!",
		});
		const withNote = await t.query(api.guides.get, {
			guideId: "de/case-acc",
			visitorId,
		});
		expect(withNote?.personalAnnotation).toBe(
			"Only masculine singular changes: der -> den!",
		);
		await t.mutation(api.conceptAnnotations.update, {
			visitorId,
			guideId: "de/case-acc",
			text: "   ",
		});
		const cleared = await t.query(api.guides.get, {
			guideId: "de/case-acc",
			visitorId,
		});
		expect(cleared?.personalAnnotation).toBe("");

		// Anchored guide preserves Same-Scroll-Burn-proof recordSeen, dismiss, reopen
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
		const seen2 = await t.mutation(api.guides.recordSeen, {
			guideId: "de/es-gibt",
			scrollId,
			visitorId,
		});
		expect(seen2).toEqual({ status: "Seen", seenCount: 1 });
		await t.mutation(api.guides.dismiss, {
			guideId: "de/es-gibt",
			visitorId,
		});
		const afterDismiss = await t.mutation(api.guides.recordSeen, {
			guideId: "de/es-gibt",
			visitorId,
		});
		expect(afterDismiss.status).toBe("Dismissed");
		await t.mutation(api.guides.reopen, {
			guideId: "de/es-gibt",
			visitorId,
		});

		// loadUsageExplainContext excludes Category hubs & 0-beat stubs
		const explainCtx = await t.query(
			internal.guides.loadUsageExplainContext,
			{
				visitorId,
				language: "de",
				surfacePattern: "es gibt",
			},
		);
		const explainIds = explainCtx.catalogGuides.map((g) => g.guideId);
		expect(explainIds).not.toContain("de/cat-case");
		expect(explainIds).not.toContain("de/cat-orthography");
		expect(explainIds).toContain("de/case-acc");
		expect(explainIds).toContain("de/es-gibt");

		// Switch explanationLanguage to Russian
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

		const list = await t.query(api.guides.listForLanguage, {
			language: "de",
			visitorId,
		});
		expect(list.length).toBeGreaterThanOrEqual(48);
		expect(list.find((g) => g.guideId === "de/es-gibt")?.status).toBe(
			"Reopened",
		);

		// Gender highlight roles and live accumulator band tones pass validators end-to-end
		const [genderDetail, genderAcc] = await Promise.all([
			t.query(api.guides.get, {
				guideId: "de/gender",
				visitorId,
			}),
			t.query(api.guides.getMorphemeAccumulator, {
				guideId: "de/gender",
				visitorId,
			}),
		]);
		expect(genderAcc?.bands.map((b) => b.tone)).toEqual([
			"masculine",
			"feminine",
			"neuter",
		]);
		expect(genderDetail?.examples[0]?.tokens[0]?.role).toBe("feminine");

		const nomDetail = await t.query(api.guides.get, {
			guideId: "de/case-nom",
			visitorId,
		});
		expect(nomDetail?.tables?.[0]?.columns.map((c) => c.tone)).toEqual([
			"masculine",
			"feminine",
			"neuter",
			undefined,
		]);
		expect(
			nomDetail?.tables?.[0]?.rows[0]?.cells.map((c) => c.emphasis),
		).toEqual(["masculine", "feminine", "neuter", "accent"]);
	});

	test("visitorEncounterFacets hooks both write paths, supports salient-first/balanced queries, backfill, and Surface Note glow-up", async () => {
		const t = createTestConvex();
		await t.action(internal.authoredCatalogSync.syncAuthoredCatalog, {});
		const visitorId = "visitor-facets-test";

		const { scrollId, sentenceIds, segmentIds } = await submitText(t, [
			["Mit", " ", "unterschiedlichen", " ", "Meinungen", "."],
			["Er", " ", "ging", " ", "nach", " ", "Hause", "."],
		]);
		const sentence1 = sentenceIds[0];
		const sentence2 = sentenceIds[1];
		const adjSeg = segmentIds[0]?.[2];
		const verbSeg = segmentIds[1]?.[2];
		if (!sentence1 || !sentence2 || !adjSeg || !verbSeg) {
			throw new Error("Expected seeded segments.");
		}

		// Seed two attested words: ADJ "unterschiedlichen" (Dat Plur) & VERB "ging" (Past Ind strong)
		const seeded = await t.run(async (ctx) => {
			const adjLemmaId = await ctx.db.insert("lemmas", {
				lemmaKey: "de:Lexeme:ADJ:unterschiedlich",
				language: "de",
				family: "Lexeme",
				kind: "ADJ",
				canonicalForm: "unterschiedlich",
				foldedCanonicalForm: foldedCanonicalForm({
					language: "de",
					canonicalForm: "unterschiedlich",
				}),
				coreFeatures: { comparable: "Yes" },
			});
			const adjReadingId = await ctx.db.insert("readings", {
				readingKey: "de:Lexeme:ADJ:unterschiedlich:🔀",
				lemmaId: adjLemmaId,
				emojiDescription: "🔀",
			});
			const adjSurfaceId = await ctx.db.insert("surfaces", {
				surfaceKey:
					"de:Lexeme:ADJ:unterschiedlich:unterschiedlichen:Dat:Plur",
				lemmaId: adjLemmaId,
				language: "de",
				normalizedSurface: "unterschiedlichen",
				spelling: { kind: "Canonical" },
				surfaceFeatures: null,
				inflectionalFeatures: {
					case: "Dat",
					gender: null,
					number: "Plur",
					degree: "Pos",
				},
			});
			const adjAttId = await ctx.db.insert("attestations", {
				surfaceId: adjSurfaceId,
				readingId: adjReadingId,
				realizationCoverage: "Full",
				articleEvidence: null,
				valencyEvidence: [],
			});
			await ctx.db.patch(adjSeg, {
				attestationMembership: {
					attestationId: adjAttId,
					orthography: "Standard",
				},
			});

			const verbLemmaId = await ctx.db.insert("lemmas", {
				lemmaKey: "de:Lexeme:VERB:gehen",
				language: "de",
				family: "Lexeme",
				kind: "VERB",
				canonicalForm: "gehen",
				foldedCanonicalForm: foldedCanonicalForm({
					language: "de",
					canonicalForm: "gehen",
				}),
				coreFeatures: { hasSepPrefix: null },
			});
			const verbReadingId = await ctx.db.insert("readings", {
				readingKey: "de:Lexeme:VERB:gehen:🚶",
				lemmaId: verbLemmaId,
				emojiDescription: "🚶",
			});
			const verbSurfaceId = await ctx.db.insert("surfaces", {
				surfaceKey: "de:Lexeme:VERB:gehen:ging:Past",
				lemmaId: verbLemmaId,
				language: "de",
				normalizedSurface: "ging",
				spelling: { kind: "Canonical" },
				surfaceFeatures: null,
				inflectionalFeatures: {
					verbForm: "Fin",
					mood: "Ind",
					tense: "Past",
					person: "3",
					number: "Sing",
				},
			});
			const verbAttId = await ctx.db.insert("attestations", {
				surfaceId: verbSurfaceId,
				readingId: verbReadingId,
				realizationCoverage: "Full",
				articleEvidence: null,
				valencyEvidence: [],
			});
			await ctx.db.patch(verbSeg, {
				attestationMembership: {
					attestationId: verbAttId,
					orthography: "Standard",
				},
			});

			// Write path 1: ensureVisitorEncounter with attestationId
			await ensureVisitorEncounter(ctx, {
				requestId: "req-adj",
				visitorId,
				scrollId,
				sentenceId: sentence1,
				segmentId: adjSeg,
				attestationId: adjAttId,
				readingId: adjReadingId,
			});

			// Write path 2: unadvanced encounter -> advanceMemberEncounters
			await ensureVisitorEncounter(ctx, {
				requestId: "req-verb",
				visitorId,
				scrollId,
				sentenceId: sentence2,
				segmentId: verbSeg,
			});
			await advanceMemberEncounters(ctx, {
				segmentIds: [verbSeg],
				attestationId: verbAttId,
				readingId: verbReadingId,
				surfaceId: verbSurfaceId,
			});

			const nounLemmaId = await ctx.db.insert("lemmas", {
				lemmaKey: "de:Lexeme:NOUN:Meinung",
				language: "de",
				family: "Lexeme",
				kind: "NOUN",
				canonicalForm: "Meinung",
				foldedCanonicalForm: foldedCanonicalForm({
					language: "de",
					canonicalForm: "Meinung",
				}),
				coreFeatures: { gender: "Fem" },
			});
			const nounReadingId = await ctx.db.insert("readings", {
				readingKey: "de:Lexeme:NOUN:Meinung:💭",
				lemmaId: nounLemmaId,
				emojiDescription: "💭",
			});

			const sepVerbLemmaId = await ctx.db.insert("lemmas", {
				lemmaKey: "de:Lexeme:VERB:aufstehen",
				language: "de",
				family: "Lexeme",
				kind: "VERB",
				canonicalForm: "aufstehen",
				foldedCanonicalForm: foldedCanonicalForm({
					language: "de",
					canonicalForm: "aufstehen",
				}),
				coreFeatures: { hasSepPrefix: "auf" },
			});

			return {
				adjSurfaceId,
				adjAttId,
				verbSurfaceId,
				nounLemmaId,
				nounReadingId,
				sepVerbLemmaId,
			};
		});

		await t.finishAllScheduledFunctions(() => {});

		// Verify facets were populated from BOTH write paths
		const facets = await t.run((ctx) =>
			ctx.db.query("visitorEncounterFacets").collect(),
		);
		const facetKeys = facets.map((f) => f.facetKey);
		expect(facetKeys).toContain("de:case:dat");
		expect(facetKeys).toContain("de:adj:declension");
		expect(facetKeys).toContain("de:tense:praeteritum");
		expect(facetKeys).toContain("de:verb:strong");

		// Feature sheet returns Visitor's real encounters
		const datGuide = await t.query(api.guides.get, {
			guideId: "de/case-dat",
			visitorId,
		});
		expect(datGuide?.encounters.length).toBe(1);
		expect(datGuide?.encounters[0]?.sentenceSnippet).toContain(
			"unterschiedlichen",
		);

		// Category hub returns child encounter counts & filtered encounters
		const caseHub = await t.query(api.guides.get, {
			guideId: "de/cat-case",
			visitorId,
		});
		expect(caseHub?.children.length).toBeGreaterThanOrEqual(5);
		expect(
			caseHub?.children.find((c) => c.guideId === "de/case-dat")
				?.encounterCount,
		).toBe(1);
		expect(caseHub?.encounters.length).toBe(1);

		// Surface Note includes per-analysis concepts, anchorStrip, and O(k) sourceContexts
		const surfaceNote = await t.query(api.routeNotes.get, {
			visitorId,
			target: {
				kind: "Surface",
				language: "de",
				normalizedSurface: "unterschiedlichen",
				activeAnalysisKey: seeded.adjSurfaceId,
			},
		});
		expect(surfaceNote?.kind).toBe("Surface");
		if (surfaceNote?.kind === "Surface") {
			const chips = surfaceNote.analyses[0]?.concepts ?? [];
			const chipIds = chips.map((c) => c.guideId);
			expect(chipIds).toContain("de/case-dat");
			expect(chipIds).toContain("de/adj-declension");
			expect(chipIds).not.toContain("de/plural");
			expect(
				chips.find((c) => c.guideId === "de/case-dat")?.shortLabel,
			).toBe("Dative");
			expect(
				chips.find((c) => c.guideId === "de/adj-declension")
					?.shortLabel,
			).toBe("Adjective endings");
			expect(surfaceNote.anchorStrip?.stemDiff).toEqual({
				stem: "unterschiedlich",
				ending: "en",
			});
			expect("siblingSurfaces" in (surfaceNote.anchorStrip ?? {})).toBe(
				false,
			);
			expect(surfaceNote.sourceContexts?.length).toBe(1);
			expect(surfaceNote.sourceContexts?.[0]?.sentenceSnippet).toContain(
				"unterschiedlichen",
			);
		}

		// Attestation Note & Reading Note expose clickable concept chips
		const attNote = await t.query(api.routeNotes.get, {
			visitorId,
			target: {
				kind: "Attestation",
				attestationId: seeded.adjAttId,
			},
		});
		expect(attNote?.kind).toBe("Attestation");
		if (attNote?.kind === "Attestation") {
			expect(attNote.concepts?.map((c) => c.guideId)).toContain(
				"de/case-dat",
			);
		}
		const readingNote = await t.query(api.readingNotes.get, {
			readingId: seeded.nounReadingId,
			visitorId,
		});
		expect(readingNote?.concepts?.map((c) => c.guideId)).toContain(
			"de/gender",
		);

		// Lemma Notes expose hydrated concept chips (noun gender & string separable prefixes)
		const nounLemmaNote = await t.query(api.routeNotes.get, {
			visitorId,
			target: { kind: "Lemma", lemmaId: seeded.nounLemmaId },
		});
		expect(nounLemmaNote?.kind).toBe("Lemma");
		if (nounLemmaNote?.kind === "Lemma") {
			expect(nounLemmaNote.concepts?.map((c) => c.guideId)).toContain(
				"de/gender",
			);
		}
		const sepVerbLemmaNote = await t.query(api.routeNotes.get, {
			visitorId,
			target: { kind: "Lemma", lemmaId: seeded.sepVerbLemmaId },
		});
		expect(sepVerbLemmaNote?.kind).toBe("Lemma");
		if (sepVerbLemmaNote?.kind === "Lemma") {
			expect(sepVerbLemmaNote.concepts?.map((c) => c.guideId)).toContain(
				"de/separable-verbs",
			);
		}

		// Idempotent backfill works when facets are wiped
		await t.run(async (ctx) => {
			const all = await ctx.db.query("visitorEncounterFacets").collect();
			await Promise.all(all.map((r) => ctx.db.delete(r._id)));
		});
		const backfilled = await t.mutation(
			internal.encounterFacets.backfillEncounterFacets,
			{},
		);
		expect(backfilled.processed).toBe(2);
		expect(backfilled.writtenFacets).toBeGreaterThanOrEqual(4);
	});
});
