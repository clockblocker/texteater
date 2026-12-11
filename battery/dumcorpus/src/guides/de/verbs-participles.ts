import type { AuthoredGuide } from "../types.js";

export const germanVerbsParticipleGuides: readonly AuthoredGuide<"de">[] = [
	{
		id: "de/zustandspassiv",
		language: "de",
		scope: "Grammar",
		level: "B1",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-verbs-voice",
			order: 5,
			nativeTerm: "Zustandspassiv",
		},
		externalLinks: [
			{
				label: "Statal Passive / Zustandspassiv (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/passive.html#statal",
				source: "Dartmouth",
				language: "en",
			},
		],
		relatedGuides: ["de/vorgangspassiv", "de/participles"],
		copy: {
			en: {
				title: "Statal Passive (sein + Partizip II)",
				chipLabel: "Statal passive",
				oneLiner:
					"'sein' + Partizip II describes the resulting state after an action is already finished ('Die Tür ist geöffnet').",
				beats: [
					{
						heading: "Result, not action",
						body: "Compare 'Das Geschäft wird um 9 geöffnet' (is opened / process) vs 'Das Geschäft ist geöffnet' (is open / state). The participle behaves much like an adjective. The same stative vs. causative contrast appears in pairs like 'auf etwas gefasst sein' (state: be braced/ready) vs. 'sich auf etwas gefasst machen' (action: brace oneself).",
					},
				],
				examples: [
					{
						dsl: "Das Fenster ==ist== ~~geschlossen~~.",
						gloss: "The window is closed (resulting state).",
						contrast: {
							dsl: "Das Fenster ^^wird^^ ~~geschlossen~~.",
							gloss: "The window is being closed (process).",
						},
					},
				],
			},
			ru: {
				title: "Пассив состояния (sein + Partizip II)",
				chipLabel: "Пассив состояния",
				oneLiner:
					"sein + Partizip II описывает готовый результат действия («окно закрыто», «магазин открыт»), а не сам процесс.",
				beats: [
					{
						heading: "Состояние, а не процесс",
						body: "Сравните 'Der Laden wird geöffnet' (процесс — «открывается») и 'Der Laden ist geöffnet' (результат — «открыт»). Причастие здесь ведёт себя почти как краткое прилагательное. Тот же контраст состояния и действия виден в парах вроде 'auf etwas gefasst sein' (быть готовым) против 'sich auf etwas gefasst machen' (приготовиться к чему-либо).",
					},
				],
				examples: [
					{
						dsl: "Alle Tickets ==sind== schon ~~verkauft~~.",
						gloss: "Все билеты уже проданы (результат).",
					},
				],
			},
		},
	},
	{
		id: "de/participles",
		language: "de",
		scope: "Grammar",
		level: "B1",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-verbs-voice",
			secondaryParentIds: ["de/cat-nominals"],
			order: 6,
			nativeTerm: "Partizipien",
		},
		encounterFacets: ["de:verb:participle"],
		accumulatorBands: [
			{
				id: "no-ge",
				order: 1,
				source: "morpheme",
				visibility: "skeleton",
				tone: "trigger",
				label: {
					en: "No ge- in Partizip II",
					ru: "Без ge- в Partizip II",
				},
				shortLabel: { en: "no ge-", ru: "без ge-" },
				note: {
					en: "Verbs with an unstressed inseparable prefix or a stressed -ier- stem skip ge- in Partizip II.",
					ru: "Глаголы с безударной неотделяемой приставкой или ударным -ier- образуют Partizip II без ge-.",
				},
			},
		],
		externalLinks: [
			{
				label: "Participles as Adjectives (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/adjectives.html#participles",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Partizip I und II (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Verb/Kategorien/Finit-Infinit/Partizip.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: [
			"de/adj-declension",
			"de/tense-perfekt",
			"de/vorgangspassiv",
		],
		copy: {
			en: {
				title: "Participles (Partizip I & II)",
				chipLabel: "Participles",
				oneLiner:
					"Partizip I (infinitive + '-d') = active/ongoing ('spielende Kinder'); Partizip II = completed/passive ('geöffnete Tür').",
				beats: [
					{
						heading: "Active '-d' vs completed/passive Partizip II",
						body: "Add '-d' to any infinitive for active ongoing meaning ('lachen → das lachende Kind' = laughing child). Use Partizip II for completed or passive states ('das gelesene Buch' = the book that was read).",
					},
					{
						heading:
							"Before a noun, they take normal adjective endings",
						body: "As soon as a participle stands before a noun, decline it with the exact same Weak/Mixed/Strong endings as any adjective — and watch for extended left-branching phrases in formal German ('die gestern beschlossene Reform').",
					},
					{
						heading: "When Partizip II skips ge-",
						body: "Only verbs stressed on their first syllable take 'ge-'. Verbs with an unstressed inseparable prefix or an international '-ier-' stem drop 'ge-' completely.",
					},
				],
				tables: [
					{
						id: "de-participles-diff",
						caption: "Partizip I vs Partizip II",
						columns: [
							{ label: "Build", shortHeader: "Build" },
							{
								label: "Meaning",
								shortHeader: "Sense",
								tone: "trigger",
							},
							{ label: "As adjective", shortHeader: "Example" },
						],
						rows: [
							{
								label: "Partizip I",
								cells: [
									{
										targetDsl: "Infinitiv + ==d==",
										emphasis: "changed",
									},
									{
										text: "Active & simultaneous (-ing)",
										emphasis: "changed",
									},
									{
										targetDsl: "ein schlafen==d==es Kind",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "Partizip II",
								cells: [
									{
										targetDsl: "==ge==...==t== / ==en==",
										emphasis: "accent",
									},
									{
										text: "Completed or passive (-ed)",
										emphasis: "accent",
									},
									{
										targetDsl: "ein ==ge==kocht==es== Ei",
										emphasis: "baseline",
									},
								],
							},
						],
						takeaway:
							"German never uses Partizip I for progressive verb tenses ('*Ich bin laufend*' is wrong) — use it as an adjective or adverb.",
					},
				],
				examples: [
					{
						dsl: "Das ==weinende== Kind beruhigte sich schnell.",
						gloss: "The crying child calmed down quickly (Partizip I + adjective ending).",
					},
					{
						dsl: "Der gestern ==veröffentlichte== Bericht löste Debatten aus.",
						gloss: "The report published yesterday sparked debates (extended participial phrase).",
					},
				],
			},
			ru: {
				title: "Причастия (Partizip I и Partizip II)",
				chipLabel: "Причастия",
				oneLiner:
					"Partizip I (инфинитив + -d) — активное в процессе («играющий»); Partizip II — завершённое или пассивное («прочитанный»).",
				beats: [
					{
						heading: "Активное -d против завершённого Partizip II",
						body: "Прибавьте '-d' к инфинитиву и получите действительное причастие ('das lachende Kind' = смеющийся ребёнок). Partizip II даёт завершённый или страдательный смысл ('das gelesene Buch' = прочитанная книга).",
					},
					{
						heading:
							"Перед существительным склоняются как прилагательные",
						body: "Перед существительным причастие берёт обычные окончания прилагательного и умеет держать перед собой длинный «причастный оборот» ('der gestern unterzeichnete Vertrag').",
					},
					{
						heading: "Когда Partizip II обходится без ge-",
						body: "Приставку 'ge-' получают только глаголы с ударением на первом слоге. Безударные неотделяемые приставки и глаголы на '-ier-' образуют Partizip II без 'ge-'.",
					},
				],
				tables: [
					{
						id: "de-participles-diff",
						caption: "Partizip I против Partizip II",
						columns: [
							{ label: "Как строится", shortHeader: "Форма" },
							{
								label: "Смысл",
								shortHeader: "Смысл",
								tone: "trigger",
							},
							{ label: "Пример", shortHeader: "Пример" },
						],
						rows: [
							{
								label: "Partizip I",
								cells: [
									{
										targetDsl: "Infinitiv + ==d==",
										emphasis: "changed",
									},
									{
										text: "Активное, одновременное (-щий)",
										emphasis: "changed",
									},
									{
										targetDsl: "ein schlafen==d==es Kind",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "Partizip II",
								cells: [
									{
										targetDsl: "==ge==...==t== / ==en==",
										emphasis: "accent",
									},
									{
										text: "Завершённое / пассивное (-нный)",
										emphasis: "accent",
									},
									{
										targetDsl: "ein ==ge==kocht==es== Ei",
										emphasis: "baseline",
									},
								],
							},
						],
						takeaway:
							"В немецких новостях и статьях длинное определение между артиклем и существительным почти всегда опирается на Partizip I или II.",
					},
				],
				examples: [
					{
						dsl: "Die ==steigenden== Preise beunruhigen viele.",
						gloss: "Растущие цены беспокоят многих (Partizip I).",
					},
					{
						dsl: "Das rechtzeitig ==abgegebene== Projekt bekam Bestnoten.",
						gloss: "Сданный вовремя проект получил высшие оценки (распространённое определение).",
					},
				],
			},
		},
	},
	{
		id: "de/zu-infinitive",
		language: "de",
		scope: "Grammar",
		level: "A2",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-verbs-voice",
			order: 7,
			nativeTerm: "zu-Infinitiv",
		},
		encounterFacets: ["de:verb:zu-infinitive"],
		externalLinks: [
			{
				label: "Infinitives with & without 'zu' (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/verbs.html#infinitives",
				source: "Dartmouth",
				language: "en",
			},
		],
		relatedGuides: ["de/separable-verbs", "de/haben-sein-zu"],
		copy: {
			en: {
				title: "zu + Infinitive (Infinitivsätze)",
				chipLabel: "zu + infinitive",
				oneLiner:
					"Most verbs link a second verb with 'zu' ('versuchen, zu helfen') — modals, 'lassen', and motion verbs drop 'zu'.",
				beats: [
					{
						heading:
							"Skip 'zu' after modals, lassen, gehen, hören, sehen",
						body: "Modals ('Ich muss gehen'), 'werden', 'lassen', perception verbs ('Ich höre ihn singen'), and motion ('Wir gehen schwimmen') take a bare infinitive. Almost everything else ('versuchen, vergessen, hoffen, anfangen, um/ohne/statt ... zu') requires 'zu' — tucked inside separable verbs ('anzufangen').",
					},
				],
				examples: [
					{
						dsl: "Ich habe vergessen, dich ==an==~~zu~~rufen.",
						gloss: "I forgot to call you (separable verb splits around 'zu').",
					},
					{
						dsl: "Sie lernt Deutsch, ==um== in Berlin ==zu== ~~studieren~~.",
						gloss: "She's learning German in order to study in Berlin.",
					},
				],
			},
			ru: {
				title: "Инфинитив с частицей zu (zu-Infinitiv)",
				chipLabel: "Инфинитив с zu",
				oneLiner:
					"Второй глагол обычно связывается через zu в конце фразы; без zu обходятся модальные, lassen, gehen, hören, sehen.",
				beats: [
					{
						heading:
							"Когда zu не нужна — и куда она встаёт у отделяемых",
						body: "После модальных, 'werden, lassen, gehen, bleiben, hören, sehen' частица 'zu' запрещена ('Ich will schlafen'). После остальных глаголов и союзов 'um / ohne / statt ... zu' она ставится прямо перед инфинитивом, а в отделяемом глаголе — внутрь ('einzukaufen').",
					},
				],
				examples: [
					{
						dsl: "Er versucht, pünktlich ==anzukommen==.",
						gloss: "Он старается прийти вовремя ('zu' встало между 'an' и 'kommen').",
					},
				],
			},
		},
	},
];
