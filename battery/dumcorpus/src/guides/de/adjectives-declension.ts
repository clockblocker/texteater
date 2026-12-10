import type { AuthoredGuide } from "../types.js";

export const germanAdjectiveDeclensionGuides: readonly AuthoredGuide<"de">[] = [
	{
		id: "de/adj-declension",
		language: "de",
		scope: "Grammar",
		level: "A2",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-nominals",
			order: 4,
			nativeTerm: "Adjektivdeklination",
		},
		encounterFacets: ["de:adj:declension"],
		externalLinks: [
			{
				label: "Adjective Endings (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/adjectives.html",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Adjektivdeklination (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Adjektiv/Deklination/index.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: [
			"de/articles-determiners",
			"de/cat-case",
			"de/participles",
		],
		copy: {
			en: {
				title: "Adjective Endings (Adjektivdeklination)",
				chipLabel: "Adjective endings",
				oneLiner:
					"Default ending is '-en'; the adjective carries a gender signal only when no article before it already shows one.",
				beats: [
					{
						heading: "Predicative adjectives never inflect",
						body: "After 'sein / werden / bleiben' ('Der Kaffee ist heiß'), adjectives stay bare. Endings appear ONLY right in front of a noun ('der heiße Kaffee').",
					},
					{
						heading: "One rule beats 48 cells",
						body: "Ask: did the word before the adjective already show gender+case? Yes ('der, dem, einen') → weak '-e' (5 boot cells) or '-en' (everywhere else). Bare 'ein∅' (3 cells) → supply '-er / -es'. No article at all → copy 'der/die/das' endings directly.",
					},
					{
						heading: "Why '-en' wins most of the time",
						body: "In Dative, Genitive, Plural (with any article), and Masc Accusative, the adjective ending is ALWAYS '-en' — regardless of whether the article is 'der' or 'ein'.",
					},
				],
				tables: [
					{
						id: "de-adj-weak",
						caption:
							"1. After der / dieser / jeder (Weak — only 5 '-e' cells, rest '-en')",
						columns: [
							{ label: "M", shortHeader: "M", tone: "masculine" },
							{ label: "F", shortHeader: "F", tone: "feminine" },
							{ label: "N", shortHeader: "N", tone: "neuter" },
							{ label: "Pl", shortHeader: "Pl" },
						],
						rows: [
							{
								label: "Nom",
								cells: [
									{
										targetDsl: "-==e==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==e==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==e==",
										emphasis: "changed",
									},
									{ targetDsl: "-en", emphasis: "baseline" },
								],
							},
							{
								label: "Akk",
								cells: [
									{ targetDsl: "-en", emphasis: "baseline" },
									{
										targetDsl: "-==e==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==e==",
										emphasis: "changed",
									},
									{ targetDsl: "-en", emphasis: "baseline" },
								],
							},
							{
								label: "Dat",
								cells: [
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-en", emphasis: "baseline" },
								],
							},
							{
								label: "Gen",
								cells: [
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-en", emphasis: "baseline" },
								],
							},
						],
						takeaway:
							"11 of 16 cells are '-en'; only the 5 singular Nom/Fem-Acc/Neut-Acc 'boot' cells take '-e'.",
					},
					{
						id: "de-adj-mixed",
						caption:
							"2. After ein / kein / mein (Mixed — only 3 bare 'ein∅' cells change)",
						columns: [
							{ label: "M", shortHeader: "M", tone: "masculine" },
							{ label: "F", shortHeader: "F", tone: "feminine" },
							{ label: "N", shortHeader: "N", tone: "neuter" },
							{ label: "Pl", shortHeader: "Pl" },
						],
						rows: [
							{
								label: "Nom",
								cells: [
									{
										targetDsl: "-==er==",
										emphasis: "accent",
									},
									{ targetDsl: "-e", emphasis: "baseline" },
									{
										targetDsl: "-==es==",
										emphasis: "accent",
									},
									{ targetDsl: "-en", emphasis: "baseline" },
								],
							},
							{
								label: "Akk",
								cells: [
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-e", emphasis: "baseline" },
									{
										targetDsl: "-==es==",
										emphasis: "accent",
									},
									{ targetDsl: "-en", emphasis: "baseline" },
								],
							},
							{
								label: "Dat",
								cells: [
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-en", emphasis: "baseline" },
								],
							},
							{
								label: "Gen",
								cells: [
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-en", emphasis: "baseline" },
								],
							},
						],
						takeaway:
							"Identical to Weak except the 3 empty 'ein∅' slots supply gender: 'ein guter, ein gutes'.",
					},
					{
						id: "de-adj-strong",
						caption:
							"3. No article (Strong — mirrors der/die/das except M/N Gen '-en')",
						collapsible: {
							label: "Show zero-article (Strong) table",
							defaultOpen: false,
						},
						columns: [
							{ label: "M", shortHeader: "M", tone: "masculine" },
							{ label: "F", shortHeader: "F", tone: "feminine" },
							{ label: "N", shortHeader: "N", tone: "neuter" },
							{ label: "Pl", shortHeader: "Pl" },
						],
						rows: [
							{
								label: "Nom",
								cells: [
									{
										targetDsl: "-==er==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==e==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==es==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==e==",
										emphasis: "changed",
									},
								],
							},
							{
								label: "Akk",
								cells: [
									{
										targetDsl: "-==en==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==e==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==es==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==e==",
										emphasis: "changed",
									},
								],
							},
							{
								label: "Dat",
								cells: [
									{
										targetDsl: "-==em==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==er==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==em==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==en==",
										emphasis: "changed",
									},
								],
							},
							{
								label: "Gen",
								cells: [
									{
										targetDsl: "-==en==",
										sublabel: "noun has -s",
										emphasis: "accent",
									},
									{
										targetDsl: "-==er==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==en==",
										sublabel: "noun has -s",
										emphasis: "accent",
									},
									{
										targetDsl: "-==er==",
										emphasis: "changed",
									},
								],
							},
						],
						takeaway:
							"With no article ('kaltes Wasser, mit großem Interesse'), the adjective borrows the exact ending of 'der/die/das' — except Masc/Neut Genitive stays '-en' because the noun already ends in '-s'.",
					},
				],
				examples: [
					{
						dsl: "mit ==unterschiedlichen== Meinungen (Dat Pl) vs ==unterschiedliche== Meinungen (Nom/Akk Pl)",
						gloss: "with different opinions vs different opinions (no article → Strong '-en' / '-e').",
					},
					{
						dsl: "der gut==e== Wein vs ein gut==er== Wein vs gut==er== Wein",
						gloss: "the good wine (Weak) vs a good wine (Mixed) vs good wine (Strong).",
					},
				],
				l1Contrast:
					"English adjectives never change ('good wine / with good wine'). Don't memorize 48 cells — remember the '-en' default, the 5-cell '-e' boot, and the 3 bare 'ein∅' slots.",
			},
			ru: {
				title: "Склонение прилагательных (Adjektivdeklination)",
				chipLabel: "Склонение прилагательных",
				oneLiner:
					"Окончание по умолчанию — -en; родовой сигнал прилагательное берёт лишь там, где его не показал артикль.",
				beats: [
					{
						heading: "После глагола прилагательное не склоняется",
						body: "В роли сказуемого ('Der Kaffee ist heiß') окончаний нет вообще. Окончание появляется ТОЛЬКО перед существительным ('der heiße Kaffee').",
					},
					{
						heading: "Один принцип вместо 48 клеток",
						body: "Смотрите на слово слева: артикль уже показал род и падеж ('der, dem, einen') → слабое '-e' (5 клеток) или '-en' (остальные 11). Пустое 'ein∅' (3 клетки) → '-er / -es'. Нет артикля → окончания как у 'der/die/das'.",
					},
					{
						heading: "Почему -en побеждает почти везде",
						body: "В Dativ, Genitiv, во множественном числе с любым артиклем и в Akkusativ мужского рода окончание ВСЕГДА '-en'.",
					},
				],
				tables: [
					{
						id: "de-adj-weak",
						caption:
							"1. После der / dieser / jeder (Слабое — всего 5 клеток '-e', остальные '-en')",
						columns: [
							{ label: "М", shortHeader: "М", tone: "masculine" },
							{ label: "Ж", shortHeader: "Ж", tone: "feminine" },
							{ label: "Ср", shortHeader: "Ср", tone: "neuter" },
							{ label: "Мн", shortHeader: "Мн" },
						],
						rows: [
							{
								label: "Nom",
								cells: [
									{
										targetDsl: "-==e==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==e==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==e==",
										emphasis: "changed",
									},
									{ targetDsl: "-en", emphasis: "baseline" },
								],
							},
							{
								label: "Akk",
								cells: [
									{ targetDsl: "-en", emphasis: "baseline" },
									{
										targetDsl: "-==e==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==e==",
										emphasis: "changed",
									},
									{ targetDsl: "-en", emphasis: "baseline" },
								],
							},
							{
								label: "Dat",
								cells: [
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-en", emphasis: "baseline" },
								],
							},
							{
								label: "Gen",
								cells: [
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-en", emphasis: "baseline" },
								],
							},
						],
						takeaway:
							"11 из 16 клеток — просто '-en'; лишь 5 клеток «сапожка» (Nom ед. ч. + Akk ж./ср. рода) берут '-e'.",
					},
					{
						id: "de-adj-mixed",
						caption:
							"2. После ein / kein / mein (Смешанное — сдвигаются только 3 клетки 'ein∅')",
						columns: [
							{ label: "М", shortHeader: "М", tone: "masculine" },
							{ label: "Ж", shortHeader: "Ж", tone: "feminine" },
							{ label: "Ср", shortHeader: "Ср", tone: "neuter" },
							{ label: "Мн", shortHeader: "Мн" },
						],
						rows: [
							{
								label: "Nom",
								cells: [
									{
										targetDsl: "-==er==",
										emphasis: "accent",
									},
									{ targetDsl: "-e", emphasis: "baseline" },
									{
										targetDsl: "-==es==",
										emphasis: "accent",
									},
									{ targetDsl: "-en", emphasis: "baseline" },
								],
							},
							{
								label: "Akk",
								cells: [
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-e", emphasis: "baseline" },
									{
										targetDsl: "-==es==",
										emphasis: "accent",
									},
									{ targetDsl: "-en", emphasis: "baseline" },
								],
							},
							{
								label: "Dat",
								cells: [
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-en", emphasis: "baseline" },
								],
							},
							{
								label: "Gen",
								cells: [
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-en", emphasis: "baseline" },
									{ targetDsl: "-en", emphasis: "baseline" },
								],
							},
						],
						takeaway:
							"Полная копия слабого склонения, кроме 3 пустых клеток 'ein∅': 'ein guter, ein gutes'.",
					},
					{
						id: "de-adj-strong",
						caption:
							"3. Без артикля (Сильное — повторяет der/die/das, кроме Gen м./ср. '-en')",
						collapsible: {
							label: "Показать сильное склонение (без артикля)",
							defaultOpen: false,
						},
						columns: [
							{ label: "М", shortHeader: "М", tone: "masculine" },
							{ label: "Ж", shortHeader: "Ж", tone: "feminine" },
							{ label: "Ср", shortHeader: "Ср", tone: "neuter" },
							{ label: "Мн", shortHeader: "Мн" },
						],
						rows: [
							{
								label: "Nom",
								cells: [
									{
										targetDsl: "-==er==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==e==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==es==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==e==",
										emphasis: "changed",
									},
								],
							},
							{
								label: "Akk",
								cells: [
									{
										targetDsl: "-==en==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==e==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==es==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==e==",
										emphasis: "changed",
									},
								],
							},
							{
								label: "Dat",
								cells: [
									{
										targetDsl: "-==em==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==er==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==em==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==en==",
										emphasis: "changed",
									},
								],
							},
							{
								label: "Gen",
								cells: [
									{
										targetDsl: "-==en==",
										sublabel: "у сущ. есть -s",
										emphasis: "accent",
									},
									{
										targetDsl: "-==er==",
										emphasis: "changed",
									},
									{
										targetDsl: "-==en==",
										sublabel: "у сущ. есть -s",
										emphasis: "accent",
									},
									{
										targetDsl: "-==er==",
										emphasis: "changed",
									},
								],
							},
						],
						takeaway:
							"Без артикля ('kaltes Wasser, mit großem Erfolg') прилагательное забирает окончания 'der/die/das', кроме Genitiv м./ср. рода ('-en', так как '-s' уже на существительном).",
					},
				],
				examples: [
					{
						dsl: "aus ==unterschiedlichen== Gründen (Dat Pl) vs ==unterschiedliche== Gründe (Nom/Akk Pl)",
						gloss: "по разным причинам vs разные причины (без артикля — сильное склонение).",
					},
					{
						dsl: "der gut==e== Wein vs ein gut==er== Wein vs gut==er== Wein",
						gloss: "слабое vs смешанное vs сильное склонение одного и того же слова.",
					},
				],
				l1Contrast:
					"В отличие от русского, где у прилагательного всегда полное окончание, немецкий экономит сигнал: если его уже дал артикль, прилагательное ограничивается '-e' или '-en'.",
			},
		},
	},
];
