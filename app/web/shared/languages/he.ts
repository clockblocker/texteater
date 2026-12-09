import { defineSharedLanguageAdapter } from "./types";

/** Hebrew uses the shared reader without Germanic citation or reflexive rules. */
export const hebrewSharedLanguageAdapter = defineSharedLanguageAdapter({
	language: "he",
	wordSeparation: "whitespace",
	foldWord: (word) => word.normalize("NFC"),
	expletivePronoun: null,
	reflexivePronoun: null,
	neutralizesGenderInPlural: false,
	nounArticleByGender: {},
	leadingArticlePattern: /(?!)/u,
	youglishLanguageName: "hebrew",
	youglishLeadingPrefix: /(?!)/u,
	normalizeFusionForm: (spelling) => spelling.normalize("NFC"),
	formatFusionFallback: (spelling, componentsJoined) =>
		`‘${spelling}’ is ‘${componentsJoined}’.`,
});
