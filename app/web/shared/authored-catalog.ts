import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";
import type { CompiledAuthoredGuide, GuideTriggerRow } from "./guide-types";
import { sharedLanguageAdapter } from "./languages/registry";

export type AuthoredCatalogMorpheme = {
	readonly morphemeKey: string;
	readonly language: string;
	readonly canonicalForm: string;
	readonly kind: string;
	readonly separability?: string;
	readonly glossEn: string;
	readonly glossRu: string;
	readonly coreFunctionEn: string;
	readonly coreFunctionRu: string;
	readonly examples: readonly string[];
};

type AuthoredCatalogReading = {
	readonly readingKey: string;
	readonly lemmaKey: string;
	readonly language: string;
	readonly isArticle: boolean;
	readonly reading: unknown;
	readonly lemma: unknown;
	readonly knowledge: unknown;
	readonly functionalFacets?: unknown;
	readonly usageTip?: Readonly<Record<Dumrel.TranslationLanguage, string>>;
	readonly seeGuideId?: string;
};

export type AuthoredFusionInput = {
	readonly spelling: string;
	readonly components: readonly {
		readonly span: string;
		readonly surface: string;
	}[];
};

export type AuthoredShorthandKind = "Clitic" | "Abbreviation";

/** Compact Layer-1 structural expansion for a clitic or abbreviation (`'ne = eine`, `z.B. = zum Beispiel`). */
type AuthoredShorthandExpansion = {
	readonly kind: AuthoredShorthandKind;
	readonly form: string;
	readonly expansions: readonly string[];
	readonly formula: string;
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

type AuthoredGrammaticalAlternativeSummary = Omit<
	AuthoredGrammaticalAlternative,
	"reading"
>;

/**
 * Storage-agnostic port for reviewed Authored Catalog lookups (#1385).
 * Convex isolates read indexed catalog tables via `convexAuthoredCatalogPort`,
 * while offline Node scripts, `"use node"` actions, and unit tests can use
 * `inMemoryAuthoredCatalogPort` over `dumcorpus/inventories`.
 */
export type AuthoredCatalogPort = {
	hasAuthoredReading(reading: unknown): Promise<boolean>;
	authoredReading(reading: unknown): Promise<AuthoredCatalogReading | null>;
	authoredReadingByKey?(
		readingKey: string,
	): Promise<AuthoredCatalogReading | null>;
	morphemesForLanguage?(
		language: string,
	): Promise<readonly AuthoredCatalogMorpheme[]>;
	morphemeByForm?(
		language: string,
		canonicalForm: string,
	): Promise<AuthoredCatalogMorpheme | null>;
	selectAuthoredArticle(
		reading: unknown,
	): Promise<AuthoredCatalogReading | null>;
	guideById(guideId: string): Promise<CompiledAuthoredGuide | null>;
	guideTriggersByKey(triggerKey: string): Promise<readonly GuideTriggerRow[]>;
	guidesForLanguage(
		language: string,
	): Promise<readonly CompiledAuthoredGuide[]>;
	fusionOneLiner(
		language: string,
		fusion: AuthoredFusionInput,
	): Promise<string | null>;
	shorthandExpansion(
		language: string,
		text: string,
	): Promise<AuthoredShorthandExpansion | null>;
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
	reviewedAlternativeSummaries(
		lemma: Dumling.Lemma,
	): Promise<readonly AuthoredGrammaticalAlternativeSummary[]>;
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

export function normalizeShorthandForm(language: string, text: string): string {
	return text
		.trim()
		.replace(/[’‘´`]/gu, "'")
		.toLocaleLowerCase(language);
}

export function formatShorthandFormula(
	form: string,
	expansions: readonly string[],
): string {
	return `${form} = ${expansions.join(" / ")}`;
}
