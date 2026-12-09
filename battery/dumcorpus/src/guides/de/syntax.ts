import type { AuthoredGuide } from "../types.js";

export const germanSyntaxGuides: readonly AuthoredGuide<"de">[] = [
	{
		id: "de/da-wo-compounds",
		language: "de",
		scope: "Grammar",
		level: "A2",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-pronouns-syntax",
			order: 3,
			nativeTerm: "Pronominaladverbien (da-/wo-)",
		},
		encounterFacets: ["de:adv:da-wo"],
		externalLinks: [
			{
				label: "da- and wo- Compounds (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/prepositions.html#da",
				source: "Dartmouth",
				language: "en",
			},
		],
		relatedGuides: ["de/personal-pronouns", "de/es-geht-um"],
		copy: {
			en: {
				title: "da- & wo- Compounds (damit, darauf, worüber)",
				oneLiner:
					"For things & clauses, fuse 'da(r)- / wo(r)-' + prep ('damit, worauf'); for people keep prep + pronoun ('mit ihm').",
				beats: [
					{
						heading: "Things get da-/wo-; people NEVER do",
						body: "Insert '-r-' before vowels ('darüber, woran'). Say 'Ich warte darauf' (on it / on that) and 'Worauf wartest du?' (on what?), but ALWAYS 'mit ihm / auf wen?' when referring to a person.",
					},
				],
				examples: [
					{
						dsl: "==Worauf== wartest du? — Ich warte ==darauf==, dass es aufhört zu regnen.",
						gloss: "What are you waiting for? — I'm waiting for it to stop raining.",
					},
				],
			},
			ru: {
				title: "Местоименные наречия (da-/wo- + предлог)",
				oneLiner:
					"Для вещей и фраз сливают da(r)- / wo(r)- + предлог (damit, worauf); для людей — предлог + местоимение (mit ihm).",
				beats: [
					{
						heading: "С людьми — только предлог + местоимение",
						body: "Перед гласной вставляется '-r-' ('darauf, worüber'). 'Ich freue mich darauf' = «я рад этому», но о человеке всегда говорят 'auf ihn / auf wen?' ('*worauf*' о человеке — ошибка).",
					},
				],
				examples: [
					{
						dsl: "==Wovon== sprichst du? — Ich spreche ==davon==, bald umzuziehen.",
						gloss: "О чём ты говоришь? — О том, чтобы скоро переехать.",
					},
				],
			},
		},
	},
	{
		id: "de/word-order",
		language: "de",
		scope: "Grammar",
		level: "A2",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-pronouns-syntax",
			order: 6,
			nativeTerm: "Wortstellung (V2 & Satzklammer)",
		},
		externalLinks: [
			{
				label: "German Word Order (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/wordorder.html",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Wortstellung im Satz (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Satz/Wortstellung/index.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: [
			"de/vorfeld-es",
			"de/separable-verbs",
			"de/relative-pronouns",
		],
		copy: {
			en: {
				title: "Word Order (V2, Inversion & Verb-Final)",
				oneLiner:
					"Main clauses lock the conjugated verb in Position 2; subordinate clauses ('weil, dass, obwohl') kick it to the end.",
				beats: [
					{
						heading:
							"Position 1 holds ONE whole slot — not one word",
						body: "Anything can sit in Position 1 (subject, time adverb, object, whole 'wenn'-clause). The finite verb STILL takes Position 2, so the subject simply steps right behind it ('Gestern habe ich ...').",
					},
					{
						heading: "Coordinating vs subordinating conjunctions",
						body: "'und, oder, aber, denn, sondern' sit in Position 0 (word order stays V2). Almost every other conjunction ('weil, dass, wenn, obwohl, während, bevor') sends the conjugated verb to the very end.",
					},
				],
				examples: [
					{
						dsl: "Heute Abend ==gehe== ich früh ins Bett, ==weil== ich morgen früh aufstehen ==muss==.",
						gloss: "Tonight I'm going to bed early because I have to get up early tomorrow.",
					},
				],
			},
			ru: {
				title: "Порядок слов (V2, инверсия и рамка)",
				oneLiner:
					"В главном предложении спрягаемый глагол строго на 2-м месте (V2); после weil, dass, obwohl он уходит в самый конец.",
				beats: [
					{
						heading: "1-я позиция — один целый член предложения",
						body: "На 1-м месте может стоять что угодно (время, место, целое придаточное с 'wenn'), но глагол всё равно остаётся 2-м, а подлежащее уходит сразу за ним ('Morgen fahre ich...').",
					},
					{
						heading: "Пять союзов нулевой позиции vs придаточные",
						body: "'und, oder, aber, denn, sondern' не сдвигают порядок слов (0-я позиция). Остальные союзы ('weil, dass, wenn, obwohl, bevor') отправляют спрягаемый глагол в самый конец.",
					},
				],
				examples: [
					{
						dsl: "Am Montag ==beginnt== der Kurs, ==obwohl== noch nicht alle da ==sind==.",
						gloss: "В понедельник начинается курс, хотя ещё не все пришли.",
					},
				],
			},
		},
	},
];
