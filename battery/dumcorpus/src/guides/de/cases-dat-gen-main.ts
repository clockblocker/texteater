import type { AuthoredGuide } from "../types.js";

export const germanCaseGuidesDatGen: readonly AuthoredGuide<"de">[] = [
	{
		id: "de/case-dat",
		language: "de",
		scope: "Grammar",
		level: "A1",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-case",
			order: 3,
			nativeTerm: "Dativ",
			shortCode: "Dat",
		},
		encounterFacets: ["de:case:dat"],
		externalLinks: [
			{
				label: "The Dative Case (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/nouns.html#dative",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Dativ (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Nomen/Kategorien/Kasus/Dativ.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: [
			"de/case-acc",
			"de/wechselpraepositionen",
			"de/preposition-article-fusions",
		],
		copy: {
			en: {
				title: "Dative (Dativ)",
				chipLabel: "Dative",
				oneLiner:
					"Recipient, static location ('Wo?'), and a core block of prepositions — remember 'm-r-m-n' plus plural noun '-n'.",
				beats: [
					{
						heading: "Every column shifts: m / r / m / n+n",
						body: "Masculine and neuter merge on '-em' ('dem, einem'), feminine flips to '-er' ('der, einer' — don't mistake it for masculine!), and plural takes 'den' PLUS an '-n' on the noun whenever it doesn't already end in '-n' or '-s' ('mit den Kindern').",
					},
					{
						heading: "Core Dative prepositions & Dative-only verbs",
						body: "'aus, außer, bei, mit, nach, seit, von, zu, gegenüber' always demand Dative. High-frequency verbs like 'helfen, danken, folgen, gehören, gefallen, passen, schmecken' also take a single Dative object.",
					},
					{
						heading:
							"Static location ('Wo?') with two-way prepositions",
						body: "With 'in, an, auf, unter, über, vor, hinter, neben, zwischen', Dative answers 'Wo?' — where something sits or happens inside one zone ('im Büro, auf dem Tisch').",
					},
				],
				tables: [
					{
						id: "de-dat-diff",
						caption: "Dative endings (all four columns change)",
						columns: [
							{ label: "M", shortHeader: "M", tone: "effect" },
							{ label: "F", shortHeader: "F", tone: "effect" },
							{ label: "N", shortHeader: "N", tone: "effect" },
							{ label: "Pl", shortHeader: "Pl", tone: "effect" },
						],
						rows: [
							{
								label: "Definite",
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
										targetDsl: "d==en==",
										emphasis: "changed",
									},
								],
							},
							{
								label: "Indefinite",
								cells: [
									{
										targetDsl: "ein==em==",
										emphasis: "changed",
									},
									{
										targetDsl: "ein==er==",
										emphasis: "changed",
									},
									{
										targetDsl: "ein==em==",
										emphasis: "changed",
									},
									{
										targetDsl: "kein==en==",
										emphasis: "changed",
									},
								],
							},
							{
								label: "Noun",
								cells: [
									{ text: "—", emphasis: "baseline" },
									{ text: "—", emphasis: "baseline" },
									{ text: "—", emphasis: "baseline" },
									{
										targetDsl: "+==n==",
										sublabel: "unless -n/-s",
										emphasis: "accent",
									},
								],
							},
						],
						calloutChipsDsl: [
							"aus",
							"bei",
							"mit",
							"nach",
							"seit",
							"von",
							"zu",
						],
						takeaway:
							"Feminine 'der' in Dative trips up learners most — check the verb or preposition before assuming masculine Nominative.",
					},
				],
				examples: [
					{
						dsl: "Ich ==helfe== ~~der~~ neu~~en~~ Kollegin ==mit== ~~den~~ Kinder~~n~~.",
						gloss: "I'm helping the new colleague with the children (Dative verb + 'mit' + plural '-n').",
					},
					{
						dsl: "Das Buch gehört ==meinem== Bruder.",
						gloss: "The book belongs to my brother ('gehören' + Dative).",
					},
				],
				l1Contrast:
					"English uses 'to / for' or word order ('give him a book'). German packs 'to / for / at / with' directly into 'dem / der / den + -n' — and remember 'helfen' and 'danken' govern Dative even though English 'help / thank' feel direct.",
			},
			ru: {
				title: "Дательный падеж (Dativ)",
				chipLabel: "Дательный",
				oneLiner:
					"Адресат, место (Wo?) и блок базовых предлогов: формула m-r-m-n плюс окончание -n у существительного во мн. ч.",
				beats: [
					{
						heading: "Меняются все четыре столбца: m / r / m / n+n",
						body: "Мужской и средний сливаются в '-em' ('dem, einem'), женский становится '-er' ('der, einer' — не путайте с мужским Nominativ!), а во множественном числе к 'den' добавляется '-n' на конце существительного ('mit den Kindern', если нет '-n/-s').",
					},
					{
						heading: "Главные предлоги и глаголы Dativ",
						body: "'aus, außer, bei, mit, nach, seit, von, zu' всегда требуют Dativ. Помните глаголы, расходящиеся с русским: 'danken' (благодарить кого → Dat!), 'folgen', 'gratulieren', 'begegnen', 'zuhören'.",
					},
					{
						heading:
							"Забирает на себя русский предложный и творительный",
						body: "Так как в немецком всего 4 падежа, Dativ покрывает и «где?» ('im Haus'), и «с кем / чем?» ('mit dem Zug'), и «кому?» ('dem Freund').",
					},
				],
				tables: [
					{
						id: "de-dat-diff",
						caption: "Окончания Dativ (меняются все столбцы)",
						columns: [
							{ label: "М", shortHeader: "М", tone: "effect" },
							{ label: "Ж", shortHeader: "Ж", tone: "effect" },
							{ label: "Ср", shortHeader: "Ср", tone: "effect" },
							{ label: "Мн", shortHeader: "Мн", tone: "effect" },
						],
						rows: [
							{
								label: "Определённый",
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
										targetDsl: "d==en==",
										emphasis: "changed",
									},
								],
							},
							{
								label: "Неопределённый",
								cells: [
									{
										targetDsl: "ein==em==",
										emphasis: "changed",
									},
									{
										targetDsl: "ein==er==",
										emphasis: "changed",
									},
									{
										targetDsl: "ein==em==",
										emphasis: "changed",
									},
									{
										targetDsl: "kein==en==",
										emphasis: "changed",
									},
								],
							},
							{
								label: "Существительное",
								cells: [
									{ text: "—", emphasis: "baseline" },
									{ text: "—", emphasis: "baseline" },
									{ text: "—", emphasis: "baseline" },
									{
										targetDsl: "+==n==",
										sublabel: "кроме -n/-s",
										emphasis: "accent",
									},
								],
							},
						],
						calloutChipsDsl: [
							"aus",
							"bei",
							"mit",
							"nach",
							"seit",
							"von",
							"zu",
						],
						takeaway:
							"Женский артикль 'der' в Dativ выглядит как мужской Nominativ — проверяйте глагол или предлог слева.",
					},
				],
				examples: [
					{
						dsl: "Ich ==danke== ~~der~~ neu~~en~~ Ärztin ==aus== ~~dem~~ Krankenhaus.",
						gloss: "Я благодарю нового врача из больницы ('danken' + Dativ, 'aus' + Dativ).",
					},
					{
						dsl: "Wir fahren ==mit== ~~den~~ Kinder~~n~~ ==zum== See.",
						gloss: "Мы едем с детьми к озеру (мн. ч. Dativ получает '-n').",
					},
				],
				l1Contrast:
					"Помимо адресата Dativ закрывает роли русского предложного («в доме» → 'im Haus') и творительного («с другом» → 'mit dem Freund'). Ловушка: 'danken' требует Dativ, а не Akkusativ.",
			},
		},
	},
	{
		id: "de/case-gen",
		language: "de",
		scope: "Grammar",
		level: "B1",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-case",
			order: 4,
			nativeTerm: "Genitiv",
			shortCode: "Gen",
		},
		encounterFacets: ["de:case:gen"],
		externalLinks: [
			{
				label: "The Genitive Case (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/nouns.html#genitive",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Genitiv (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Nomen/Kategorien/Kasus/Genitiv.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: ["de/case-dat", "de/n-deklination"],
		copy: {
			en: {
				title: "Genitive (Genitiv)",
				chipLabel: "Genitive",
				oneLiner:
					"Possession ('of the') and written prepositions ('wegen, trotz, während') — Masc/Neut take 'des' + noun '-(e)s'.",
				beats: [
					{
						heading: "Double '-s' on masculine & neuter",
						body: "Masculine and neuter take 'des / eines' AND add '-s' (or '-es' on short/sibilant words like 'des Hauses, des Tages') to the noun. Feminine and plural simply take 'der' with no noun ending.",
					},
					{
						heading: "Written prepositions vs spoken 'von'",
						body: "Formal writing loves Genitive prepositions: 'wegen, trotz, während, statt, aufgrund, innerhalb'. In casual speech, 'von' + Dative often replaces possession ('das Auto von meinem Bruder') and 'wegen / trotz' drift to Dative.",
					},
				],
				tables: [
					{
						id: "de-gen-forms",
						caption: "Genitive endings",
						columns: [
							{ label: "M", shortHeader: "M", tone: "contrast" },
							{ label: "F", shortHeader: "F" },
							{ label: "N", shortHeader: "N", tone: "contrast" },
							{ label: "Pl", shortHeader: "Pl" },
						],
						rows: [
							{
								label: "Definite",
								cells: [
									{
										targetDsl: "d==es==",
										emphasis: "changed",
									},
									{
										targetDsl: "d==er==",
										emphasis: "accent",
									},
									{
										targetDsl: "d==es==",
										emphasis: "changed",
									},
									{
										targetDsl: "d==er==",
										emphasis: "accent",
									},
								],
							},
							{
								label: "Indefinite",
								cells: [
									{
										targetDsl: "ein==es==",
										emphasis: "changed",
									},
									{
										targetDsl: "ein==er==",
										emphasis: "accent",
									},
									{
										targetDsl: "ein==es==",
										emphasis: "changed",
									},
									{
										targetDsl: "kein==er==",
										emphasis: "accent",
									},
								],
							},
							{
								label: "Noun",
								cells: [
									{
										targetDsl: "+==(e)s==",
										emphasis: "changed",
									},
									{ text: "—", emphasis: "baseline" },
									{
										targetDsl: "+==(e)s==",
										emphasis: "changed",
									},
									{ text: "—", emphasis: "baseline" },
								],
							},
						],
						calloutChipsDsl: [
							"wegen",
							"trotz",
							"während",
							"statt",
							"aufgrund",
						],
						takeaway:
							"Only two shapes to learn: 'des + -(e)s' (Masc/Neut) and 'der' (Fem/Pl).",
					},
				],
				examples: [
					{
						dsl: "==Wegen== ~~des~~ stark~~en~~ Regen~~s~~ bleiben wir zu Hause.",
						gloss: "Because of the heavy rain we're staying home.",
					},
					{
						dsl: "Die Entscheidung ==der== Regierung überraschte alle.",
						gloss: "The government's decision surprised everyone.",
					},
				],
				l1Contrast:
					"Corresponds to English 'of the' or possessive ''s', and sits right after the noun it modifies ('das Dach des Hauses' — literally 'the roof of-the house').",
			},
			ru: {
				title: "Родительный падеж (Genitiv)",
				chipLabel: "Родительный",
				oneLiner:
					"Принадлежность и книжные предлоги (wegen, trotz, während): в м. и ср. роде des + -(e)s у существительного.",
				beats: [
					{
						heading: "Две схемы на всю таблицу",
						body: "Мужской и средний род берут 'des / eines' И окончание '-(e)s' на существительном ('des Tages, des Landes'). Женский и множественное число берут только 'der / einer' без окончания у существительного.",
					},
					{
						heading: "Книжный стандарт против разговорного von",
						body: "В новостях и книгах Genitiv незаменим после 'wegen, trotz, während, statt, aufgrund, innerhalb'. В бытовой речи принадлежность часто заменяют на 'von + Dativ'.",
					},
				],
				tables: [
					{
						id: "de-gen-forms",
						caption: "Окончания Genitiv",
						columns: [
							{ label: "М", shortHeader: "М", tone: "contrast" },
							{ label: "Ж", shortHeader: "Ж" },
							{
								label: "Ср",
								shortHeader: "Ср",
								tone: "contrast",
							},
							{ label: "Мн", shortHeader: "Мн" },
						],
						rows: [
							{
								label: "Определённый",
								cells: [
									{
										targetDsl: "d==es==",
										emphasis: "changed",
									},
									{
										targetDsl: "d==er==",
										emphasis: "accent",
									},
									{
										targetDsl: "d==es==",
										emphasis: "changed",
									},
									{
										targetDsl: "d==er==",
										emphasis: "accent",
									},
								],
							},
							{
								label: "Неопределённый",
								cells: [
									{
										targetDsl: "ein==es==",
										emphasis: "changed",
									},
									{
										targetDsl: "ein==er==",
										emphasis: "accent",
									},
									{
										targetDsl: "ein==es==",
										emphasis: "changed",
									},
									{
										targetDsl: "kein==er==",
										emphasis: "accent",
									},
								],
							},
							{
								label: "Существительное",
								cells: [
									{
										targetDsl: "+==(e)s==",
										emphasis: "changed",
									},
									{ text: "—", emphasis: "baseline" },
									{
										targetDsl: "+==(e)s==",
										emphasis: "changed",
									},
									{ text: "—", emphasis: "baseline" },
								],
							},
						],
						calloutChipsDsl: [
							"wegen",
							"trotz",
							"während",
							"statt",
							"aufgrund",
						],
						takeaway:
							"Всего два шаблона: 'des + -(e)s' (мужской/средний) и 'der' (женский/множественное).",
					},
				],
				examples: [
					{
						dsl: "==Trotz== ~~des~~ schlecht~~en~~ Wetter~~s~~ gingen wir los.",
						gloss: "Несмотря на плохую погоду мы отправились в путь.",
					},
					{
						dsl: "Das Ende ==des== Film~~s~~ war unerwartet.",
						gloss: "Финал фильма оказался неожиданным.",
					},
				],
				l1Contrast:
					"В отличие от русского родительного, немецкий Genitiv не используется для отрицания ('нет времени' → Akkusativ) и количества ('стакан воды' → 'ein Glas Wasser' без падежного окончания).",
			},
		},
	},
];
