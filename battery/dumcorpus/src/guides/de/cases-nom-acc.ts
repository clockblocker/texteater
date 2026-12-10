import type { AuthoredGuide } from "../types.js";

export const germanCaseGuidesCore: readonly AuthoredGuide<"de">[] = [
	{
		id: "de/case-nom",
		language: "de",
		scope: "Grammar",
		level: "A1",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-case",
			order: 1,
			nativeTerm: "Nominativ",
			shortCode: "Nom",
		},
		encounterFacets: ["de:case:nom"],
		externalLinks: [
			{
				label: "The Nominative Case (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/nouns.html#nominative",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Nominativ (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Nomen/Kategorien/Kasus/Nominativ.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: ["de/case-acc", "de/articles-determiners"],
		copy: {
			en: {
				title: "Nominative (Nominativ)",
				chipLabel: "Nominative",
				oneLiner:
					"The subject case ('der, die, das, ein') — also used after equative verbs 'sein, werden, bleiben'.",
				beats: [
					{
						heading: "Subject — even when it is not first",
						body: "Nominative marks whoever performs the verb's action and controls verb conjugation. Don't assume Position 1 is always Nominative: in 'Den Schlüssel hat mein Bruder', 'mein Bruder' is the subject.",
					},
					{
						heading:
							"Double Nominative after sein / werden / bleiben",
						body: "Copula verbs link two Nominatives instead of taking a direct object: 'Er ist ein guter Arzt' (never '*einen guten Arzt*'). Same for 'werden', 'bleiben', and 'heißen'.",
					},
				],
				tables: [
					{
						id: "de-nom-forms",
						caption: "Nominative base forms",
						columns: [
							{ label: "M", shortHeader: "M", tone: "masculine" },
							{ label: "F", shortHeader: "F", tone: "feminine" },
							{ label: "N", shortHeader: "N", tone: "neuter" },
							{ label: "Pl", shortHeader: "Pl" },
						],
						rows: [
							{
								label: "Definite",
								cells: [
									{
										targetDsl: "der",
										emphasis: "masculine",
									},
									{
										targetDsl: "die",
										emphasis: "feminine",
									},
									{ targetDsl: "das", emphasis: "neuter" },
									{ targetDsl: "die", emphasis: "accent" },
								],
							},
							{
								label: "Indefinite",
								cells: [
									{ targetDsl: "ein", emphasis: "baseline" },
									{
										targetDsl: "ein~~e~~",
										emphasis: "baseline",
									},
									{ targetDsl: "ein", emphasis: "baseline" },
									{ text: "—", emphasis: "note" },
								],
							},
						],
						takeaway:
							"Nominative is your dictionary baseline — memorize every noun with its Nominative article ('der/die/das').",
					},
				],
				examples: [
					{
						dsl: "==Der== ==neue== ==Kollege== kommt aus Wien.",
						gloss: "The new colleague comes from Vienna (subject).",
					},
					{
						dsl: "Sie ==ist== ~~ein~~ ~~guter~~ ~~Mensch~~.",
						gloss: "She is a good person (predicate Nominative after 'sein').",
						contrast: {
							dsl: "Sie ist einen guten Mensch.",
							gloss: "Wrong — 'sein' takes Nominative, never Accusative.",
							ungrammatical: true,
						},
					},
				],
				l1Contrast:
					"Same subject role as English, with one key habit: always watch masculine 'der / ein' after 'sein, werden, bleiben' where learners mistakenly slip into 'den / einen'.",
			},
			ru: {
				title: "Именительный падеж (Nominativ)",
				chipLabel: "Именительный",
				oneLiner:
					"Падеж подлежащего (der, die, das, ein) — а также именной части сказуемого после sein, werden, bleiben.",
				beats: [
					{
						heading: "Подлежащее — на любом месте фразы",
						body: "Nominativ обозначает субъект действия и задаёт окончание глагола. Первое место во фразе не гарантирует Nominativ: в 'Den Brief schreibt mein Vater' подлежащее — 'mein Vater'.",
					},
					{
						heading: "Два Nominativ с sein / werden / bleiben",
						body: "После глаголов-связок 'sein, werden, bleiben, heißen' ставится Nominativ, а не творительный: 'Er wird ein guter Arzt' («он станет хорошим врачом»).",
					},
				],
				tables: [
					{
						id: "de-nom-forms",
						caption: "Базовые формы Nominativ",
						columns: [
							{ label: "М", shortHeader: "М", tone: "masculine" },
							{ label: "Ж", shortHeader: "Ж", tone: "feminine" },
							{ label: "Ср", shortHeader: "Ср", tone: "neuter" },
							{ label: "Мн", shortHeader: "Мн" },
						],
						rows: [
							{
								label: "Определённый",
								cells: [
									{
										targetDsl: "der",
										emphasis: "masculine",
									},
									{
										targetDsl: "die",
										emphasis: "feminine",
									},
									{ targetDsl: "das", emphasis: "neuter" },
									{ targetDsl: "die", emphasis: "accent" },
								],
							},
							{
								label: "Неопределённый",
								cells: [
									{ targetDsl: "ein", emphasis: "baseline" },
									{
										targetDsl: "ein~~e~~",
										emphasis: "baseline",
									},
									{ targetDsl: "ein", emphasis: "baseline" },
									{ text: "—", emphasis: "note" },
								],
							},
						],
						takeaway:
							"Nominativ — точка отсчёта для всей таблицы падежей и форма словарной записи существительного.",
					},
				],
				examples: [
					{
						dsl: "==Der== ==neue== ==Nachbar== spricht leise.",
						gloss: "Новый сосед говорит тихо (подлежащее).",
					},
					{
						dsl: "Mein Bruder ==wird== ~~ein~~ ~~guter~~ ~~Arzt~~.",
						gloss: "Мой брат станет хорошим врачом (Nominativ после 'werden', без творительного!).",
					},
				],
				l1Contrast:
					"Главное отличие от русского — после 'sein / werden / bleiben' («был врачом», «стал другом») немецкий ставит чистый Nominativ, а не аналог творительного падежа.",
			},
		},
	},
	{
		id: "de/case-acc",
		language: "de",
		scope: "Grammar",
		level: "A1",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-case",
			order: 2,
			nativeTerm: "Akkusativ",
			shortCode: "Akk",
		},
		encounterFacets: ["de:case:acc"],
		externalLinks: [
			{
				label: "The Accusative Case (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/nouns.html#accusative",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Akkusativ (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Nomen/Kategorien/Kasus/Akkusativ.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: [
			"de/case-dat",
			"de/wechselpraepositionen",
			"de/es-gibt",
		],
		copy: {
			en: {
				title: "Accusative (Akkusativ)",
				chipLabel: "Accusative",
				oneLiner:
					"Direct object & destination ('Wohin?') — only masculine singular changes from Nominative (der → den, ein → einen).",
				beats: [
					{
						heading: "Only masculine singular shifts",
						body: "Feminine ('die'), neuter ('das'), and plural ('die') look identical to Nominative. Put 100% of your focus on masculine singular '-en': 'den, einen, keinen, meinen, diesen'.",
					},
					{
						heading: "Always-Accusative prepositions & time spans",
						body: "Seven high-frequency prepositions always force Accusative: 'durch, für, gegen, ohne, um, bis, entlang'. Definite time spans without a preposition also take Accusative ('jeden Tag, diesen Monat').",
					},
					{
						heading: "Destination with two-way prepositions",
						body: "With the nine two-way prepositions ('in, auf, an...'), Accusative answers 'Wohin?' (movement into a new spot: 'in den Park').",
					},
				],
				tables: [
					{
						id: "de-acc-diff",
						caption: "What changes vs Nominative",
						columns: [
							{ label: "M", shortHeader: "M", tone: "masculine" },
							{ label: "F", shortHeader: "F", tone: "feminine" },
							{ label: "N", shortHeader: "N", tone: "neuter" },
							{ label: "Pl", shortHeader: "Pl" },
						],
						rows: [
							{
								label: "Definite",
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
								label: "Indefinite",
								cells: [
									{
										targetDsl: "ein==en==",
										emphasis: "changed",
									},
									{ targetDsl: "eine", emphasis: "baseline" },
									{ targetDsl: "ein", emphasis: "baseline" },
									{
										targetDsl: "keine",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "Pronoun",
								cells: [
									{
										targetDsl: "==ihn==",
										emphasis: "changed",
									},
									{ targetDsl: "sie", emphasis: "baseline" },
									{ targetDsl: "es", emphasis: "baseline" },
									{ targetDsl: "sie", emphasis: "baseline" },
								],
							},
						],
						calloutChipsDsl: [
							"durch",
							"für",
							"gegen",
							"ohne",
							"um",
						],
						takeaway:
							"Dimmed cells match Nominative — only masculine singular switches to '-en / ihn' (plus ich→mich, du→dich).",
					},
				],
				examples: [
					{
						dsl: "Ich sehe ==den== alt==en== Freund ==jeden== Tag.",
						gloss: "I see the old friend every day (direct object + time span).",
					},
					{
						dsl: "Das Geschenk ist ==für== ein~~en~~ gut~~en~~ Kollegen.",
						gloss: "The gift is for a good colleague ('für' always triggers Accusative).",
					},
				],
				l1Contrast:
					"English only marks Accusative on pronouns ('he → him'). German extends that exact distinction to every masculine singular article and adjective ('der → den, ein → einen').",
			},
			ru: {
				title: "Винительный падеж (Akkusativ)",
				chipLabel: "Винительный",
				oneLiner:
					"Прямое дополнение и направление (Wohin?): от Nominativ отличается только мужской род ед. ч. (der → den, ein → einen).",
				beats: [
					{
						heading: "Меняется только мужской род ед. ч.",
						body: "Женский ('die'), средний ('das') и множественное ('die') полностью совпадают с Nominativ. Всё внимание — на '-en' в мужском роде: 'den, einen, keinen, meinen'.",
					},
					{
						heading:
							"Предлоги строго с Akkusativ и отрезки времени",
						body: "'durch, für, gegen, ohne, um, bis' всегда требуют Akkusativ. Туда же идут отрезки времени без предлога: 'jeden Tag, den ganzen Abend'.",
					},
					{
						heading: "И после отрицания — всё равно Akkusativ",
						body: "В отличие от русского («нет времени»), после 'haben / es gibt / sehen' с отрицанием 'kein' падеж остаётся Akkusativ: 'Ich habe keinen Schlüssel.'",
					},
				],
				tables: [
					{
						id: "de-acc-diff",
						caption: "Что меняется относительно Nominativ",
						columns: [
							{ label: "М", shortHeader: "М", tone: "masculine" },
							{ label: "Ж", shortHeader: "Ж", tone: "feminine" },
							{ label: "Ср", shortHeader: "Ср", tone: "neuter" },
							{ label: "Мн", shortHeader: "Мн" },
						],
						rows: [
							{
								label: "Определённый",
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
								label: "Неопределённый",
								cells: [
									{
										targetDsl: "ein==en==",
										emphasis: "changed",
									},
									{ targetDsl: "eine", emphasis: "baseline" },
									{ targetDsl: "ein", emphasis: "baseline" },
									{
										targetDsl: "keine",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "Местоимение",
								cells: [
									{
										targetDsl: "==ihn==",
										emphasis: "changed",
									},
									{ targetDsl: "sie", emphasis: "baseline" },
									{ targetDsl: "es", emphasis: "baseline" },
									{ targetDsl: "sie", emphasis: "baseline" },
								],
							},
						],
						calloutChipsDsl: [
							"durch",
							"für",
							"gegen",
							"ohne",
							"um",
						],
						takeaway:
							"Приглушённые ячейки равны Nominativ — в Akkusativ двигается только мужской род ('-en / ihn') плюс mich/dich.",
					},
				],
				examples: [
					{
						dsl: "Ich habe kein==en== Schlüssel.",
						gloss: "У меня нет ключа (немецкий держит Akkusativ даже при отрицании).",
					},
					{
						dsl: "Sie geht ==ohne== ein~~en~~ Mantel hinaus.",
						gloss: "Она выходит без пальто ('ohne' всегда требует Akkusativ).",
					},
				],
				l1Contrast:
					"Близок русскому винительному, но не различает одушевлённость и не превращается в родительный при отрицании ('keinen Kaffee', 'ich sehe keinen Grund').",
			},
		},
	},
];
