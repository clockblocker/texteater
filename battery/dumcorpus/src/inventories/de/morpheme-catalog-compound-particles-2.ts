import {
	type CompoundParticleSpec,
	p,
} from "./morpheme-catalog-compound-spec.js";

export const compoundParticleSpecsPart2: readonly CompoundParticleSpec[] = [
	{
		form: "bevor-",
		en: "imminent / ahead / preferring",
		ru: "впереди, на пороге",
		detailEn:
			"Separable when expressing being imminent or lying ahead; inseparable when expressing preference.",
		detailRu:
			"Разделяемая в значении предстоящего события; неразделяемая в значении предпочтения.",
		parts: [p("be-"), p("vor-")],
		examples: ["bevorstehen"],
	},
	{
		form: "dagegen-",
		en: "against it / countering",
		ru: "против этого, в противовес",
		detailEn:
			"Marks pushing back, objecting, or holding out against something.",
		detailRu: "Обозначает противодействие, возражение или сопротивление.",
		parts: [p("da-"), p("gegen-")],
		examples: ["dagegenhalten", "dagegenstemmen"],
	},
	{
		form: "daher-",
		en: "along / casually hither",
		ru: "сюда, мимоходом, откуда-то",
		detailEn:
			"Marks coming along into view or doing something casually or carelessly.",
		detailRu:
			"Обозначает появление на виду или небрежное, бездумное действие.",
		parts: [p("da-"), p("her-")],
		examples: ["daherkommen", "daherreden"],
	},
	{
		form: "dahin-",
		en: "away / along / fading out",
		ru: "туда, вдаль, на нет",
		detailEn:
			"Marks drifting onward, leaving undecided, passing away, or fading out.",
		detailRu:
			"Обозначает движение вдаль, неопределённость или постепенное угасание.",
		parts: [p("da-"), p("hin-")],
		examples: ["dahinstellen", "dahingehen", "dahinsagen"],
	},
	{
		form: "dahinter-",
		en: "behind it / catching on",
		ru: "за этим, до сути",
		detailEn:
			"Marks uncovering what lies behind something or throwing oneself into a task.",
		detailRu:
			"Обозначает раскрытие скрытой сути или усердное приложение сил.",
		parts: [p("da-"), p("hinter-")],
		examples: ["dahinterkommen", "dahinterstecken"],
	},
	{
		form: "daneben-",
		en: "beside / missing the mark",
		ru: "рядом, мимо цели",
		detailEn:
			"Marks missing a target, being wrong, misbehaving, or standing next to something.",
		detailRu:
			"Обозначает промах, ошибку, неудачный шаг или плохое поведение.",
		parts: [p("da-")],
		examples: ["danebengehen", "danebenliegen", "danebenbenehmen"],
	},
	{
		form: "danieder-",
		en: "prostrate / down / depressed (elevated)",
		ru: "в упадке, прикованным (книжн.)",
		detailEn:
			"Formal particle expressing lying prostrate or being in a severe slump.",
		detailRu:
			"Книжная частица со значением упадка или болезненного бессилия.",
		parts: [p("da-"), p("nieder-")],
		examples: ["daniederliegen"],
	},
	{
		form: "darauf-",
		en: "onto it / thereon",
		ru: "на это, сверху",
		detailEn:
			"Standard written counterpart of drauf- for placing onto or adding extra.",
		detailRu:
			"Полная письменная форма частицы drauf- для наложения или доплаты.",
		parts: [p("dar-"), p("auf-")],
		examples: ["darauflegen", "daraufzahlen"],
	},
	{
		form: "darnieder-",
		en: "prostrate / laid low (archaic variant of danieder-)",
		ru: "в упадке (устар. вариант danieder-)",
		detailEn:
			"Archaic or literary variant of danieder- expressing collapse or decline.",
		detailRu: "Устаревший книжный вариант danieder- со значением упадка.",
		parts: [p("dar-"), p("nieder-")],
		examples: ["darniederliegen"],
	},
	{
		form: "darüber-",
		en: "over it / across / beyond",
		ru: "поверх, через это",
		detailEn:
			"Marks placing, standing, or moving above or beyond something.",
		detailRu: "Обозначает расположение или движение поверх чего-либо.",
		parts: [p("dar-"), p("über-")],
		examples: ["darüberlegen", "darüberstehen"],
	},
	{
		form: "darunter-",
		en: "underneath / among",
		ru: "под этим, среди",
		detailEn: "Marks placing underneath or mixing in among other elements.",
		detailRu: "Обозначает размещение снизу или примешивание в состав.",
		parts: [p("dar-"), p("unter-")],
		examples: ["darunterlegen", "daruntermischen"],
	},
	{
		form: "davor-",
		en: "in front of it",
		ru: "перед этим, спереди",
		detailEn:
			"Marks placing or positioning directly in front of something.",
		detailRu: "Обозначает размещение непосредственно перед чем-либо.",
		parts: [p("da-"), p("vor-")],
		examples: ["davorstellen", "davorsetzen"],
	},
	{
		form: "dazwischen-",
		en: "in between / interrupting",
		ru: "между, поперёк, вмешательство",
		detailEn:
			"Marks intervening, coming up unexpectedly as an obstacle, or interrupting.",
		detailRu:
			"Обозначает вмешательство, перебивание или внезапное препятствие.",
		parts: [p("da-"), p("zwischen-")],
		examples: ["dazwischenkommen", "dazwischenreden", "dazwischenfunken"],
	},
	{
		form: "draus-",
		en: "out of it (colloquial for daraus-)",
		ru: "из этого (разг. от daraus-)",
		detailEn:
			"Colloquial shorthand of daraus- expressing stepping out or losing the thread.",
		detailRu:
			"Разговорная форма от daraus-, часто со значением потери нити рассуждения.",
		parts: [p("dar-"), p("aus-")],
		examples: ["drauskommen"],
	},
	{
		form: "drin-",
		en: "inside / possible (colloquial for darin-)",
		ru: "внутри / возможно (разг. от darin-)",
		detailEn:
			"Colloquial shorthand of darin- for remaining or being contained inside.",
		detailRu:
			"Разговорная форма от darin- для пребывания или нахождения внутри.",
		parts: [p("dar-"), p("ein-")],
		examples: ["drinbleiben", "drinstecken", "drinsitzen"],
	},
	{
		form: "drum-",
		en: "around it (colloquial for darum-)",
		ru: "вокруг этого (разг. от darum-)",
		detailEn:
			"Colloquial shorthand of darum- for wrapping or tying around something.",
		detailRu:
			"Разговорная форма от darum- для обвязывания или оборачивания вокруг.",
		parts: [p("dar-"), p("um-")],
		examples: ["drumlegen", "drumbinden"],
	},
	{
		form: "drüber-",
		en: "over it (colloquial for darüber-)",
		ru: "поверх (разг. от darüber-)",
		detailEn:
			"Colloquial shorthand of darüber- for pulling, glancing, or standing over something.",
		detailRu:
			"Разговорная форма от darüber- для движения или положения поверх.",
		parts: [p("dar-"), p("über-")],
		examples: ["drüberstehen", "drüberziehen"],
	},
	{
		form: "drunter-",
		en: "underneath (colloquial for darunter-)",
		ru: "снизу, под этим (разг. от darunter-)",
		detailEn:
			"Colloquial shorthand of darunter- for holding or placing underneath.",
		detailRu:
			"Разговорная форма от darunter- для удержания или подкладывания снизу.",
		parts: [p("dar-"), p("unter-")],
		examples: ["drunterhalten", "drunterlegen"],
	},
	{
		form: "durcheinander-",
		en: "in confusion / jumbled / mixed up",
		ru: "вперемешку, в беспорядке",
		detailEn:
			"Marks confusion, mixing up, talking over one another, or disorder.",
		detailRu:
			"Обозначает беспорядок, путаницу, смешение или перебивание друг друга.",
		parts: [p("durch-")],
		examples: ["durcheinanderbringen", "durcheinanderkommen"],
	},
	{
		form: "einher-",
		en: "along with / hand in hand",
		ru: "рядом, в сопровождении",
		detailEn:
			"Formal particle expressing going hand in hand with or accompanying a phenomenon.",
		detailRu:
			"Книжная частица со значением сопровождения или тесной взаимосвязи.",
		parts: [p("ein-"), p("her-")],
		examples: ["einhergehen", "einherstolzieren"],
	},
	{
		form: "entzwei-",
		en: "in two / broken apart",
		ru: "пополам, надвое",
		detailEn: "Marks splitting, cutting, or breaking cleanly in two.",
		detailRu: "Обозначает разлом, разрез или разрыв надвое.",
		parts: [p("ent-")],
		examples: ["entzweibrechen", "entzweigehen"],
	},
	{
		form: "gegeneinander-",
		en: "against one another",
		ru: "друг против друга",
		detailEn:
			"Marks pitting, contrasting, or colliding opposing sides against one another.",
		detailRu:
			"Обозначает противопоставление, сравнение или столкновение сторон.",
		parts: [p("gegen-")],
		examples: ["gegeneinanderstellen", "gegeneinanderprallen"],
	},
	{
		form: "gegenüber-",
		en: "opposite / facing / comparing",
		ru: "напротив, лицом к лицу, сопоставление",
		detailEn:
			"Marks facing, confronting, or contrasting two things side by side.",
		detailRu:
			"Обозначает противостояние, встречу лицом к лицу или сопоставление.",
		parts: [p("gegen-"), p("über-")],
		examples: ["gegenüberstehen", "gegenüberstellen", "gegenübertreten"],
	},
	{
		form: "herab-",
		en: "down from above (toward speaker) / belittling",
		ru: "вниз (к говорящему) / умаление",
		detailEn:
			"Formal downward motion toward the speaker, or figuratively lowering and belittling.",
		detailRu:
			"Книжное движение вниз к говорящему либо принижение и снижение.",
		parts: [p("her-"), p("ab-")],
		examples: ["herabsetzen", "herabsteigen", "herabblicken"],
	},
	{
		form: "heran-",
		en: "up close / approaching / growing up",
		ru: "ближе, вплотную, подрастание",
		detailEn:
			"Marks approaching the speaker, growing up toward maturity, or drawing in as a resource.",
		detailRu:
			"Обозначает приближение, взросление или привлечение к работе.",
		parts: [p("her-"), p("an-")],
		examples: ["herankommen", "heranwachsen", "heranziehen"],
	},
	{
		form: "herauf-",
		en: "up toward the speaker / conjuring up",
		ru: "вверх (к говорящему) / накликать",
		detailEn:
			"Marks upward movement toward the speaker, raising, or bringing on a crisis.",
		detailRu:
			"Обозначает подъём к говорящему, повышение или накликание события.",
		parts: [p("her-"), p("auf-")],
		examples: ["heraufbeschwören", "heraufkommen", "heraufsetzen"],
	},
	{
		form: "herbei-",
		en: "hither / bringing about / summoning",
		ru: "сюда, вызов, достижение",
		detailEn:
			"Marks bringing about an event, longing for something to arrive, or hurrying near.",
		detailRu:
			"Обозначает вызов события, стремление приблизить его или поспешный приход.",
		parts: [p("her-"), p("bei-")],
		examples: ["herbeiführen", "herbeieilen", "herbeisehnen"],
	},
	{
		form: "hernieder-",
		en: "downward from above (poetic/elevated)",
		ru: "свыше вниз (высок./поэт.)",
		detailEn:
			"Elevated literary particle expressing descending downward from above.",
		detailRu: "Возвышенная книжная частица нисхождения сверху вниз.",
		parts: [p("her-"), p("nieder-")],
		examples: ["herniedergehen"],
	},
	{
		form: "herüber-",
		en: "over / across toward the speaker",
		ru: "через, сюда (к говорящему)",
		detailEn:
			"Marks crossing, handing, or looking over toward the speaker's side.",
		detailRu:
			"Обозначает переход, передачу или взгляд на сторону говорящего.",
		parts: [p("her-"), p("über-")],
		examples: ["herüberkommen", "herüberreichen"],
	},
	{
		form: "herzu-",
		en: "near / up to the speaker (literary)",
		ru: "сюда, ближе (книжн.)",
		detailEn:
			"Literary particle for stepping or coming near toward the speaker.",
		detailRu: "Книжная частица приближения к говорящему.",
		parts: [p("her-"), p("zu-")],
		examples: ["herzutreten", "herzukommen"],
	},
	{
		form: "hinab-",
		en: "down away from the speaker",
		ru: "вниз (от говорящего)",
		detailEn:
			"Marks downward motion or gaze directed away from the speaker.",
		detailRu: "Обозначает спуск или взгляд вниз от говорящего.",
		parts: [p("hin-"), p("ab-")],
		examples: ["hinabsteigen", "hinabschauen", "hinabfallen"],
	},
	{
		form: "hinan-",
		en: "upward / up onto (literary)",
		ru: "вверх, в гору (книжн.)",
		detailEn: "Literary particle for climbing or approaching upward.",
		detailRu: "Книжная частица подъёма вверх.",
		parts: [p("hin-"), p("an-")],
		examples: ["hinansteigen"],
	},
	{
		form: "hinauf-",
		en: "up away from the speaker",
		ru: "вверх (от говорящего)",
		detailEn:
			"Marks upward movement or gaze directed away from the speaker.",
		detailRu: "Обозначает подъём или взгляд вверх от говорящего.",
		parts: [p("hin-"), p("auf-")],
		examples: ["hinaufgehen", "hinaufsteigen", "hinaufschauen"],
	},
	{
		form: "hindurch-",
		en: "through and away",
		ru: "сквозь (от говорящего)",
		detailEn:
			"Marks passing all the way through a space away from the speaker.",
		detailRu:
			"Обозначает прохождение насквозь в направлении от говорящего.",
		parts: [p("hin-"), p("durch-")],
		examples: ["hindurchgehen", "hindurchfahren"],
	},
	{
		form: "hintan-",
		en: "at the back / putting second",
		ru: "на задний план, откладывать",
		detailEn:
			"Formal particle expressing putting aside or subordinating behind higher priorities.",
		detailRu: "Книжная частица со значением отодвигания на второй план.",
		parts: [p("hinter-"), p("an-")],
		examples: ["hintanstellen", "hintansetzen"],
	},
	{
		form: "hintenüber-",
		en: "over backward",
		ru: "навзничь, назад",
		detailEn: "Marks tipping, leaning, or falling over backwards.",
		detailRu: "Обозначает падение, наклон или опрокидывание навзничь.",
		parts: [p("hinter-"), p("über-")],
		examples: ["hintenüberfallen", "hintenüberkippen"],
	},
	{
		form: "hinterdrein-",
		en: "trailing behind / afterwards",
		ru: "следом, вдогонку",
		detailEn:
			"Marks trailing or following behind after someone or something.",
		detailRu: "Обозначает следование позади, вдогонку за кем-либо.",
		parts: [p("hinter-")],
		examples: ["hinterdreingehen", "hinterdreinlaufen"],
	},
];
