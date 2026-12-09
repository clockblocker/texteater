import type * as Dumrel from "dumrel/types";

/**
 * Layer-2a closed-class Usage Tips (`<= 140` chars per language) for every
 * authored German modal particle Reading in `modal-particles.ts` (ADR 0058).
 */
export const modalParticleUsageTips: Readonly<
	Record<string, Readonly<Record<Dumrel.TranslationLanguage, string>>>
> = {
	"aber/😲": {
		en: "In exclamations, signals pleasant or vivid surprise — not 'but': 'Du spielst aber gut!' = you play so well!",
		ru: "В восклицаниях передаёт живое удивление, а не «но»: Du spielst aber gut! = ну и здорово же ты играешь!",
	},
	"auch/😤": {
		en: "Adds exasperation or reproach to questions and comments: 'Warum kommst du auch so spät?' = why did you have to be so late?",
		ru: "Добавляет досаду или упрёк в вопросе и реплике: Warum kommst du auch so spät? = ну зачем же ты так поздно?",
	},
	"auch/✅": {
		en: "Confirms or justifies what was just said ('indeed / after all'): 'Ich gehe, es ist auch schon spät.'",
		ru: "Подтверждает или обосновывает сказанное («и правда / ведь»): Ich gehe, es ist auch schon spät.",
	},
	"auch/🤔": {
		en: "In yes/no questions, voices cautious doubt ('really / for sure?'): 'Hast du dir das auch überlegt?'",
		ru: "В вопросе выражает сомнение и желание переспросить («точно ли / правда ли»): Hast du das auch geprüft?",
	},
	"bloß/⚠": {
		en: "Sharpens an imperative into a stern warning: 'Komm bloß nicht zu spät!' = you'd better not be late!",
		ru: "Превращает повеление в строгое предупреждение («смотри не…»): Komm bloß nicht zu spät!",
	},
	"bloß/😟": {
		en: "Turns a wh-question into anxious brooding ('on earth / ever'): 'Was soll ich bloß machen?'",
		ru: "Придаёт вопросу тревожную растерянность («же / только»): Was soll ich bloß machen?",
	},
	"bloß/🙏": {
		en: "Intensifies an unreal Konjunktiv II wish ('if only'): 'Wäre ich bloß zu Hause geblieben!'",
		ru: "Усиливает несбыточное желание с Konjunktiv II («только бы / если бы только»): Wäre ich bloß geblieben!",
	},
	"denn/❓": {
		en: "Makes a question sound genuinely curious and connected to the moment, never 'because': 'Was ist denn los?'",
		ru: "Делает вопрос живым и заинтересованным (а не «потому что»): Was ist denn los? = что же случилось?",
	},
	"denn/➡": {
		en: "In statements, wraps up a consequence ('then / after all'), often literary or paired with 'doch' or 'auch'.",
		ru: "В повествовании подводит итог («всё-таки / и впрямь»), чаще в паре с doch/auch или в книжной речи.",
	},
	"denn/🙄": {
		en: "Flags an impatient rhetorical question expecting no answer: 'Bist du denn taub?' = are you deaf or what?",
		ru: "Маркирует нетерпеливый риторический вопрос («что ли / разве»): Bist du denn taub?",
	},
	"doch/👉": {
		en: "Adds friendly nudge or impatience to imperatives: 'Komm doch her!' = do come over / come on!",
		ru: "Делает просьбу теплее или настойчивее («же / ну давай»): Komm doch mal her! Pass doch auf!",
	},
	"doch/💡": {
		en: "Reminds the listener of shared knowledge ('after all / you know'): 'Das hast du doch gewusst.'",
		ru: "Напоминает о том, что собеседник и сам знает («ведь / же»): Das hast du doch gewusst.",
	},
	"doch/😠": {
		en: "Fuels indignation or disbelief in exclamations ('honestly / really'): 'Das ist doch zu blöd!'",
		ru: "Усиливает возмущение или досаду в восклицаниях («ну это же…»): Das ist doch zu blöd!",
	},
	"doch/🤞": {
		en: "In statement-shaped questions, fishes for reassurance ('surely / won't you?'): 'Ihr kommt doch?'",
		ru: "В вопросе-утверждении просит подтверждения («ведь правда?»): Ihr kommt doch heute Abend?",
	},
	"doch/🤔": {
		en: "Marks a tip-of-the-tongue question ('again'): 'Wie heißt er doch gleich?' = what's his name again?",
		ru: "Когда вылетело из головы знакомое слово («как там его…»): Wie heißt er doch gleich?",
	},
	"eben/🤷": {
		en: "Shrugs at an unchangeable fact ('just / that's how it is'), slightly crisper than southern 'halt'.",
		ru: "Пожимает плечами перед неизменным фактом («просто / уж так вышло»), чуть строже разговорного halt.",
	},
	"eigentlich/🧐": {
		en: "Softens a probing question — or sharpens a reproach ('actually / anyway'): 'Was willst du eigentlich?'",
		ru: "Смягчает личный вопрос или заостряет упрёк («вообще / собственно»): Wie heißt du eigentlich?",
	},
	"eigentlich/💭": {
		en: "Frames a question as a casual, spontaneous aside ('by the way'): 'Kannst du eigentlich Klavier spielen?'",
		ru: "Подаёт вопрос как случайную мысль к слову («кстати, а…»): Kennst du eigentlich diesen Film?",
	},
	"einfach/🤷": {
		en: "Closes debate with a flat 'simply / just': 'Es ist einfach so' = there's nothing more to it.",
		ru: "Ставит точку без лишних объяснений («просто»): Es ist einfach so — и точка.",
	},
	"einfach/👍": {
		en: "Lowers the hurdle in advice or imperatives ('just'): 'Frag ihn doch einfach mal!'",
		ru: "Показывает, что совет легко выполнить («просто возьми и…»): Frag ihn doch einfach mal!",
	},
	"einfach/😳": {
		en: "Highlights baffling, abrupt behavior ('just up and...'): 'Sie lief einfach weg.'",
		ru: "Подчёркивает неожиданность поступка («просто взял и…»): Sie lief einfach weg.",
	},
	"einfach/🤩": {
		en: "Boosts emotional exclamations ('simply / totally'): 'Das ist einfach toll!'",
		ru: "Усиливает эмоциональную оценку в восклицании («просто»): Das ist einfach toll!",
	},
	"einmal/🫴": {
		en: "Full form of softening 'mal' (casual nudge) or resigned 'nun einmal' ('just how it is').",
		ru: "Полная форма смягчающего mal («-ка») или в связке nun einmal («уж так сложилось»).",
	},
	"etwa/😨": {
		en: "In yes/no questions, hopes the answer is 'no' ('don't tell me / by any chance'): 'Ist er etwa krank?'",
		ru: "В вопросе выражает испуг и надежду услышать «нет» («неужели»): Ist er etwa krank?",
	},
	"etwa/😒": {
		en: "Gives a yes/no question a sharp, reproachful edge expecting 'no': 'Ist das etwa in Ordnung?'",
		ru: "Делает вопрос укоризненным в ожидании «нет» («разве это…»): Ist das etwa in Ordnung?",
	},
	"etwa/🎲": {
		en: "In 'wenn'-clauses, flags an unlikely 'should / by any chance': 'Wenn er etwa doch kommt...'",
		ru: "В условии с wenn указывает на маловероятный случай («если вдруг»): Wenn er etwa doch kommt…",
	},
	"etwa/🙅": {
		en: "With 'nicht', dismisses a wrong assumption ('not as you might think'): 'Ich habe es nicht etwa vergessen.'",
		ru: "С nicht отсекает ложную догадку («вовсе не»): Ich habe es nicht etwa vergessen.",
	},
	"halt/🤷": {
		en: "Warm, everyday shrug ('just / you can't help it'): 'Das ist halt so.' Very common in southern/Austrian speech.",
		ru: "Разговорное пожатие плечами («просто / уж так есть»), мягче и теплее, чем eben.",
	},
	"halt/🤝": {
		en: "Invites listeners into a shared backstory ('you know'): 'Damals war halt richtig was los.'",
		ru: "Втягивает слушателей в общую картину («ведь / ну знаешь»): Damals war halt richtig was los.",
	},
	"halt/🤷👉": {
		en: "Suggests the obvious fallback in imperatives ('just ... then'): 'Dann gib es ihr halt zurück!'",
		ru: "Советует самый простой выход в побуждении («тогда уж просто…»): Dann kauf es dir halt!",
	},
	"halt/❗": {
		en: "Gives a personal stance matter-of-fact emphasis ('just'): 'Du musst dich halt wehren.'",
		ru: "Спокойно подчёркивает убеждение («же / просто»): Du musst dich halt wehren.",
	},
	"ja/🤝": {
		en: "Unstressed in statements, appeals to shared knowledge ('as you know / after all'), never 'yes': 'Du kennst ihn ja.'",
		ru: "Безударное ja в середине фразы — «ведь / как известно», а не «да»: Du kennst ihn ja.",
	},
	"ja/😮": {
		en: "Signals fresh surprise or irony in statements ('why / look!'): 'Es schneit ja!'",
		ru: "Выражает живое удивление или иронию («да ведь / смотри-ка!»): Es schneit ja!",
	},
	"ja/⚖": {
		en: "Concedes a point before 'aber' ('sure / admittedly'): 'Der Wagen ist ja schön, aber zu teuer.'",
		ru: "Уступает перед «aber» («правда / конечно»): Der Wagen ist ja schön, aber zu teuer.",
	},
	"ja/⚠": {
		en: "STRESSED in imperatives, delivers a strict warning ('make sure / don't you dare'): 'Lass das JA sein!'",
		ru: "Под УДАРЕНИЕМ в повелении — жёсткое предупреждение («смотри не…»): Erzähl das JA nicht weiter!",
	},
	"nur/😟": {
		en: "Adds worried urgency to wh-questions ('on earth / ever'), not 'only': 'Warum hat er das nur gemacht?'",
		ru: "Добавляет тревогу в вопросе («же / только»), а не «только»: Warum hat er das nur gemacht?",
	},
	"nur/👍": {
		en: "Warmly encourages someone in imperatives ('go ahead'): 'Nimm dir nur, was du brauchst!'",
		ru: "Доброжелательно подбадривает («смело / давай»): Nimm dir nur, was du brauchst!",
	},
	"nur/🙏": {
		en: "Intensifies a Konjunktiv II wish ('if only'): 'Hätte ich nur nichts gesagt!'",
		ru: "Усиливает желание с Konjunktiv II («лишь бы / только бы»): Wenn er nur käme!",
	},
	"ruhig/🤷": {
		en: "Signals cool indifference ('for all I care'), not 'quietly': 'Soll er ruhig schreien.'",
		ru: "Выражает безразличие («пусть себе»), а не «тихо»: Soll er ruhig schreien.",
	},
	"ruhig/👌": {
		en: "Gives warm permission ('feel free to / go right ahead'): 'Komm ruhig herein!'",
		ru: "Даёт дружелюбное разрешение («спокойно / смело»): Komm ruhig herein!",
	},
	"ruhig/😌": {
		en: "Reassures the listener ('safely / rest assured'): 'Das kannst du mir ruhig glauben.'",
		ru: "Успокаивает и убеждает («смело / вполне»): Das kannst du mir ruhig glauben.",
	},
	"schon/❗": {
		en: "Adds emotional weight to a statement ('really / certainly'), not 'already': 'Das will schon was heißen.'",
		ru: "Эмоционально усиливает оценку («уж / действительно»), а не «уже»: Es ist schon ein Elend!",
	},
	"schon/😤": {
		en: "Pushes an impatient command ('come on / hurry up'): 'Nun mach doch schon!'",
		ru: "Торопит в нетерпеливой команде («давай уже / же»): Nun mach doch schon!",
	},
	"schon/➡": {
		en: "In 'wenn'-clauses, means 'since ... anyway': 'Wenn wir schon kaufen, dann was Gutes.'",
		ru: "В условии с wenn значит «раз уж всё равно»: Wenn wir schon fahren, dann ans Meer.",
	},
	"schon/😌": {
		en: "Reassures against worry ('it'll be fine / surely'): 'Das wird schon klappen.'",
		ru: "Обнадёживает вопреки сомнениям («обязательно / уж как-нибудь»): Das wird schon klappen.",
	},
	"schon/🙄": {
		en: "Turns a question dismissively rhetorical ('who cares / after all'): 'Wen interessiert das schon?'",
		ru: "Делает вопрос пренебрежительно-риторическим («уж / -то»): Wen interessiert das schon?",
	},
	"vielleicht/🤯": {
		en: "In exclamations, means 'boy / really' — the opposite of 'maybe': 'Das war vielleicht ein Spaß!'",
		ru: "В восклицании значит «ну и / вот это», а не «может быть»: Das war vielleicht ein Spaß!",
	},
	"vielleicht/😒": {
		en: "Gives a yes/no question a biting, rhetorical edge ('really / perhaps?'): 'Ist das vielleicht eine Lösung?'",
		ru: "Придаёт вопросу укоризненную иронию («разве / что, … ли»): Ist das vielleicht eine Lösung?",
	},
	"wohl/🤔": {
		en: "Signals a speaker's guess ('probably / I suppose'), often with Futur: 'Das wird wohl stimmen.'",
		ru: "Показывает предположение («наверное / пожалуй»), часто с Futur: Das wird wohl stimmen.",
	},
	"wohl/❗": {
		en: "Reinforces a defiant claim or stern question ('surely / will you now'): 'Man wird doch wohl fragen dürfen.'",
		ru: "Усиливает отстаивание права или строгий окрик («же / уж»): Man wird doch wohl fragen dürfen.",
	},
};
