import type { AuthoredGuide } from "../types.js";

export const germanTenseCompoundGuides: readonly AuthoredGuide<"de">[] = [
	{
		id: "de/tense-perfekt",
		language: "de",
		scope: "Grammar",
		level: "A1",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-tense",
			order: 3,
			shortCode: "Perfekt",
			nativeTerm: "Perfekt",
		},
		encounterFacets: ["de:tense:perfekt"],
		externalLinks: [
			{
				label: "Present Perfect / Perfekt (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/verbs.html#perfect",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Perfekt (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Verb/Kategorien/Tempus/Perfekt.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: [
			"de/tense-praeteritum",
			"de/ersatzinfinitiv",
			"de/participles",
		],
		copy: {
			en: {
				title: "Spoken Past (Perfekt: haben / sein + Partizip II)",
				chipLabel: "Spoken past",
				oneLiner:
					"Everyday spoken past ('Ich habe gesehen / bin gegangen') — auxiliary in Pos 2, Partizip II at the very end.",
				beats: [
					{
						heading:
							"haben by default; sein for A→B motion & state change",
						body: "Every transitive and reflexive verb takes 'haben'. Use 'sein' ONLY for intransitive change of location ('gehen, fahren, fliegen, kommen'), change of state ('einschlafen, aufwachen, sterben, wachsen'), plus 'sein, werden, bleiben, passieren'.",
					},
					{
						heading: "When Partizip II skips 'ge-'",
						body: "Inseparable prefixes ('be-, ver-, er-, ent-, zer-'), verbs ending in '-ieren' ('studiert, passiert'), and modal double-infinitives drop 'ge-'. Separable verbs tuck 'ge-' right between prefix and stem ('auf·ge·macht').",
					},
				],
				tables: [
					{
						id: "de-perfekt-aux",
						caption: "haben vs sein + Partizip II rules",
						columns: [
							{
								label: "Auxiliary",
								shortHeader: "Aux",
								tone: "trigger",
							},
							{ label: "Rule", shortHeader: "Rule" },
							{ label: "Example", shortHeader: "Example" },
						],
						rows: [
							{
								label: "Default",
								cells: [
									{
										targetDsl: "==haben==",
										emphasis: "baseline",
									},
									{
										text: "All transitive, reflexive, & static verbs",
										emphasis: "baseline",
									},
									{
										targetDsl:
											"Ich ==habe== das Buch ~~gelesen~~.",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "Motion A→B",
								cells: [
									{
										targetDsl: "==sein==",
										emphasis: "changed",
									},
									{
										text: "Change of location (no direct object)",
										emphasis: "baseline",
									},
									{
										targetDsl:
											"Sie ==ist== nach Wien ~~gefahren~~.",
										emphasis: "changed",
									},
								],
							},
							{
								label: "State shift",
								cells: [
									{
										targetDsl: "==sein==",
										emphasis: "changed",
									},
									{
										text: "Change of state + sein/bleiben/werden",
										emphasis: "baseline",
									},
									{
										targetDsl:
											"Er ==ist== sofort ~~eingeschlafen~~.",
										emphasis: "changed",
									},
								],
							},
						],
						takeaway:
							"If the verb has an Accusative object, it ALWAYS takes 'haben' — even 'fahren' ('Ich habe das Auto in die Garage gefahren').",
					},
				],
				examples: [
					{
						dsl: "Wir ==haben== das Fenster auf~~ge~~macht.",
						gloss: "We opened the window (separable prefix → 'ge-' inside).",
					},
					{
						dsl: "Was ==ist== hier ~~passiert~~?",
						gloss: "What happened here? ('passieren' takes 'sein' and drops 'ge-' via '-ieren').",
					},
				],
				l1Contrast:
					"Do NOT equate German Perfekt with English Present Perfect ('I have seen'): 'Ich habe ihn gestern gesehen' is completely normal even with 'gestern' (yesterday).",
			},
			ru: {
				title: "Разговорное прошедшее (Perfekt)",
				chipLabel: "Разговорное прошедшее",
				oneLiner:
					"Главное прошедшее в устной речи: haben или sein на 2-м месте, Partizip II — в самом конце фразы.",
				beats: [
					{
						heading:
							"По умолчанию haben; sein — для движения A→B и смены состояния",
						body: "Все переходные и возвратные глаголы берут 'haben'. 'sein' нужен только для непереходного перемещения ('gehen, fahren, kommen'), смены состояния ('aufwachen, einschlafen, wachsen') и четвёрки 'sein, werden, bleiben, passieren'.",
					},
					{
						heading: "Когда в Partizip II нет приставки ge-",
						body: "Глаголы с неотделяемыми приставками ('be-, ver-, er-, ent-, zer-') и на '-ieren' ('studiert, passiert') отбрасывают 'ge-'. У отделяемых 'ge-' встаёт внутрь ('auf·ge·macht').",
					},
				],
				tables: [
					{
						id: "de-perfekt-aux",
						caption: "Выбор haben vs sein",
						columns: [
							{
								label: "Глагол",
								shortHeader: "Глагол",
								tone: "trigger",
							},
							{ label: "Когда выбирать", shortHeader: "Правило" },
							{ label: "Пример", shortHeader: "Пример" },
						],
						rows: [
							{
								label: "База",
								cells: [
									{
										targetDsl: "==haben==",
										emphasis: "baseline",
									},
									{
										text: "Переходные, возвратные и большинство глаголов",
										emphasis: "baseline",
									},
									{
										targetDsl:
											"Ich ==habe== das Buch ~~gelesen~~.",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "Движение A→B",
								cells: [
									{
										targetDsl: "==sein==",
										emphasis: "changed",
									},
									{
										text: "Перемещение без прямого объекта",
										emphasis: "baseline",
									},
									{
										targetDsl:
											"Sie ==ist== nach Hause ~~gegangen~~.",
										emphasis: "changed",
									},
								],
							},
							{
								label: "Переход",
								cells: [
									{
										targetDsl: "==sein==",
										emphasis: "changed",
									},
									{
										text: "Смена состояния + sein/bleiben/werden",
										emphasis: "baseline",
									},
									{
										targetDsl:
											"Er ==ist== früh ~~aufgewacht~~.",
										emphasis: "changed",
									},
								],
							},
						],
						takeaway:
							"Если при глаголе есть прямое дополнение в Akkusativ, всегда выбирайте 'haben' — даже для 'fahren' ('Ich habe das Auto gefahren').",
					},
				],
				examples: [
					{
						dsl: "Ich ==habe== das sofort ~~verstanden~~.",
						gloss: "Я сразу это понял (неотделяемая 'ver-' → без 'ge-').",
					},
					{
						dsl: "Sie ==ist== gestern in Berlin ~~angekommen~~.",
						gloss: "Она вчера приехала в Берлин ('ankommen' → 'sein' + 'ge-' после приставки).",
					},
				],
				l1Contrast:
					"Несмотря на название, Perfekt не привязан к «совершенному виду» — это просто обычное разговорное прошедшее ('Was hast du gestern gemacht?').",
			},
		},
	},
	{
		id: "de/tense-plusquamperfekt",
		language: "de",
		scope: "Grammar",
		level: "B1",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-tense",
			order: 4,
			shortCode: "Plusquam.",
			nativeTerm: "Plusquamperfekt",
		},
		encounterFacets: ["de:tense:plusquamperfekt"],
		externalLinks: [
			{
				label: "Past Perfect / Plusquamperfekt (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/verbs.html#pastperfect",
				source: "Dartmouth",
				language: "en",
			},
		],
		relatedGuides: ["de/tense-perfekt", "de/tense-praeteritum"],
		copy: {
			en: {
				title: "Past Perfect (Plusquamperfekt)",
				chipLabel: "Past perfect",
				oneLiner:
					"Past-before-past ('hatte / war' + Partizip II) — marks what had already happened before another past event.",
				beats: [
					{
						heading: "Exact same auxiliary rule as Perfekt",
						body: "Swap 'habe / bin' for 'hatte / war' and keep the same Partizip II at the end. Especially common after 'nachdem' ('Nachdem er gegessen hatte, ging er los').",
					},
				],
				examples: [
					{
						dsl: "Als wir ankamen, ==war== der Zug schon ~~abgefahren~~.",
						gloss: "When we arrived, the train had already departed.",
					},
				],
			},
			ru: {
				title: "Предпрошедшее время (Plusquamperfekt)",
				chipLabel: "Предпрошедшее время",
				oneLiner:
					"Действие раньше другого прошлого: hatte / war на 2-м месте + Partizip II в конце (часто после nachdem).",
				beats: [
					{
						heading:
							"Тот же выбор haben / sein, только в Präteritum",
						body: "Замените 'habe / bin' на 'hatte / war' — и получите событие, завершившееся до другого события в прошлом. Обязательный напарник союза 'nachdem'.",
					},
				],
				examples: [
					{
						dsl: "Nachdem sie den Brief ==gelesen== ==hatte==, rief sie an.",
						gloss: "После того как она прочла письмо, она позвонила.",
					},
				],
			},
		},
	},
	{
		id: "de/tense-futur",
		language: "de",
		scope: "Grammar",
		level: "A2",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-tense",
			order: 5,
			shortCode: "Futur I",
			nativeTerm: "Futur I",
		},
		encounterFacets: ["de:tense:futur"],
		externalLinks: [
			{
				label: "Future Tense / Futur I (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/verbs.html#future",
				source: "Dartmouth",
				language: "en",
			},
		],
		relatedGuides: ["de/tense-praesens", "de/vorgangspassiv"],
		copy: {
			en: {
				title: "Future & Supposition (Futur I: werden + Infinitiv)",
				chipLabel: "Future tense",
				oneLiner:
					"'werden' + infinitive expresses promises, forecasts, and present guesses ('Er wird wohl krank sein' = probably is).",
				beats: [
					{
						heading:
							"Watch out: 'werden' + Infinitiv often means 'probably now'",
						body: "With 'wohl' or 'schon', Futur I expresses an assumption about the PRESENT: 'Sie wird jetzt schon zu Hause sein' = 'She's probably home by now.' For plain plans, German still prefers Präsens.",
					},
				],
				examples: [
					{
						dsl: "Es ==wird== morgen wahrscheinlich ~~regnen~~.",
						gloss: "It will probably rain tomorrow (forecast).",
					},
					{
						dsl: "Er ==wird== wohl noch im Büro ~~sein~~.",
						gloss: "He is probably still at the office (present supposition).",
					},
				],
			},
			ru: {
				title: "Будущее и предположение (Futur I)",
				chipLabel: "Будущее время",
				oneLiner:
					"werden + инфинитив выражает прогнозы, обещания и догадки о настоящем (Er wird wohl krank sein = «наверное, болен»).",
				beats: [
					{
						heading: "Часто означает догадку о настоящем",
						body: "Рядом с 'wohl / schon' конструкция 'werden + Infinitiv' переводится как «наверняка сейчас...»: 'Sie wird schon schlafen' («Она наверняка уже спит»). Для обычных планов на завтра чаще берут Präsens.",
					},
				],
				examples: [
					{
						dsl: "Wir ==werden== das Problem gemeinsam ~~lösen~~.",
						gloss: "Мы решим эту проблему вместе (обещание / прогноз).",
					},
					{
						dsl: "Er ==wird== wohl den Zug verpasst ~~haben~~.",
						gloss: "Он, наверное, опоздал на поезд (предположение о прошлом — Futur II).",
					},
				],
			},
		},
	},
];
