import { translationLanguageValues } from "dumrel";
import type { KnowledgePreferences } from "../../../../shared/knowledge-preferences";
import type { NoteDataFor } from "./data";

/**
 * Whether a Reading Note's primary Meaning batch (all enabled translation
 * languages plus its Definition, when enabled) is still loading (Decision A3,
 * Beat 2). While true, both Translations and Definition hold calm static
 * placeholders so `EN`, `RU`, and `Definition` reveal together in one single
 * opacity fade once every enabled primary aspect has landed (or once
 * `knowledgeState.activity` stops loading).
 */
export function isPrimaryMeaningPending(
	noteData: {
		readonly knowledge: NoteDataFor<"Reading">["knowledge"];
		readonly knowledgeState: NoteDataFor<"Reading">["knowledgeState"];
	},
	knowledgeSettings: {
		readonly translations: KnowledgePreferences["translations"];
		readonly definition: KnowledgePreferences["definition"];
	},
): boolean {
	if (noteData.knowledgeState.activity !== "Loading") return false;
	const missingTranslation = translationLanguageValues.some(
		(language) =>
			knowledgeSettings.translations[language] &&
			(noteData.knowledge.translations?.[language]?.length ?? 0) === 0,
	);
	const definitionText = noteData.knowledge.definition;
	const missingDefinition =
		knowledgeSettings.definition &&
		(typeof definitionText !== "string" ||
			definitionText.trim().length === 0);
	return missingTranslation || missingDefinition;
}
