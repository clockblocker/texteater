import type { AuthoredGuide } from "../types.js";

export const germanPeriphrasticGuides: readonly AuthoredGuide<"de">[] = [
	{
		id: "de/haben-sein-zu",
		language: "de",
		scope: "Grammar",
		level: "B2",
		anchors: [
			{
				triggerKey: "tag:de:aux:haben-obligation",
				noteScopes: ["Reading", "Surface"],
				surfaceOnFront: true,
			},
			{
				triggerKey: "tag:de:aux:sein-modalpassiv",
				noteScopes: ["Reading", "Surface"],
				surfaceOnFront: true,
			},
			{
				triggerKey: "reading:de:Lexeme:AUX:haben:📌",
				noteScopes: ["Reading"],
			},
			{
				triggerKey: "reading:de:Lexeme:AUX:sein:📋",
				noteScopes: ["Reading"],
			},
		],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-verbs-voice",
			secondaryParentIds: ["de/cat-mood"],
			order: 8,
			nativeTerm: "Modalinfinitiv",
		},
		encounterFacets: ["de:aux:haben-sein-zu"],
		externalLinks: [
			{
				label: "Passiversatzformen (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Verb/Kategorien/Genus/Passiversatz.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: [
			"de/sich-lassen",
			"de/vorgangspassiv",
			"de/zu-infinitive",
		],
		priorityByL1: {
			en: "High",
			ru: "High",
		},
		copy: {
			en: {
				title: "haben / sein + zu + infinitive",
				chipLabel: "haben / sein + zu",
				oneLiner:
					"'haben + zu' = active 'have to'; 'sein + zu' = passive 'must / can be done'.",
				beats: [
					{
						heading: "haben + zu = active obligation",
						body: "The subject must do the action: 'Du hast hier nichts zu suchen' or 'Wir haben noch drei Aufgaben zu erledigen' (= wir müssen erledigen). Crisp and slightly formal.",
					},
					{
						heading: "sein + zu = passive 'must' or 'can'",
						body: "Switch to 'sein' and the meaning flips passive. Context decides between duty ('Der Antrag ist bis Freitag einzureichen' = must be submitted) and possibility ('Der Gipfel ist kaum zu sehen' = can barely be seen).",
					},
				],
				examples: [
					{
						dsl: "Wir ==haben== das Projekt bis Montag ==zu== ~~liefern~~.",
						gloss: "We have to deliver the project by Monday (active obligation).",
					},
					{
						dsl: "Das Formular ==ist== vollständig aus|==zu==|~~füllen~~.",
						gloss: "The form is to be / must be filled out completely (passive duty).",
					},
					{
						dsl: "Im Nebel ==war== nichts ==zu== ~~sehen~~.",
						gloss: "Nothing could be seen in the fog (passive possibility).",
					},
				],
				l1Contrast:
					"English 'have to' matches 'haben + zu' nicely, and 'is to be done' matches formal 'sein + zu' — the extra German twist is that 'sein + zu' also handles 'can be done' ('ist leicht zu verstehen').",
			},
			ru: {
				title: "haben / sein + zu + инфинитив",
				chipLabel: "haben / sein + zu",
				oneLiner:
					"haben + zu + инфинитив — активное «должен сделать»; sein + zu + инфинитив — пассивное «нужно / можно сделать».",
				beats: [
					{
						heading: "haben + zu — обязанность субъекта",
						body: "Подлежащее само обязано выполнить действие: 'Er hat den Bericht zu prüfen' = «он должен проверить отчёт». Звучит строже и официальнее, чем 'müssen'.",
					},
					{
						heading: "sein + zu — пассивная модальность",
						body: "Подлежащее испытывает действие на себе. По смыслу это либо «подлежит / нужно сделать» ('ist bis Freitag zu zahlen'), либо «можно сделать» ('ist leicht zu verstehen').",
					},
				],
				examples: [
					{
						dsl: "Sie ==haben== die Regeln ==zu== ~~beachten~~.",
						gloss: "Вы обязаны соблюдать правила (актив).",
					},
					{
						dsl: "Die Rechnung ==ist== sofort ==zu== ~~begleichen~~.",
						gloss: "Счёт подлежит немедленной оплате (пассивное долженствование).",
					},
					{
						dsl: "Der Text ==ist== gut ==zu== ~~verstehen~~.",
						gloss: "Текст легко понять (пассивная возможность).",
					},
				],
				l1Contrast:
					"Обе конструкции обожает немецкий деловой и публицистический стиль. Главная ловушка — перепутать залог: 'haben + zu' всегда актив («обязан»), 'sein + zu' всегда пассив («должно/может быть сделано»).",
			},
		},
	},
	{
		id: "de/sein-am",
		language: "de",
		scope: "Grammar",
		level: "B1",
		anchors: [
			{
				triggerKey: "tag:de:aux:sein-verlaufsform",
				noteScopes: ["Reading", "Surface"],
				surfaceOnFront: true,
			},
			{
				triggerKey: "reading:de:Lexeme:AUX:sein:⏳",
				noteScopes: ["Reading"],
			},
		],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-tense",
			order: 6,
			shortCode: "am-Prog.",
			nativeTerm: "am-Progressiv",
		},
		encounterFacets: ["de:aux:sein-am"],
		externalLinks: [
			{
				label: "am-Progressiv (Grammis IDS)",
				url: "https://grammis.ids-mannheim.de/fragen/3036",
				source: "Grammis IDS",
				language: "de",
			},
		],
		relatedGuides: ["de/tense-praesens"],
		priorityByL1: {
			en: "Normal",
			ru: "High",
		},
		copy: {
			en: {
				title: "sein + am + Infinitiv (spoken progressive)",
				chipLabel: "sein + am progressive",
				oneLiner:
					"'sein + am' + capitalized infinitive is spoken German's '-ing' progressive for actions happening right now.",
				beats: [
					{
						heading: "How spoken German says 'be + -ing'",
						body: "Standard German uses plain Present + 'gerade' ('Ich koche gerade'). Everyday speech — especially in western Germany, Switzerland, and Austria — also uses 'sein + am' + capitalized infinitive: 'Ich bin am Kochen.'",
					},
					{
						heading: "Best without a separate object",
						body: "It shines with single verbs ('am Arbeiten, am Überlegen, am Schlafen'). Adding a full definite object ('*Ich bin am das Buch Lesen*') sounds broken outside regional dialects — switch back to 'gerade' there.",
					},
				],
				examples: [
					{
						dsl: "Ich ==bin== gerade ==am== ~~Arbeiten~~.",
						literal: "I am right now at-the working.",
						gloss: "I'm working right now.",
					},
					{
						dsl: "Er ==war== noch ==am== ~~Überlegen~~, als das Telefon klingelte.",
						gloss: "He was still thinking it over when the phone rang.",
					},
				],
				l1Contrast:
					"English learners often write '*Ich bin arbeiten*' for 'I am working'. You need 'am' + a capitalized noun-infinitive ('Ich bin am Arbeiten') — or simply 'Ich arbeite gerade'.",
			},
			ru: {
				title: "sein + am + инфинитив («в процессе»)",
				chipLabel: "sein + am (в процессе)",
				oneLiner:
					"sein + am + инфинитив с заглавной — разговорная форма для действия прямо сейчас («в процессе»).",
				beats: [
					{
						heading: "Немецкий способ подчеркнуть процесс",
						body: "Обычно длительность передают словом 'gerade' ('Ich arbeite gerade'). В живой речи часто используют конструкцию 'sein + am' + субстантивированный инфинитив с заглавной буквы: 'Ich bin am Arbeiten.'",
					},
					{
						heading: "Глагол здесь стал существительным",
						body: "'am' = 'an dem', поэтому инфинитив пишется с большой буквы. Конструкция естественна без лишних дополнений; с развёрнутым объектом надёжнее обычное время + 'gerade'.",
					},
				],
				examples: [
					{
						dsl: "Ruf später an, ich ==bin== ==am== ~~Kochen~~.",
						gloss: "Позвони позже, я сейчас готовлю (прямо в процессе).",
					},
					{
						dsl: "Wir ==sind== noch ==am== ~~Planen~~.",
						gloss: "Мы ещё в процессе планирования.",
					},
				],
				l1Contrast:
					"В русском длительность выражает несовершенный вид глагола («я готовлю»). Не путайте 'am Kochen' с предлогом места — здесь 'am' маркирует именно процесс действия.",
			},
		},
	},
	{
		id: "de/ersatzinfinitiv",
		language: "de",
		scope: "Grammar",
		level: "B1",
		anchors: [
			{
				triggerKey: "tag:de:ersatzinfinitiv",
				noteScopes: ["Reading", "Surface"],
				surfaceOnFront: true,
			},
		],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-tense",
			secondaryParentIds: ["de/cat-verbs-voice"],
			order: 7,
			shortCode: "Ersatzinf.",
			nativeTerm: "Ersatzinfinitiv",
		},
		encounterFacets: ["de:verb:ersatzinfinitiv"],
		externalLinks: [
			{
				label: "Ersatzinfinitiv (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Verb/Kategorien/Finit-Infinit/Part2.html",
				source: "LEO Grammatik",
				language: "de",
			},
			{
				label: "Double Infinitive (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/verbs.html#modals",
				source: "Dartmouth",
				language: "en",
			},
		],
		relatedGuides: ["de/tense-perfekt", "de/word-order"],
		priorityByL1: {
			en: "High",
			ru: "High",
		},
		copy: {
			en: {
				title: "Ersatzinfinitiv (double infinitive in Perfekt)",
				chipLabel: "Double infinitive",
				oneLiner:
					"In Perfekt with another verb, modals and 'lassen' stay infinitives ('machen können') instead of taking 'ge-'.",
				beats: [
					{
						heading:
							"Two infinitives instead of a 'ge-' participle",
						body: "Alone, a modal takes a normal participle ('Ich habe das gekonnt'). The moment it governs another infinitive, the participle swaps out for a plain infinitive: 'Ich habe das machen können.' Same rule for 'lassen', 'hören', and 'sehen'.",
					},
					{
						heading: "Subordinate-clause word-order flip",
						body: "In a 'weil / dass' clause, conjugated 'hat / habe / hätte' refuses to sit at the very end behind two infinitives — it jumps directly in front of them: '..., weil ich nicht habe kommen können.'",
					},
				],
				examples: [
					{
						dsl: "Ich ==habe== das nicht machen ~~können~~.",
						gloss: "I wasn't able to do that.",
						contrast: {
							dsl: "Ich habe das nicht machen gekonnt.",
							gloss: "Wrong — with another infinitive, 'gekonnt' must become 'können'.",
							ungrammatical: true,
						},
					},
					{
						dsl: "Er ==hat== sein Auto reparieren ~~lassen~~.",
						gloss: "He had his car repaired.",
					},
					{
						dsl: "Es tut mir leid, dass ich nicht ==habe== kommen ~~können~~.",
						gloss: "I'm sorry that I couldn't come ('habe' jumps before the two infinitives).",
					},
				],
				l1Contrast:
					"English uses simple past 'could' here. In German Perfekt, expect two bare infinitives stacked at the end ('machen können') and watch 'haben' jump ahead of them in 'dass/weil' clauses.",
			},
			ru: {
				title: "Ersatzinfinitiv — двойной инфинитив в Perfekt",
				chipLabel: "Двойной инфинитив",
				oneLiner:
					"В Perfekt с другим глаголом модальные и lassen остаются инфинитивом (machen können), а не формой на ge-.",
				beats: [
					{
						heading: "Инфинитив вместо Partizip II",
						body: "Если модальный глагол стоит один, у него обычное причастие ('Das habe ich gewollt'). Но в паре с другим глаголом 'gekonnt/gemusst/gelassen' заменяется на инфинитив: 'Ich habe das machen müssen.' То же касается 'lassen, hören, sehen'.",
					},
					{
						heading: "В придаточном haben выпрыгивает вперёд",
						body: "После 'weil / dass' вспомогательное 'habe / hat / hätte' не уходит в самый конец, а встаёт строго перед парой инфинитивов: '..., weil er hat arbeiten müssen.'",
					},
				],
				examples: [
					{
						dsl: "Ich ==habe== gestern nicht kommen ~~können~~.",
						gloss: "Я вчера не смог прийти.",
						contrast: {
							dsl: "Ich habe gestern nicht kommen gekonnt.",
							gloss: "Неверно — рядом со вторым инфинитивом форма на 'ge-' запрещена.",
							ungrammatical: true,
						},
					},
					{
						dsl: "Sie ==hat== sich die Haare schneiden ~~lassen~~.",
						gloss: "Она подстриглась (у мастера).",
					},
					{
						dsl: "Ich weiß, dass du das ==hast== tun ~~müssen~~.",
						gloss: "Я знаю, что тебе пришлось это сделать ('hast' стоит перед парой инфинитивов).",
					},
				],
				l1Contrast:
					"При чтении вслух двойной инфинитив в конце фразы ('kommen können') кажется непривычным, но именно он — норма; а перепрыгнувшее вперёд 'hat' в придаточном — верный признак этой конструкции.",
			},
		},
	},
];
