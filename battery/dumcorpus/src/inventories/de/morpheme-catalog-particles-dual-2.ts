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
			en: "again / back (mostly separable; inseparable in wiederholen 'repeat')",
			ru: "снова, обратно (обычно разд.; неразд. в wiederholen «повторять»)",
		},
		coreFunction: {
			en: "Almost always stressed separable for repetition or return (wiederkommen, wiederfinden, wiedererkennen); famously inseparable in wiederholen ('repeat' → wiederholt).",
			ru: "Почти всегда разделяемая со значением повтора или возврата (wiederkommen, wiedererkennen); неразделяемая в wiederholen («повторять» → wiederholt).",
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
					en: "Stressed separable with -ge- in Partizip II (wiederkommen → wiedergekommen, wiederfinden → wiedergefunden).",
					ru: "Ударная разделяемая с -ge- в Partizip II (wiederkommen → wiedergekommen).",
				},
				examples: ["wiederkommen", "wiederfinden", "wiedererkennen"],
			},
			{
				label: {
					en: "Inseparable (wiederholen)",
					ru: "Неразделяемая (wiederholen)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "repeating (wiederholen 'repeat')",
					ru: "повторение (wiederholen «повторять»)",
				},
				coreFunction: {
					en: "Unstressed inseparable in wiederholen ('repeat' → wiederholt), contrasting with separable wiederholen ('fetch back' → wiedergeholt).",
					ru: "Безударная неразделяемая в wiederholen («повторять» → wiederholt) в отличие от разделяемого wiederholen («принести обратно»).",
				},
				examples: ["wiederholen"],
			},
		],
		examples: ["wiederholen", "wiederkommen", "wiedererkennen"],
		seeGuideId: "de/separable-verbs",
	},
];
