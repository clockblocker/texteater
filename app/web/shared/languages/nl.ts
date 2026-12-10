import { defineSharedLanguageAdapter } from "./types";

export const dutchSharedLanguageAdapter = defineSharedLanguageAdapter({
	language: "nl",
	wordSeparation: "whitespace",
	showZeroEnding: false,
	morphemeRailPosition: "above",
	foldWord: (word) => word.toLocaleLowerCase("nl").replace(/ĳ/gu, "ij"),
	expletivePronoun: "het",
	reflexivePronoun: "zich",
	neutralizesGenderInPlural: true,
	nounArticleByGender: {
		Com: "de",
		Neut: "het",
	},
	leadingArticlePattern: /^(?:de|het)(?:\/(?:de|het))?\s+/i,
	youglishLanguageName: "dutch",
	youglishLeadingPrefix: /^(?:(?:de|het)(?:\/(?:de|het))?|\(zich\)|zich)\s+/i,
	normalizeFusionForm: (spelling) =>
		spelling.toLocaleLowerCase("nl").replace(/[’‘´`]/gu, "'"),
	formatFusionFallback: (spelling, componentsJoined) =>
		`‘${spelling}’ is ‘${componentsJoined}’.`,
});
