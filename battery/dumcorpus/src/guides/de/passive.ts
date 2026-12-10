import type { AuthoredGuide } from "../types.js";

export const germanPassiveGuides: readonly AuthoredGuide<"de">[] = [
	{
		id: "de/vorgangspassiv",
		language: "de",
		scope: "Grammar",
		level: "A2",
		anchors: [
			{
				triggerKey: "feature:de:Lexeme:VERB:passive=Process",
				noteScopes: ["Reading", "Surface"],
				surfaceOnFront: true,
			},
			{
				triggerKey: "reading:de:Lexeme:AUX:werden:🔄",
				noteScopes: ["Reading"],
			},
		],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-verbs-voice",
			order: 3,
			nativeTerm: "Vorgangspassiv",
		},
		encounterFacets: ["de:passive:process"],
		externalLinks: [
			{
				label: "The Passive Voice (Dartmouth)",
				url: "https://german.dartmouth.edu/grammar/passive.html",
				source: "Dartmouth",
				language: "en",
			},
			{
				label: "Vorgangspassiv (LEO Grammatik)",
				url: "https://dict.leo.org/grammatik/deutsch/Wort/Verb/Kategorien/Genus/Vorgangspassiv.html",
				source: "LEO Grammatik",
				language: "de",
			},
		],
		relatedGuides: [
			"de/zustandspassiv",
			"de/rezipientenpassiv",
			"de/haben-sein-zu",
		],
		priorityByL1: {
			en: "High",
			ru: "High",
		},
		copy: {
			en: {
				title: "Process passive (werden + Partizip II)",
				chipLabel: "Process passive",
				oneLiner:
					"'werden' + Partizip II shows an action in progress; 'sein' + Partizip II shows the finished state.",
				beats: [
					{
						heading: "Action vs result",
						body: "Use 'werden' whenever the action is happening to the subject ('Die Tür wird geöffnet' = is being opened). Use 'sein' only for the resulting state after it is done ('Die Tür ist geöffnet' = is open).",
					},
					{
						heading: "Perfekt uses 'worden', never 'geworden'",
						body: "When passive goes into Perfekt, 'sein' leads and passive 'werden' sheds its 'ge-': 'Das Haus ist 1990 gebaut worden.' Save 'geworden' for literal 'become'.",
					},
					{
						heading: "Agents take 'von', tools take 'durch'",
						body: "Name the person or force doing the action with 'von' + Dative ('vom Arzt'); name the means or channel with 'durch' + Accusative ('durch einen Fehler').",
					},
				],
				examples: [
					{
						dsl: "Das Haus ==wird== gerade ~~gebaut~~.",
						gloss: "The house is being built right now (process).",
						contrast: {
							dsl: "Das Haus ^^ist^^ schon ~~gebaut~~.",
							gloss: "The house is already built (finished state).",
						},
					},
					{
						dsl: "Der Antrag ==ist== gestern ~~genehmigt~~ ==worden==.",
						gloss: "The application was approved yesterday.",
					},
				],
				l1Contrast:
					"English uses 'be' for both action ('is painted every year') and state ('is painted blue'). German forces the split: 'wird gestrichen' (action) vs 'ist gestrichen' (state).",
			},
			ru: {
				title: "Пассив действия (werden + Partizip II)",
				chipLabel: "Пассив действия",
				oneLiner:
					"werden + Partizip II описывает процесс («строится»), а sein + Partizip II — готовый результат («построен»).",
				beats: [
					{
						heading: "Процесс через werden, состояние через sein",
						body: "'Das Haus wird gebaut' значит «дом строится / строят» — действие идёт. 'Das Haus ist gebaut' значит «дом построен» — описывает уже готовое состояние.",
					},
					{
						heading: "В Perfekt всегда worden (без ge-)",
						body: "Прошедшее время пассива строится с 'sein' и усечённым 'worden': 'Die Brücke ist repariert worden.' Форма 'geworden' остаётся только для значения «стать».",
					},
					{
						heading: "Кто сделал — von, чем / из-за чего — durch",
						body: "Исполнителя вводят через 'von' + Dativ ('von den Mitarbeitern'), а способ или причину — через 'durch' + Akkusativ ('durch ein Gewitter').",
					},
				],
				examples: [
					{
						dsl: "Die Straße ==wird== gerade ~~saniert~~.",
						gloss: "Улицу сейчас ремонтируют (процесс).",
						contrast: {
							dsl: "Die Straße ^^ist^^ schon ~~saniert~~.",
							gloss: "Улица уже отремонтирована (результат).",
						},
					},
					{
						dsl: "Das Paket ==ist== heute ~~geliefert~~ ==worden==.",
						gloss: "Посылку доставили сегодня.",
					},
				],
				l1Contrast:
					"Там, где русский говорит «дом строят» или «дом строится», немецкий предпочитает пассив с 'werden + Partizip II' — не переводите 'werden' здесь как будущее время!",
			},
		},
	},
	{
		id: "de/rezipientenpassiv",
		language: "de",
		scope: "Grammar",
		level: "B2",
		anchors: [
			{
				triggerKey: "feature:de:Lexeme:VERB:passive=Recipient",
				noteScopes: ["Reading", "Surface"],
				surfaceOnFront: true,
			},
			{
				triggerKey: "reading:de:Lexeme:AUX:bekommen:🎁",
				noteScopes: ["Reading"],
			},
		],
		taxonomy: {
			role: "feature",
			parentId: "de/cat-verbs-voice",
			order: 4,
			nativeTerm: "Rezipientenpassiv",
		},
		encounterFacets: ["de:passive:recipient"],
		externalLinks: [
			{
				label: "Rezipientenpassiv (Grammis IDS)",
				url: "https://grammis.ids-mannheim.de/systematische-grammatik/1744",
				source: "Grammis IDS",
				language: "de",
			},
		],
		relatedGuides: ["de/vorgangspassiv", "de/case-dat"],
		priorityByL1: {
			en: "High",
			ru: "High",
		},
		copy: {
			en: {
				title: "Recipient passive (bekommen / kriegen + Partizip II)",
				chipLabel: "Recipient passive",
				oneLiner:
					"'bekommen / kriegen' + Partizip II promotes a Dative recipient to subject — 'she gets everything explained'.",
				beats: [
					{
						heading: "Promotes the Dative person, not the thing",
						body: "Standard 'werden'-passive can only promote an Accusative object. When you want to put the Dative beneficiary into the subject seat, use 'bekommen' (neutral), 'kriegen' (spoken), or 'erhalten' (formal) + Partizip II.",
					},
					{
						heading: "Works even when nothing is 'received'",
						body: "Don't read 'bekommen' literally as 'receive a gift'. It works with removals and penalties too: 'Er bekommt den Führerschein entzogen' = 'He has his license revoked'.",
					},
				],
				examples: [
					{
						dsl: "Sie ==bekommt== den ganzen Ablauf ~~erklärt~~.",
						gloss: "She gets the whole process explained to her.",
						contrast: {
							dsl: "Ihr ^^wird^^ der ganze Ablauf ~~erklärt~~.",
							gloss: "Standard 'werden'-passive leaves 'ihr' in Dative.",
						},
					},
					{
						dsl: "Er ==kriegt== die Haare ~~geschnitten~~.",
						gloss: "He's getting his hair cut (colloquial 'kriegen').",
					},
					{
						dsl: "Der Fahrer ==bekam== den Führerschein ~~entzogen~~.",
						gloss: "The driver had his license revoked.",
					},
				],
				l1Contrast:
					"English freely promotes indirect objects ('She was given a book'). German forbids '*Sie wurde ein Buch geschenkt*' and uses 'bekommen / kriegen + Partizip II' instead.",
			},
			ru: {
				title: "Пассив адресата (bekommen / kriegen + Partizip II)",
				chipLabel: "Пассив адресата",
				oneLiner:
					"bekommen / kriegen + Partizip II делает адресата подлежащим: «ей всё объясняют», а не буквально «получает».",
				beats: [
					{
						heading: "Выводит дательного адресата в подлежащее",
						body: "Обычный пассив с 'werden' умеет делать подлежащим только прямой объект в Akkusativ. Чтобы в центре фразы оказался адресат ('ihr erklären', 'ihm schenken'), берут 'bekommen' (нейтр.), 'kriegen' (разг.) или 'erhalten' (офиц.) + Partizip II.",
					},
					{
						heading: "Работает даже с неприятностями",
						body: "Здесь 'bekommen' — чистый вспомогательный глагол, без значения «получить подарок»: 'Er bekommt den Führerschein entzogen' = «у него отбирают права».",
					},
				],
				examples: [
					{
						dsl: "Sie ==bekommt== alles genau ~~erklärt~~.",
						gloss: "Ей всё подробно объясняют.",
						contrast: {
							dsl: "Ihr ^^wird^^ alles genau ~~erklärt~~.",
							gloss: "Тот же смысл в обычном пассиве с 'werden' — адресат остаётся в Dativ.",
						},
					},
					{
						dsl: "Er ==bekam== die Kosten ~~erstattet~~.",
						gloss: "Ему возместили расходы.",
					},
					{
						dsl: "Er ==kriegte== den Führerschein ~~entzogen~~.",
						gloss: "У него отобрали водительские права (разг. 'kriegen').",
					},
				],
				l1Contrast:
					"В русском такой конструкции нет — при переводе возвращайте адресата в дательный или родительный падеж («ей объяснили», «у него забрали»).",
			},
		},
	},
];
