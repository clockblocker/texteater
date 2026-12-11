import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";
import {
	lemmaIdentityKey,
	readingIdentityKey,
} from "../../server/linguisticIdentity";
import {
	type AuthoredCatalogMorpheme,
	type AuthoredCatalogMorphemePartRef,
	type AuthoredCatalogMorphemeSense,
	type AuthoredCatalogPort,
	type AuthoredGrammaticalComponent,
	closedRouteKey,
	formatFusionFallback,
	formatShorthandFormula,
	type GuideMorphemeBandRow,
	grammaticalComponentKey,
	normalizeFusionForm,
	normalizeMorphemeCanonicalForm,
	normalizeShorthandForm,
} from "../../shared/authored-catalog";
import type {
	CompiledAuthoredGuide,
	GuidePredicate,
	GuideTriggerRow,
} from "../../shared/guide-types";
import type { MutationCtx, QueryCtx } from "../_generated/server";

export type { AuthoredCatalogPort, AuthoredGrammaticalComponent };

function tryReadingKey(reading: unknown): string | null {
	try {
		return readingIdentityKey(reading);
	} catch {
		return null;
	}
}

function tryLemmaKey(lemma: unknown): string | null {
	try {
		return lemmaIdentityKey(lemma);
	} catch {
		return null;
	}
}

type ReadCtx = Pick<QueryCtx | MutationCtx, "db">;

async function findAuthoredReadingRow(ctx: ReadCtx, reading: unknown) {
	const key = tryReadingKey(reading);
	if (!key) return null;
	return ctx.db
		.query("authoredCatalogReadings")
		.withIndex("by_reading_key", (q) => q.eq("readingKey", key))
		.unique();
}

function parseAuthoredReadingRow(
	row: NonNullable<Awaited<ReturnType<typeof findAuthoredReadingRow>>>,
) {
	return {
		readingKey: row.readingKey,
		lemmaKey: row.lemmaKey,
		language: row.language,
		...(row.shadowDescriptorKey
			? { shadowDescriptorKey: row.shadowDescriptorKey }
			: {}),
		isArticle: row.isArticle,
		reading: JSON.parse(row.readingJson) as unknown,
		lemma: JSON.parse(row.lemmaJson) as unknown,
		knowledge: JSON.parse(row.knowledgeJson) as unknown,
		...(row.functionalFacetsJson
			? {
					functionalFacets: JSON.parse(
						row.functionalFacetsJson,
					) as unknown,
				}
			: {}),
		...(row.usageTipJson
			? {
					usageTip: JSON.parse(row.usageTipJson) as Readonly<
						Record<Dumrel.TranslationLanguage, string>
					>,
				}
			: {}),
		...(row.seeGuideId ? { seeGuideId: row.seeGuideId } : {}),
	};
}

type StoredMorphemeEntryJson = {
	readonly senses?: readonly AuthoredCatalogMorphemeSense[];
	readonly allomorphs?: readonly string[];
	readonly parts?: readonly AuthoredCatalogMorphemePartRef[];
};

function parseAuthoredMorphemeRow(row: {
	readonly morphemeKey: string;
	readonly language: string;
	readonly canonicalForm: string;
	readonly kind: string;
	readonly separability?: string;
	readonly catalogTier?: "core" | "compound";
	readonly showFormations?: boolean;
	readonly glossEn: string;
	readonly glossRu: string;
	readonly coreFunctionEn: string;
	readonly coreFunctionRu: string;
	readonly examples: readonly string[];
	readonly allomorphs?: readonly string[];
	readonly seeGuideId?: string;
	readonly entryJson?: string;
}): AuthoredCatalogMorpheme {
	const parsed: StoredMorphemeEntryJson = row.entryJson
		? (JSON.parse(row.entryJson) as StoredMorphemeEntryJson)
		: {};
	const senses: readonly AuthoredCatalogMorphemeSense[] =
		parsed.senses && parsed.senses.length > 0
			? parsed.senses
			: [
					{
						gloss: { en: row.glossEn, ru: row.glossRu },
						coreFunction: {
							en: row.coreFunctionEn,
							ru: row.coreFunctionRu,
						},
						examples: row.examples,
					},
				];
	const allomorphs = row.allomorphs ?? parsed.allomorphs;
	return {
		morphemeKey: row.morphemeKey,
		language: row.language,
		canonicalForm: row.canonicalForm,
		kind: row.kind,
		...(row.separability ? { separability: row.separability } : {}),
		catalogTier: row.catalogTier ?? "core",
		showFormations: row.showFormations ?? row.kind !== "Ending",
		glossEn: row.glossEn,
		glossRu: row.glossRu,
		coreFunctionEn: row.coreFunctionEn,
		coreFunctionRu: row.coreFunctionRu,
		senses,
		...(allomorphs && allomorphs.length > 0 ? { allomorphs } : {}),
		...(parsed.parts && parsed.parts.length > 0
			? { parts: parsed.parts }
			: {}),
		examples: row.examples,
		...(row.seeGuideId ? { seeGuideId: row.seeGuideId } : {}),
	};
}

/** Convex database adapter for `AuthoredCatalogPort` (zero `dumcorpus/inventories` imports). */
export function convexAuthoredCatalogPort(ctx: ReadCtx): AuthoredCatalogPort {
	return {
		async hasAuthoredReading(reading) {
			return (await findAuthoredReadingRow(ctx, reading)) !== null;
		},

		async authoredReading(reading) {
			const row = await findAuthoredReadingRow(ctx, reading);
			return row ? parseAuthoredReadingRow(row) : null;
		},

		async authoredReadingByKey(readingKey) {
			const row = await ctx.db
				.query("authoredCatalogReadings")
				.withIndex("by_reading_key", (q) =>
					q.eq("readingKey", readingKey),
				)
				.unique();
			return row ? parseAuthoredReadingRow(row) : null;
		},

		async authoredReadingsByShadowDescriptor(shadowDescriptorKey) {
			const rows = await ctx.db
				.query("authoredCatalogReadings")
				.withIndex("by_shadow_descriptor", (q) =>
					q.eq("shadowDescriptorKey", shadowDescriptorKey),
				)
				.take(20);
			return rows.map(parseAuthoredReadingRow);
		},

		async morphemesForLanguage(language) {
			const rows = await ctx.db
				.query("authoredCatalogMorphemes")
				.withIndex("by_language", (q) => q.eq("language", language))
				.collect();
			return rows.map(parseAuthoredMorphemeRow);
		},

		async morphemeByKindAndForm(language, kind, canonicalForm) {
			const normalized = normalizeMorphemeCanonicalForm(canonicalForm);
			if (normalized.length === 0) return null;
			const exact = await ctx.db
				.query("authoredCatalogMorphemes")
				.withIndex("by_language_kind_form", (q) =>
					q
						.eq("language", language)
						.eq("kind", kind)
						.eq("canonicalForm", normalized),
				)
				.first();
			if (exact) return parseAuthoredMorphemeRow(exact);

			// Allomorph fallback strictly scoped to the same `(language, kind)` slice.
			const sameKindRows = await ctx.db
				.query("authoredCatalogMorphemes")
				.withIndex("by_language_kind_form", (q) =>
					q.eq("language", language).eq("kind", kind),
				)
				.collect();
			const aliasMatch = sameKindRows.find((row) =>
				row.allomorphs?.includes(normalized),
			);
			return aliasMatch ? parseAuthoredMorphemeRow(aliasMatch) : null;
		},

		async morphemeByForm(language, canonicalForm) {
			const normalized = normalizeMorphemeCanonicalForm(canonicalForm);
			if (normalized.length === 0) return null;
			const hasHyphen =
				normalized.startsWith("-") || normalized.endsWith("-");
			const candidates = hasHyphen
				? [normalized]
				: [normalized, `${normalized}-`, `-${normalized}`];
			for (const candidate of candidates) {
				const row = await ctx.db
					.query("authoredCatalogMorphemes")
					.withIndex("by_language_and_form", (q) =>
						q
							.eq("language", language)
							.eq("canonicalForm", candidate),
					)
					.first();
				if (row) return parseAuthoredMorphemeRow(row);
			}
			return null;
		},

		async selectAuthoredArticle(reading) {
			const row = await findAuthoredReadingRow(ctx, reading);
			return row?.isArticle ? parseAuthoredReadingRow(row) : null;
		},

		async guideById(guideId) {
			const row = await ctx.db
				.query("authoredCatalogGuides")
				.withIndex("by_guide_id", (q) => q.eq("guideId", guideId))
				.unique();
			return row
				? (JSON.parse(row.guideJson) as CompiledAuthoredGuide)
				: null;
		},

		async guideTriggersByKey(triggerKey) {
			const rows = await ctx.db
				.query("authoredCatalogGuideTriggers")
				.withIndex("by_trigger_key", (q) =>
					q.eq("triggerKey", triggerKey),
				)
				.collect();
			return rows.map(
				(row): GuideTriggerRow => ({
					triggerKey: row.triggerKey,
					guideId: row.guideId,
					language: row.language,
					noteScopes: row.noteScopes,
					...(row.surfaceOnFront ? { surfaceOnFront: true } : {}),
					...(row.priority !== undefined
						? { priority: row.priority }
						: {}),
					...(row.whereJson
						? { where: JSON.parse(row.whereJson) as GuidePredicate }
						: {}),
				}),
			);
		},

		async guideMorphemeBandsForGuide(guideId) {
			const rows = await ctx.db
				.query("authoredCatalogGuideMorphemeBands")
				.withIndex("by_guide_id", (q) => q.eq("guideId", guideId))
				.collect();
			return rows.map(
				(row): GuideMorphemeBandRow => ({
					guideId: row.guideId,
					bandId: row.bandId,
					language: row.language,
					morphemeKey: row.morphemeKey,
					canonicalForm: row.canonicalForm,
					kind: row.kind,
					senseIndex: row.senseIndex,
					certainty: row.certainty,
					slotVisibility: row.slotVisibility,
					catalogTier: row.catalogTier,
					glossEn: row.glossEn,
					glossRu: row.glossRu,
					...(row.labelEn !== undefined
						? { labelEn: row.labelEn }
						: {}),
					...(row.labelRu !== undefined
						? { labelRu: row.labelRu }
						: {}),
					...(row.conditionEn !== undefined
						? { conditionEn: row.conditionEn }
						: {}),
					...(row.conditionRu !== undefined
						? { conditionRu: row.conditionRu }
						: {}),
					...(row.filterPos !== undefined
						? { filterPos: row.filterPos }
						: {}),
					...(row.filterSeparability !== undefined
						? { filterSeparability: row.filterSeparability }
						: {}),
					order: row.order,
				}),
			);
		},

		async guidesForLanguage(language) {
			const rows = await ctx.db
				.query("authoredCatalogGuides")
				.withIndex("by_language", (q) => q.eq("language", language))
				.collect();
			return rows.map(
				(row) => JSON.parse(row.guideJson) as CompiledAuthoredGuide,
			);
		},

		async fusionOneLiner(language, fusion) {
			const form = normalizeFusionForm(language, fusion.spelling);
			const rows = await ctx.db
				.query("authoredCatalogFusions")
				.withIndex("by_language_form", (q) =>
					q.eq("language", language).eq("form", form),
				)
				.collect();
			const match = rows.find(
				(row) =>
					row.components.length === fusion.components.length &&
					row.components.every(
						(surface, index) =>
							fusion.components[index]?.surface === surface,
					),
			);
			return match
				? match.oneLiner
				: formatFusionFallback(language, fusion);
		},

		async shorthandExpansion(language, text) {
			const normalized = normalizeShorthandForm(language, text);
			if (normalized.length === 0) return null;
			const row = await ctx.db
				.query("authoredCatalogShorthands")
				.withIndex("by_language_form", (q) =>
					q.eq("language", language).eq("normalizedForm", normalized),
				)
				.unique();
			if (!row) return null;
			return {
				kind: row.kind,
				form: row.form,
				expansions: row.expansions,
				formula: formatShorthandFormula(row.form, row.expansions),
			};
		},

		async closedRoute(route) {
			const meta = await ctx.db
				.query("authoredCatalogMeta")
				.withIndex("by_key", (q) => q.eq("key", "catalog"))
				.unique();
			if (!meta) return false;
			return meta.closedRoutes.includes(closedRouteKey(route));
		},

		async deriveGrammaticalComponent(surface) {
			const key = grammaticalComponentKey(surface);
			if (!key) return null;
			const row = await ctx.db
				.query("authoredCatalogComponents")
				.withIndex("by_component_key", (q) => q.eq("componentKey", key))
				.unique();
			if (!row) {
				if (key.startsWith("de:det:"))
					throw new Error("Missing reviewed definite article cell.");
				return null;
			}
			return {
				surface: JSON.parse(
					row.surfaceJson,
				) as AuthoredGrammaticalComponent["surface"],
				reading: JSON.parse(
					row.readingJson,
				) as AuthoredGrammaticalComponent["reading"],
			};
		},

		async reviewedAlternatives(lemma) {
			if (lemma.family !== "Lexeme") return [];
			const key = tryLemmaKey(lemma);
			if (!key) return [];
			const row = await ctx.db
				.query("authoredCatalogAlternatives")
				.withIndex("by_lemma_key", (q) => q.eq("lemmaKey", key))
				.unique();
			if (!row) return [];
			return row.alternatives.map((alt) => ({
				feature: alt.feature,
				readingKey: alt.readingKey,
				canonicalForm: alt.canonicalForm,
				reading: JSON.parse(alt.readingJson) as Dumling.Reading<"de">,
			}));
		},

		async reviewedAlternativeSummaries(lemma) {
			if (lemma.family !== "Lexeme") return [];
			const key = tryLemmaKey(lemma);
			if (!key) return [];
			const row = await ctx.db
				.query("authoredCatalogAlternatives")
				.withIndex("by_lemma_key", (q) => q.eq("lemmaKey", key))
				.unique();
			if (!row) return [];
			return row.alternatives.map(
				({ feature, readingKey, canonicalForm }) => ({
					feature,
					readingKey,
					canonicalForm,
				}),
			);
		},
	};
}
