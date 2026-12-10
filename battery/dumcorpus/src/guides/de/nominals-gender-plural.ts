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
						body: "Ending-based rules are almost exception-free: '-ung, -heit, -keit, -schaft, -tion, -tät' are always 'die'; '-chen, -lein, -ment, -um' are always 'das'; '-ling, -ismus, -or' are 'der'.",
					},
				],
				tables: [
					{
						id: "de-gender-signals",
						caption: "80/20 high-reliability gender signals",
						columns: [
							{
								label: "Reliable suffixes",
								shortHeader: "Suffixes",
							},
							{
								label: "Semantic clusters",
								shortHeader: "Groups",
							},
						],
						rows: [
							{
								label: "der (Masc)",
								tone: "masculine",
								cells: [
									{
										targetDsl:
											"{m:-ling}, {m:-ismus}, {m:-or}, {m:-ig}",
									},
									{
										text: "Days, months, seasons, weather, alcohols",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "die (Fem)",
								tone: "feminine",
								cells: [
									{
										targetDsl:
											"{f:-ung}, {f:-heit}, {f:-keit}, {f:-schaft}, {f:-tion}, {f:-tät}, {f:-ik}",
									},
									{
										text: "Most -e nouns (~85%), numbers as nouns",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "das (Neut)",
								tone: "neuter",
								cells: [
									{
										targetDsl:
											"{n:-chen}, {n:-lein}, {n:-ment}, {n:-um}, {n:-nis}*",
									},
									{
										text: "Verb infinitives as nouns ('das Lesen'), colors, Ge- collectives",
										emphasis: "baseline",
									},
								],
							},
						],
						takeaway:
							"Never trust biological sex over suffixes: '-chen' forces neuter even on 'das Mädchen' (the girl).",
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
						body: "Немецкий род часто не совпадает с русским ('die Sonne' — солнце, 'der Mond' — луна, 'das Mädchen' — девочка). Опирайтесь на суффиксы: '-ung, -heit, -keit, -schaft, -tion' всегда 'die'; '-chen, -lein, -ment, -um' всегда 'das'.",
					},
				],
				tables: [
					{
						id: "de-gender-signals",
						caption: "Надёжные ориентиры рода (80/20)",
						columns: [
							{ label: "Суффиксы", shortHeader: "Суффиксы" },
							{
								label: "Тематические группы",
								shortHeader: "Группы",
							},
						],
						rows: [
							{
								label: "der (М)",
								tone: "masculine",
								cells: [
									{
										targetDsl:
											"{m:-ling}, {m:-ismus}, {m:-or}, {m:-ig}",
									},
									{
										text: "Дни, месяцы, сезоны, осадки, алкоголь",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "die (Ж)",
								tone: "feminine",
								cells: [
									{
										targetDsl:
											"{f:-ung}, {f:-heit}, {f:-keit}, {f:-schaft}, {f:-tion}, {f:-tät}, {f:-ik}",
									},
									{
										text: "Большинство слов на -e (~85%), цифры",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "das (Ср)",
								tone: "neuter",
								cells: [
									{
										targetDsl:
											"{n:-chen}, {n:-lein}, {n:-ment}, {n:-um}",
									},
									{
										text: "Субстантивированные инфинитивы ('das Lesen'), цвета",
										emphasis: "baseline",
									},
								],
							},
						],
						takeaway:
							"Суффикс сильнее смысла: уменьшительное '-chen' делает среднего рода даже 'das Mädchen' и 'das Brötchen'.",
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
