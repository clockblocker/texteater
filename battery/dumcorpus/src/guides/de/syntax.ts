import type { AuthoredGuide } from "../types.js";

export const germanSyntaxGuides: readonly AuthoredGuide<"de">[] = [
	{
		id: "de/da-wo-compounds",
		language: "de",
		scope: "Grammar",
		level: "A2",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-pronouns-syntax",
			order: 3,
			nativeTerm: "Pronominaladverbien (da-/wo-)",
		},
		encounterFacets: ["de:adv:da-wo"],
		externalLinks: [
			{
				label: "da- and wo- Compounds (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/prepositions.html#da",
				source: "Dartmouth",
				language: "en",
			},
		],
		relatedGuides: [
			"de/correlates",
			"de/personal-pronouns",
			"de/es-geht-um",
		],
		copy: {
			en: {
				title: "da- & wo- Compounds (damit, darauf, worüber)",
				chipLabel: "da- / wo- compounds",
				oneLiner:
					"For things & clauses, fuse 'da(r)- / wo(r)-' + prep ('damit, worauf'); for people keep prep + pronoun ('mit ihm').",
				beats: [
					{
						heading: "Things get da-/wo-; people NEVER do",
						body: "Insert '-r-' before vowels ('darüber, woran'). Say 'Ich warte darauf' (on it / on that) and 'Worauf wartest du?' (on what?), but ALWAYS 'mit ihm / auf wen?' when referring to a person.",
					},
					{
						heading: "Also points forward to a following clause",
						body: "A 'da(r)-' compound does not only look back at a thing — it also acts as a forward-pointing correlate holding a verb's preposition slot before a comma and a 'dass' / 'ob' / 'zu' clause ('darauf, dass …', 'damit, … zu …').",
					},
				],
				examples: [
					{
						dsl: "==Worauf== wartest du? — Ich warte ==darauf==, dass es aufhört zu regnen.",
						gloss: "What are you waiting for? — I'm waiting for it to stop raining.",
					},
				],
			},
			ru: {
				title: "Местоименные наречия (da-/wo- + предлог)",
				chipLabel: "da- и wo- наречия",
				oneLiner:
					"Для вещей и фраз сливают da(r)- / wo(r)- + предлог (damit, worauf); для людей — предлог + местоимение (mit ihm).",
				beats: [
					{
						heading: "С людьми — только предлог + местоимение",
						body: "Перед гласной вставляется '-r-' ('darauf, worüber'). 'Ich freue mich darauf' = «я рад этому», но о человеке всегда говорят 'auf ihn / auf wen?' ('*worauf*' о человеке — ошибка).",
					},
					{
						heading:
							"Указывает и вперёд — на придаточное предложение",
						body: "Местоименное наречие на 'da(r)-' не только отсылает назад к предмету, но и работает коррелятом, удерживая предлог перед запятой и придаточным с 'dass' / 'ob' / 'zu' ('darauf, dass …', 'damit, … zu …').",
					},
				],
				examples: [
					{
						dsl: "==Wovon== sprichst du? — Ich spreche ==davon==, bald umzuziehen.",
						gloss: "О чём ты говоришь? — О том, чтобы скоро переехать.",
					},
				],
			},
		},
	},
	{
		id: "de/correlates",
		language: "de",
		scope: "Grammar",
		level: "B1",
		anchors: [
			{
				triggerKey: "reading:de:Lexeme:PRON:es:👉",
				noteScopes: ["Reading", "Attestation"],
				surfaceOnFront: true,
			},
			{
				triggerKey: "tag:de:valency:correlated-clause",
				noteScopes: ["Reading", "Attestation"],
				surfaceOnFront: true,
			},
		],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-pronouns-syntax",
			order: 4,
			nativeTerm: "Korrelate (es / da-)",
		},
		priorityByL1: {
			en: "High",
			ru: "Low",
		},
		encounterFacets: ["de:syntax:correlate"],
		externalLinks: [
			{
				label: "Korrelat (Grammis IDS)",
				url: "https://grammis.ids-mannheim.de/systematische-grammatik/1475",
				source: "Grammis IDS",
				language: "de",
			},
			{
				label: "Das Pronomen 'es' als Korrelat (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Pronomen/Funktionsklassen/Personal/es.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: [
			"de/da-wo-compounds",
			"de/subject-expletive-es",
			"de/vorfeld-es",
			"de/word-order",
		],
		copy: {
			en: {
				title: "Clausal Correlates (es / da- + dass / zu)",
				chipLabel: "Clausal correlates",
				oneLiner:
					"'es' or 'da(r)-' holds a verb's slot in the main clause while a 'dass' / 'ob' / 'zu' clause waits after the comma.",
				beats: [
					{
						heading: "One rule, two shapes: es vs. da(r)-",
						body: "German dislikes stranding a preposition or leaving a slot open before a comma. When a verb or adjective takes a bare subject/object clause, 'es' holds the slot ('Es freut mich, dass …'; 'Ich bedaure es, dass …'). When it governs a preposition ('warten auf', 'sich gefasst machen auf', 'stolz auf'), 'da(r)-' + that preposition holds the slot ('darauf, dass …'; 'darauf, … zu …').",
					},
					{
						heading: "Fronting the clause drops the correlate",
						body: "Move the 'dass' or 'zu' clause into Position 1 and a correlate 'es' disappears completely ('Dass er kommt, freut mich' — never '*freut es mich*'). Unlike Vorfeld-es, a correlate 'es' can stay inside the middle field when an adverb opens the sentence ('Natürlich freut es mich, dass …').",
					},
				],
				tables: [
					{
						id: "de-correlates-shapes",
						caption: "Correlate shapes & fronting",
						columns: [
							{ label: "Governed slot", shortHeader: "Slot" },
							{
								label: "Extraposed clause",
								shortHeader: "With correlate",
								tone: "trigger",
							},
							{
								label: "Fronted / rule",
								shortHeader: "Fronted",
								tone: "contrast",
							},
						],
						rows: [
							{
								label: "Subject",
								cells: [
									{
										text: "Nom clause",
										emphasis: "baseline",
									},
									{
										targetDsl:
											"==Es== freut mich, ~~dass~~ du kommst.",
										emphasis: "changed",
									},
									{
										targetDsl:
											"^^Dass^^ du kommst, freut mich.",
										emphasis: "accent",
									},
								],
							},
							{
								label: "Object",
								cells: [
									{
										text: "Acc clause",
										emphasis: "baseline",
									},
									{
										targetDsl:
											"Ich bedaure ==es==, ~~dass~~ er geht.",
										emphasis: "changed",
									},
									{
										targetDsl:
											"^^Dass^^ er geht, bedaure ich.",
										emphasis: "accent",
									},
								],
							},
							{
								label: "Preposition",
								cells: [
									{
										targetDsl: "auf + clause",
										emphasis: "baseline",
									},
									{
										targetDsl:
											"Mach dich ==darauf== gefasst, ~~dass~~ …",
										emphasis: "changed",
									},
									{
										text: "Fuses da(r)- + prep; never bare prep + comma",
										emphasis: "accent",
									},
								],
							},
						],
						takeaway:
							"Always check the verb's preposition: 'auf' → 'darauf, dass …', 'an' → 'daran, dass …', 'mit' → 'damit, … zu …'.",
					},
				],
				examples: [
					{
						dsl: "Mach dich ==darauf== gefasst, ~~dass~~ du etwas findest.",
						gloss: "Brace yourself for finding something.",
						contrast: {
							dsl: "Mach dich auf, dass du etwas findest.",
							gloss: "Wrong — never leave a bare preposition before a comma; fuse 'da(r)-' + prep.",
							ungrammatical: true,
						},
					},
					{
						dsl: "==Es== war mir klar, ~~dass~~ er recht hatte.",
						gloss: "It was clear to me that he was right.",
						contrast: {
							dsl: "^^Dass^^ er recht hatte, war mir klar.",
							gloss: "That he was right was clear to me — fronting the clause drops 'es'.",
						},
					},
					{
						dsl: "Sie freut sich ==darauf==, bald nach Hause ~~zu~~ fahren.",
						gloss: "She is looking forward to going home soon.",
					},
				],
				l1Contrast:
					"English drops the preposition before 'that' ('make sure that…', 'glad that…') or uses '-ing' ('look forward to seeing'). German keeps the preposition alive as 'da(r)-' before the comma ('darauf, dass …' / 'darauf, … zu …').",
			},
			ru: {
				title: "Корреляты (es / da- перед dass / zu)",
				chipLabel: "Корреляты (es / da-)",
				oneLiner:
					"Слова 'es' и 'da(r)-' держат место дополнения или предлога в главном предложении, пока придаточное ждёт за запятой.",
				beats: [
					{
						heading: "Одно правило, две формы: es и da(r)-",
						body: "Немецкий не оставляет предлог висеть перед запятой. Если глагол берёт придаточное без предлога, его место держит 'es' ('Es freut mich, dass …'; 'Ich bedaure es, dass …'). Если глагол или прилагательное управляет предлогом ('warten auf', 'sich gefasst machen auf', 'stolz auf'), место держит 'da(r)-' + предлог ('darauf, dass …'; 'darauf, … zu …').",
					},
					{
						heading:
							"Вынесите придаточное на 1-е место — es исчезнет",
						body: "Как только придаточное с 'dass' или 'zu' уходит на 1-е место, коррелят 'es' пропадает ('Dass er kommt, freut mich', но не '*freut es mich*'). В отличие от Vorfeld-es, коррелят 'es' сохраняется в середине фразы при другом слове в начале ('Natürlich freut es mich, dass …').",
					},
				],
				tables: [
					{
						id: "de-correlates-shapes",
						caption: "Типы коррелятов и вынос придаточного",
						columns: [
							{ label: "Позиция", shortHeader: "Слот" },
							{
								label: "Придаточное за запятой",
								shortHeader: "С коррелятом",
								tone: "trigger",
							},
							{
								label: "Вынос / правило",
								shortHeader: "В начале",
								tone: "contrast",
							},
						],
						rows: [
							{
								label: "Подлежащее",
								cells: [
									{
										text: "Придаточное-субъект",
										emphasis: "baseline",
									},
									{
										targetDsl:
											"==Es== freut mich, ~~dass~~ du kommst.",
										emphasis: "changed",
									},
									{
										targetDsl:
											"^^Dass^^ du kommst, freut mich.",
										emphasis: "accent",
									},
								],
							},
							{
								label: "Дополнение",
								cells: [
									{
										text: "Придаточное-объект",
										emphasis: "baseline",
									},
									{
										targetDsl:
											"Ich bedaure ==es==, ~~dass~~ er geht.",
										emphasis: "changed",
									},
									{
										targetDsl:
											"^^Dass^^ er geht, bedaure ich.",
										emphasis: "accent",
									},
								],
							},
							{
								label: "Предлог",
								cells: [
									{
										targetDsl: "auf + придаточное",
										emphasis: "baseline",
									},
									{
										targetDsl:
											"Mach dich ==darauf== gefasst, ~~dass~~ …",
										emphasis: "changed",
									},
									{
										text: "Сливается в da(r)- + предлог; голый предлог перед запятой невозможен",
										emphasis: "accent",
									},
								],
							},
						],
						takeaway:
							"Сверяйтесь с предлогом глагола: 'auf' → 'darauf, dass …', 'an' → 'daran, dass …', 'mit' → 'damit, … zu …'.",
					},
				],
				examples: [
					{
						dsl: "Mach dich ==darauf== gefasst, ~~dass~~ du etwas findest.",
						gloss: "Приготовься к тому, что ты что-нибудь найдёшь.",
						contrast: {
							dsl: "Mach dich auf, dass du etwas findest.",
							gloss: "Неверно — голый предлог перед запятой невозможен, нужен коррелят 'darauf'.",
							ungrammatical: true,
						},
					},
					{
						dsl: "==Es== war mir klar, ~~dass~~ er recht hatte.",
						gloss: "Мне было ясно, что он прав.",
						contrast: {
							dsl: "^^Dass^^ er recht hatte, war mir klar.",
							gloss: "То, что он прав, было мне ясно — при выносе придаточного 'es' исчезает.",
						},
					},
					{
						dsl: "Sie freut sich ==darauf==, bald nach Hause ~~zu~~ fahren.",
						gloss: "Она радуется тому, что скоро поедет домой.",
					},
				],
				l1Contrast:
					"Русское «к тому, что / о том, чтобы» устроено точно так же, как немецкое 'da(r)-, dass / zu' («готовься к тому, что…» = 'Mach dich darauf gefasst, dass…'). Главное отличие — коррелят 'es' без предлога, который на русский обычно не переводят и который исчезает при выносе придаточного на 1-е место.",
			},
		},
	},
	{
		id: "de/word-order",
		language: "de",
		scope: "Grammar",
		level: "A2",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-pronouns-syntax",
			order: 7,
			nativeTerm: "Wortstellung (V2 & Satzklammer)",
		},
		externalLinks: [
			{
				label: "German Word Order (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/wordorder.html",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Wortstellung im Satz (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Satz/Wortstellung/index.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: [
			"de/vorfeld-es",
			"de/separable-verbs",
			"de/relative-pronouns",
		],
		copy: {
			en: {
				title: "Word Order (V2, Inversion & Verb-Final)",
				chipLabel: "Word order",
				oneLiner:
					"Main clauses lock the conjugated verb in Position 2; subordinate clauses ('weil, dass, obwohl') kick it to the end.",
				beats: [
					{
						heading:
							"Position 1 holds ONE whole slot — not one word",
						body: "Anything can sit in Position 1 (subject, time adverb, object, whole 'wenn'-clause). The finite verb STILL takes Position 2, so the subject simply steps right behind it ('Gestern habe ich ...').",
					},
					{
						heading: "Coordinating vs subordinating conjunctions",
						body: "'und, oder, aber, denn, sondern' sit in Position 0 (word order stays V2). Almost every other conjunction ('weil, dass, wenn, obwohl, während, bevor') sends the conjugated verb to the very end.",
					},
				],
				examples: [
					{
						dsl: "Heute Abend ==gehe== ich früh ins Bett, ==weil== ich morgen früh aufstehen ==muss==.",
						gloss: "Tonight I'm going to bed early because I have to get up early tomorrow.",
					},
				],
			},
			ru: {
				title: "Порядок слов (V2, инверсия и рамка)",
				chipLabel: "Порядок слов",
				oneLiner:
					"В главном предложении спрягаемый глагол строго на 2-м месте (V2); после weil, dass, obwohl он уходит в самый конец.",
				beats: [
					{
						heading: "1-я позиция — один целый член предложения",
						body: "На 1-м месте может стоять что угодно (время, место, целое придаточное с 'wenn'), но глагол всё равно остаётся 2-м, а подлежащее уходит сразу за ним ('Morgen fahre ich...').",
					},
					{
						heading: "Пять союзов нулевой позиции vs придаточные",
						body: "'und, oder, aber, denn, sondern' не сдвигают порядок слов (0-я позиция). Остальные союзы ('weil, dass, wenn, obwohl, bevor') отправляют спрягаемый глагол в самый конец.",
					},
				],
				examples: [
					{
						dsl: "Am Montag ==beginnt== der Kurs, ==obwohl== noch nicht alle da ==sind==.",
						gloss: "В понедельник начинается курс, хотя ещё не все пришли.",
					},
				],
			},
		},
	},
];
