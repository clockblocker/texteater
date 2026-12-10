import type { AuthoredGuide } from "../types.js";

export const germanCategoryHubsNominal: readonly AuthoredGuide<"de">[] = [
	{
		id: "de/cat-case",
		language: "de",
		scope: "Grammar",
		anchors: [],
		explainLinkable: false,
		taxonomy: {
			role: "category",
			order: 1,
			nativeTerm: "Kasus",
		},
		encounterFacets: [
			"de:case:nom",
			"de:case:acc",
			"de:case:dat",
			"de:case:gen",
			"de:adp:two-way",
			"de:noun:n-deklination",
		],
		externalLinks: [
			{
				label: "German Cases Overview (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/nouns.html",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Kasus — die vier Fälle (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Nomen/Kategorien/Kasus/index.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: ["de/articles-determiners", "de/adj-declension"],
		copy: {
			en: {
				title: "Case (Kasus)",
				oneLiner:
					"Four cases mark who does what to whom — carried mostly by the article, not the noun itself.",
				beats: [
					{
						heading: "Read the article first",
						body: "German lets you move objects to Position 1 for emphasis because the article signals the role. Watch 'der / den / dem / des' before translating left-to-right.",
					},
					{
						heading: "Two governors rule 90% of cases",
						body: "Every case is assigned either by the verb's slots (subject → Nom, direct object → Acc, recipient → Dat) or by a preposition right in front of the noun phrase.",
					},
				],
				tables: [
					{
						id: "de-case-matrix",
						caption: "The four cases at a glance (click any row)",
						columns: [
							{ label: "M", shortHeader: "M", tone: "masculine" },
							{ label: "F", shortHeader: "F", tone: "feminine" },
							{ label: "N", shortHeader: "N", tone: "neuter" },
							{ label: "Pl", shortHeader: "Pl" },
						],
						rows: [
							{
								label: "Nominativ",
								sublabel: "Subject",
								targetGuideId: "de/case-nom",
								cells: [
									{ targetDsl: "der", emphasis: "baseline" },
									{ targetDsl: "die", emphasis: "baseline" },
									{ targetDsl: "das", emphasis: "baseline" },
									{ targetDsl: "die", emphasis: "baseline" },
								],
							},
							{
								label: "Akkusativ",
								sublabel: "Direct object",
								targetGuideId: "de/case-acc",
								cells: [
									{
										targetDsl: "d==en==",
										emphasis: "changed",
									},
									{ targetDsl: "die", emphasis: "baseline" },
									{ targetDsl: "das", emphasis: "baseline" },
									{ targetDsl: "die", emphasis: "baseline" },
								],
							},
							{
								label: "Dativ",
								sublabel: "Recipient / Wo?",
								targetGuideId: "de/case-dat",
								cells: [
									{
										targetDsl: "d==em==",
										emphasis: "changed",
									},
									{
										targetDsl: "d==er==",
										emphasis: "changed",
									},
									{
										targetDsl: "d==em==",
										emphasis: "changed",
									},
									{
										targetDsl: "d==en== +~~n~~",
										emphasis: "changed",
									},
								],
							},
							{
								label: "Genitiv",
								sublabel: "Possession / of",
								targetGuideId: "de/case-gen",
								cells: [
									{
										targetDsl: "d==es== +~~s~~",
										emphasis: "accent",
									},
									{
										targetDsl: "d==er==",
										emphasis: "accent",
									},
									{
										targetDsl: "d==es== +~~s~~",
										emphasis: "accent",
									},
									{
										targetDsl: "d==er==",
										emphasis: "accent",
									},
								],
							},
						],
						takeaway:
							"Accusative changes only masculine singular ('den'); Dative flips every column ('m / r / m / n+n').",
					},
				],
				examples: [],
			},
			ru: {
				title: "Падеж (Kasus)",
				oneLiner:
					"Четыре падежа показывают роль слова в фразе — нагрузку несёт артикль, а не окончание существительного.",
				beats: [
					{
						heading: "Сначала смотрите на артикль",
						body: "В немецком дополнение легко выносится на 1-е место ради акцента ('Den Film kenne ich'): кто субъект, а кто объект, подсказывает именно форма артикля.",
					},
					{
						heading: "Два источника падежа",
						body: "Падеж задаёт либо управление глагола (субъект → Nom, прямой объект → Akk, адресат → Dat), либо стоящий перед группой предлог.",
					},
				],
				tables: [
					{
						id: "de-case-matrix",
						caption:
							"Четыре падежа на одном экране (нажмите на строку)",
						columns: [
							{ label: "М", shortHeader: "М", tone: "masculine" },
							{ label: "Ж", shortHeader: "Ж", tone: "feminine" },
							{ label: "Ср", shortHeader: "Ср", tone: "neuter" },
							{ label: "Мн", shortHeader: "Мн" },
						],
						rows: [
							{
								label: "Nominativ",
								sublabel: "Кто? Что?",
								targetGuideId: "de/case-nom",
								cells: [
									{ targetDsl: "der", emphasis: "baseline" },
									{ targetDsl: "die", emphasis: "baseline" },
									{ targetDsl: "das", emphasis: "baseline" },
									{ targetDsl: "die", emphasis: "baseline" },
								],
							},
							{
								label: "Akkusativ",
								sublabel: "Кого? Что?",
								targetGuideId: "de/case-acc",
								cells: [
									{
										targetDsl: "d==en==",
										emphasis: "changed",
									},
									{ targetDsl: "die", emphasis: "baseline" },
									{ targetDsl: "das", emphasis: "baseline" },
									{ targetDsl: "die", emphasis: "baseline" },
								],
							},
							{
								label: "Dativ",
								sublabel: "Кому? Где?",
								targetGuideId: "de/case-dat",
								cells: [
									{
										targetDsl: "d==em==",
										emphasis: "changed",
									},
									{
										targetDsl: "d==er==",
										emphasis: "changed",
									},
									{
										targetDsl: "d==em==",
										emphasis: "changed",
									},
									{
										targetDsl: "d==en== +~~n~~",
										emphasis: "changed",
									},
								],
							},
							{
								label: "Genitiv",
								sublabel: "Чей? Кого?",
								targetGuideId: "de/case-gen",
								cells: [
									{
										targetDsl: "d==es== +~~s~~",
										emphasis: "accent",
									},
									{
										targetDsl: "d==er==",
										emphasis: "accent",
									},
									{
										targetDsl: "d==es== +~~s~~",
										emphasis: "accent",
									},
									{
										targetDsl: "d==er==",
										emphasis: "accent",
									},
								],
							},
						],
						takeaway:
							"В Akkusativ меняется только мужской род ('den'); в Dativ меняются все четыре столбца ('m / r / m / n+n').",
					},
				],
				examples: [],
			},
		},
	},
	{
		id: "de/cat-nominals",
		language: "de",
		scope: "Grammar",
		anchors: [],
		explainLinkable: false,
		taxonomy: {
			role: "category",
			order: 2,
			nativeTerm: "Nomen, Artikel & Adjektive",
		},
		encounterFacets: [
			"de:noun:gender",
			"de:number:plur",
			"de:det:article",
			"de:adj:declension",
			"de:adj:comparison",
		],
		externalLinks: [
			{
				label: "Nouns, Articles & Adjectives (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/adjectives.html",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Nominalphrase (Grammis IDS)",
				url: "https://grammis.ids-mannheim.de/systematische-grammatik/1181",
				source: "Grammis IDS",
				language: "de",
			},
		],
		relatedGuides: ["de/cat-case", "de/n-deklination", "de/participles"],
		copy: {
			en: {
				title: "Nouns, Articles & Adjectives",
				oneLiner:
					"How a German noun phrase divides case and gender signaling between determiner, adjective, and noun.",
				beats: [
					{
						heading: "One signal per noun phrase",
						body: "German avoids marking gender and case twice: if the article carries the strong signal ('der, dem, eines'), the adjective stays quiet ('-e / -en'). If no article shows it ('ein∅, kaltes'), the adjective takes over.",
					},
				],
				examples: [],
			},
			ru: {
				title: "Существительные, артикли и прилагательные",
				oneLiner:
					"Как именная группа распределяет сигналы рода, числа и падежа между артиклем, прилагательным и существительным.",
				beats: [
					{
						heading: "Один яркий сигнал на всю группу",
						body: "Если род и падеж уже показал артикль ('der, dem, eines'), прилагательное берёт скромное '-e / -en'. Если артикля нет или он пустой ('ein∅'), сигнал берёт на себя прилагательное.",
					},
				],
				examples: [],
			},
		},
	},
];
