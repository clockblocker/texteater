import type * as Dumling from "dumling/types";
import type { CompiledAuthoredGuide, GuideTriggerRow } from "./guide-types";
import { sharedLanguageAdapter } from "./languages/registry";

type LocalizedCopy = {
	readonly en: string;
	readonly ru: string;
};

export type FormalCueCertainty =
	| "always"
	| "usually"
	| "split"
	| "inherits"
	| "conditional";

type AccumulatorSlotVisibility = "skeleton" | "earned";

export type AuthoredCatalogMorphemeFormalCue = {
	readonly guideId: string;
	readonly bandId: string;
	readonly certainty: FormalCueCertainty;
	readonly label?: LocalizedCopy;
	readonly condition?: LocalizedCopy;
	readonly slotVisibility?: AccumulatorSlotVisibility;
	readonly formationFilter?: {
		readonly pos?: string;
		readonly separability?: "separable" | "inseparable";
	};
};

export type GuideMorphemeBandRow = {
	readonly guideId: string;
	readonly bandId: string;
	readonly language: string;
	readonly morphemeKey: string;
	readonly canonicalForm: string;
	readonly kind: string;
	readonly senseIndex: number;
	readonly certainty: FormalCueCertainty;
	readonly slotVisibility: AccumulatorSlotVisibility;
	readonly catalogTier: "core" | "compound";
	readonly glossEn: string;
	readonly glossRu: string;
	readonly labelEn?: string;
	readonly labelRu?: string;
	readonly conditionEn?: string;
	readonly conditionRu?: string;
	readonly filterPos?: string;
	readonly filterSeparability?: "separable" | "inseparable";
	readonly order: number;
};

export type AuthoredCatalogMorphemeSense = {
	readonly label?: LocalizedCopy;
	readonly gloss: LocalizedCopy;
	readonly coreFunction: LocalizedCopy;
	readonly derivedPos?: string;
	readonly derivedGender?: string;
	readonly readingHint?: LocalizedCopy;
	readonly formalCues?: readonly AuthoredCatalogMorphemeFormalCue[];
	readonly examples: readonly string[];
};

export type AuthoredCatalogMorphemePartRef = {
	readonly kind: string;
	readonly canonicalForm: string;
};

export type AuthoredCatalogMorpheme = {
	readonly morphemeKey: string;
	readonly language: string;
	readonly canonicalForm: string;
	readonly kind: string;
	readonly separability?: string;
	readonly catalogTier: "core" | "compound";
	readonly showFormations: boolean;
	readonly glossEn: string;
	readonly glossRu: string;
	readonly coreFunctionEn: string;
	readonly coreFunctionRu: string;
	readonly senses: readonly AuthoredCatalogMorphemeSense[];
	readonly allomorphs?: readonly string[];
	readonly parts?: readonly AuthoredCatalogMorphemePartRef[];
	readonly examples: readonly string[];
	readonly seeGuideId?: string;
};

/** NFC-normalizes and trims a morpheme canonical form while preserving case, hyphens, and diacritics. */
export function normalizeMorphemeCanonicalForm(form: string): string {
	return form.normalize("NFC").trim();
}

/** Canonical `(language, kind, canonicalForm)` identity key for an authored structural morpheme. */
export function morphemeCatalogKey(
	language: string,
	kind: string,
	canonicalForm: string,
): string {
	return `${language}:${kind}:${normalizeMorphemeCanonicalForm(canonicalForm)}`;
}

type AuthoredCatalogReading = {
	readonly readingKey: string;
	readonly lemmaKey: string;
	readonly language: string;
	readonly shadowDescriptorKey?: string;
	readonly isArticle: boolean;
	readonly reading: unknown;
	readonly lemma: unknown;
	readonly knowledge: unknown;
	readonly functionalFacets?: unknown;
	readonly usageTip?: LocalizedCopy;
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
	authoredReadingsByShadowDescriptor?(
		shadowDescriptorKey: string,
	): Promise<readonly AuthoredCatalogReading[]>;
	morphemesForLanguage(
		language: string,
	): Promise<readonly AuthoredCatalogMorpheme[]>;
	morphemeByKindAndForm(
		language: string,
		kind: string,
		canonicalForm: string,
	): Promise<AuthoredCatalogMorpheme | null>;
	/** @deprecated Prefer `morphemeByKindAndForm` so cross-kind forms never collide. */
	morphemeByForm?(
		language: string,
		canonicalForm: string,
	): Promise<AuthoredCatalogMorpheme | null>;
	selectAuthoredArticle(
		reading: unknown,
	): Promise<AuthoredCatalogReading | null>;
	guideById(guideId: string): Promise<CompiledAuthoredGuide | null>;
	guideTriggersByKey(triggerKey: string): Promise<readonly GuideTriggerRow[]>;
	guideMorphemeBandsForGuide(
		guideId: string,
	): Promise<readonly GuideMorphemeBandRow[]>;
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
