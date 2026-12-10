import type { AuthoredGuide } from "../types.js";

export const germanIdiomsAndReflexiveGuides: readonly AuthoredGuide<"de">[] = [
	{
		id: "de/es-geht-um",
		language: "de",
		scope: "LexicalUsage",
		level: "A2",
		anchors: [
			{
				triggerKey: "lemma:de:Lexeme:VERB:gehen",
				noteScopes: ["Reading", "Surface"],
				surfaceOnFront: true,
				where: {
					allOf: [
						{
							surface: {
								inflectionalFeatures: {
									expletive: "Subject",
								},
							},
						},
						{
							valency: {
								governedPreposition: "um",
							},
						},
					],
				},
			},
		],
		supersedes: ["de/subject-expletive-es"],
		relatedGuides: ["de/subject-expletive-es"],
		priorityByL1: {
			en: "High",
			ru: "Normal",
		},
		copy: {
			en: {
				title: "es geht um — 'it's about / what's at stake'",
				oneLiner:
					"Impersonal idiom for 'it is about / what is at stake is' — always singular 'es geht' plus 'um' + Accusative.",
				beats: [
					{
						heading: "Topic or stakes — never walking",
						body: "Forget literal 'go around'. Use 'es geht um' both to summarize a book/meeting ('what is it about?') and to name what matters ('what is at stake').",
					},
					{
						heading: "'um' locks in Accusative",
						body: "'um' always governs Accusative, and impersonal 'es' stays put after fronting: 'In dem Film geht es um einen Arzt.'",
					},
					{
						heading: "Questions use 'Worum?'",
						body: "To ask 'What is it about?', fuse 'wo + um' into 'Worum geht es?' — not 'Was geht es um?'.",
					},
				],
				examples: [
					{
						dsl: "In diesem Buch ==geht== ==es== ==um== ein~~en~~ Mord.",
						literal: "In this book goes it around a (Acc) murder.",
						gloss: "This book is about a murder.",
					},
					{
						dsl: "==Es== ==geht== ==um== dein~~en~~ Job!",
						gloss: "Your job is at stake!",
					},
					{
						dsl: "==Worum== ~~geht~~ ==es== eigentlich?",
						gloss: "What is this actually about?",
					},
				],
				l1Contrast:
					"English makes the book or issue the subject ('This book is about...'). German puts the book into 'In diesem Buch' and runs the clause impersonally with 'geht es um + Accusative'.",
			},
			ru: {
				title: "es geht um — «речь идёт о / на кону стоит»",
				oneLiner:
					"Оборот «речь идёт о / на кону стоит»: безличное es geht + предлог um, всегда с Akkusativ.",
				beats: [
					{
						heading: "Без слова «речь» — через es",
						body: "Оборот покрывает сразу два смысла: тему («о чём книга / встреча») и ставку («дело в…, на кону стоит…»). Вместо слова «речь» стоит формальное 'es'.",
					},
					{
						heading: "После um — строго Akkusativ",
						body: "Предлог 'um' не оставляет выбора падежа: 'um den Vertrag', 'um unsere Zukunft'. При инверсии 'es' никуда не пропадает.",
					},
					{
						heading: "Вопрос — Worum geht es?",
						body: "«О чём речь?» звучит как 'Worum geht es?' (слияние 'wo + r + um'), а ссылка на уже сказанное — 'darum'.",
					},
				],
				examples: [
					{
						dsl: "In diesem Film ==geht== ==es== ==um== ein~~en~~ Arzt.",
						gloss: "В этом фильме речь идёт о враче.",
					},
					{
						dsl: "==Es== ==geht== mir ==um== ~~Fairness~~.",
						gloss: "Для меня дело в справедливости.",
					},
					{
						dsl: "==Worum== ~~geht~~ ==es== in dem Artikel?",
						gloss: "О чём идёт речь в статье?",
					},
				],
				l1Contrast:
					"Русское «речь идёт о (+ предложный)» близко по образу, но в немецком нет существительного «речь», а 'um' всегда требует Akkusativ.",
			},
		},
	},
	{
		id: "de/sich-lassen",
		language: "de",
		scope: "LexicalUsage",
		level: "B1",
		anchors: [
			{
				triggerKey: "lemma:de:Lexeme:VERB:lassen",
				noteScopes: ["Reading", "Surface"],
				surfaceOnFront: true,
				where: {
					valency: {
						hasComplementKind: "Reflexive",
					},
				},
			},
		],
		supersedes: ["de/lexical-reflexive-sich"],
		relatedGuides: ["de/lexical-reflexive-sich", "de/haben-sein-zu"],
		priorityByL1: {
			en: "High",
			ru: "Normal",
		},
		copy: {
			en: {
				title: "sich lassen + infinitive ('can be done')",
				oneLiner:
					"'sich lassen' + infinitive means 'can be done' — a sleek passive alternative to 'kann ... werden'.",
				beats: [
					{
						heading: "Read it as 'can be + past participle'",
						body: "When an inanimate thing is the subject, 'lässt sich + Infinitiv' never means 'lets itself'. It means the thing is doable, fixable, or openable: 'Das lässt sich lösen' = 'That can be solved'.",
					},
					{
						heading: "Do not confuse it with causative 'lassen'",
						body: "With a person as subject and another object ('Er lässt sich die Haare schneiden'), 'lassen' is causative ('he has his hair cut'). With a thing as subject and no extra object, it is passive possibility.",
					},
				],
				examples: [
					{
						dsl: "Die Tür ==lässt== ==sich== nicht ~~öffnen~~.",
						literal: "The door lets itself not open.",
						gloss: "The door won't open / cannot be opened.",
						contrast: {
							dsl: "Die Tür ^^kann^^ nicht ^^geöffnet^^ ^^werden^^.",
							gloss: "Same meaning with modal passive — 'lässt sich' is shorter and more natural.",
						},
					},
					{
						dsl: "Das Problem ==lässt== ==sich== leicht ~~lösen~~.",
						gloss: "The problem can be solved easily.",
					},
				],
				l1Contrast:
					"English has no direct twin of 'sich lassen', so translating 'lassen' as 'let' produces nonsense. Swap the whole frame for 'can be [done]' or '-able'.",
			},
			ru: {
				title: "sich lassen + инфинитив («можно сделать»)",
				oneLiner:
					"sich lassen + инфинитив выражает пассивную возможность («можно сделать / легко поддаётся»).",
				beats: [
					{
						heading: "Замена тяжёлому kann ... werden",
						body: "Когда подлежащее — предмет или задача, 'lässt sich + Infinitiv' значит «поддаётся действию / можно сделать». Это короче и естественнее пассива с 'können'.",
					},
					{
						heading: "Отличайте от каузатива lassen",
						body: "Если подлежащее — человек и есть ещё объект ('Er lässt sich die Haare schneiden'), это каузатив («стрижётся у мастера»). Если подлежащее — сам предмет ('Das lässt sich machen'), это пассивная возможность.",
					},
				],
				examples: [
					{
						dsl: "Die Tür ==lässt== ==sich== nicht ~~öffnen~~.",
						gloss: "Дверь не открывается / её невозможно открыть.",
						contrast: {
							dsl: "Die Tür ^^kann^^ nicht ^^geöffnet^^ ^^werden^^.",
							gloss: "Тот же смысл через пассив с 'können', но 'lässt sich' звучит живее.",
						},
					},
					{
						dsl: "Das ==lässt== ==sich== leicht ~~erklären~~.",
						gloss: "Это легко объяснить / вполне объяснимо.",
					},
				],
				l1Contrast:
					"В русском ту же идею часто передают глаголы на '-ся' («дверь не открывается», «это легко решается») или слова «можно / -емо». В немецком для этого работает 'sich lassen'.",
			},
		},
	},
	{
		id: "de/lexical-reflexive-sich",
		language: "de",
		scope: "Grammar",
		level: "A2",
		anchors: [
			{
				triggerKey: "valency:de:Reflexive",
				noteScopes: ["Reading"],
			},
			{
				triggerKey: "reading:de:Lexeme:PRON:sich:🪞",
				noteScopes: ["Reading"],
			},
		],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-verbs-voice",
			order: 9,
			nativeTerm: "Reflexivverben",
		},
		encounterFacets: ["de:verb:reflexive"],
		externalLinks: [
			{
				label: "Reflexive Verbs & Pronouns (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/verbs.html#reflexive",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Reflexivpronomen (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Pronomen/Funktionsklassen/Reflexiv.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: ["de/sich-lassen", "de/case-acc", "de/case-dat"],
		priorityByL1: {
			en: "High",
			ru: "Normal",
		},
		copy: {
			en: {
				title: "Reflexive verbs & mich/mir",
				chipLabel: "Reflexive verbs",
				oneLiner:
					"Reflexive verbs glue 'sich' to the verb — watch 'mich/dich' flip to Dative 'mir/dir' beside another object.",
				beats: [
					{
						heading: "Often not 'myself' at all",
						body: "Many German verbs carry a built-in reflexive pronoun where English uses none: 'sich freuen' (be glad), 'sich beeilen' (hurry), 'sich irren' (be mistaken). Learn 'sich' as part of the verb.",
					},
					{
						heading: "Only ich & du split Accusative vs Dative",
						body: "'sich', 'uns', and 'euch' look identical in both cases. Only 1st/2nd singular change: use 'mich / dich' when the reflexive is the only object, and 'mir / dir' the instant a separate Accusative object enters the clause.",
					},
				],
				examples: [
					{
						dsl: "Ich ~~wasche~~ ==mich==.",
						gloss: "I wash myself (no other object → Accusative).",
						contrast: {
							dsl: "Ich ~~wasche~~ ==mir== ~~die~~ ~~Hände~~.",
							gloss: "I wash my hands ('die Hände' takes Accusative → reflexive flips to Dative 'mir').",
						},
					},
					{
						dsl: "Wir ==freuen== ==uns== auf das Wochenende.",
						gloss: "We are looking forward to the weekend.",
					},
					{
						dsl: "Ich ==merke== ==mir== dein~~en~~ Namen.",
						gloss: "I'll remember your name (inherent Dative reflexive).",
					},
				],
				l1Contrast:
					"English drops reflexives on everyday verbs ('hurry', 'remember', 'sit down') and never marks case on 'myself'. German requires the pronoun and flips 'mich/dich' to 'mir/dir' whenever another Accusative object appears.",
			},
			ru: {
				title: "Возвратные глаголы и выбор mich/mir",
				chipLabel: "Возвратные глаголы",
				oneLiner:
					"Возвратное sich меняется по лицам (mich/dich/uns/euch) и переходит в Dativ (mir/dir) при втором объекте.",
				beats: [
					{
						heading: "Отдельное слово, которое спрягается по лицам",
						body: "В словаре стоит 'sich', но в речи оно подстраивается под подлежащее: 'ich — mich/mir, du — dich/dir, wir — uns, ihr — euch, er/sie/es/Sie — sich'. Список возвратных глаголов не совпадает с русским ('sich beeilen', но 'lachen' без sich).",
					},
					{
						heading:
							"Второй объект выталкивает местоимение в Dativ",
						body: "Разница видна только в 'ich' и 'du': если другого дополнения нет — Akkusativ ('Ich wasche mich'); если появилось прямое дополнение — Dativ ('Ich wasche mir die Hände').",
					},
				],
				examples: [
					{
						dsl: "Ich ~~wasche~~ ==mich==.",
						gloss: "Я умываюсь (дополнение одно → Akkusativ).",
						contrast: {
							dsl: "Ich ~~wasche~~ ==mir== ~~die~~ ~~Hände~~.",
							gloss: "Я мою руки (есть прямое дополнение 'die Hände' → Dativ 'mir').",
						},
					},
					{
						dsl: "Du ==merkst== ==dir== die Nummer.",
						gloss: "Ты запоминаешь номер (глагол с обязательным Dativ).",
					},
					{
						dsl: "Beeil ==dich==!",
						gloss: "Поторопись!",
					},
				],
				l1Contrast:
					"Русское '-ся' неизменно приклеено к глаголу. Немецкое 'sich' живёт отдельно, меняется по лицам и в 1–2 лице ед. ч. различает Akkusativ ('mich/dich') и Dativ ('mir/dir').",
			},
		},
	},
];
