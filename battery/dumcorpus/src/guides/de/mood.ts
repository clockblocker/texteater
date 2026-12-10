import type { AuthoredGuide } from "../types.js";

export const germanMoodGuides: readonly AuthoredGuide<"de">[] = [
	{
		id: "de/konjunktiv-1",
		language: "de",
		scope: "Grammar",
		level: "B2",
		anchors: [
			{
				triggerKey: "feature:de:Lexeme:VERB:mood=Sub",
				noteScopes: ["Reading", "Surface"],
				surfaceOnFront: true,
				where: {
					surface: {
						inflectionalFeatures: {
							tense: "Pres",
						},
					},
				},
			},
		],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-mood",
			order: 3,
			shortCode: "Konj. I",
			nativeTerm: "Konjunktiv I",
		},
		encounterFacets: ["de:mood:konjunktiv-1"],
		externalLinks: [
			{
				label: "Subjunctive I — Indirect Discourse (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/subjunctive.html",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Konjunktiv I (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Verb/Kategorien/Modus/Konjunktiv1.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: ["de/konjunktiv-2", "de/wuerde-konjunktiv"],
		priorityByL1: {
			en: "High",
			ru: "High",
		},
		copy: {
			en: {
				title: "Konjunktiv I (reported speech)",
				chipLabel: "Konjunktiv I",
				oneLiner:
					"The news-reporting mood ('er sei, sie habe') — marks indirect speech without vouching for its truth.",
				beats: [
					{
						heading: "Distance, not doubt",
						body: "Journalists and academic writers use Konjunktiv I ('er sei, sie habe, es gebe, sie komme') to signal 'I am quoting someone else's claim'. It keeps neutrality without needing 'allegedly' in every sentence.",
					},
					{
						heading: "Spot the 3rd-person singular '-e'",
						body: "Konjunktiv I drops the usual '-t' and keeps the stem vowel: 'er kommt → er komme', 'sie hat → sie habe', 'er ist → er sei'. You can even drop 'dass' and keep normal V2 word order.",
					},
					{
						heading: "Fallback to Konjunktiv II on collisions",
						body: "When Konjunktiv I looks identical to ordinary Indicative (especially plural 'sie haben, sie kommen'), German steps over to Konjunktiv II ('sie hätten, sie kämen') so the quote stays visibly marked.",
					},
				],
				examples: [
					{
						dsl: "Die Ministerin sagte, die Lage ==sei== unter Kontrolle.",
						gloss: "The minister said the situation was under control (neutral report).",
						contrast: {
							dsl: "Die Ministerin sagte, dass die Lage ^^ist^^ unter Kontrolle.",
							gloss: "Wrong word order and indicative — in formal prose, K1 lets you drop 'dass'.",
							ungrammatical: true,
						},
					},
					{
						dsl: "Er behauptet, er ==habe== davon nichts ~~gewusst~~.",
						gloss: "He claims he knew nothing about it.",
					},
					{
						dsl: "Zeugen berichteten, die Täter ~~hätten~~ schnell gehandelt.",
						gloss: "Witnesses reported the perpetrators had acted fast (K2 fallback because K1 'haben' = Indicative).",
					},
				],
				l1Contrast:
					"English reports speech by backshifting tenses ('he is ill → she said he was ill'). German marks the verb mood instead ('er sei krank') and keeps the original time frame.",
			},
			ru: {
				title: "Konjunktiv I — наклонение косвенной речи",
				chipLabel: "Konjunktiv I",
				oneLiner:
					"Наклонение косвенной речи (er sei, sie habe): передаёт чужие слова дистанцированно, без ручательства автора.",
				beats: [
					{
						heading: "Язык новостей и пересказа",
						body: "'er sei, sie habe, es gebe, er komme' — главный маркер чужой речи в прессе и документах. Он означает «по словам источника», без оценки «правда или ложь».",
					},
					{
						heading: "Как узнать с первого взгляда",
						body: "В 3-м лице ед. ч. исчезает привычное '-t' и не меняется корневая гласная: 'hat → habe', 'gibt → gebe', 'ist → sei', 'kommt → komme'. При этом союз 'dass' часто опускают.",
					},
					{
						heading: "Замена на Konjunktiv II при совпадении",
						body: "Если форма Konjunktiv I совпадает с обычным настоящим (почти всегда во мн. ч.: 'sie haben, sie kommen'), её заменяют на Konjunktiv II ('sie hätten, sie kämen'), чтобы дистанция оставалась заметной.",
					},
				],
				examples: [
					{
						dsl: "Die Sprecherin betonte, der Plan ==sei== realistisch.",
						gloss: "Представительница подчеркнула, что план реалистичен (пересказ позиции).",
					},
					{
						dsl: "Er erklärte, er ==habe== den Brief nie ~~erhalten~~.",
						gloss: "Он заявил, что никогда не получал это письмо.",
					},
					{
						dsl: "Medien melden, die Preise ~~würden~~ weiter steigen.",
						gloss: "СМИ сообщают, что цены якобы продолжат расти (подмена через Konjunktiv II, т. к. 'werden' совпадает с индикативом).",
					},
				],
				l1Contrast:
					"В русском для пересказа хватает обычного изъявительного наклонения с «что» или вводного «по его словам». Немецкий вшивает эту дистанцию прямо в форму глагола — не путайте 'sei/habe' с сослагательным «бы».",
			},
		},
	},
	{
		id: "de/wuerde-konjunktiv",
		language: "de",
		scope: "Grammar",
		level: "A2",
		anchors: [
			{
				triggerKey: "tag:de:aux:werden-wuerde",
				noteScopes: ["Reading", "Surface"],
				surfaceOnFront: true,
			},
			{
				triggerKey: "reading:de:Lexeme:AUX:werden:💭",
				noteScopes: ["Reading"],
			},
		],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-mood",
			order: 2,
			shortCode: "würde",
			nativeTerm: "würde-Form",
		},
		encounterFacets: ["de:aux:wuerde"],
		externalLinks: [
			{
				label: "würde-Form im Konjunktiv II (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Verb/Kategorien/Modus/Konjunktiv2.html",
				source: "LEO Grammatik",
				language: "de",
			},
			{
				label: "Subjunctive II (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/subjunctive.html",
				source: "Dartmouth",
				language: "en",
			},
		],
		relatedGuides: ["de/konjunktiv-2", "de/konjunktiv-1"],
		priorityByL1: {
			en: "Normal",
			ru: "High",
		},
		copy: {
			en: {
				title: "würde + infinitive (everyday Konjunktiv II)",
				chipLabel: "würde + infinitive",
				oneLiner:
					"'würde' + infinitive handles 'would' for requests and hypotheticals — use 'wäre/hätte' for sein and haben.",
				beats: [
					{
						heading: "Default way to say 'would'",
						body: "Put conjugated 'würde' in Position 2 and send the main infinitive to the very end: 'Ich würde gern mitkommen.' It covers wishes, advice, unreal 'wenn'-clauses, and polite requests.",
					},
					{
						heading: "Skip 'würde' on the core verbs",
						body: "Never say 'würde sein', 'würde haben', or 'würde können' in normal German. Use the one-word Konjunktiv II forms instead: 'wäre, hätte, könnte, müsste, sollte, dürfte'.",
					},
				],
				examples: [
					{
						dsl: "==Würden== Sie mir bitte kurz ~~helfen~~?",
						gloss: "Would you help me for a moment, please?",
					},
					{
						dsl: "An deiner Stelle ==würde== ich sofort ~~anrufen~~.",
						gloss: "In your place, I would call right away.",
					},
					{
						dsl: "Wenn ich Zeit ~~hätte~~, ==würde== ich länger ~~bleiben~~.",
						gloss: "If I had time, I would stay longer ('hätte', not 'würde haben').",
						contrast: {
							dsl: "Wenn ich Zeit haben würde, würde ich länger bleiben.",
							gloss: "Clumsy — native speakers use 'hätte' instead of 'haben würde'.",
						},
					},
				],
				l1Contrast:
					"Maps smoothly onto English 'would + verb', with one stylistic catch: English allows 'would be / would have', whereas German strongly prefers single-word 'wäre / hätte'.",
			},
			ru: {
				title: "würde + инфинитив (разговорный Konjunktiv II)",
				chipLabel: "würde + инфинитив",
				oneLiner:
					"würde + инфинитив передаёт «бы» для вежливости и гипотез; для sein, haben и модальных берут wäre, hätte, könnte.",
				beats: [
					{
						heading: "Универсальная рамка для «бы»",
						body: "Спрягаемое 'würde' занимает 2-е место, а смысловой инфинитив уходит в самый конец фразы: 'Ich würde gern bleiben.' Это стандарт для вежливых просьб, советов и условий.",
					},
					{
						heading: "Исключения, где würde звучит неестественно",
						body: "С глаголами 'sein, haben, werden' и модальными почти всегда используют короткие формы: 'wäre, hätte, könnte, müsste, sollte' — а не 'würde haben' или 'würde sein'.",
					},
				],
				examples: [
					{
						dsl: "==Würden== Sie bitte einen Moment ~~warten~~?",
						gloss: "Не могли бы вы подождать минутку?",
					},
					{
						dsl: "Wenn ich mehr Zeit ~~hätte~~, ==würde== ich mehr ~~lesen~~.",
						gloss: "Если бы у меня было больше времени, я бы больше читал.",
					},
					{
						dsl: "Ich ==würde== das lieber morgen ~~machen~~.",
						gloss: "Я бы лучше сделал это завтра.",
					},
				],
				l1Contrast:
					"В русском для сослагательного наклонения хватает частицы «бы» при прошедшем времени. В немецком для большинства глаголов нужно строить рамку с 'würde' + инфинитив в конце.",
			},
		},
	},
];
