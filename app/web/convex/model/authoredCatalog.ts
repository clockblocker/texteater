import type * as Dumling from "dumling/types";
import {
	lemmaIdentityKey,
	readingIdentityKey,
} from "../../server/linguisticIdentity";
import {
	definiteArticleComponentKey,
	SUBJECT_EXPLETIVE_ES_COMPONENT_KEY,
} from "../../shared/languages/de";
import { sharedLanguageAdapter } from "../../shared/languages/registry";
import type { MutationCtx, QueryCtx } from "../_generated/server";

export { definiteArticleComponentKey, SUBJECT_EXPLETIVE_ES_COMPONENT_KEY };

export type AuthoredCatalogReading = {
	readonly readingKey: string;
	readonly lemmaKey: string;
	readonly language: string;
	readonly isArticle: boolean;
	readonly reading: unknown;
	readonly lemma: unknown;
	readonly knowledge: unknown;
};

export type AuthoredFusionInput = {
	readonly spelling: string;
	readonly components: readonly {
		readonly span: string;
		readonly surface: string;
	}[];
};

export type AuthoredGrammaticalComponent = {
	readonly surface: Dumling.Surface<"de", "Lexeme", "DET" | "PRON">;
	readonly reading: Dumling.Reading<"de", "Lexeme", "DET" | "PRON">;
};

export type AuthoredGrammaticalAlternative = {
	readonly feature: "case" | "person" | "number" | "gender";
	readonly readingKey: string;
	readonly canonicalForm: string;
	readonly reading: Dumling.Reading<"de">;
};

/**
 * Storage-agnostic port for reviewed Authored Catalog lookups (#1385).
 * Convex isolates read indexed catalog tables via `convexAuthoredCatalogPort`,
 * while offline Node scripts, `"use node"` actions, and unit tests can use
 * `inMemoryAuthoredCatalogPort` over `dumcorpus/inventories`.
 */
export type AuthoredCatalogPort = {
	authoredReading(reading: unknown): Promise<AuthoredCatalogReading | null>;
	selectAuthoredArticle(
		reading: unknown,
	): Promise<AuthoredCatalogReading | null>;
	fusionOneLiner(
		language: string,
		fusion: AuthoredFusionInput,
	): Promise<string | null>;
	closedRoute(route: {
		readonly language: string;
		readonly family: string;
		readonly kind: string;
	}): Promise<boolean>;
	deriveGrammaticalComponent(
		surface: Dumling.Surface,
	): Promise<AuthoredGrammaticalComponent | null>;
	reviewedAlternatives(
		lemma: Dumling.Lemma,
	): Promise<readonly AuthoredGrammaticalAlternative[]>;
};

export function closedRouteKey(route: {
	readonly language: string;
	readonly family: string;
	readonly kind: string;
}): string {
	return `${route.language}:${route.family}:${route.kind}`;
}

export function normalizeFusionForm(
	language: string,
	spelling: string,
): string {
	const adapter = sharedLanguageAdapter(language);
	return adapter
		? adapter.normalizeFusionForm(spelling)
		: spelling.toLocaleLowerCase(language);
}

/** Language-dispatched fallback one-liner when a fusion is not a closed reviewed entry. */
export function formatFusionFallback(
	language: string,
	fusion: AuthoredFusionInput,
): string | null {
	const adapter = sharedLanguageAdapter(language);
	if (!adapter) return null;
	const joined = fusion.components.map(({ surface }) => surface).join(" ");
	return adapter.formatFusionFallback(fusion.spelling, joined);
}

/**
 * Pure key derivation for `deriveGrammaticalComponent`: delegates to the
 * language's `SharedLanguageAdapter` without importing any inventory data.
 */
export function grammaticalComponentKey(
	surface: Dumling.Surface,
): string | null {
	return (
		sharedLanguageAdapter(surface.language)?.grammaticalComponentKey?.(
			surface,
		) ?? null
	);
}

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

/** Convex database adapter for `AuthoredCatalogPort` (zero `dumcorpus/inventories` imports). */
export function convexAuthoredCatalogPort(ctx: ReadCtx): AuthoredCatalogPort {
	return {
		async authoredReading(reading) {
			const key = tryReadingKey(reading);
			if (!key) return null;
			const row = await ctx.db
				.query("authoredCatalogReadings")
				.withIndex("by_reading_key", (q) => q.eq("readingKey", key))
				.unique();
			if (!row) return null;
			return {
				readingKey: row.readingKey,
				lemmaKey: row.lemmaKey,
				language: row.language,
				isArticle: row.isArticle,
				reading: JSON.parse(row.readingJson) as unknown,
				lemma: JSON.parse(row.lemmaJson) as unknown,
				knowledge: JSON.parse(row.knowledgeJson) as unknown,
			};
		},

		async selectAuthoredArticle(reading) {
			const found = await this.authoredReading(reading);
			return found?.isArticle ? found : null;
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
	};
}
