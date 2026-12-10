import { describe, expect, test } from "bun:test";
import type * as Dumling from "dumling/types";
import { api, internal } from "../convex/_generated/api";
import { replaceAccumulatedKnowledge } from "../convex/model/shadows";
import { readingIdentityKey } from "../server/linguisticIdentity";
import { parseGermanReading } from "../server/operationalParsing";
import { createTestConvex } from "./support/convex";
import {
	insertDictionaryLemma,
	insertReading,
} from "./support/dumdict-relations";

const WARTEN_LEMMA: Dumling.Lemma<"de"> = {
	unitKind: "Lemma",
	language: "de",
	family: "Lexeme",
	kind: "VERB",
	canonicalForm: "warten",
	coreFeatures: { hasSepPrefix: null },
};

const BESTEHEN_LEMMA: Dumling.Lemma<"de"> = {
	unitKind: "Lemma",
	language: "de",
	family: "Lexeme",
	kind: "VERB",
	canonicalForm: "bestehen",
	coreFeatures: { hasSepPrefix: "No" },
};

const LEGEN_LEMMA: Dumling.Lemma<"de"> = {
	unitKind: "Lemma",
	language: "de",
	family: "Lexeme",
	kind: "VERB",
	canonicalForm: "legen",
	coreFeatures: { hasSepPrefix: null },
};

const LIEGEN_LEMMA: Dumling.Lemma<"de"> = {
	unitKind: "Lemma",
	language: "de",
	family: "Lexeme",
	kind: "VERB",
	canonicalForm: "liegen",
	coreFeatures: { hasSepPrefix: null },
};

const AUF_LEMMA: Dumling.Lemma<"de"> = {
	unitKind: "Lemma",
	language: "de",
	family: "Lexeme",
	kind: "ADP",
	canonicalForm: "auf",
	coreFeatures: {},
};

const VER_MORPHEME: Dumling.Lemma<"de"> = {
	unitKind: "Lemma",
	language: "de",
	family: "Morpheme",
	kind: "Prefix",
	canonicalForm: "ver-",
	coreFeatures: { hasSepPrefix: "No" },
};

const VERSTEHEN_LEMMA: Dumling.Lemma<"de"> = {
	unitKind: "Lemma",
	language: "de",
	family: "Lexeme",
	kind: "VERB",
	canonicalForm: "verstehen",
	coreFeatures: { hasSepPrefix: "No" },
};

const STEHEN_LEMMA: Dumling.Lemma<"de"> = {
	unitKind: "Lemma",
	language: "de",
	family: "Lexeme",
	kind: "VERB",
	canonicalForm: "stehen",
	coreFeatures: { hasSepPrefix: null },
};

describe("ADR 0059 Convex Lenses, Government Index, and Rich Relations (#1440)", () => {
	test("authored catalog sync populates functionalFacets, morphemes, and safe authored relations", async () => {
		const t = createTestConvex();
		const synced = await t.action(
			internal.authoredCatalogSync.syncAuthoredCatalog,
			{},
		);
		expect(synced.synced).toBe(true);
		expect(synced.counts.morphemes).toBeGreaterThanOrEqual(40);

		const catalog = await t.query(api.lenses.listLenses, {
			language: "de",
			visitorId: "visitor-1",
		});
		const konnektorenMeta = catalog.closedClass.find(
			(item) => item.id === "konnektoren",
		);
		const modalMeta = catalog.closedClass.find(
			(item) => item.id === "modalpartikeln",
		);
		const adpMeta = catalog.closedClass.find(
			(item) => item.id === "adpositions",
		);
		expect(konnektorenMeta?.totalCount).toBeGreaterThanOrEqual(50);
		expect(modalMeta?.totalCount).toBeGreaterThanOrEqual(10);
		expect(adpMeta?.totalCount).toBeGreaterThanOrEqual(20);

		// Faceted Lens: Konnektoren
		const konnektoren = await t.query(api.lenses.getFacetedLens, {
			language: "de",
			lensId: "konnektoren",
			showUnmetGaps: true,
			visitorId: "visitor-1",
		});
		expect(konnektoren.totalCount).toBeGreaterThanOrEqual(50);
		const weilRow = konnektoren.rows.find(
			(r) => r.canonicalForm === "weil",
		);
		expect(weilRow).toBeDefined();
		expect(weilRow?.facets.discourseRelation).toContain("Causal");
		expect(weilRow?.facets.clauseOrder).toContain("VerbFinal");

		// Faceted Lens: W-Wörter with authored reading-target synonym materialization (Inversion #2)
		const whLens = await t.query(api.lenses.getFacetedLens, {
			language: "de",
			lensId: "wh-adverbs",
			showUnmetGaps: true,
			visitorId: "visitor-1",
		});
		const wiesoRow = whLens.rows.find((r) => r.canonicalForm === "wieso");
		const warumRow = whLens.rows.find((r) => r.canonicalForm === "warum");
		const wiesoKey = wiesoRow?.readingKey;
		const warumKey = warumRow?.readingKey;
		expect(wiesoKey).toBeDefined();
		expect(warumKey).toBeDefined();
		if (!wiesoKey || !warumKey) return;

		// Materializing `wieso` BEFORE `warum` exists must NOT throw — creates pending shadow instead.
		const wiesoId = await t.mutation(
			api.lenses.materializeAuthoredLensReading,
			{ readingKey: wiesoKey, visitorId: "visitor-1" },
		);
		expect(wiesoId).not.toBeNull();
		if (!wiesoId) return;
		const pendingAfterWieso = await t.run((ctx) =>
			ctx.db.query("pendingSemanticRelations").collect(),
		);
		expect(
			pendingAfterWieso.some(
				(row) => row.targetFoldedCanonicalForm === "warum",
			),
		).toBe(true);

		// Now materialize `warum` and re-materialize `wieso` — direct edge should exist!
		const warumId = await t.mutation(
			api.lenses.materializeAuthoredLensReading,
			{ readingKey: warumKey, visitorId: "visitor-1" },
		);
		expect(warumId).not.toBeNull();
		await t.mutation(api.lenses.materializeAuthoredLensReading, {
			readingKey: wiesoKey,
			visitorId: "visitor-1",
		});
		const directEdges = await t.run((ctx) =>
			ctx.db
				.query("semanticRelationEdges")
				.withIndex("by_source_reading_id_and_relation", (q) =>
					q.eq("sourceReadingId", wiesoId).eq("relation", "synonym"),
				)
				.collect(),
		);
		expect(
			directEdges.some((edge) => edge.targetReadingId === warumId),
		).toBe(true);
	});

	test("syncGovernmentEdges indexes composite Prep+Case facets and serves the Government Lens", async () => {
		const t = createTestConvex();
		const wartenLemmaId = await insertDictionaryLemma(t, WARTEN_LEMMA);
		const bestehenLemmaId = await insertDictionaryLemma(t, BESTEHEN_LEMMA);
		const wartenReading = parseGermanReading({
			unitKind: "Reading",
			lemma: WARTEN_LEMMA,
			emojiDescription: "⏳",
		});
		const bestehenReading = parseGermanReading({
			unitKind: "Reading",
			lemma: BESTEHEN_LEMMA,
			emojiDescription: "☝️",
		});
		await insertReading(t, wartenLemmaId, wartenReading);
		await insertReading(t, bestehenLemmaId, bestehenReading);

		await t.run(async (ctx) => {
			await replaceAccumulatedKnowledge(
				ctx,
				readingIdentityKey(wartenReading),
				{
					translations: {
						en: [[{ kind: "Text", text: "to wait for" }]],
					},
					valency: [
						[
							{ kind: "Case", governedCase: "Nom" },
							{
								kind: "Preposition",
								preposition: AUF_LEMMA,
								governedCase: "Acc",
							},
						],
					],
				},
				{ status: "Full" },
			);
			await replaceAccumulatedKnowledge(
				ctx,
				readingIdentityKey(bestehenReading),
				{
					translations: {
						en: [[{ kind: "Text", text: "to insist on" }]],
					},
					valency: [
						[
							{ kind: "Case", governedCase: "Nom" },
							{
								kind: "Preposition",
								preposition: AUF_LEMMA,
								governedCase: "Dat",
							},
						],
					],
				},
				{ status: "Full" },
			);
		});

		const accLens = await t.query(api.lenses.getFacetedLens, {
			language: "de",
			lensId: "government",
			facetKey: "de:prep:auf+Acc",
			showUnmetGaps: true,
			visitorId: "visitor-1",
		});
		expect(accLens.rows.map((r) => r.canonicalForm)).toEqual(["warten"]);
		expect(accLens.rows[0]?.gloss).toBe("to wait for");

		const datLens = await t.query(api.lenses.getFacetedLens, {
			language: "de",
			lensId: "government",
			facetKey: "de:prep:auf+Dat",
			showUnmetGaps: true,
			visitorId: "visitor-1",
		});
		expect(datLens.rows.map((r) => r.canonicalForm)).toEqual(["bestehen"]);
	});

	test("Matrix, Comparative, Hub-Spoke Lenses and enriched Reading Note projections work end-to-end", async () => {
		const t = createTestConvex();
		await t.action(internal.authoredCatalogSync.syncAuthoredCatalog, {});

		// 1. Matrix Lens: pronominaladverbien & de-posture-motion
		const pronMatrix = await t.query(api.lenses.getMatrixLens, {
			language: "de",
			lensId: "pronominaladverbien",
			showUnmetGaps: true,
			visitorId: "visitor-1",
		});
		expect(pronMatrix.rows.length).toBeGreaterThanOrEqual(15);
		expect(pronMatrix.columnHeaders.length).toBe(5);
		expect(
			pronMatrix.rows.some((row) =>
				row.cells.some((cell) =>
					cell.chips.some((chip) => chip.displayForm === "damit"),
				),
			),
		).toBe(true);

		const postureMatrix = await t.query(api.lenses.getMatrixLens, {
			language: "de",
			lensId: "de-posture-motion",
			showUnmetGaps: true,
			visitorId: "visitor-1",
		});
		expect(postureMatrix.columnHeaders.map((c) => c.key)).toEqual([
			"stellen",
			"stehen",
			"legen",
			"liegen",
			"sitzen",
		]);
		expect(
			postureMatrix.rows.some((row) =>
				row.cells.some((cell) =>
					cell.chips.some(
						(chip) => chip.canonicalForm === "vorstellen",
					),
				),
			),
		).toBe(true);

		// 2. Seed causative pair (legen -> liegen) + morpheme breakdown (ver- + stehen -> verstehen)
		const legenLemmaId = await insertDictionaryLemma(t, LEGEN_LEMMA);
		const liegenLemmaId = await insertDictionaryLemma(t, LIEGEN_LEMMA);
		const legenReading = parseGermanReading({
			unitKind: "Reading",
			lemma: LEGEN_LEMMA,
			emojiDescription: "🛌",
		});
		const liegenReading = parseGermanReading({
			unitKind: "Reading",
			lemma: LIEGEN_LEMMA,
			emojiDescription: "🛏️",
		});
		const legenId = await insertReading(t, legenLemmaId, legenReading);
		const liegenId = await insertReading(t, liegenLemmaId, liegenReading);

		await t.run(async (ctx) => {
			await replaceAccumulatedKnowledge(
				ctx,
				readingIdentityKey(legenReading),
				{
					register: "Neutral",
					translations: {
						en: [[{ kind: "Text", text: "to lay down" }]],
					},
					semanticRelations: {
						targetKind: "reading",
						causativeOf: [liegenReading],
					},
				},
				{ status: "Full" },
			);
			await replaceAccumulatedKnowledge(
				ctx,
				readingIdentityKey(liegenReading),
				{
					register: "Colloquial",
					translations: { en: [[{ kind: "Text", text: "to lie" }]] },
				},
				{ status: "Full" },
			);
			await ctx.db.insert("semanticRelationEdges", {
				sourceReadingId: legenId,
				targetKind: "reading",
				targetReadingId: liegenId,
				relation: "causativeOf",
			});
		});

		const comparative = await t.query(api.lenses.getComparativeLens, {
			language: "de",
			axis: "causativeOf",
			showUnmetGaps: true,
			visitorId: "visitor-1",
		});
		expect(comparative.pairs.length).toBeGreaterThanOrEqual(1);
		expect(comparative.pairs[0]?.left.canonicalForm).toBe("legen");
		expect(comparative.pairs[0]?.right.canonicalForm).toBe("liegen");

		// Reading Note enriches causativeOf with gloss, register, tier1, and Reading-level formations
		const note = await t.query(api.readingNotes.get, {
			readingId: legenId,
			visitorId: "visitor-1",
		});
		expect(note?.kind).toBe("Reading");
		if (note?.kind !== "Reading") return;
		const causRel = note.relations.find(
			(r) => r.relation === "causativeOf",
		);
		expect(causRel?.targetCanonicalForm).toBe("liegen");
		expect(causRel?.targetGloss).toBe("to lie");
		expect(causRel?.targetRegister).toBe("Colloquial");
		expect(causRel?.tier).toBe("tier1");
		expect(note.unpromotedIncomingCount ?? 0).toBe(0);

		// 3. Hub-Spoke Lens with curated morpheme catalog header + As head / As modifier grouping
		const verLemmaId = await insertDictionaryLemma(t, VER_MORPHEME);
		const stehenLemmaId = await insertDictionaryLemma(t, STEHEN_LEMMA);
		const verstehenLemmaId = await insertDictionaryLemma(
			t,
			VERSTEHEN_LEMMA,
		);
		const verstehenReading = parseGermanReading({
			unitKind: "Reading",
			lemma: VERSTEHEN_LEMMA,
			emojiDescription: "💡",
		});
		await insertReading(t, verstehenLemmaId, verstehenReading);
		await insertReading(
			t,
			stehenLemmaId,
			parseGermanReading({
				unitKind: "Reading",
				lemma: STEHEN_LEMMA,
				emojiDescription: "🧍",
			}),
		);
		expect(verLemmaId).toBeDefined();

		await t.run(async (ctx) => {
			await replaceAccumulatedKnowledge(
				ctx,
				readingIdentityKey(verstehenReading),
				{
					translations: {
						en: [[{ kind: "Text", text: "to understand" }]],
					},
					breakdown: {
						constituents: [
							{ letters: "ver", target: VER_MORPHEME },
							{ letters: "stehen", target: STEHEN_LEMMA },
						],
						headPieceIndex: 1,
					},
				},
				{ status: "Full" },
			);
		});

		const hubVer = await t.query(api.lenses.getHubSpokeLens, {
			language: "de",
			canonicalForm: "ver-",
			family: "Morpheme",
			kind: "Prefix",
			visitorId: "visitor-1",
		});
		expect(hubVer.morphemeHeader?.gloss).toBeDefined();
		expect(hubVer.totalCount).toBe(1);
		expect(
			hubVer.formations.some((g) =>
				g.formations.some((item) => item.canonicalForm === "verstehen"),
			),
		).toBe(true);

		const hubStehen = await t.query(api.lenses.getHubSpokeLens, {
			language: "de",
			canonicalForm: "stehen",
			family: "Lexeme",
			kind: "VERB",
			visitorId: "visitor-1",
		});
		expect(hubStehen.asHeadCount).toBeGreaterThanOrEqual(1);
		expect(
			hubStehen.formations.some((g) =>
				g.formations.some(
					(item) =>
						item.canonicalForm === "verstehen" &&
						item.headRole === "head",
				),
			),
		).toBe(true);
	});
});
