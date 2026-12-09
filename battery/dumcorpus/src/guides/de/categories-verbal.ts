import type { AuthoredGuide } from "../types.js";

export const germanCategoryHubsVerbal: readonly AuthoredGuide<"de">[] = [
	{
		id: "de/cat-tense",
		language: "de",
		scope: "Grammar",
		anchors: [],
		explainLinkable: false,
		taxonomy: {
			role: "category",
			order: 3,
			nativeTerm: "Tempus",
		},
		encounterFacets: [
			"de:tense:praesens",
			"de:tense:praeteritum",
			"de:tense:perfekt",
			"de:tense:plusquamperfekt",
			"de:tense:futur",
			"de:aux:sein-am",
			"de:verb:ersatzinfinitiv",
		],
		externalLinks: [
			{
				label: "German Verb Tenses (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/verbs.html",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Tempus — Zeitformen (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Verb/Kategorien/Tempus/index.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: ["de/cat-mood", "de/cat-verbs-voice"],
		copy: {
			en: {
				title: "Tense (Tempus)",
				oneLiner:
					"German splits past tense by register (spoken Perfekt vs written Präteritum), not by English aspect.",
				beats: [
					{
						heading: "Register matters more than completion",
						body: "In everyday speech, Perfekt ('ich habe gesehen') handles almost every past event, while 'war, hatte', and modals stay in Präteritum. In novels and news, Präteritum ('ich sah') takes over.",
					},
				],
				tables: [
					{
						id: "de-tense-matrix",
						caption: "Spoken vs written tense map",
						columns: [
							{ label: "Form", shortHeader: "Form" },
							{ label: "Spoken", shortHeader: "Spoken" },
							{ label: "Written", shortHeader: "Written" },
						],
						rows: [
							{
								label: "Präsens",
								sublabel: "Now & near future",
								targetGuideId: "de/tense-praesens",
								cells: [
									{
										targetDsl: "ich gehe",
										emphasis: "baseline",
									},
									{
										text: "Now + planned future",
										emphasis: "baseline",
									},
									{
										text: "Facts & present",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "Perfekt",
								sublabel: "Spoken past",
								targetGuideId: "de/tense-perfekt",
								cells: [
									{
										targetDsl: "ich ==bin== ~~gegangen~~",
										emphasis: "changed",
									},
									{
										text: "Default past",
										emphasis: "changed",
									},
									{
										text: "Result with present link",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "Präteritum",
								sublabel: "Narrative past",
								targetGuideId: "de/tense-praeteritum",
								cells: [
									{
										targetDsl: "ich ==ging==",
										emphasis: "changed",
									},
									{
										text: "war / hatte / modals",
										emphasis: "baseline",
									},
									{
										text: "Default narrative past",
										emphasis: "changed",
									},
								],
							},
							{
								label: "Plusquamperfekt",
								sublabel: "Earlier past",
								targetGuideId: "de/tense-plusquamperfekt",
								cells: [
									{
										targetDsl: "ich ==war== ~~gegangen~~",
										emphasis: "baseline",
									},
									{
										text: "Before another past",
										emphasis: "baseline",
									},
									{
										text: "Before Präteritum",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "Futur I",
								sublabel: "Forecast / guess",
								targetGuideId: "de/tense-futur",
								cells: [
									{
										targetDsl: "ich ==werde== ~~gehen~~",
										emphasis: "accent",
									},
									{
										text: "Promises & guesses",
										emphasis: "accent",
									},
									{
										text: "Formal forecasts",
										emphasis: "baseline",
									},
								],
							},
						],
						takeaway:
							"Use Perfekt to speak about the past, Präteritum for 'war / hatte / modals' and books, and Präsens for scheduled future.",
					},
				],
				examples: [],
			},
			ru: {
				title: "Время (Tempus)",
				oneLiner:
					"Выбор между Perfekt и Präteritum зависит от стиля (разговор vs повествование), а не от вида глагола.",
				beats: [
					{
						heading: "Стиль важнее завершённости",
						body: "В разговоре почти всё прошедшее идёт в Perfekt ('ich habe gesehen'), но 'war, hatte' и модальные остаются в Präteritum. В книгах и новостях доминирует Präteritum ('ich sah').",
					},
				],
				tables: [
					{
						id: "de-tense-matrix",
						caption: "Карта времён: речь и текст",
						columns: [
							{ label: "Форма", shortHeader: "Форма" },
							{ label: "Устная речь", shortHeader: "Речь" },
							{ label: "Книги / пресса", shortHeader: "Текст" },
						],
						rows: [
							{
								label: "Präsens",
								sublabel: "Сейчас и планы",
								targetGuideId: "de/tense-praesens",
								cells: [
									{
										targetDsl: "ich gehe",
										emphasis: "baseline",
									},
									{
										text: "Сейчас + близкие планы",
										emphasis: "baseline",
									},
									{
										text: "Факты и настоящее",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "Perfekt",
								sublabel: "Разговорное прошлое",
								targetGuideId: "de/tense-perfekt",
								cells: [
									{
										targetDsl: "ich ==bin== ~~gegangen~~",
										emphasis: "changed",
									},
									{
										text: "Основное прошедшее",
										emphasis: "changed",
									},
									{
										text: "Связь с настоящим",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "Präteritum",
								sublabel: "Повествование",
								targetGuideId: "de/tense-praeteritum",
								cells: [
									{
										targetDsl: "ich ==ging==",
										emphasis: "changed",
									},
									{
										text: "war / hatte / модальные",
										emphasis: "baseline",
									},
									{
										text: "Основное в рассказе",
										emphasis: "changed",
									},
								],
							},
							{
								label: "Plusquamperfekt",
								sublabel: "Предпрошедшее",
								targetGuideId: "de/tense-plusquamperfekt",
								cells: [
									{
										targetDsl: "ich ==war== ~~gegangen~~",
										emphasis: "baseline",
									},
									{
										text: "Раньше другого события",
										emphasis: "baseline",
									},
									{
										text: "До события в Präteritum",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "Futur I",
								sublabel: "Прогноз / догадка",
								targetGuideId: "de/tense-futur",
								cells: [
									{
										targetDsl: "ich ==werde== ~~gehen~~",
										emphasis: "accent",
									},
									{
										text: "Догадки и обещания",
										emphasis: "accent",
									},
									{
										text: "Официальные прогнозы",
										emphasis: "baseline",
									},
								],
							},
						],
						takeaway:
							"В речи берите Perfekt (кроме war/hatte/модальных), в книгах — Präteritum, а для планов на завтра хватает Präsens.",
					},
				],
				examples: [],
			},
		},
	},
	{
		id: "de/cat-mood",
		language: "de",
		scope: "Grammar",
		anchors: [],
		explainLinkable: false,
		taxonomy: {
			role: "category",
			order: 4,
			nativeTerm: "Modus",
		},
		encounterFacets: [
			"de:mood:konjunktiv-2",
			"de:aux:wuerde",
			"de:mood:konjunktiv-1",
			"de:mood:imperativ",
		],
		externalLinks: [
			{
				label: "German Mood & Subjunctive (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/subjunctive.html",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Modus — Indikativ, Konjunktiv, Imperativ (LEO)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Verb/Kategorien/Modus/index.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: ["de/cat-tense", "de/haben-sein-zu"],
		copy: {
			en: {
				title: "Mood (Modus)",
				oneLiner:
					"Commands (Imperativ), polite hypotheticals (Konjunktiv II / würde), and neutral press quotes (Konjunktiv I).",
				beats: [
					{
						heading: "Three non-factual gears",
						body: "Beyond everyday Indicative facts, German marks commands ('Komm!'), unreal wishes & politeness ('wäre, hätte, würde'), and journalist-distanced reported speech ('er sei, sie habe').",
					},
				],
				examples: [],
			},
			ru: {
				title: "Наклонение (Modus)",
				oneLiner:
					"Просьбы и команды (Imperativ), «бы» и вежливость (Konjunktiv II / würde) и косвенная речь прессы (Konjunktiv I).",
				beats: [
					{
						heading: "Три режима помимо факта",
						body: "Помимо обычного изъявительного наклонения немецкий различает повеление ('Komm!'), нереальность и вежливость ('wäre, hätte, würde') и дистанцированный пересказ ('er sei, sie habe').",
					},
				],
				examples: [],
			},
		},
	},
	{
		id: "de/cat-verbs-voice",
		language: "de",
		scope: "Grammar",
		anchors: [],
		explainLinkable: false,
		taxonomy: {
			role: "category",
			order: 5,
			nativeTerm: "Verben & Passiv",
		},
		encounterFacets: [
			"de:verb:separable",
			"de:verb:strong",
			"de:passive:process",
			"de:passive:recipient",
			"de:verb:participle",
			"de:verb:zu-infinitive",
			"de:aux:haben-sein-zu",
			"de:verb:reflexive",
		],
		externalLinks: [
			{
				label: "German Verbs & Passive (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/passive.html",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Das Verb (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Verb/index.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: ["de/cat-tense", "de/sich-lassen", "de/ersatzinfinitiv"],
		copy: {
			en: {
				title: "Verbs & Passive",
				oneLiner:
					"Separable prefixes, vowel-shifting strong verbs, participles, reflexives, and German's three passive families.",
				beats: [
					{
						heading: "Read the end of the clause early",
						body: "German splits verbs into a sentence bracket ('Satzklammer'): finite auxiliary or stem in Position 2, and the separable prefix, participle, or infinitive waiting at the very end.",
					},
				],
				examples: [],
			},
			ru: {
				title: "Глаголы и пассив",
				oneLiner:
					"Отделяемые приставки, сильные глаголы, причастия, возвратные глаголы и три вида немецкого пассива.",
				beats: [
					{
						heading: "Главный смысл часто ждёт в конце фразы",
						body: "Немецкий глагол образует рамочную конструкцию (Satzklammer): спрягаемая часть стоит на 2-м месте, а приставка, причастие или инфинитив закрывают предложение в самом конце.",
					},
				],
				examples: [],
			},
		},
	},
	{
		id: "de/cat-pronouns-syntax",
		language: "de",
		scope: "Grammar",
		anchors: [],
		explainLinkable: false,
		taxonomy: {
			role: "category",
			order: 6,
			nativeTerm: "Pronomen & Satzbau",
		},
		encounterFacets: [
			"de:pron:personal",
			"de:pron:relative",
			"de:adv:da-wo",
			"de:syntax:expletive-es",
		],
		externalLinks: [
			{
				label: "German Word Order (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/wordorder.html",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Satzbau und Wortstellung (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Satz/Wortstellung/index.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: ["de/es-gibt", "de/es-geht-um", "de/modal-particles"],
		copy: {
			en: {
				title: "Pronouns & Clause Structure",
				oneLiner:
					"Personal & relative pronouns, da-/wo- compounds, dummy 'es', and V2 vs verb-final clause architecture.",
				beats: [
					{
						heading: "One verb slot locks the whole clause",
						body: "Statements keep the finite verb in Position 2, yes/no questions put it in Position 1, and subordinate clauses ('weil, dass, obwohl') send it to the very end.",
					},
				],
				examples: [],
			},
			ru: {
				title: "Местоимения и порядок слов",
				oneLiner:
					"Личные и относительные местоимения, слияния da-/wo-, формальное es и архитектура предложения (V2 vs конец).",
				beats: [
					{
						heading: "Позиция глагола задаёт тип предложения",
						body: "В утверждении спрягаемый глагол строго на 2-м месте (V2), в общем вопросе — на 1-м, а в придаточных после 'weil, dass, obwohl' уходит в самый конец.",
					},
				],
				examples: [],
			},
		},
	},
	{
		id: "de/cat-orthography",
		language: "de",
		scope: "Orthography",
		anchors: [],
		explainLinkable: false,
		taxonomy: {
			role: "category",
			order: 7,
			nativeTerm: "Rechtschreibung & Kontraktionen",
		},
		encounterFacets: [
			"de:fusion:prep-article",
			"de:fusion:verb-du",
			"de:orthography:historical-ss",
		],
		externalLinks: [
			{
				label: "Rechtschreibung (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Rechtschreibung/index.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: ["de/wechselpraepositionen"],
		copy: {
			en: {
				title: "Spelling & Contractions",
				oneLiner:
					"Standard preposition+article fusions ('im, zum'), spoken verb+du clitics ('haste'), and pre-1996 'ß' spelling.",
				beats: [],
				examples: [],
			},
			ru: {
				title: "Орфография и слияния",
				oneLiner:
					"Нормативные слияния предлога с артиклем (im, zum), разговорные клитики с du (haste) и старое написание ß.",
				beats: [],
				examples: [],
			},
		},
	},
];
