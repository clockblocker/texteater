import type { AuthoredGuide } from "../types.js";

export const germanNominalGenderPluralGuides: readonly AuthoredGuide<"de">[] = [
	{
		id: "de/gender",
		language: "de",
		scope: "Grammar",
		level: "A1",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-nominals",
			order: 1,
			nativeTerm: "Genus",
		},
		encounterFacets: ["de:noun:gender"],
		accumulatorBands: [
			{
				id: "masc",
				order: 1,
				source: "morpheme",
				visibility: "skeleton",
				tone: "masculine",
				label: { en: "der (Masc)", ru: "der (Мужской)" },
				shortLabel: { en: "der (Masc)", ru: "der (М)" },
				note: {
					en: "Semantic groups: days, months, seasons, weather, alcohols.",
					ru: "Тематические группы: дни, месяцы, сезоны, осадки, алкоголь.",
				},
				expectedMatch: { feature: "gender", value: "Masc" },
			},
			{
				id: "fem",
				order: 2,
				source: "morpheme",
				visibility: "skeleton",
				tone: "feminine",
				label: { en: "die (Fem)", ru: "die (Женский)" },
				shortLabel: { en: "die (Fem)", ru: "die (Ж)" },
				note: {
					en: "Semantic groups: most -e nouns (~85%), numbers as nouns.",
					ru: "Тематические группы: большинство слов на -e (~85%), цифры.",
				},
				expectedMatch: { feature: "gender", value: "Fem" },
			},
			{
				id: "neut",
				order: 3,
				source: "morpheme",
				visibility: "skeleton",
				tone: "neuter",
				label: { en: "das (Neut)", ru: "das (Средний)" },
				shortLabel: { en: "das (Neut)", ru: "das (Ср)" },
				note: {
					en: "Semantic groups: verb infinitives as nouns, colors, metals.",
					ru: "Тематические группы: субстантивированные инфинитивы, цвета, металлы.",
				},
				expectedMatch: { feature: "gender", value: "Neut" },
			},
		],
		externalLinks: [
			{
				label: "Grammatical Gender (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/nouns.html#gender",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Genus — das Geschlecht (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Nomen/Kategorien/Genus/index.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: ["de/articles-determiners", "de/plural"],
		copy: {
			en: {
				title: "Noun Gender (der / die / das)",
				chipLabel: "Noun gender",
				oneLiner:
					"Learn every noun with its article — suffixes and the LAST element of compounds predict gender most of the time.",
				beats: [
					{
						heading: "Compounds obey their last noun",
						body: "No matter how long a compound is, only its final word sets the gender: 'das Haus + die Tür = die Haustür'; 'der Kaffee + die Tasse = die Kaffeetasse'.",
					},
					{
						heading: "Suffixes beat intuition",
						body: "Derivational suffixes set grammatical gender reliably regardless of meaning: '-ung, -heit, -schaft, -ion, -ität' take 'die'; '-chen, -lein' always take 'das' (even 'das Mädchen'); '-ling, -ismus, -ist' take 'der'.",
					},
				],
				examples: [
					{
						dsl: "{f:die} Mein{f:ung}, {f:die} Frei{f:heit}, {f:die} Na{f:tion}",
						gloss: "opinion, freedom, nation (all feminine via suffix).",
					},
					{
						dsl: "{n:das} Mäd{n:chen}, {n:das} Schreib{n:en}, {m:der} Früh{m:ling}",
						gloss: "the girl (-chen → das), writing (infinitive → das), spring (-ling → der).",
					},
				],
				l1Contrast:
					"English dropped grammatical gender centuries ago. Don't memorize bare words ('Tisch') — glue the article in as one unit ('der Tisch').",
			},
			ru: {
				title: "Род существительных (der / die / das)",
				chipLabel: "Род существительных",
				oneLiner:
					"Учите существительное сразу с артиклем: род почти безошибочно предсказывают суффиксы и последнее слово композита.",
				beats: [
					{
						heading: "В сложных словах командует последняя часть",
						body: "Какой бы длины ни был композит, род задаёт только последнее слово: 'das Haus + die Tür = die Haustür', 'die Sonne + der Schein = der Sonnenschein'.",
					},
					{
						heading: "Суффиксы надёжнее русского рода",
						body: "Немецкий род часто не совпадает с русским ('die Sonne' — солнце, 'der Mond' — луна, 'das Mädchen' — девочка). Опирайтесь на словообразовательные суффиксы: '-ung, -heit, -schaft, -ion, -ität' всегда 'die'; '-chen, -lein' всегда 'das'; '-ling, -ismus, -ist' всегда 'der'.",
					},
				],
				examples: [
					{
						dsl: "{f:die} Sonne, {m:der} Mond, {n:das} Buch",
						gloss: "солнце (ж. р.!), луна (м. р.!), книга (ср. р.!) — классические расхождения с русским.",
					},
					{
						dsl: "{f:die} Möglich{f:keit}, {n:das} Ergeb{n:nis}, {m:der} Optim{m:ismus}",
						gloss: "возможность (-keit → die), результат, оптимизм (-ismus → der).",
					},
				],
				l1Contrast:
					"Русское чувство рода здесь главный источник ошибок ('die Antwort', 'das Problem', 'der Tisch'). Запоминайте каждое слово в сцепке с артиклем.",
			},
		},
	},
	{
		id: "de/plural",
		language: "de",
		scope: "Grammar",
		level: "A1",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-nominals",
			order: 2,
			nativeTerm: "Plural",
		},
		encounterFacets: ["de:number:plur"],
		externalLinks: [
			{
				label: "Noun Plurals (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/nouns.html#plural",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Pluralbildung (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Nomen/Flektieren/Plural.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: ["de/gender", "de/case-dat"],
		copy: {
			en: {
				title: "Noun Plurals (Plural)",
				chipLabel: "Noun plurals",
				oneLiner:
					"All genders share one plural article ('die') — nouns form plurals via five patterns, heavily tied to gender.",
				beats: [
					{
						heading: "Gender predicts the likeliest ending",
						body: "Nearly all feminine nouns take '-(e)n' ('die Lampe → die Lampen'). Most masculine and neuter nouns take '-e' (often with umlaut on masc: 'der Stuhl → die Stühle'). Words in '-er, -el, -en, -chen' stay zero-ending ('der Lehrer → die Lehrer').",
					},
					{
						heading: "Plural collapses all three genders",
						body: "Once a noun is plural, gender stops mattering: Nominative/Accusative 'die', Dative 'den + noun -n', Genitive 'der'.",
					},
				],
				tables: [
					{
						id: "de-plural-patterns",
						caption: "The five German plural patterns",
						columns: [
							{ label: "Pattern", shortHeader: "Pattern" },
							{ label: "Typical home", shortHeader: "Home" },
							{ label: "Example", shortHeader: "Example" },
						],
						rows: [
							{
								label: "-(e)n",
								cells: [
									{
										targetDsl: "+==(e)n==",
										emphasis: "changed",
									},
									{
										text: "Most Fem (~90%), weak Masc",
										emphasis: "baseline",
									},
									{
										targetDsl: "Frau → Frau==en==",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "-e / ¨-e",
								cells: [
									{
										targetDsl: "+==(¨)e==",
										emphasis: "changed",
									},
									{
										text: "Most Masc & Neut",
										emphasis: "baseline",
									},
									{
										targetDsl:
											"Tag → Tag==e==, Gast → G==ä==st==e==",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "-er / ¨-er",
								cells: [
									{
										targetDsl: "+==(¨)er==",
										emphasis: "accent",
									},
									{
										text: "Short Neut (always umlaut if possible)",
										emphasis: "baseline",
									},
									{
										targetDsl: "Haus → H==ä==us==er==",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "∅ / ¨",
								cells: [
									{
										targetDsl: "==∅== / ==¨==",
										emphasis: "baseline",
									},
									{
										text: "Nouns in -er, -el, -en, -chen, -lein",
										emphasis: "baseline",
									},
									{
										targetDsl: "Apfel → ==Ä==pfel",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "-s",
								cells: [
									{ targetDsl: "+==s==", emphasis: "accent" },
									{
										text: "Loanwords, vowel endings, names",
										emphasis: "baseline",
									},
									{
										targetDsl: "Auto → Auto==s==",
										emphasis: "baseline",
									},
								],
							},
						],
						takeaway:
							"Feminine almost always takes '-(e)n'; loanwords take '-s'; nouns in '-er/-el/-en/-chen' add nothing (except an occasional umlaut).",
					},
				],
				examples: [
					{
						dsl: "{m:der} Stuhl → ==die== St==ü==hl==e==; {n:das} Buch → ==die== B==ü==ch==er==",
						gloss: "the chair → the chairs; the book → the books.",
					},
					{
						dsl: "{m:der} Lehrer → ==die== Lehrer (==den== Lehrer==n== im Dativ)",
						gloss: "zero-ending plural still takes '-n' in Dative plural.",
					},
				],
			},
			ru: {
				title: "Множественное число (Plural)",
				chipLabel: "Множественное число",
				oneLiner:
					"Во множественном числе род исчезает (общий артикль die), а само существительное выбирает одну из пяти моделей.",
				beats: [
					{
						heading: "Род подсказывает главную модель",
						body: "Почти все слова женского рода берут '-(e)n' ('die Frage → die Fragen'). Большинство слов м. и ср. рода — '-e' (в м. р. часто с умлаутом: 'Stuhl → Stühle'). Слова на '-er, -el, -en, -chen' окончания не добавляют.",
					},
					{
						heading: "Единый артикль для всех родов",
						body: "Во множественном числе род больше не влияет на падежи: Nom/Akk — 'die', Dat — 'den + -n' на существительном, Gen — 'der'.",
					},
				],
				tables: [
					{
						id: "de-plural-patterns",
						caption: "Пять моделей множественного числа",
						columns: [
							{ label: "Модель", shortHeader: "Модель" },
							{ label: "Где чаще всего", shortHeader: "Группа" },
							{ label: "Пример", shortHeader: "Пример" },
						],
						rows: [
							{
								label: "-(e)n",
								cells: [
									{
										targetDsl: "+==(e)n==",
										emphasis: "changed",
									},
									{
										text: "Почти весь женский род",
										emphasis: "baseline",
									},
									{
										targetDsl: "Frau → Frau==en==",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "-e / ¨-e",
								cells: [
									{
										targetDsl: "+==(¨)e==",
										emphasis: "changed",
									},
									{
										text: "Основа м. и ср. рода",
										emphasis: "baseline",
									},
									{
										targetDsl:
											"Tag → Tag==e==, Gast → G==ä==st==e==",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "-er / ¨-er",
								cells: [
									{
										targetDsl: "+==(¨)er==",
										emphasis: "accent",
									},
									{
										text: "Короткие слова ср. рода",
										emphasis: "baseline",
									},
									{
										targetDsl: "Haus → H==ä==us==er==",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "∅ / ¨",
								cells: [
									{
										targetDsl: "==∅== / ==¨==",
										emphasis: "baseline",
									},
									{
										text: "На -er, -el, -en, -chen, -lein",
										emphasis: "baseline",
									},
									{
										targetDsl: "Apfel → ==Ä==pfel",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "-s",
								cells: [
									{ targetDsl: "+==s==", emphasis: "accent" },
									{
										text: "Заимствования, гласные в конце",
										emphasis: "baseline",
									},
									{
										targetDsl: "Auto → Auto==s==",
										emphasis: "baseline",
									},
								],
							},
						],
						takeaway:
							"Женский род почти всегда даёт '-(e)n', заимствования — '-s', а слова на '-er/-el/-en/-chen' не прибавляют ничего (кроме возможного умлаута).",
					},
				],
				examples: [
					{
						dsl: "{f:die} Lampe → ==die== Lamp==en==; {n:das} Kind → ==die== Kind==er==",
						gloss: "лампа → лампы; ребёнок → дети.",
					},
				],
			},
		},
	},
];
