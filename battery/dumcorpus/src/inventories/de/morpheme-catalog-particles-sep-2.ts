import {
	type MorphemeCatalogEntry,
	singleSenseMorpheme,
} from "../morpheme-catalog-types.js";

export const germanSeparableParticlesPart2: readonly MorphemeCatalogEntry[] = [
	singleSenseMorpheme({
		language: "de",
		canonicalForm: "zu-",
		kind: "Prefix",
		separability: "Separable",
		derivedPos: "VERB",
		gloss: {
			en: "closed / toward / adding / agreeing",
			ru: "закрытие, к-, добавление, согласие",
		},
		coreFunction: {
			en: "Closing (zumachen), directing attention toward (zuhören, zusehen), agreeing (zustimmen), or increasing (zunehmen).",
			ru: "Закрывание (zumachen), внимание к объекту (zuhören), согласие (zustimmen), рост (zunehmen).",
		},
		examples: ["zumachen", "zuhören", "zustimmen", "zunehmen"],
		seeGuideId: "de/separable-verbs",
	}),
	singleSenseMorpheme({
		language: "de",
		canonicalForm: "zurück-",
		kind: "Prefix",
		separability: "Separable",
		derivedPos: "VERB",
		gloss: {
			en: "back / returning / receding",
			ru: "назад, обратно, возврат",
		},
		coreFunction: {
			en: "Return to origin or previous state (zurückkommen, zurückgeben, zurückkehren).",
			ru: "Возвращение в исходную точку или состояние (zurückkommen, zurückgeben).",
		},
		examples: [
			"zurückkommen",
			"zurückgeben",
			"zurückkehren",
			"zurückhalten",
		],
		seeGuideId: "de/separable-verbs",
	}),
	singleSenseMorpheme({
		language: "de",
		canonicalForm: "zusammen-",
		kind: "Prefix",
		separability: "Separable",
		derivedPos: "VERB",
		gloss: {
			en: "together / combining / collapsing",
			ru: "вместе, соединение, сведение / крушение",
		},
		coreFunction: {
			en: "Joining or summarizing (zusammenfassen, zusammenarbeiten) or collapsing together (zusammenbrechen).",
			ru: "Объединение и обобщение (zusammenfassen, zusammenarbeiten) или обрушение (zusammenbrechen).",
		},
		examples: [
			"zusammenfassen",
			"zusammenarbeiten",
			"zusammenhängen",
			"zusammenbrechen",
		],
		seeGuideId: "de/separable-verbs",
	}),
	singleSenseMorpheme({
		language: "de",
		canonicalForm: "zwischen-",
		kind: "Prefix",
		separability: "Separable",
		gloss: {
			en: "between / intermediate / interim",
			ru: "между, промежуточный",
		},
		coreFunction: {
			en: "Marks an intermediate step, temporary storage, or insertion between items (zwischenlagern, zwischenspeichern, zwischenlanden).",
			ru: "Обозначает промежуточный этап или вставку (zwischenlagern, zwischenspeichern, zwischenlanden).",
		},
		examples: ["zwischenspeichern", "zwischenlanden", "zwischenlagern"],
		seeGuideId: "de/separable-verbs",
	}),
];
