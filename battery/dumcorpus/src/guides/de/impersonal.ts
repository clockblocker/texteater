import type { AuthoredGuide } from "../types.js";

export const germanImpersonalGuides: readonly AuthoredGuide<"de">[] = [
	{
		id: "de/es-gibt",
		language: "de",
		scope: "LexicalUsage",
		level: "A1",
		anchors: [
			{
				triggerKey: "lemma:de:Lexeme:VERB:geben",
				noteScopes: ["Reading", "Surface"],
				surfaceOnFront: true,
				where: {
					anyOf: [
						{
							surface: {
								inflectionalFeatures: {
									expletive: "Subject",
								},
							},
						},
						{
							valency: {
								lacksComplement: "Subject",
							},
						},
					],
				},
			},
		],
		supersedes: ["de/subject-expletive-es"],
		relatedGuides: ["de/subject-expletive-es", "de/vorfeld-es"],
		priorityByL1: {
			en: "High",
			ru: "High",
		},
		copy: {
			en: {
				title: "es gibt — 'there is / there are'",
				oneLiner:
					"Frozen singular for 'there is / there are' — the noun that exists is always Accusative, even when plural.",
				beats: [
					{
						heading: "Always singular",
						body: "Never change 'gibt' to 'geben' for plural nouns. 'es' is the grammatical subject, so the verb stays 3rd-person singular across all tenses: 'es gibt', 'es gab', 'es hat gegeben'.",
					},
					{
						heading: "The noun is Accusative",
						body: "Whatever exists is the direct object of 'geben', not the subject. Watch masculine singular articles switch to '-en': 'einen Grund', 'keinen Kaffee', 'den Weg'.",
					},
					{
						heading: "Keeps 'es' on inversion",
						body: "Because 'es' is a true impersonal subject here, it never drops when you start with time or place: 'Hier gibt es keinen Parkplatz.'",
					},
				],
				examples: [
					{
						dsl: "==Es== ~~gibt~~ ein~~en~~ guten Grund.",
						literal: "It gives a (Acc) good reason.",
						gloss: "There is a good reason.",
						contrast: {
							dsl: "Es gibt ein guter Grund.",
							gloss: "Wrong — masculine singular must be Accusative ('einen guten Grund').",
							ungrammatical: true,
						},
					},
					{
						dsl: "In dieser Stadt ==gibt== ==es== ~~viele~~ ~~Museen~~.",
						gloss: "There are many museums in this city.",
					},
					{
						dsl: "Heute ==gab== ==es== kein~~en~~ Regen.",
						gloss: "There was no rain today.",
					},
				],
				l1Contrast:
					"English flips between 'there is' and 'there are'. German stays locked on singular 'es gibt' and puts the noun into Accusative.",
			},
			ru: {
				title: "es gibt — «есть / имеется»",
				oneLiner:
					"Застывший оборот «есть / имеется»: глагол всегда в ед. ч., а существительное после него — в Akkusativ.",
				beats: [
					{
						heading: "Всегда Akkusativ — даже с отрицанием",
						body: "То, что существует, грамматически является прямым дополнением к 'geben'. В мужском роде ед. ч. артикль всегда берёт '-en': 'einen Grund', 'keinen Kaffee'.",
					},
					{
						heading: "Глагол не меняется по числам",
						body: "Формальным подлежащим работает 'es', поэтому 'gibt / gab / hat gegeben' остаётся в 3-м лице ед. ч. даже перед множественным числом.",
					},
					{
						heading: "es не пропадает при инверсии",
						body: "Перенесите место или время в начало — 'es' всё равно останется сразу после глагола: 'Hier gibt es viel Platz.'",
					},
				],
				examples: [
					{
						dsl: "==Es== ~~gibt~~ ein~~en~~ guten Grund.",
						literal: "Оно даёт (вин. п.) вескую причину.",
						gloss: "Есть веская причина.",
						contrast: {
							dsl: "Es gibt ein guter Grund.",
							gloss: "Неверно — после 'es gibt' нужен Akkusativ ('einen guten Grund'), а не Nominativ.",
							ungrammatical: true,
						},
					},
					{
						dsl: "Hier ==gibt== ==es== kein~~en~~ Kaffee mehr.",
						gloss: "Здесь больше нет кофе.",
					},
					{
						dsl: "In dieser Stadt ==gibt== ==es== ~~viele~~ ~~Museen~~.",
						gloss: "В этом городе много музеев.",
					},
				],
				l1Contrast:
					"В русском после «есть» идёт именительный, а после «нет / много» — родительный («нет кофе»). В немецком 'es gibt' всегда требует Akkusativ — и в утверждении, и с 'kein'.",
			},
		},
	},
	{
		id: "de/subject-expletive-es",
		language: "de",
		scope: "Grammar",
		level: "A1",
		anchors: [
			{
				triggerKey: "feature:de:Lexeme:VERB:expletive=Subject",
				noteScopes: ["Reading", "Surface"],
			},
			{
				triggerKey: "reading:de:Lexeme:PRON:es:⚪",
				noteScopes: ["Reading"],
			},
		],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-pronouns-syntax",
			order: 5,
			nativeTerm: "Subjekt-es",
		},
		encounterFacets: ["de:syntax:expletive-es"],
		externalLinks: [
			{
				label: "Das Pronomen 'es' (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Pronomen/Funktionsklassen/Personal/es.html",
				source: "LEO Grammatik",
				language: "de",
			},
			{
				label: "Expletives 'es' (Grammis IDS)",
				url: "https://grammis.ids-mannheim.de/systematische-grammatik/1472",
				source: "Grammis IDS",
				language: "de",
			},
		],
		relatedGuides: ["de/es-gibt", "de/es-geht-um", "de/vorfeld-es"],
		priorityByL1: {
			en: "Normal",
			ru: "High",
		},
		copy: {
			en: {
				title: "Impersonal subject 'es'",
				chipLabel: "Impersonal es",
				oneLiner:
					"A dummy subject 'es' that refers to nothing — unlike Vorfeld-es, it never drops when word order inverts.",
				beats: [
					{
						heading: "No thing behind the 'es'",
						body: "Weather verbs ('es regnet, es schneit'), time/state expressions ('es wird dunkel'), and fixed idioms ('es geht mir gut') need a subject slot filled even when nobody is acting.",
					},
					{
						heading: "It stays put after inversion",
						body: "Move an adverb to Position 1 and this 'es' slides right behind the verb — it never disappears. Dropping it is the classic confusion with Position-1 'Vorfeld-es'.",
					},
				],
				examples: [
					{
						dsl: "Heute ~~regnet~~ ==es== den ganzen Tag.",
						gloss: "Today it is raining all day.",
						contrast: {
							dsl: "Heute regnet den ganzen Tag.",
							gloss: "Wrong — the impersonal subject 'es' cannot be dropped.",
							ungrammatical: true,
						},
					},
					{
						dsl: "Wie ~~geht~~ ==es== dir?",
						literal: "How goes it to you?",
						gloss: "How are you?",
					},
				],
				l1Contrast:
					"English shares dummy 'it' in 'it rains', so the core trap is keeping 'es' alive after fronted adverbs ('Heute regnet es') instead of dropping it like Vorfeld-es.",
			},
			ru: {
				title: "Формальное подлежащее es",
				chipLabel: "Формальное es",
				oneLiner:
					"Формальное подлежащее es без смысла: занимает пустой слот субъекта и не исчезает при инверсии.",
				beats: [
					{
						heading: "В немецком не бывает глагола без подлежащего",
						body: "Там, где русский обходится одним глаголом («Темнеет», «Идёт дождь», «Хорошо»), немецкий обязан поставить формальное 'es' и глагол в 3-е лицо ед. ч.",
					},
					{
						heading: "Не путайте с Vorfeld-es",
						body: "Это 'es' — настоящее подлежащее, поэтому при переносе обстоятельства в начало оно не пропадает, а встаёт сразу после глагола: 'Heute regnet es.'",
					},
				],
				examples: [
					{
						dsl: "Heute ~~regnet~~ ==es== den ganzen Tag.",
						gloss: "Сегодня весь день идёт дождь.",
						contrast: {
							dsl: "Heute regnet den ganzen Tag.",
							gloss: "Неверно — безличное 'es' нельзя опустить.",
							ungrammatical: true,
						},
					},
					{
						dsl: "Draußen ~~wird~~ ==es== schon dunkel.",
						gloss: "На улице уже темнеет.",
					},
				],
				l1Contrast:
					"Русские безличные фразы («Стемнело», «Знобит», «Свежо») обходятся без подлежащего. Немецкий требует заполнять позицию субъекта пустым 'es' в любом порядке слов.",
			},
		},
	},
	{
		id: "de/vorfeld-es",
		language: "de",
		scope: "Grammar",
		level: "B1",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-pronouns-syntax",
			order: 6,
			nativeTerm: "Vorfeld-es",
		},
		externalLinks: [
			{
				label: "Vorfeld-es (Grammis IDS)",
				url: "https://grammis.ids-mannheim.de/systematische-grammatik/1472",
				source: "Grammis IDS",
				language: "de",
			},
			{
				label: "Word Order & Vorfeld (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/wordorder.html",
				source: "Dartmouth",
				language: "en",
			},
		],
		relatedGuides: [
			"de/subject-expletive-es",
			"de/word-order",
			"de/es-gibt",
		],
		priorityByL1: {
			en: "High",
			ru: "High",
		},
		copy: {
			en: {
				title: "Vorfeld-es (Position-1 placeholder)",
				chipLabel: "Vorfeld-es",
				oneLiner:
					"Holds Position 1 before a delayed subject — verb agrees with that subject, and 'es' drops on inversion.",
				beats: [
					{
						heading: "The real subject comes later",
						body: "Vorfeld-es only props up Position 1 so the finite verb stays in Position 2 while the true subject waits in the middle for dramatic or storybook focus. The verb conjugates for that real subject, not for 'es'.",
					},
					{
						heading: "Put anything else first and 'es' vanishes",
						body: "The moment a time, place, or object takes Position 1, Vorfeld-es loses its job and disappears completely. Keeping it inside the clause is ungrammatical.",
					},
				],
				examples: [
					{
						dsl: "==Es== ~~kamen~~ ~~drei~~ ~~Gäste~~ zur Tür herein.",
						literal: "There came three guests through the door.",
						gloss: "Three guests came through the door.",
						contrast: {
							dsl: "Gestern ~~kamen~~ ~~drei~~ ~~Gäste~~ zur Tür herein.",
							gloss: "Yesterday three guests came in — 'es' vanishes once 'Gestern' fills Position 1.",
						},
					},
					{
						dsl: "Gestern kamen es drei Gäste.",
						gloss: "Wrong — Vorfeld-es can only ever stand in Position 1.",
						ungrammatical: true,
					},
					{
						dsl: "==Es== ~~wird~~ heute viel ~~gelacht~~.",
						gloss: "There is a lot of laughing today (subjectless passive).",
					},
				],
				l1Contrast:
					"Unlike English 'there' in 'Yesterday there came three guests', German Vorfeld-es cannot survive past Position 1 — front 'Gestern' and 'es' must vanish.",
			},
			ru: {
				title: "Vorfeld-es — заглушка первой позиции",
				chipLabel: "Vorfeld-es",
				oneLiner:
					"Временная заглушка на 1-м месте: глагол согласуется с реальным подлежащим, а при инверсии es исчезает.",
				beats: [
					{
						heading: "Глагол слушается настоящего подлежащего",
						body: "Когда нужно вынести подлежащее в конец ради акцента («Пришли три гостя»), 'es' просто держит 1-е место перед глаголом. Спрягается глагол по реальному подлежащему: 'Es kamen drei Gäste.'",
					},
					{
						heading: "При инверсии es пропадает без следа",
						body: "Стоит поставить на 1-е место любое другое слово — 'es' немедленно исчезает. Оставлять его после глагола — частая ошибка.",
					},
				],
				examples: [
					{
						dsl: "==Es== ~~kamen~~ ~~drei~~ ~~Gäste~~ herein.",
						gloss: "Вошли три гостя.",
						contrast: {
							dsl: "Plötzlich ~~kamen~~ ~~drei~~ ~~Gäste~~ herein.",
							gloss: "Внезапно вошли три гостя — 'Plötzlich' заняло 1-е место, и 'es' исчезло.",
						},
					},
					{
						dsl: "Plötzlich kamen es drei Gäste herein.",
						gloss: "Неверно — Vorfeld-es бывает только на 1-й позиции.",
						ungrammatical: true,
					},
					{
						dsl: "==Es== ~~wird~~ hier nicht ~~geraucht~~.",
						gloss: "Здесь не курят (безличный пассив; с 'Hier' на 1-м месте: 'Hier wird nicht geraucht').",
					},
				],
				l1Contrast:
					"В русском можно начать фразу прямо с глагола («Пришли гости», «Здесь не курят»). В немецком утверждении 1-я позиция перед глаголом не пустует — её временно прикрывает 'es'.",
			},
		},
	},
];
