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
			en: "Expresses closing, directing attention toward a target, agreeing, or increasing.",
			ru: "Выражает закрывание, направленное внимание, согласие или рост.",
		},
		formalCues: [
			{
				guideId: "de/separable-verbs",
				bandId: "separable",
				certainty: "always",
				slotVisibility: "skeleton",
				formationFilter: { pos: "VERB" },
			},
		],
		examples: ["zumachen", "zuhören", "zustimmen", "zunehmen"],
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
			en: "Expresses return to an origin or previous state, giving back, or holding back.",
			ru: "Выражает возвращение в исходную точку или состояние, отдачу или сдерживание.",
		},
		formalCues: [
			{
				guideId: "de/separable-verbs",
				bandId: "separable",
				certainty: "always",
				slotVisibility: "earned",
				formationFilter: { pos: "VERB" },
			},
		],
		examples: [
			"zurückkommen",
			"zurückgeben",
			"zurückkehren",
			"zurückhalten",
		],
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
			en: "Expresses joining, summarizing, working jointly, or collapsing together.",
			ru: "Выражает объединение, обобщение, совместное действие или обрушение.",
		},
		formalCues: [
			{
				guideId: "de/separable-verbs",
				bandId: "separable",
				certainty: "always",
				slotVisibility: "earned",
				formationFilter: { pos: "VERB" },
			},
		],
		examples: [
			"zusammenfassen",
			"zusammenarbeiten",
			"zusammenhängen",
			"zusammenbrechen",
		],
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
			en: "Marks an intermediate step, temporary storage, or insertion between items.",
			ru: "Обозначает промежуточный этап, временное сохранение или вставку между элементами.",
		},
		formalCues: [
			{
				guideId: "de/separable-verbs",
				bandId: "separable",
				certainty: "always",
				slotVisibility: "earned",
				formationFilter: { pos: "VERB" },
			},
		],
		examples: ["zwischenspeichern", "zwischenlanden", "zwischenlagern"],
	}),
];
