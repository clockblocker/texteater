import type { AuthoredGuide } from "../types.js";

export const germanPrepositionsAndParticlesGuides: readonly AuthoredGuide<"de">[] =
	[
		{
			id: "de/wechselpraepositionen",
			language: "de",
			scope: "Grammar",
			level: "A1",
			anchors: [
				{
					triggerKey: "tag:de:adp:twoWay",
					noteScopes: ["Reading", "Lemma"],
				},
			],
			taxonomy: {
				role: "feature",
				parentId: "de/cat-case",
				order: 5,
				shortCode: "Wo / Wohin",
				nativeTerm: "Wechselpräpositionen",
			},
			encounterFacets: ["de:adp:two-way"],
			externalLinks: [
				{
					label: "Two-Way Prepositions (Dartmouth)",
					url: "https://german.dartmouth.edu/grammar/prepositions.html",
					source: "Dartmouth",
					language: "en",
				},
				{
					label: "Präpositionen mit Dativ und Akkusativ (LEO)",
					url: "https://dict.leo.org/grammatik/deutsch/Wort/Praeposition/Kasus/DativAkkusativ.html",
					source: "LEO Grammatik",
					language: "de",
				},
			],
			relatedGuides: [
				"de/case-acc",
				"de/case-dat",
				"de/preposition-article-fusions",
			],
			priorityByL1: {
				en: "High",
				ru: "Normal",
			},
			copy: {
				en: {
					title: "Two-way prepositions (Wo? vs Wohin?)",
					chipLabel: "Two-way prepositions",
					oneLiner:
						"Nine spatial prepositions take Dative for location ('Wo?') and Accusative for direction ('Wohin?').",
					beats: [
						{
							heading: "The nine switch-hitters",
							body: "'an, auf, hinter, in, neben, über, unter, vor, zwischen'. Only these nine alternate cases; other prepositions like 'mit' (always Dative) or 'für' (always Accusative) never switch.",
						},
						{
							heading: "Boundary crossing, not mere motion",
							body: "Ask 'Wo?' (inside a zone, even while moving: 'Ich jogge im Park') → Dative. Ask 'Wohin?' (heading into/onto a new spot: 'Ich jogge in den Park') → Accusative.",
						},
						{
							heading: "Figurative uses memorize one case",
							body: "When the meaning isn't physical space, the verb fixes the case: 'warten auf + Acc', 'denken an + Acc', 'teilnehmen an + Dat', 'Angst vor + Dat'.",
						},
					],
					examples: [
						{
							dsl: "Das Buch liegt ==auf== ~~dem~~ ~~Tisch~~.",
							gloss: "The book is lying on the table ('Wo?' → Dative).",
							contrast: {
								dsl: "Ich lege das Buch ==auf== ~~den~~ ~~Tisch~~.",
								gloss: "I put the book onto the table ('Wohin?' → Accusative).",
							},
						},
						{
							dsl: "Wir spazieren ==im== ~~Park~~.",
							gloss: "We're walking around inside the park (motion inside one zone → Dative).",
							contrast: {
								dsl: "Wir gehen ==in== ~~den~~ ~~Park~~.",
								gloss: "We're heading into the park (crossing into a new place → Accusative).",
							},
						},
					],
					l1Contrast:
						"English uses the same 'in / on / under' for both location and destination. German encodes 'in' vs 'into' directly in the article case: 'im Park' vs 'in den Park'.",
				},
				ru: {
					title: "Предлоги двойного управления (Wo? / Wohin?)",
					chipLabel: "Двойное управление",
					oneLiner:
						"Девять пространственных предлогов требуют Dativ на вопрос «где?» (Wo?) и Akkusativ на вопрос «куда?» (Wohin?).",
					beats: [
						{
							heading: "Ровно девять предлогов",
							body: "'an, auf, hinter, in, neben, über, unter, vor, zwischen'. Для места или движения внутри одной зоны нужен Dativ; для направления и пересечения границы — Akkusativ.",
						},
						{
							heading:
								"Смотрите на переход границы, а не на сам глагол движения",
							body: "Бегать внутри парка ('im Park joggen') — это всё ещё «где?» (Dativ). Вбежать в парк ('in den Park joggen') — это «куда?» (Akkusativ).",
						},
						{
							heading:
								"Несовпадения с русским и переносные значения",
							body: "В переносном значении падеж фиксируется глаголом ('warten auf + Akk', 'teilnehmen an + Dat'). И берегитесь ловушек вроде 'ankommen' — в немецком прибывают «где» (Dativ: 'am Bahnhof ankommen').",
						},
					],
					examples: [
						{
							dsl: "Das Bild hängt ==an== ~~der~~ ~~Wand~~.",
							gloss: "Картина висит на стене (где? → Dativ).",
							contrast: {
								dsl: "Ich hänge das Bild ==an== ~~die~~ ~~Wand~~.",
								gloss: "Я вешаю картину на стену (куда? → Akkusativ).",
							},
						},
						{
							dsl: "Der Zug kommt ==am== ~~Bahnhof~~ an.",
							gloss: "Поезд прибывает на вокзал (в немецком с 'ankommen' — Dativ!).",
						},
					],
					l1Contrast:
						"Принцип знаком по русским «в/на/под» («в парке» vs «в парк»). Главные подвохи — границы движения и глаголы с иной логикой ('ankommen am Bahnhof', 'sich setzen auf den Stuhl').",
				},
			},
		},
		{
			id: "de/modal-particles",
			language: "de",
			scope: "LexicalUsage",
			level: "B1",
			anchors: [],
			priorityByL1: {
				en: "High",
				ru: "Normal",
			},
			copy: {
				en: {
					title: "Modal particles (doch, ja, mal, denn, halt)",
					oneLiner:
						"Unstressed tone words ('doch, ja, mal, denn, halt') — never translate them literally; read the attitude they add.",
					beats: [
						{
							heading: "Emotional seasoning, not literal meaning",
							body: "Each modal particle has a twin you already know ('ja' = yes, 'schon' = already, 'aber' = but). Tucked unstressed inside the middle of a clause, that literal meaning vanishes — it now signals warmth, surprise, shared knowledge, or impatience.",
						},
						{
							heading: "Clause type picks the shade",
							body: "The same particle shifts tone across statements, questions, and imperatives: 'doch' reminds in statements ('Das weißt du doch'), softens or nudges in commands ('Komm doch!'), and fishes for agreement in questions ('Du kommst doch?').",
						},
						{
							heading: "Unstressed — unless warning",
							body: "Modal particles almost never take sentence stress and never open a sentence. One sharp exception: stressed 'JA' in a command turns into a strict warning ('Lass das JA sein!').",
						},
					],
					examples: [
						{
							dsl: "Komm ==doch== ==mal== kurz her!",
							gloss: "Hey, come over here for a second! (friendly, low-pressure nudge).",
							contrast: {
								dsl: "Komm her!",
								gloss: "Come here! (blunt command without particles).",
							},
						},
						{
							dsl: "Du kennst ihn ==ja==.",
							literal: "You know him yes.",
							gloss: "You know him, after all / as you know.",
						},
						{
							dsl: "Was ist ==denn== hier passiert?",
							gloss: "Wait, what happened here? (engaged curiosity, not 'because').",
						},
					],
					l1Contrast:
						"English encodes these attitudes with vocal pitch, tag questions ('isn't it?'), or softeners ('just', 'after all', 'you know'). German packs them into tiny unstressed words right in the middle of the sentence.",
				},
				ru: {
					title: "Модальные частицы (doch, ja, mal, denn, halt)",
					oneLiner:
						"Безударные частицы тона (doch, ja, mal, denn, halt): работают как русские «ведь, же, -ка», а не в прямом смысле.",
					beats: [
						{
							heading: "Забудьте словарное значение двойника",
							body: "Почти у каждой частицы есть «обычный» омоним ('ja' = да, 'schon' = уже, 'denn' = так как, 'aber' = но). В безударной позиции в середине фразы прямой смысл выключается — остаётся только отношение говорящего.",
						},
						{
							heading: "Оттенок зависит от типа предложения",
							body: "Одно и то же 'doch' в утверждении напоминает («ведь ты знал»), в просьбе смягчает («давай-ка»), а в вопросе ждёт подтверждения («ты ведь придёшь?»). Частицы свободно складываются цепочками ('doch mal', 'ja wohl').",
						},
						{
							heading:
								"Живут в середине и почти всегда без ударения",
							body: "Модальная частица не стоит на 1-м месте и не несёт ударения. Важное исключение — ударное 'JA' в повелении: 'Erzähl das JA nicht weiter!' («Смотри никому не рассказывай!»).",
						},
					],
					examples: [
						{
							dsl: "Schau ==doch== ==mal== kurz rein!",
							gloss: "Загляни-ка на минутку! (мягко и дружелюбно).",
							contrast: {
								dsl: "Schau rein!",
								gloss: "Загляни! (суше и резче без частиц).",
							},
						},
						{
							dsl: "Es schneit ==ja==!",
							gloss: "Смотри-ка, снег идёт! (удивление, а не «да»).",
						},
						{
							dsl: "Das ist ==halt== so.",
							gloss: "Ну, уж так оно есть (пожатие плечами).",
						},
					],
					l1Contrast:
						"Русскому носителю этот слой речи родной: 'ja / doch' ≈ «ведь, же», 'mal' ≈ «-ка», 'halt / eben' ≈ «просто, уж». Главное — узнавать их в середине фразы и не переводить буквально.",
				},
			},
		},
	];
