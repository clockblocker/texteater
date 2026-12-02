import type { SplitLanguageRules } from "./types.js";

export const frenchSplitRules: SplitLanguageRules = {
	sentenceInternalAbbreviations: ["Mme", "Mlle", "Mgr", "MM"],
	sentenceOpeningWords: [
		"Il",
		"Elle",
		"Ils",
		"Elles",
		"Le",
		"La",
		"Les",
		"Un",
		"Une",
		"Je",
		"Nous",
		"Vous",
		"On",
		"Puis",
		"Mais",
		"Et",
	],
};
