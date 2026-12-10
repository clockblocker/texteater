import type * as Dumrel from "dumrel/types";

/**
 * Closed structural morpheme kinds authored in `dumcorpus/inventories` and
 * synced to Convex `authoredCatalogMorphemes` (ADR 0051, ADR 0059).
 * Open-class `Root` morphemes are intentionally excluded from Tier A.
 */
export type MorphemeCatalogKind =
	| "Prefix"
	| "Suffix"
	| "Suffixoid"
	| "Postfix"
	| "Interfix"
	| "Ending"
	| "Transfix"
	| "Circumfix"
	| "Infix"
	| "Duplifix";

export type MorphemeSeparability =
	| "Inseparable"
	| "Separable"
	| "Dual"
	| "Nominal";

export type MorphemeCatalogTier = "core" | "compound";

export type MorphemeLocalizedText = {
	readonly [K in Dumrel.TranslationLanguage]: string;
};

/** One sense of a polysemous or multi-POS structural morpheme (e.g. DE `-er` noun vs verb). */
export type MorphemeCatalogSense = {
	readonly label?: MorphemeLocalizedText;
	readonly gloss: MorphemeLocalizedText;
	readonly coreFunction: MorphemeLocalizedText;
	readonly derivedPos?: string;
	readonly derivedGender?: string;
	readonly readingHint?: MorphemeLocalizedText;
	readonly examples: readonly string[];
};

/** Reference to a component morpheme inside a compound particle (e.g. `hinaus-` → `hin-` + `aus-`). */
export type MorphemeCatalogPartRef = {
	readonly kind: MorphemeCatalogKind;
	readonly canonicalForm: string;
};

/**
 * Curated learner entry for one closed-class structural morpheme synced to
 * Convex so Breakdown chips, the Inline Morpheme Inspector, and Affix Hub-Spoke
 * Lenses explain every structural piece at `$0` without fake Lemmas (ADR 0059).
 */
export type MorphemeCatalogEntry = {
	readonly language: string;
	readonly canonicalForm: string;
	readonly kind: MorphemeCatalogKind;
	readonly separability?: MorphemeSeparability;
	readonly catalogTier: MorphemeCatalogTier;
	readonly showFormations: boolean;
	/** Concise 3–7 word summary for inline Breakdown chips and the Inspector strip. */
	readonly gloss: MorphemeLocalizedText;
	/** Primary learner overview matching the lead sense. */
	readonly coreFunction: MorphemeLocalizedText;
	readonly senses: readonly [MorphemeCatalogSense, ...MorphemeCatalogSense[]];
	readonly allomorphs?: readonly string[];
	readonly parts?: readonly MorphemeCatalogPartRef[];
	readonly examples: readonly string[];
	readonly seeGuideId?: string;
};

/** NFC-normalizes and trims a morpheme canonical form while preserving case, hyphens, and diacritics. */
export function normalizeMorphemeForm(form: string): string {
	return form.normalize("NFC").trim();
}

/** Canonical `(language, kind, canonicalForm)` identity key for an authored structural morpheme. */
export function morphemeKeyFor(
	language: string,
	kind: string,
	canonicalForm: string,
): string {
	return `${language}:${kind}:${normalizeMorphemeForm(canonicalForm)}`;
}

/** Compact helper for single-sense structural morpheme entries. */
export function singleSenseMorpheme(input: {
	readonly language: string;
	readonly canonicalForm: string;
	readonly kind: MorphemeCatalogKind;
	readonly separability?: MorphemeSeparability;
	readonly catalogTier?: MorphemeCatalogTier;
	readonly showFormations?: boolean;
	readonly gloss: MorphemeLocalizedText;
	readonly coreFunction: MorphemeLocalizedText;
	readonly derivedPos?: string;
	readonly derivedGender?: string;
	readonly readingHint?: MorphemeLocalizedText;
	readonly allomorphs?: readonly string[];
	readonly parts?: readonly MorphemeCatalogPartRef[];
	readonly examples: readonly string[];
	readonly seeGuideId?: string;
}): MorphemeCatalogEntry {
	const sense: MorphemeCatalogSense = {
		gloss: input.gloss,
		coreFunction: input.coreFunction,
		...(input.derivedPos ? { derivedPos: input.derivedPos } : {}),
		...(input.derivedGender ? { derivedGender: input.derivedGender } : {}),
		...(input.readingHint ? { readingHint: input.readingHint } : {}),
		examples: input.examples,
	};
	return {
		language: input.language,
		canonicalForm: input.canonicalForm,
		kind: input.kind,
		...(input.separability ? { separability: input.separability } : {}),
		catalogTier: input.catalogTier ?? "core",
		showFormations: input.showFormations ?? input.kind !== "Ending",
		gloss: input.gloss,
		coreFunction: input.coreFunction,
		senses: [sense],
		...(input.allomorphs && input.allomorphs.length > 0
			? { allomorphs: input.allomorphs }
			: {}),
		...(input.parts && input.parts.length > 0
			? { parts: input.parts }
			: {}),
		examples: input.examples,
		...(input.seeGuideId ? { seeGuideId: input.seeGuideId } : {}),
	};
}
