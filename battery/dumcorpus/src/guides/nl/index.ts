import type { AuthoredGuide } from "../types.js";

/**
 * Starter Dutch Grammar Guides backing formal morpheme cues and live pattern
 * accumulation (`nl/gender`, `nl/separable-verbs`, `nl/voltooid-deelwoord`)
 * (ADR 0061).
 */
export const dutchGuides: readonly AuthoredGuide<"nl">[] = [
	{
		id: "nl/gender",
		language: "nl",
		scope: "Grammar",
		level: "A1",
		anchors: [],
		taxonomy: {
			role: "feature",
			order: 1,
			nativeTerm: "Woordgeslacht",
		},
		encounterFacets: ["nl:noun:gender"],
		accumulatorBands: [
			{
				id: "common",
				order: 1,
				source: "morpheme",
				visibility: "skeleton",
				tone: "common",
				label: { en: "de (Common)", ru: "de (Общий род)" },
				shortLabel: { en: "de (Common)", ru: "de" },
				note: {
					en: "Roughly two-thirds of Dutch nouns take de, including all plurals.",
					ru: "Около двух третей нидерландских существительных и все формы мн. ч. берут de.",
				},
				expectedMatch: { feature: "gender", value: "Com" },
			},
			{
				id: "neut",
				order: 2,
				source: "morpheme",
				visibility: "skeleton",
				tone: "neuter",
				label: { en: "het (Neuter)", ru: "het (Средний род)" },
				shortLabel: { en: "het (Neut)", ru: "het" },
				note: {
					en: "Every diminutive (-je/-tje/-etje/-pje/-kje) and nominalized verb infinitive takes het.",
					ru: "Все уменьшительные на -je/-tje/-etje/-pje/-kje и субстантивированные глаголы берут het.",
				},
				expectedMatch: { feature: "gender", value: "Neut" },
			},
			{
				id: "split",
				order: 3,
				source: "morpheme",
				visibility: "skeleton",
				tone: "contrast",
				label: {
					en: "de / het (Split by sense)",
					ru: "de / het (Зависит от значения)",
				},
				shortLabel: { en: "de / het", ru: "de / het" },
				note: {
					en: "Some derivational suffixes split between de (states/fields) and het (collectives/territories).",
					ru: "Некоторые суффиксы делятся на de (состояния/сферы) и het (совокупности/области).",
				},
			},
		],
		relatedGuides: ["nl/voltooid-deelwoord"],
		copy: {
			en: {
				title: "Noun Gender (de / het)",
				chipLabel: "Noun gender (de/het)",
				oneLiner:
					"Dutch splits singular nouns into de (common) and het (neuter); suffixes and compounds predict most of them.",
				beats: [
					{
						heading: "Compounds obey their last noun",
						body: "Just like German, a Dutch compound always takes the article of its final element, and every plural noun takes 'de'.",
					},
					{
						heading: "Diminutives override everything",
						body: "Adding '-je' (or '-tje, -etje, -pje, -kje') turns any noun into a 'het' word in the singular, regardless of its base gender.",
					},
				],
				examples: [
					{
						dsl: "{c:de} vrij{c:heid}, {n:het} huis{n:je}",
						gloss: "freedom (-heid → de), little house (-je → het).",
					},
				],
			},
			ru: {
				title: "Род существительных (de / het)",
				chipLabel: "Род (de / het)",
				oneLiner:
					"В ед. ч. существительные делятся на общий (de) и средний (het) род; суффиксы и композиты часто подсказывают выбор.",
				beats: [
					{
						heading: "В композитах решает последняя часть",
						body: "Род сложного слова всегда задаёт его последний элемент, а во множественном числе у всех существительных единый артикль 'de'.",
					},
					{
						heading: "Уменьшительные всегда берут het",
						body: "Суффикс '-je' (и варианты '-tje, -etje, -pje, -kje') всегда переводит существительное в средний род 'het' в единственном числе.",
					},
				],
				examples: [
					{
						dsl: "{c:de} vrij{c:heid}, {n:het} huis{n:je}",
						gloss: "свобода (-heid → de), домик (-je → het).",
					},
				],
			},
		},
	},
	{
		id: "nl/separable-verbs",
		language: "nl",
		scope: "Grammar",
		level: "A1",
		anchors: [],
		taxonomy: {
			role: "feature",
			order: 2,
			nativeTerm: "Scheidbare werkwoorden",
		},
		encounterFacets: ["nl:verb:separable"],
		accumulatorBands: [
			{
				id: "inseparable",
				order: 1,
				source: "morpheme",
				visibility: "skeleton",
				tone: "contrast",
				label: {
					en: "Inseparable prefixes (unstressed, no ge-)",
					ru: "Неотделяемые приставки (безударные, без ge-)",
				},
				shortLabel: { en: "inseparable", ru: "неотдел." },
				note: {
					en: "Six unstressed prefixes never detach and never take ge- in the past participle.",
					ru: "Шесть безударных приставок никогда не отделяются и не принимают ge- в причастии.",
				},
				expectedMatch: { feature: "hasSepPrefix", value: false },
			},
			{
				id: "separable",
				order: 2,
				source: "morpheme",
				visibility: "earned",
				tone: "trigger",
				label: {
					en: "Separable prefixes (stressed, split off)",
					ru: "Отделяемые приставки (ударные, уходят в конец)",
				},
				shortLabel: { en: "separable", ru: "отдел." },
				note: {
					en: "Carry primary stress, detach to the clause end in main clauses, and wrap around ge- and te.",
					ru: "Несут ударение, уходят в конец главного предложения и пускают внутрь ge- и te.",
				},
				expectedMatch: { feature: "hasSepPrefix", value: true },
			},
			{
				id: "dual",
				order: 3,
				source: "morpheme",
				visibility: "skeleton",
				tone: "effect",
				label: {
					en: "Dual prefixes (stress decides)",
					ru: "Двойные приставки (решает ударение)",
				},
				shortLabel: { en: "dual prefix", ru: "двойная приставка" },
				note: {
					en: "Stressed = separable & concrete (with -ge-); unstressed = inseparable & figurative (no ge-).",
					ru: "Ударная — отделяемая (с -ge-); безударная — неотделяемая и переносная (без ge-).",
				},
			},
		],
		relatedGuides: ["nl/voltooid-deelwoord"],
		copy: {
			en: {
				title: "Separable Verbs (Scheidbare werkwoorden)",
				chipLabel: "Separable verbs",
				oneLiner:
					"Stressed Dutch prefixes detach to the end of main clauses and let 'ge-' and 'te' slip inside.",
				beats: [
					{
						heading: "Stress separates the two systems",
						body: "Stressed particles split off in main clauses and take '-ge-' inside the participle. Unstressed inseparable prefixes stay glued to the stem and omit 'ge-'.",
					},
				],
				examples: [
					{
						dsl: "De trein ==komt== om acht uur ==aan==.",
						gloss: "The train arrives at eight ('aankomen').",
					},
				],
			},
			ru: {
				title: "Отделяемые глаголы (Scheidbare werkwoorden)",
				chipLabel: "Отделяемые глаголы",
				oneLiner:
					"Ударные приставки уходят в конец главного предложения и пускают внутрь ge- и te.",
				beats: [
					{
						heading: "Ударение разделяет две группы",
						body: "Ударные приставки отделяются в главном предложении и принимают '-ge-' внутрь причастия. Безударные неотделяемые приставки остаются при корне и обходятся без 'ge-'.",
					},
				],
				examples: [
					{
						dsl: "De trein ==komt== om acht uur ==aan==.",
						gloss: "Поезд прибывает в восемь ('aankomen').",
					},
				],
			},
		},
	},
	{
		id: "nl/voltooid-deelwoord",
		language: "nl",
		scope: "Grammar",
		level: "A2",
		anchors: [],
		taxonomy: {
			role: "feature",
			order: 3,
			nativeTerm: "Voltooid deelwoord",
		},
		encounterFacets: ["nl:verb:participle"],
		accumulatorBands: [
			{
				id: "no-ge",
				order: 1,
				source: "morpheme",
				visibility: "skeleton",
				tone: "trigger",
				label: {
					en: "No ge- in past participle",
					ru: "Без ge- в причастии прошедшего времени",
				},
				shortLabel: { en: "no ge-", ru: "без ge-" },
				note: {
					en: "Unlike German, Dutch -eren verbs DO take ge- (geprobeerd); only unstressed inseparable prefixes omit ge-.",
					ru: "В отличие от немецкого, голландские глаголы на -eren берут ge- (geprobeerd); без ge- обходятся только безударные неотделяемые приставки.",
				},
			},
		],
		relatedGuides: ["nl/separable-verbs"],
		copy: {
			en: {
				title: "Past Participle (Voltooid deelwoord)",
				chipLabel: "Past participle",
				oneLiner:
					"Dutch past participles normally add 'ge-' (including '-eren' verbs), except after unstressed inseparable prefixes.",
				beats: [
					{
						heading:
							"Only unstressed inseparable prefixes drop ge-",
						body: "Verbs beginning with an unstressed inseparable prefix skip 'ge-' completely. Watch the German contrast: Dutch '-eren' loan verbs DO keep 'ge-' ('studeren → gestudeerd').",
					},
				],
				examples: [
					{
						dsl: "Ik heb het boek ==betaald== en ==gestudeerd==.",
						gloss: "I paid for the book ('be-' drops ge-) and studied ('-eren' keeps ge-!).",
					},
				],
			},
			ru: {
				title: "Причастие прошедшего времени (Voltooid deelwoord)",
				chipLabel: "Причастие прош. вр.",
				oneLiner:
					"Нидерландское причастие обычно берёт ge- (даже у глаголов на -eren), кроме безударных неотделяемых приставок.",
				beats: [
					{
						heading:
							"Без ge- только безударные неотделяемые приставки",
						body: "Глаголы с безударной неотделяемой приставкой пропускают 'ge-'. Важное отличие от немецкого: заимствованные глаголы на '-eren' в нидерландском ПРИНИМАЮТ 'ge-' ('studeren → gestudeerd').",
					},
				],
				examples: [
					{
						dsl: "Ik heb het boek ==betaald== en ==gestudeerd==.",
						gloss: "Я оплатил книгу ('be-' без ge-) и поучился ('-eren' с ge-!).",
					},
				],
			},
		},
	},
];
