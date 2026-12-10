import { isRecord } from "common-utils";
import { v } from "convex/values";
import { parseUnitAs } from "../server/operationalParsing";
import { mutation, query } from "./_generated/server";
import { requireMutationActorId, requireQueryActorId } from "./model/actor";
import { convexAuthoredCatalogPort } from "./model/authoredCatalog";
import {
	completeAuthoredComponentKnowledge,
	findCanonicalLemmaByKey,
	findCanonicalReadingByKey,
	findReadingRowByKey,
} from "./model/dumdictTransaction";
import { lemmaTableFields, readingValue } from "./model/occurrenceAttestations";
import { moveLinksToStoredLemma } from "./model/pendingLinks";
import {
	loadComparativeLens,
	loadHubSpokeLens,
	loadLensCatalog,
} from "./modules/lenses/comparativeAndHubLens";
import { loadFacetedLens } from "./modules/lenses/facetedLens";
import { loadMatrixLens } from "./modules/lenses/matrixLens";
import {
	comparativeAxisValidator,
	comparativeLensViewValidator,
	facetedLensIdValidator,
	facetedLensViewValidator,
	hubSpokeLensViewValidator,
	lensCatalogValidator,
	matrixLensIdValidator,
	matrixLensViewValidator,
} from "./modules/lenses/types";
import { loadVisitorExplanationLanguage } from "./modules/notes/guideProjection";

/** Lists available Structural Lenses (Wortlisten) for `language` (ADR 0059). */
export const listLenses = query({
	args: {
		language: v.string(),
		visitorId: v.optional(v.string()),
	},
	returns: lensCatalogValidator,
	handler: async (ctx, { language, visitorId: rawVisitorId }) => {
		const visitorId = await requireQueryActorId(ctx, rawVisitorId);
		const explanationLanguage = await loadVisitorExplanationLanguage(
			ctx,
			visitorId,
		);
		return loadLensCatalog(ctx, {
			language,
			visitorId,
			explanationLanguage,
		});
	},
});

/** Loads a Faceted Filterable Table Lens (`konnektoren`, `modalpartikeln`, `adpositions`, `wh-adverbs`, `government`). */
export const getFacetedLens = query({
	args: {
		language: v.string(),
		lensId: facetedLensIdValidator,
		facetKey: v.optional(v.string()),
		showUnmetGaps: v.optional(v.boolean()),
		visitorId: v.optional(v.string()),
	},
	returns: facetedLensViewValidator,
	handler: async (ctx, args) => {
		const visitorId = await requireQueryActorId(ctx, args.visitorId);
		const explanationLanguage = await loadVisitorExplanationLanguage(
			ctx,
			visitorId,
		);
		return loadFacetedLens(ctx, {
			language: args.language,
			lensId: args.lensId,
			facetKey: args.facetKey,
			visitorId,
			explanationLanguage,
			showUnmetGaps: args.showUnmetGaps,
		});
	},
});

/** Loads a Dense Compact 2D Matrix Lens (`pronominaladverbien`, `de-posture-motion`). */
export const getMatrixLens = query({
	args: {
		language: v.string(),
		lensId: matrixLensIdValidator,
		showUnmetGaps: v.optional(v.boolean()),
		visitorId: v.optional(v.string()),
	},
	returns: matrixLensViewValidator,
	handler: async (ctx, args) => {
		const visitorId = await requireQueryActorId(ctx, args.visitorId);
		const explanationLanguage = await loadVisitorExplanationLanguage(
			ctx,
			visitorId,
		);
		return loadMatrixLens(ctx, {
			language: args.language,
			lensId: args.lensId,
			visitorId,
			explanationLanguage,
			showUnmetGaps: args.showUnmetGaps,
		});
	},
});

/** Loads a Fixed 2-Column Comparative Table Lens (`causativeOf`, `converse`, `antonym`). */
export const getComparativeLens = query({
	args: {
		language: v.string(),
		axis: comparativeAxisValidator,
		showUnmetGaps: v.optional(v.boolean()),
		visitorId: v.optional(v.string()),
	},
	returns: comparativeLensViewValidator,
	handler: async (ctx, args) => {
		const visitorId = await requireQueryActorId(ctx, args.visitorId);
		const explanationLanguage = await loadVisitorExplanationLanguage(
			ctx,
			visitorId,
		);
		return loadComparativeLens(ctx, {
			language: args.language,
			axis: args.axis,
			visitorId,
			explanationLanguage,
			showUnmetGaps: args.showUnmetGaps,
		});
	},
});

/** Loads a Grouped Hub-Spoke / Derivational Tree Lens for a prefix, suffix, root, or base Lemma. */
export const getHubSpokeLens = query({
	args: {
		language: v.string(),
		canonicalForm: v.string(),
		family: v.optional(v.string()),
		kind: v.optional(v.string()),
		shadowId: v.optional(v.id("shadows")),
		visitorId: v.optional(v.string()),
	},
	returns: hubSpokeLensViewValidator,
	handler: async (ctx, args) => {
		const visitorId = await requireQueryActorId(ctx, args.visitorId);
		const explanationLanguage = await loadVisitorExplanationLanguage(
			ctx,
			visitorId,
		);
		return loadHubSpokeLens(ctx, {
			language: args.language,
			canonicalForm: args.canonicalForm,
			family: args.family,
			kind: args.kind,
			shadowId: args.shadowId,
			visitorId,
			explanationLanguage,
		});
	},
});

/**
 * Materializes an authored catalog Reading on demand when a learner clicks a
 * dimmed authored gap cell/row inside a Structural Lens (ADR 0021, ADR 0059),
 * returning its `readingId` so the UI opens its Reading Sheet immediately.
 */
export const materializeAuthoredLensReading = mutation({
	args: {
		readingKey: v.string(),
		visitorId: v.optional(v.string()),
	},
	returns: v.union(v.null(), v.id("readings")),
	handler: async (ctx, { readingKey, visitorId }) => {
		await requireMutationActorId(ctx, visitorId);
		const existing = await findReadingRowByKey(ctx, readingKey);
		if (existing) {
			await completeAuthoredComponentKnowledge(
				ctx,
				readingValue(existing.canonical, existing.lemma),
			);
			return existing.canonical._id;
		}
		const catalog = convexAuthoredCatalogPort(ctx);
		const authored = catalog.authoredReadingByKey
			? await catalog.authoredReadingByKey(readingKey)
			: null;
		if (
			!authored ||
			!isRecord(authored.lemma) ||
			!isRecord(authored.reading)
		)
			return null;

		const parsedLemma = parseUnitAs(authored.lemma, "Lemma");
		let canonicalLemma = await findCanonicalLemmaByKey(
			ctx,
			authored.lemmaKey,
		);
		if (!canonicalLemma) {
			const lemmaId = await ctx.db.insert(
				"lemmas",
				lemmaTableFields(parsedLemma, authored.lemmaKey),
			);
			await ctx.db.insert("dictionaryLemmas", { lemmaId });
			await moveLinksToStoredLemma(ctx, parsedLemma);
			canonicalLemma = await ctx.db.get(lemmaId);
		}
		if (!canonicalLemma) return null;

		let canonicalReading = await findCanonicalReadingByKey(ctx, readingKey);
		const emojiDescription =
			typeof authored.reading.emojiDescription === "string"
				? authored.reading.emojiDescription
				: undefined;
		if (!canonicalReading) {
			const readingId = await ctx.db.insert("readings", {
				readingKey,
				lemmaId: canonicalLemma._id,
				...(emojiDescription !== undefined ? { emojiDescription } : {}),
			});
			canonicalReading = await ctx.db.get(readingId);
		}
		if (!canonicalReading) return null;

		const existingEntry = await ctx.db
			.query("readingEntries")
			.withIndex("by_reading_id", (q) =>
				q.eq("readingId", canonicalReading._id),
			)
			.unique();
		if (!existingEntry) {
			await ctx.db.insert("readingEntries", {
				readingId: canonicalReading._id,
				record: {
					attestedTranslations: [],
					notes: "",
				},
			});
		}
		await completeAuthoredComponentKnowledge(ctx, authored.reading);
		return canonicalReading._id;
	},
});
