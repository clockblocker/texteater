import type { AuthoredGuide } from "../types.js";

export const germanTenseCoreGuides: readonly AuthoredGuide<"de">[] = [
	{
		id: "de/tense-praesens",
		language: "de",
		scope: "Grammar",
		level: "A1",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-tense",
			order: 1,
			shortCode: "Präsens",
			nativeTerm: "Präsens",
		},
		encounterFacets: ["de:tense:praesens"],
		externalLinks: [
			{
				label: "Present Tense (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/verbs.html#present",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Präsens (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Verb/Kategorien/Tempus/Praesens.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: ["de/tense-futur", "de/sein-am"],
		copy: {
			en: {
				title: "Present Tense (Präsens)",
				chipLabel: "Present tense",
				oneLiner:
					"Covers ongoing actions, habits, general truths, AND scheduled future ('Morgen fahre ich nach Berlin').",
				beats: [
					{
						heading: "Handles both simple and '-ing' present",
						body: "German has no mandatory continuous tense: 'Ich lese' means both 'I read' and 'I am reading'. Add 'gerade' (or spoken 'am + Infinitiv') when you want to stress 'right this second'.",
					},
					{
						heading: "Default way to talk about the future",
						body: "Whenever a time word is clear ('morgen, nächste Woche, um acht'), Germans use plain Präsens instead of 'werden': 'Nächsten Monat ziehen wir um.'",
					},
				],
				examples: [
					{
						dsl: "Morgen ==fliege== ich nach Hamburg.",
						gloss: "Tomorrow I'm flying to Hamburg (future expressed via Präsens).",
					},
				],
			},
			ru: {
				title: "Настоящее время (Präsens)",
				chipLabel: "Настоящее время",
				oneLiner:
					"Описывает действие сейчас, привычки и запланированное будущее (Morgen fahre ich nach Berlin).",
				beats: [
					{
						heading: "Одно время для сейчас и вообще",
						body: "'Ich arbeite' значит и «я работаю вообще», и «я работаю прямо сейчас» (для акцента добавляют 'gerade').",
					},
					{
						heading: "Основной способ говорить о планах на будущее",
						body: "Если в фразе есть указание времени ('morgen, am Freitag, bald'), в речи и текстах обычно используют Präsens, а не 'werden'.",
					},
				],
				examples: [
					{
						dsl: "Am Freitag ==fahren== wir ans Meer.",
						gloss: "В пятницу мы едем к морю (будущее через Präsens).",
					},
				],
			},
		},
	},
	{
		id: "de/tense-praeteritum",
		language: "de",
		scope: "Grammar",
		level: "A2",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-tense",
			order: 2,
			shortCode: "Präteritum",
			nativeTerm: "Präteritum",
		},
		encounterFacets: ["de:tense:praeteritum"],
		externalLinks: [
			{
				label: "Simple Past / Präteritum (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/verbs.html#past",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Präteritum (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Verb/Kategorien/Tempus/Praeteritum.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: ["de/tense-perfekt", "de/strong-verbs"],
		copy: {
			en: {
				title: "Simple Past (Präteritum)",
				chipLabel: "Simple past",
				oneLiner:
					"The written narrative past ('ging, sagte') — used in speech mainly for 'war, hatte', modals, and 'es gab'.",
				beats: [
					{
						heading: "Weak '-te' vs strong vowel shift",
						body: "Regular verbs add '-te' ('mach-te, sag-te'). Strong verbs change their stem vowel and take NO ending in 1st & 3rd person singular: 'ich/er ging, kam, sah, sprach'.",
					},
					{
						heading: "Always preferred in speech for core verbs",
						body: "Even in casual conversation, prefer Präteritum for 'sein (war), haben (hatte), werden (wurde), es gibt (es gab), wissen (wusste)', and all modals ('konnte, musste, wollte, sollte, durfte').",
					},
				],
				tables: [
					{
						id: "de-praeteritum-endings",
						caption:
							"Weak vs strong Präteritum endings (note 1sg = 3sg!)",
						columns: [
							{ label: "Weak (machen)", shortHeader: "Weak" },
							{
								label: "Strong (gehen)",
								shortHeader: "Strong",
								tone: "trigger",
							},
						],
						rows: [
							{
								label: "ich / er·sie·es",
								cells: [
									{
										targetDsl: "mach==te==",
										emphasis: "changed",
									},
									{
										targetDsl: "==ging==∅",
										sublabel: "no -e/-t",
										emphasis: "accent",
									},
								],
							},
							{
								label: "du",
								cells: [
									{
										targetDsl: "mach==test==",
										emphasis: "baseline",
									},
									{
										targetDsl: "==ging==st",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "wir / sie·Sie",
								cells: [
									{
										targetDsl: "mach==ten==",
										emphasis: "baseline",
									},
									{
										targetDsl: "==ging==en",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "ihr",
								cells: [
									{
										targetDsl: "mach==tet==",
										emphasis: "baseline",
									},
									{
										targetDsl: "==ging==t",
										emphasis: "baseline",
									},
								],
							},
						],
						calloutChipsDsl: [
							"war",
							"hatte",
							"konnte",
							"musste",
							"wollte",
							"gab",
						],
						takeaway:
							"In Präteritum, 1st and 3rd singular are always identical — and strong verbs drop the '-e' ('ich ging, er ging').",
					},
				],
				examples: [
					{
						dsl: "Er ==ging== langsam zur Tür und ==öffnete== sie.",
						gloss: "He walked slowly to the door and opened it (narrative Präteritum).",
					},
					{
						dsl: "Gestern ==war== ich müde und ==konnte== nicht schlafen.",
						gloss: "Yesterday I was tired and couldn't sleep (natural spoken Präteritum).",
					},
				],
				l1Contrast:
					"Unlike English Simple Past, German Präteritum is mostly literary for ordinary verbs ('*Ich kaufte gestern Brot*' sounds like a novel — say 'Ich habe gestern Brot gekauft').",
			},
			ru: {
				title: "Простое прошедшее (Präteritum)",
				chipLabel: "Простое прошедшее",
				oneLiner:
					"Прошедшее время рассказов и прессы (ging, sagte); в устной речи постоянно держится у war, hatte, es gab и модальных.",
				beats: [
					{
						heading:
							"Слабые на -te против сильных со сменой гласной",
						body: "Слабые глаголы прибавляют '-te' ('sag-te, mach-te'). Сильные меняют корневую гласную и остаются БЕЗ окончания в 1-м и 3-м лице ед. ч.: 'ich/er ging, sah, sprach'.",
					},
					{
						heading:
							"Какие глаголы всегда в Präteritum даже в речи",
						body: "В разговоре берите Präteritum для 'sein (war), haben (hatte), werden (wurde), es gibt (es gab), wissen (wusste)' и всех модальных ('konnte, musste, wollte, durfte, sollte').",
					},
				],
				tables: [
					{
						id: "de-praeteritum-endings",
						caption:
							"Слабые и сильные формы (1-е и 3-е лицо ед. ч. совпадают!)",
						columns: [
							{ label: "Слабые (machen)", shortHeader: "Слабые" },
							{
								label: "Сильные (gehen)",
								shortHeader: "Сильные",
								tone: "trigger",
							},
						],
						rows: [
							{
								label: "ich / er·sie·es",
								cells: [
									{
										targetDsl: "mach==te==",
										emphasis: "changed",
									},
									{
										targetDsl: "==ging==∅",
										sublabel: "без -e/-t",
										emphasis: "accent",
									},
								],
							},
							{
								label: "du",
								cells: [
									{
										targetDsl: "mach==test==",
										emphasis: "baseline",
									},
									{
										targetDsl: "==ging==st",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "wir / sie·Sie",
								cells: [
									{
										targetDsl: "mach==ten==",
										emphasis: "baseline",
									},
									{
										targetDsl: "==ging==en",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "ihr",
								cells: [
									{
										targetDsl: "mach==tet==",
										emphasis: "baseline",
									},
									{
										targetDsl: "==ging==t",
										emphasis: "baseline",
									},
								],
							},
						],
						calloutChipsDsl: [
							"war",
							"hatte",
							"konnte",
							"musste",
							"wollte",
							"gab",
						],
						takeaway:
							"В Präteritum 1-е и 3-е лицо ед. ч. всегда одинаковы; у сильных глаголов окончание нулевое ('ich ging, er ging').",
					},
				],
				examples: [
					{
						dsl: "Sie ==nahm== den Mantel und ==ging== hinaus.",
						gloss: "Она взяла пальто и вышла (книжное повествование).",
					},
					{
						dsl: "Ich ==hatte== keine Zeit und ==musste== sofort los.",
						gloss: "У меня не было времени, и пришлось сразу ехать (живая речь).",
					},
				],
				l1Contrast:
					"Переводится на русский тем же прошедшим временем (и совершенным, и несовершенным видом) — выбор между Präteritum и Perfekt в немецком зависит от жанра, а не вида.",
			},
		},
	},
];
