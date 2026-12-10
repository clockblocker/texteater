import type { AuthoredGuide } from "../types.js";

/** German Mood reference guides: Konjunktiv II & Imperativ (ADR 0060). */
export const germanMoodReferenceGuides: readonly AuthoredGuide<"de">[] = [
	{
		id: "de/konjunktiv-2",
		language: "de",
		scope: "Grammar",
		level: "B1",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-mood",
			order: 1,
			shortCode: "Konj. II",
			nativeTerm: "Konjunktiv II",
		},
		encounterFacets: ["de:mood:konjunktiv-2"],
		externalLinks: [
			{
				label: "Subjunctive II / Konjunktiv II (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/subjunctive.html",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Konjunktiv II (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Verb/Kategorien/Modus/Konjunktiv2.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: ["de/wuerde-konjunktiv", "de/konjunktiv-1"],
		copy: {
			en: {
				title: "Konjunktiv II (hypotheticals, wishes & politeness)",
				chipLabel: "Konjunktiv II",
				oneLiner:
					"Unreal 'would / could / were' — use single-word 'wäre, hätte, könnte, müsste' for core verbs and 'würde' for the rest.",
				beats: [
					{
						heading: "Built from Präteritum + umlaut + '-e'",
						body: "Take the past stem, add an umlaut where possible (`a/o/u → ä/ö/ü`), and add '-e': 'war → wäre', 'hatte → hätte', 'konnte → könnte', 'kam → käme', 'gab → gäbe'.",
					},
					{
						heading:
							"Core 10 stay 1-word; everything else takes 'würde'",
						body: "Modern German uses synthetic Konjunktiv II daily for 'wäre, hätte, würde, könnte, müsste, dürfte, sollte, wüsste, gäbe, käme'. For ordinary weak verbs (where K2 = Präteritum 'machte'), switch to 'würde + Infinitiv'.",
					},
				],
				tables: [
					{
						id: "de-k2-core",
						caption:
							"Präteritum → Konjunktiv II (the everyday 1-word core)",
						columns: [
							{ label: "Präteritum", shortHeader: "Past" },
							{
								label: "Konjunktiv II",
								shortHeader: "Konj. II",
								tone: "trigger",
							},
							{ label: "Meaning", shortHeader: "Use" },
						],
						rows: [
							{
								label: "sein",
								cells: [
									{ targetDsl: "war", emphasis: "baseline" },
									{
										targetDsl: "w==ä==r==e==",
										emphasis: "changed",
									},
									{
										text: "would be / were",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "haben",
								cells: [
									{
										targetDsl: "hatte",
										emphasis: "baseline",
									},
									{
										targetDsl: "h==ä==tte",
										emphasis: "changed",
									},
									{
										text: "would have / had",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "werden",
								cells: [
									{
										targetDsl: "wurde",
										emphasis: "baseline",
									},
									{
										targetDsl: "w==ü==rde",
										emphasis: "changed",
									},
									{
										text: "would (+ inf.)",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "können / müssen",
								cells: [
									{
										targetDsl: "konnte / musste",
										emphasis: "baseline",
									},
									{
										targetDsl: "k==ö==nnte / m==ü==sste",
										emphasis: "changed",
									},
									{
										text: "could / ought to",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "wollen / sollen",
								cells: [
									{
										targetDsl: "wollte / sollte",
										emphasis: "baseline",
									},
									{
										targetDsl: "wollte / sollte",
										sublabel: "no umlaut",
										emphasis: "accent",
									},
									{
										text: "wanted / should",
										emphasis: "baseline",
									},
								],
							},
						],
						takeaway:
							"Umlaut on the past stem flips fact into hypothetical — except 'wollte' and 'sollte' never take an umlaut.",
					},
				],
				examples: [
					{
						dsl: "==Könntest== du mir kurz helfen? Das ==wäre== super!",
						gloss: "Could you help me for a second? That would be great!",
					},
					{
						dsl: "Wenn ich es früher gewusst ==hätte==, ==hätte== ich abgesagt.",
						gloss: "If I had known earlier, I would have canceled (past unreal).",
					},
				],
				l1Contrast:
					"English blurs past and unreal ('If I had time' = same 'had'). German marks the mood overtly with umlaut ('hatte' = had vs 'hätte' = would have / if I had).",
			},
			ru: {
				title: "Konjunktiv II (сослагательное наклонение «бы»)",
				chipLabel: "Konjunktiv II",
				oneLiner:
					"Вежливость, желания и нереальные условия: короткие wäre, hätte, könnte для базы и würde + инфинитив для остальных.",
				beats: [
					{
						heading: "Основа Präteritum + умлаут + -e",
						body: "Берём основу прошедшего времени, добавляем умлаут (`a/o/u → ä/ö/ü`) и '-e': 'war → wäre', 'hatte → hätte', 'konnte → könnte', 'kam → käme'.",
					},
					{
						heading:
							"Десятка частых — одним словом, остальные — через würde",
						body: "Однословные формы живы каждый день у 'wäre, hätte, würde, könnte, müsste, dürfte, sollte, wüsste, gäbe, käme'. Для остальных глаголов берите 'würde + Infinitiv'.",
					},
				],
				tables: [
					{
						id: "de-k2-core",
						caption: "Präteritum → Konjunktiv II (главные формы)",
						columns: [
							{ label: "Präteritum", shortHeader: "Прош." },
							{
								label: "Konjunktiv II",
								shortHeader: "Konj. II",
								tone: "trigger",
							},
							{ label: "Смысл", shortHeader: "Смысл" },
						],
						rows: [
							{
								label: "sein",
								cells: [
									{ targetDsl: "war", emphasis: "baseline" },
									{
										targetDsl: "w==ä==r==e==",
										emphasis: "changed",
									},
									{ text: "был бы", emphasis: "baseline" },
								],
							},
							{
								label: "haben",
								cells: [
									{
										targetDsl: "hatte",
										emphasis: "baseline",
									},
									{
										targetDsl: "h==ä==tte",
										emphasis: "changed",
									},
									{ text: "имел бы", emphasis: "baseline" },
								],
							},
							{
								label: "werden",
								cells: [
									{
										targetDsl: "wurde",
										emphasis: "baseline",
									},
									{
										targetDsl: "w==ü==rde",
										emphasis: "changed",
									},
									{
										text: "бы (+ инф.)",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "können / müssen",
								cells: [
									{
										targetDsl: "konnte / musste",
										emphasis: "baseline",
									},
									{
										targetDsl: "k==ö==nnte / m==ü==sste",
										emphasis: "changed",
									},
									{
										text: "мог бы / следовало бы",
										emphasis: "baseline",
									},
								],
							},
							{
								label: "wollen / sollen",
								cells: [
									{
										targetDsl: "wollte / sollte",
										emphasis: "baseline",
									},
									{
										targetDsl: "wollte / sollte",
										sublabel: "без умлаута",
										emphasis: "accent",
									},
									{
										text: "хотел бы / стоило бы",
										emphasis: "baseline",
									},
								],
							},
						],
						takeaway:
							"Умлаут на прошедшей основе превращает факт в «бы» — только 'wollte' и 'sollte' всегда остаются без умлаута.",
					},
				],
				examples: [
					{
						dsl: "==Hättest== du morgen Zeit? Ich ==wäre== dir sehr dankbar.",
						gloss: "У тебя нашлось бы завтра время? Я был бы тебе очень благодарен.",
					},
					{
						dsl: "Ich ==hätte== das anders gemacht.",
						gloss: "Я бы сделал это иначе (прошедшее нереальное: hätte/wäre + Partizip II).",
					},
				],
				l1Contrast:
					"В русском частица «бы» не зависит от времени. В немецком настоящее «бы» — это 'wäre / hätte / würde + Inf.', а прошедшее «сделал бы вчера» — 'hätte / wäre + Partizip II'.",
			},
		},
	},
	{
		id: "de/imperativ",
		language: "de",
		scope: "Grammar",
		level: "A1",
		anchors: [],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-mood",
			order: 4,
			shortCode: "Imperativ",
			nativeTerm: "Imperativ",
		},
		encounterFacets: ["de:mood:imperativ"],
		externalLinks: [
			{
				label: "The Imperative (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/verbs.html#imperative",
				source: "Dartmouth",
				language: "en",
			},
		],
		relatedGuides: ["de/separable-verbs", "de/strong-verbs"],
		copy: {
			en: {
				title: "Commands (Imperativ)",
				chipLabel: "Imperative",
				oneLiner:
					"Three forms: 'du' drops '-st' ('Komm!'), 'ihr' matches present ('Kommt!'), formal 'Sie' keeps 'Sie' ('Kommen Sie!').",
				beats: [
					{
						heading: "Watch e→i stem shifts, ignore a→ä",
						body: "In the 'du'-imperative, verbs with 'e→i/ie' KEEP the vowel change ('Gib!, Lies!, Nimm!, Sprich!'), while 'a→ä' verbs DROP the umlaut ('Fahr!, Lauf!, Schlaf!'). Always remember irregular 'Sei!' ('Seien Sie!').",
					},
				],
				examples: [
					{
						dsl: "==Nimm== bitte Platz! / ==Kommen== ==Sie== bitte herein!",
						gloss: "Please take a seat (du) / Please come in (formal Sie).",
					},
				],
			},
			ru: {
				title: "Повелительное наклонение (Imperativ)",
				chipLabel: "Повелительное",
				oneLiner:
					"Три формы: на du убираем -st (Komm!), на ihr как в Präsens (Kommt!), на Sie — с местоимением (Kommen Sie!).",
				beats: [
					{
						heading: "e→i сохраняется, умлаут a→ä пропадает",
						body: "В форме на 'du' глаголы с чередованием 'e→i/ie' сохраняют его ('Gib!, Nimm!, Lies!, Sprich!'), а глаголы с 'a→ä' теряют умлаут ('Fahr!, Schlaf!'). Запомните исключение 'sein': 'Sei! / Seid! / Seien Sie!'.",
					},
				],
				examples: [
					{
						dsl: "==Lies== das mal! / ==Rufen== ==Sie== morgen an!",
						gloss: "Прочти-ка это! (du) / Позвоните завтра! (вежливое Sie).",
					},
				],
			},
		},
	},
];
