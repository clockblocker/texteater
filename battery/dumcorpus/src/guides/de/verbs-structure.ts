import type { AuthoredGuide } from "../types.js";

export const germanVerbsStructureGuides: readonly AuthoredGuide<"de">[] = [
	{
		id: "de/separable-verbs",
		language: "de",
		scope: "Grammar",
		level: "A1",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-verbs-voice",
			order: 1,
			nativeTerm: "Trennbare Verben",
		},
		encounterFacets: ["de:verb:separable"],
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
					en: "Never carry stress, never detach, and drop ge- in Partizip II.",
					ru: "Всегда безударны, не отделяются и образуют Partizip II без ge-.",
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
					en: "Carry main stress, jump to the end of main clauses, and take -ge- / -zu- inside.",
					ru: "Несут ударение, уходят в конец главного предложения и пускают внутрь -ge- / -zu-.",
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
					en: "Stressed = separable & concrete; unstressed = inseparable & figurative (no ge-).",
					ru: "Ударная — отделяемая и конкретная; безударная — неотделяемая и переносная (без ge-).",
				},
			},
		],
		externalLinks: [
			{
				label: "Separable & Inseparable Prefixes (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/verbs.html#prefixes",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Trennbare und untrennbare Verben (LEO)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Verb/Zusammensetzung/Trennbar.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: ["de/word-order", "de/zu-infinitive"],
		copy: {
			en: {
				title: "Separable Verbs (Trennbare Verben)",
				chipLabel: "Separable verbs",
				oneLiner:
					"Stressed prefixes ('auf-, an-, ein-, mit-, vor-, zurück-') detach and jump to the very end of a main clause.",
				beats: [
					{
						heading: "Stress decides whether it splits",
						body: "If the prefix carries the word stress ('ÁNrufen, ÁUFstehen, ZURÜCKkommen'), it splits off in main clauses and lets 'ge-' / 'zu' slip inside ('an·ge·rufen, auf·zu·stehen'). Eight prefixes NEVER stress and NEVER split: 'be-, emp-, ent-, er-, ge-, miss-, ver-, zer-'.",
					},
					{
						heading: "Rejoins at the end of subordinate clauses",
						body: "After 'weil / dass / wenn' or a modal verb, the verb sits at the end anyway — so the prefix glues right back onto the stem ('..., weil ich dich morgen anrufe').",
					},
				],
				tables: [
					{
						id: "de-sep-vs-insep",
						caption: "Separable vs inseparable behavior",
						columns: [
							{
								label: "Separable (anrufen)",
								shortHeader: "Separable",
								tone: "trigger",
							},
							{
								label: "Inseparable (verstehen)",
								shortHeader: "Inseparable",
							},
						],
						rows: [
							{
								label: "Main clause",
								cells: [
									{
										targetDsl: "Ich ~~rufe~~ dich ==an==.",
										emphasis: "changed",
									},
									{
										targetDsl: "Ich verstehe dich.",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "Partizip II",
								cells: [
									{
										targetDsl: "==an==~~ge~~rufen",
										emphasis: "changed",
									},
									{
										targetDsl: "verstanden (no ge-)",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "zu-Infinitiv",
								cells: [
									{
										targetDsl: "==an==~~zu~~rufen",
										emphasis: "changed",
									},
									{
										targetDsl: "zu verstehen",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "Subordinate",
								cells: [
									{
										targetDsl: "..., weil ich ==an==rufe.",
										emphasis: "baseline",
									},
									{
										targetDsl: "..., weil ich verstehe.",
										emphasis: "baseline",
									},
								],
							},
						],
						calloutChipsDsl: [
							"be-",
							"emp-",
							"ent-",
							"er-",
							"ge-",
							"miss-",
							"ver-",
							"zer-",
						],
						takeaway:
							"Memorize the 8 inseparable prefixes above — almost every other spatial prefix ('an, auf, aus, ein, mit, vor, zu') separates.",
					},
				],
				examples: [
					{
						dsl: "Der Zug ==fährt== pünktlich um acht ==ab==.",
						gloss: "The train departs promptly at eight ('abfahren').",
					},
					{
						dsl: "Vergiss nicht, das Licht ==aus==~~zu~~machen!",
						gloss: "Don't forget to turn off the light ('zu' inserted between prefix and stem).",
					},
				],
				l1Contrast:
					"Works just like English phrasal verbs ('turn the light OFF', 'call me BACK'), except German writes them as one word in the dictionary ('anrufen, ausmachen') and sends the particle all the way to the clause end.",
			},
			ru: {
				title: "Отделяемые приставки (Trennbare Verben)",
				chipLabel: "Отделяемые приставки",
				oneLiner:
					"Ударная приставка (an-, auf-, ein-, mit-, zurück-) отрывается и уходит в самый конец главного предложения.",
				beats: [
					{
						heading: "Ударение решает, отделится ли приставка",
						body: "Ударные приставки ('ÁNrufen, ÁUFstehen') уходят в конец главного предложения и пускают внутрь 'ge-' и 'zu' ('an·ge·rufen, auf·zu·stehen'). Восемь безударных приставок НЕ отделяются никогда: 'be-, emp-, ent-, er-, ge-, miss-, ver-, zer-'.",
					},
					{
						heading:
							"В придаточном и после модальных снова сливаются",
						body: "Когда глагол и так стоит в конце (после 'weil / dass' или модального глагола), приставка снова приклеивается к корню: 'Ich will dich anrufen.'",
					},
				],
				tables: [
					{
						id: "de-sep-vs-insep",
						caption: "Отделяемые vs неотделяемые приставки",
						columns: [
							{
								label: "Отделяемая (anrufen)",
								shortHeader: "Отдел.",
								tone: "trigger",
							},
							{
								label: "Неотделяемая (verstehen)",
								shortHeader: "Неотдел.",
							},
						],
						rows: [
							{
								label: "Главное предл.",
								cells: [
									{
										targetDsl: "Ich ~~rufe~~ dich ==an==.",
										emphasis: "changed",
									},
									{
										targetDsl: "Ich verstehe dich.",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "Partizip II",
								cells: [
									{
										targetDsl: "==an==~~ge~~rufen",
										emphasis: "changed",
									},
									{
										targetDsl: "verstanden (без ge-)",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "zu-Infinitiv",
								cells: [
									{
										targetDsl: "==an==~~zu~~rufen",
										emphasis: "changed",
									},
									{
										targetDsl: "zu verstehen",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "Придаточное",
								cells: [
									{
										targetDsl: "..., weil ich ==an==rufe.",
										emphasis: "baseline",
									},
									{
										targetDsl: "..., weil ich verstehe.",
										emphasis: "baseline",
									},
								],
							},
						],
						calloutChipsDsl: [
							"be-",
							"emp-",
							"ent-",
							"er-",
							"ge-",
							"miss-",
							"ver-",
							"zer-",
						],
						takeaway:
							"Запомните 8 неотделяемых приставок выше — почти все остальные пространственные ('an, auf, aus, ein, mit, vor, zu') отделяются.",
					},
				],
				examples: [
					{
						dsl: "Ich ==mache== das Fenster ==auf==.",
						gloss: "Я открываю окно ('aufmachen' раскалывается на рамку).",
					},
					{
						dsl: "Er hat vergessen, das Licht ==aus==~~zu~~machen.",
						gloss: "Он забыл выключить свет ('zu' встало между приставкой и корнем).",
					},
				],
				l1Contrast:
					"При чтении немецкой фразы всегда заглядывайте в самый конец: одна маленькая приставка в конце ('auf / zu / ab / um') полностью меняет смысл глагола на 2-м месте.",
			},
		},
	},
	{
		id: "de/strong-verbs",
		language: "de",
		scope: "Grammar",
		level: "A2",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-verbs-voice",
			order: 2,
			nativeTerm: "Starke Verben",
		},
		encounterFacets: ["de:verb:strong"],
		externalLinks: [
			{
				label: "Strong & Irregular Verbs (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/verbs.html#strong",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Starke Verben (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Verb/Flektieren/Konjugation/Stark.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: ["de/tense-praeteritum", "de/tense-perfekt"],
		copy: {
			en: {
				title: "Strong & Stem-Changing Verbs (Starke Verben)",
				chipLabel: "Strong verbs",
				oneLiner:
					"~170 core verbs shift their stem vowel in Präteritum & Partizip II ('-en') — and many shift 'du/er' in the present too.",
				beats: [
					{
						heading:
							"Present-tense vowel shift hits ONLY du & er/sie/es",
						body: "Verbs with 'e→i/ie' ('sprechen → sprichst, spricht'; 'sehen → siehst, sieht') and 'a→ä' ('fahren → fährst, fährt') NEVER change in 'ich, wir, ihr, sie'.",
					},
					{
						heading: "Five ablaut families cover most strong verbs",
						body: "Learn strong verbs as three-part rhythms ('trinken – trank – getrunken'), and remember their Partizip II ends in '-en' (not '-t'). Prefixed compounds inherit the exact same stem ('verstehen → verstand → verstanden').",
					},
				],
				tables: [
					{
						id: "de-strong-families",
						caption:
							"The five core ablaut families (Inf. → Prät. → Part. II)",
						columns: [
							{
								label: "Vowel rhythm",
								shortHeader: "Pattern",
								tone: "trigger",
							},
							{ label: "Examples", shortHeader: "Examples" },
						],
						rows: [
							{
								label: "ei – ie – ie",
								cells: [
									{
										targetDsl: "ei → ==ie== → ==ie==",
										emphasis: "changed",
									},
									{
										targetDsl:
											"schreiben – schrieb – geschrieben; bleiben",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "i – a – u",
								cells: [
									{
										targetDsl: "i → ==a== → ==u==",
										emphasis: "changed",
									},
									{
										targetDsl:
											"finden – fand – gefunden; trinken, singen",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "ie – o – o",
								cells: [
									{
										targetDsl: "ie → ==o== → ==o==",
										emphasis: "changed",
									},
									{
										targetDsl:
											"fliegen – flog – geflogen; ziehen, schließen",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "e – a – o",
								cells: [
									{
										targetDsl: "e → ==a== → ==o==",
										emphasis: "changed",
									},
									{
										targetDsl:
											"sprechen – sprach – gesprochen; helfen, nehmen",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "a – u – a",
								cells: [
									{
										targetDsl: "a → ==u== → ==a==",
										emphasis: "changed",
									},
									{
										targetDsl:
											"fahren – fuhr – gefahren; tragen, wachsen",
										emphasis: "baseline",
									},
								],
							},
						],
						takeaway:
							"Every compound ('aufstehen, verstehen, mitnehmen') follows its base verb — learn ~40 roots and unlock hundreds of verbs.",
					},
				],
				examples: [
					{
						dsl: "Er ==spricht== (Präs) / ==sprach== (Prät) / hat ge==sprochen== (Perf).",
						gloss: "He speaks / spoke / has spoken.",
					},
					{
						dsl: "Sie ==ging== schnell nach Hause (gehen → ging → gegangen).",
						gloss: "She walked home quickly.",
					},
				],
				l1Contrast:
					"Directly cognate with English strong verbs ('sing–sang–sung' = 'singen–sang–gesungen', 'drink–drank–drunk' = 'trinken–trank–getrunken') — your English ear already knows half the patterns.",
			},
			ru: {
				title: "Сильные глаголы (Starke Verben)",
				chipLabel: "Сильные глаголы",
				oneLiner:
					"Около 170 базовых глаголов меняют корневую гласную в Präteritum и Partizip II (-en), а часть — и в du/er в Präsens.",
				beats: [
					{
						heading:
							"В настоящем времени сдвиг только в du и er/sie/es",
						body: "Чередования 'e→i/ie' ('sprechen → sprichst, spricht'; 'sehen → sieht') и 'a→ä' ('fahren → fährst, fährt') никогда не трогают 'ich, wir, ihr, sie'.",
					},
					{
						heading: "Приставки наследуют формы корня",
						body: "Учите сильные глаголы тройками ('nehmen – nahm – genommen'; Partizip II на '-en'). Все производные с приставками ('mitnehmen, übernehmen, annehmen') повторяют ту же тройку.",
					},
				],
				tables: [
					{
						id: "de-strong-families",
						caption:
							"Пять главных рядов чередования (Inf. → Prät. → Part. II)",
						columns: [
							{
								label: "Ряд гласных",
								shortHeader: "Ряд",
								tone: "trigger",
							},
							{ label: "Примеры", shortHeader: "Примеры" },
						],
						rows: [
							{
								label: "ei – ie – ie",
								cells: [
									{
										targetDsl: "ei → ==ie== → ==ie==",
										emphasis: "changed",
									},
									{
										targetDsl:
											"schreiben – schrieb – geschrieben; bleiben",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "i – a – u",
								cells: [
									{
										targetDsl: "i → ==a== → ==u==",
										emphasis: "changed",
									},
									{
										targetDsl:
											"finden – fand – gefunden; trinken, singen",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "ie – o – o",
								cells: [
									{
										targetDsl: "ie → ==o== → ==o==",
										emphasis: "changed",
									},
									{
										targetDsl:
											"fliegen – flog – geflogen; ziehen, schließen",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "e – a – o",
								cells: [
									{
										targetDsl: "e → ==a== → ==o==",
										emphasis: "changed",
									},
									{
										targetDsl:
											"sprechen – sprach – gesprochen; helfen, nehmen",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "a – u – a",
								cells: [
									{
										targetDsl: "a → ==u== → ==a==",
										emphasis: "changed",
									},
									{
										targetDsl:
											"fahren – fuhr – gefahren; tragen, wachsen",
										emphasis: "baseline",
									},
								],
							},
						],
						takeaway:
							"Выучив ~40 базовых корней и 5 рядов чередования, вы автоматически узнаете сотни приставочных глаголов.",
					},
				],
				examples: [
					{
						dsl: "Er ==fährt== (Präs) / ==fuhr== (Prät) / ist ge==fahren== (Perf).",
						gloss: "Он едет / ехал / уехал.",
					},
				],
			},
		},
	},
];
