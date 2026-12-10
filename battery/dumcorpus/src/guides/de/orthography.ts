import type { AuthoredGuide } from "../types.js";

export const germanOrthographyGuides: readonly AuthoredGuide<"de">[] = [
	{
		id: "de/preposition-article-fusions",
		language: "de",
		scope: "Orthography",
		level: "A1",
		anchors: [
			{
				triggerKey: "tag:de:fusion:prep-article",
				noteScopes: ["Surface", "Attestation"],
			},
		],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-orthography",
			order: 1,
			nativeTerm: "Verschmelzungen",
		},
		encounterFacets: ["de:fusion:prep-article"],
		externalLinks: [
			{
				label: "Verschmelzung von Präposition und Artikel (LEO)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Praeposition/Artikel.html",
				source: "LEO Grammatik",
				language: "de",
			},
			{
				label: "Preposition Contractions (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/prepositions.html",
				source: "Dartmouth",
				language: "en",
			},
		],
		relatedGuides: ["de/wechselpraepositionen", "de/case-dat"],
		priorityByL1: {
			en: "Normal",
			ru: "Normal",
		},
		copy: {
			en: {
				title: "Preposition + article fusions (im, am, zum, ins)",
				chipLabel: "Prep + article",
				oneLiner:
					"'im, am, zum, ins, beim, vom' fuse preposition + article — standard default unless stressing 'that exact' one.",
				beats: [
					{
						heading: "The everyday defaults",
						body: "'im' (in dem), 'am' (an dem), 'zum' (zu dem), 'zur' (zu der), 'beim' (bei dem), 'vom' (von dem), 'ins' (in das), and 'ans' (an das) are standard written German — not slang. Always use them in dates, seasons, and fixed idioms ('am Montag, im Sommer, zum Glück').",
					},
					{
						heading: "Split them only to point",
						body: "Unpack the fusion ('in dem, zu der') when you mean 'in that specific...' — especially right before a relative clause: 'in dem Haus, das wir gestern gesehen haben'.",
					},
				],
				examples: [
					{
						dsl: "Wir treffen uns ==im== Park.",
						gloss: "We're meeting in the park ('in + dem' — normal default).",
						contrast: {
							dsl: "Wir treffen uns ~~in~~ ~~dem~~ Park, wo wir gestern waren.",
							gloss: "We're meeting in that specific park where we were yesterday.",
						},
					},
					{
						dsl: "Sie fährt ==zur== Arbeit und geht abends ==ins== Kino.",
						gloss: "She commutes to work ('zu + der') and goes to the cinema ('in + das') in the evening.",
					},
				],
				l1Contrast:
					"Unlike English contractions ('don't, it's'), fusions like 'im, am, zum, zur' are mandatory in neutral and formal writing — splitting them unnecessarily sounds heavy or overly pointed.",
			},
			ru: {
				title: "Слияния предлога и артикля (im, am, zum, ins)",
				chipLabel: "Предлог + артикль",
				oneLiner:
					"im, am, zum, zur, ins, beim, vom — слияние предлога с артиклем; норма по умолчанию, если нет акцента «именно тот».",
				beats: [
					{
						heading: "Обязательная норма, а не разговорность",
						body: "'im' (in dem), 'am' (an dem), 'zum' (zu dem), 'zur' (zu der), 'beim' (bei dem), 'vom' (von dem), 'ins' (in das) — стандарт письменного и устного немецкого. В датах и устойчивых выражениях ('am Montag, im Winter, zum Beispiel') раздельное написание ошибочно.",
					},
					{
						heading: "Разделяем только для выделения",
						body: "Полную пару ('in dem, zu der') ставят, когда артикль работает почти как «именно тот», особенно перед придаточным определительным: 'in dem Café, das du empfohlen hast'.",
					},
				],
				examples: [
					{
						dsl: "Wir sehen uns ==am== Montag ==im== Büro.",
						gloss: "Увидимся в понедельник в офисе ('an + dem', 'in + dem').",
					},
					{
						dsl: "Er geht ==ins== Kino.",
						gloss: "Он идёт в кино ('in + das' — обычная форма).",
						contrast: {
							dsl: "Er geht ~~in~~ ~~das~~ Kino, das neu eröffnet hat.",
							gloss: "Он идёт в тот самый кинотеатр, который недавно открылся.",
						},
					},
				],
				l1Contrast:
					"Запоминайте слитную форму сразу с падежом внутри: '-m' всегда прячет Dativ мужского/среднего рода ('dem'), '-r' — женский Dativ ('der'), а '-s' — средний Akkusativ ('das').",
			},
		},
	},
	{
		id: "de/du-fusions",
		language: "de",
		scope: "Orthography",
		level: "B1",
		anchors: [
			{
				triggerKey: "tag:de:fusion:verb-du",
				noteScopes: ["Surface", "Attestation"],
				surfaceOnFront: true,
			},
		],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-orthography",
			order: 2,
			nativeTerm: "Klitika (Verb + du)",
		},
		encounterFacets: ["de:fusion:verb-du"],
		externalLinks: [
			{
				label: "Klitisierung im Deutschen (Grammis IDS)",
				url: "https://grammis.ids-mannheim.de/terminologie/1371",
				source: "Grammis IDS",
				language: "de",
			},
		],
		priorityByL1: {
			en: "High",
			ru: "High",
		},
		copy: {
			en: {
				title: "Colloquial verb + du fusions (haste, willste)",
				chipLabel: "Verb + du fusions",
				oneLiner:
					"Colloquial 'haste, willste, weißte' weld verb + inverted 'du' into one word — peel off '-e' to recover '-st du'.",
				beats: [
					{
						heading: "Just inverted 'verb + du' spoken fast",
						body: "In dialogue, chat, and novels, inverted 'du' shrinks to '-e' and sticks onto the verb: 'hast du → haste', 'willst du → willste', 'kannst du → kannste', 'weißt du → weißte', 'bist du → biste'.",
					},
					{
						heading: "Read it easily, write it only in casual chat",
						body: "Don't hunt the dictionary for a mysterious '-te' past tense — peel off the trailing '-e' and restore 'du'. Keep the two words separate in emails and formal writing.",
					},
				],
				examples: [
					{
						dsl: "==Haste== mal kurz Zeit?",
						gloss: "Got a quick second? (casual speech).",
						contrast: {
							dsl: "~~Hast~~ ~~du~~ mal kurz Zeit?",
							gloss: "Standard written form.",
						},
					},
					{
						dsl: "==Weißte==, was ich meine?",
						gloss: "You know what I mean? ('weißt du').",
					},
					{
						dsl: "==Willste== noch einen Kaffee?",
						gloss: "Want another coffee? ('willst du').",
					},
				],
				l1Contrast:
					"Works just like English 'gotta / wanna / didja' in printed dialogue — informal eye-dialect for spoken reduction, not a separate verb tense.",
			},
			ru: {
				title: "Разговорные слияния с du (haste, willste)",
				chipLabel: "Слияния с du",
				oneLiner:
					"Разговорные haste, willste, weißte — слияние глагола с инвертированным du (hast du, willst du, weißt du).",
				beats: [
					{
						heading: "Обычный вопрос с du в быстрой речи",
						body: "Когда 'du' стоит сразу после глагола, в живой речи оно редуцируется до '-e' и приклеивается к форме на '-st': 'hast du → haste', 'willst du → willste', 'kannst du → kannste', 'kommst du → kommste'.",
					},
					{
						heading: "Не путайте с прошедшим временем на -te",
						body: "Формы вроде 'machste' или 'sagste' похожи на Präteritum, но выдаёт себя '-st-' перед '-e'. Отбросьте '-e' и верните 'du' — и в деловом письме пишите раздельно.",
					},
				],
				examples: [
					{
						dsl: "==Haste== schon gehört?",
						gloss: "Ты уже слышал? (разговорная запись).",
						contrast: {
							dsl: "~~Hast~~ ~~du~~ schon gehört?",
							gloss: "Стандартная письменная норма.",
						},
					},
					{
						dsl: "==Kannste== mir kurz helfen?",
						gloss: "Можешь мне на секунду помочь? ('kannst du').",
					},
				],
				l1Contrast:
					"По стилю это близко к русскому «чё делаешь» или «пойдёшь-то» в диалогах и мессенджерах: важно свободно узнавать на слух и в книгах, но не переносить в официальный текст.",
			},
		},
	},
	{
		id: "de/historical-spelling-ss",
		language: "de",
		scope: "Orthography",
		level: "B1",
		anchors: [
			{
				triggerKey: "orthography:de:Historical",
				noteScopes: ["Surface", "Attestation"],
			},
		],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-orthography",
			order: 3,
			nativeTerm: "ß / ss-Schreibung",
		},
		encounterFacets: ["de:orthography:historical-ss"],
		externalLinks: [
			{
				label: "German Orthography Reform of 1996 (Wikipedia)",
				url: "https://en.wikipedia.org/wiki/German_orthography_reform_of_1996",
				source: "Wikipedia",
				language: "en",
			},
			{
				label: "s, ss und ß (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Rechtschreibung/Regeln/Laute/s-ss-sz.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		priorityByL1: {
			en: "Normal",
			ru: "Normal",
		},
		copy: {
			en: {
				title: "Pre-1996 'ß' vs modern 'ss' (daß → dass)",
				chipLabel: "Pre-1996 ß / ss",
				oneLiner:
					"Pre-1996 texts spell 'daß, muß, Fluß' with 'ß'; modern German uses 'ss' after short vowels and 'ß' after long ones.",
				beats: [
					{
						heading: "Same word, older spelling rule",
						body: "Before the 1996 spelling reform, German wrote 'ß' at the end of a word or before a consonant even after short vowels ('daß, muß, kuß, gewußt'). You will see these constantly in classic books and older articles.",
					},
					{
						heading: "Modern rule = vowel length",
						body: "Today, 'ß' stays only after long vowels and diphthongs ('Straße, groß, weiß, draußen'). After every short vowel, write 'ss' ('dass, muss, Fluss, gewusst'). Switzerland uses 'ss' everywhere.",
					},
				],
				examples: [
					{
						dsl: "Ich weiß, ==daß== er kommen ==muß==.",
						gloss: "Pre-1996 spelling (same meaning and pronunciation).",
						contrast: {
							dsl: "Ich weiß, ~~dass~~ er kommen ~~muss~~.",
							gloss: "Modern spelling: short 'a' and 'u' take 'ss'; diphthong 'ei' keeps 'ß'.",
						},
					},
					{
						dsl: "Die ==Straße== führt zum ~~Fluss~~.",
						gloss: "The street leads to the river (long 'a' → 'ß', short 'u' → 'ss').",
					},
				],
				l1Contrast:
					"Old 'daß / muß / Fluß' isn't an archaic verb or different word — it's the exact modern 'dass / muss / Fluss', and the vowel was always short.",
			},
			ru: {
				title: "Старое ß против современного ss (daß → dass)",
				chipLabel: "Старое ß / ss",
				oneLiner:
					"До реформы 1996 года писали daß, muß, Fluß; сегодня после краткого гласного всегда ss, а ß — только после долгого.",
				beats: [
					{
						heading: "То же слово, старая орфография",
						body: "До реформы 1996 года в конце слова и перед согласной писали 'ß' даже после краткого гласного ('daß, muß, Fluß, gewußt'). В классике и книгах XX века эти формы встречаются на каждой странице.",
					},
					{
						heading: "Современное правило по долготе гласного",
						body: "После долгого гласного или дифтонга ('ei, au, eu') остаётся 'ß' ('Straße, groß, weiß'). После краткого гласного везде пишется 'ss' ('dass, muss, Fluss, gewusst'). В Швейцарии 'ß' вообще не используют.",
					},
				],
				examples: [
					{
						dsl: "Er sagte, ==daß== er gehen ==muß==.",
						gloss: "Дореформенное написание (произношение и смысл те же).",
						contrast: {
							dsl: "Er sagte, ~~dass~~ er gehen ~~muss~~.",
							gloss: "Современная норма: краткие гласные → 'ss'.",
						},
					},
					{
						dsl: "Die ==Straße== liegt am ~~Fluss~~.",
						gloss: "Улица находится у реки (долгое 'a' → 'ß', краткое 'u' → 'ss').",
					},
				],
				l1Contrast:
					"Встретив в книге 'daß, muß, läßt, Fluß', не ищите особое устаревшее слово: читайте его точно так же, как современные 'dass, muss, lässt, Fluss' — с кратким гласным.",
			},
		},
	},
];
