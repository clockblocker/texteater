import {
	type AuthoredCatalogPort,
	type AuthoredGrammaticalComponent,
	closedRouteKey,
	formatFusionFallback,
	formatShorthandFormula,
	grammaticalComponentKey,
	morphemeCatalogKey,
	normalizeFusionForm,
	normalizeMorphemeCanonicalForm,
	normalizeShorthandForm,
} from "../shared/authored-catalog";
import { buildAuthoredCatalogSnapshot } from "./authoredCatalogSnapshot";
import { lemmaIdentityKey, readingIdentityKey } from "./linguisticIdentity";

/**
 * In-memory `AuthoredCatalogPort` backed directly by `dumcorpus/inventories`.
 * Intended for offline tools, `"use node"` actions, and unit tests. Never
 * import from a V8 Convex isolate.
 */
export function inMemoryAuthoredCatalogPort(): AuthoredCatalogPort {
	const snapshot = buildAuthoredCatalogSnapshot();
	const byReadingKey = new Map(
		snapshot.readings.map((row) => [row.readingKey, row] as const),
	);
	const readingsByShadowDescriptor = new Map<
		string,
		(typeof snapshot.readings)[number][]
	>();
	for (const row of snapshot.readings) {
		const bucket = readingsByShadowDescriptor.get(row.shadowDescriptorKey);
		if (bucket) bucket.push(row);
		else readingsByShadowDescriptor.set(row.shadowDescriptorKey, [row]);
	}
	const morphemesByLanguage = new Map<
		string,
		(typeof snapshot.morphemes)[number][]
	>();
	const morphemeByLangKindForm = new Map<
		string,
		(typeof snapshot.morphemes)[number]
	>();
	const morphemeByLangForm = new Map<
		string,
		(typeof snapshot.morphemes)[number]
	>();
	for (const entry of snapshot.morphemes) {
		const list = morphemesByLanguage.get(entry.language);
		if (list) list.push(entry);
		else morphemesByLanguage.set(entry.language, [entry]);
		morphemeByLangKindForm.set(entry.morphemeKey, entry);
		for (const allomorph of entry.allomorphs ?? []) {
			const aliasKey = morphemeCatalogKey(
				entry.language,
				entry.kind,
				allomorph,
			);
			if (!morphemeByLangKindForm.has(aliasKey)) {
				morphemeByLangKindForm.set(aliasKey, entry);
			}
		}
		const formKey = `${entry.language}:${entry.canonicalForm}`;
		if (!morphemeByLangForm.has(formKey)) {
			morphemeByLangForm.set(formKey, entry);
		}
	}
	const fusionsByKey = new Map<string, (typeof snapshot.fusions)[number][]>();
	for (const row of snapshot.fusions) {
		const key = `${row.language}:${row.form}`;
		const bucket = fusionsByKey.get(key);
		if (bucket) bucket.push(row);
		else fusionsByKey.set(key, [row]);
	}
	const shorthandsByKey = new Map(
		snapshot.shorthands.map(
			(row) => [`${row.language}:${row.normalizedForm}`, row] as const,
		),
	);
	const componentsByKey = new Map(
		snapshot.components.map((row) => [row.componentKey, row] as const),
	);
	const alternativesByLemmaKey = new Map(
		snapshot.alternatives.map(
			(row) => [row.lemmaKey, row.alternatives] as const,
		),
	);
	const guidesById = new Map(
		snapshot.guides.map((guide) => [guide.id, guide] as const),
	);
	const guidesByLanguage = new Map<
		string,
		(typeof snapshot.guides)[number][]
	>();
	for (const guide of snapshot.guides) {
		const bucket = guidesByLanguage.get(guide.language);
		if (bucket) bucket.push(guide);
		else guidesByLanguage.set(guide.language, [guide]);
	}
	const guideTriggersByKeyMap = new Map<
		string,
		(typeof snapshot.guideTriggers)[number][]
	>();
	for (const trigger of snapshot.guideTriggers) {
		const bucket = guideTriggersByKeyMap.get(trigger.triggerKey);
		if (bucket) bucket.push(trigger);
		else guideTriggersByKeyMap.set(trigger.triggerKey, [trigger]);
	}
	const closedRoutes = new Set(snapshot.closedRoutes);

	return {
		async hasAuthoredReading(reading) {
			try {
				return byReadingKey.has(readingIdentityKey(reading));
			} catch {
				return false;
			}
		},
		async authoredReading(reading) {
			try {
				return byReadingKey.get(readingIdentityKey(reading)) ?? null;
			} catch {
				return null;
			}
		},
		async authoredReadingByKey(readingKey) {
			return byReadingKey.get(readingKey) ?? null;
		},
		async authoredReadingsByShadowDescriptor(shadowDescriptorKey) {
			return readingsByShadowDescriptor.get(shadowDescriptorKey) ?? [];
		},
		async morphemesForLanguage(language) {
			return morphemesByLanguage.get(language) ?? [];
		},
		async morphemeByKindAndForm(language, kind, canonicalForm) {
			const normalized = normalizeMorphemeCanonicalForm(canonicalForm);
			if (normalized.length === 0) return null;
			return (
				morphemeByLangKindForm.get(
					morphemeCatalogKey(language, kind, normalized),
				) ?? null
			);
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
				const found = morphemeByLangForm.get(
					`${language}:${candidate}`,
				);
				if (found) return found;
			}
			return null;
		},
		async selectAuthoredArticle(reading) {
			const found = await this.authoredReading(reading);
			return found?.isArticle ? found : null;
		},
		async guideById(guideId) {
			return guidesById.get(guideId) ?? null;
		},
		async guideTriggersByKey(triggerKey) {
			return guideTriggersByKeyMap.get(triggerKey) ?? [];
		},
		async guidesForLanguage(language) {
			return guidesByLanguage.get(language) ?? [];
		},
		async fusionOneLiner(language, fusion) {
			const form = normalizeFusionForm(language, fusion.spelling);
			const rows = fusionsByKey.get(`${language}:${form}`) ?? [];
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
			const row = shorthandsByKey.get(`${language}:${normalized}`);
			if (!row) return null;
			return {
				kind: row.kind,
				form: row.form,
				expansions: row.expansions,
				formula: formatShorthandFormula(row.form, row.expansions),
			};
		},
		async closedRoute(route) {
			return closedRoutes.has(closedRouteKey(route));
		},
		async deriveGrammaticalComponent(surface) {
			const key = grammaticalComponentKey(surface);
			if (!key) return null;
			const row = componentsByKey.get(key);
			if (!row) {
				if (key.startsWith("de:det:"))
					throw new Error("Missing reviewed definite article cell.");
				return null;
			}
			return {
				surface: structuredClone(
					row.surface,
				) as AuthoredGrammaticalComponent["surface"],
				reading: structuredClone(
					row.reading,
				) as AuthoredGrammaticalComponent["reading"],
			};
		},
		async reviewedAlternatives(lemma) {
			if (lemma.family !== "Lexeme") return [];
			try {
				return (
					alternativesByLemmaKey.get(lemmaIdentityKey(lemma)) ?? []
				);
			} catch {
				return [];
			}
		},
		async reviewedAlternativeSummaries(lemma) {
			const alternatives = await this.reviewedAlternatives(lemma);
			return alternatives.map(
				({ feature, readingKey, canonicalForm }) => ({
					feature,
					readingKey,
					canonicalForm,
				}),
			);
		},
	};
}
