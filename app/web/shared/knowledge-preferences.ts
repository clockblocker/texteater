import type * as Dumrel from "dumrel/types";
/** Complete app preferences; Dumrel accepts optional policy settings. */
export const DEFAULT_KNOWLEDGE_SETTINGS = {
	transcription: true,
	definition: true,
	translations: { en: true, ru: true },
	semanticRelations: {
		synonym: true,
		nearSynonym: true,
		antonym: true,
		nearAntonym: true,
		converse: true,
		causativeOf: true,
		passiveOf: false,
		hypernym: true,
		holonym: true,
		endonym: true,
	},
} satisfies Dumrel.KnowledgeSettings;
export type KnowledgePreferences = {
	transcription: boolean;
	definition: boolean;
	translations: { en: boolean; ru: boolean };
	semanticRelations: { [relation: string]: boolean };
	/** Preferred language for Authored Guides, Usage Tips, and on-demand explanations (ADR 0058). */
	explanationLanguage?: Dumrel.TranslationLanguage;
};

/** Resolves the Visitor's Explanation Language, defaulting from enabled translation languages. */
export function resolveExplanationLanguage(
	preferences: Pick<
		KnowledgePreferences,
		"explanationLanguage" | "translations"
	>,
): Dumrel.TranslationLanguage {
	if (preferences.explanationLanguage) return preferences.explanationLanguage;
	if (preferences.translations.en) return "en";
	if (preferences.translations.ru) return "ru";
	return "en";
}
/** The stored relation whose preference governs a projected inverse. */
export function relationPreference(
	relation: Dumrel.SemanticRelation,
): Dumrel.DirectSemanticRelation {
	switch (relation) {
		case "hyponym":
			return "hypernym";
		case "meronym":
			return "holonym";
		case "exonym":
			return "endonym";
		case "baseVerbOf":
			return "causativeOf";
		case "activeOf":
			return "passiveOf";
		default:
			return relation;
	}
}
