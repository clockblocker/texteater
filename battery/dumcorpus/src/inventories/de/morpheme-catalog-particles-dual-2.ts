import type { MorphemeCatalogEntry } from "../morpheme-catalog-types.js";

export const germanDualParticlesPart2: readonly MorphemeCatalogEntry[] = [
	{
		language: "de",
		canonicalForm: "wieder-",
		kind: "Prefix",
		separability: "Dual",
		catalogTier: "core",
		showFormations: true,
		gloss: {
			en: "again / back / repeating",
			ru: "снова, обратно, повторение",
		},
		coreFunction: {
			en: "Almost always stressed separable for repetition or return; unstressed inseparable in the 'repeat' sense.",
			ru: "Почти всегда ударная разделяемая со значением повтора или возврата; безударная неразделяемая в значении повторения.",
		},
		senses: [
			{
				label: {
					en: "Separable (default)",
					ru: "Разделяемая (основная)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "again / back / restoring",
					ru: "снова, обратно, возвращение",
				},
				coreFunction: {
					en: "Stressed separable prefix taking -ge- inside Partizip II.",
					ru: "Ударная разделяемая приставка с -ge- внутри Partizip II.",
				},
				formalCues: [
					{
						guideId: "de/separable-verbs",
						bandId: "dual",
						certainty: "split",
						formationFilter: {
							pos: "VERB",
							separability: "separable",
						},
					},
				],
				examples: ["wiederkommen", "wiederfinden", "wiedererkennen"],
			},
			{
				label: {
					en: "Inseparable (repeating)",
					ru: "Неразделяемая (повторение)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "repeating an action or lesson",
					ru: "повторение действия или материала",
				},
				coreFunction: {
					en: "Unstressed inseparable sense omitting ge- in Partizip II, contrasting with the stressed separable 'fetch back' sense.",
					ru: "Безударное неразделяемое значение без ge- в Partizip II, противопоставленное ударному значению возврата.",
				},
				formalCues: [
					{
						guideId: "de/separable-verbs",
						bandId: "dual",
						certainty: "split",
						formationFilter: {
							pos: "VERB",
							separability: "inseparable",
						},
					},
					{
						guideId: "de/participles",
						bandId: "no-ge",
						certainty: "always",
						slotVisibility: "earned",
						formationFilter: {
							pos: "VERB",
							separability: "inseparable",
						},
					},
				],
				examples: ["wiederholen"],
			},
		],
		examples: ["wiederholen", "wiederkommen", "wiedererkennen"],
	},
];
