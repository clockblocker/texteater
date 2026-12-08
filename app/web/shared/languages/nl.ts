import { defineSharedLanguageAdapter } from "./types";

export const dutchSharedLanguageAdapter = defineSharedLanguageAdapter({
	language: "nl",
	wordSeparation: "whitespace",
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
	youtubeAcceptLanguage: "nl-NL,nl;q=0.9,en;q=0.8",
	youtubeCountryCode: "NL",
});
