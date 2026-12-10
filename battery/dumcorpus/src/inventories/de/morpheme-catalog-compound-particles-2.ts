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
			"Separable in bevorstehen ('be imminent, lie ahead'); compare inseparable bevorzugen ('prefer').",
		detailRu:
			"Разделяемая в bevorstehen («предстоять»); в bevorzugen («предпочитать») — неразделяемая.",
		parts: [p("be-"), p("vor-")],
		examples: ["bevorstehen"],
	},
	{
		form: "dagegen-",
		en: "against it / countering",
		ru: "против этого, в противовес",
		detailEn:
			"Marks pushing or holding against something (dagegenhalten, dagegenstemmen).",
		detailRu:
			"Обозначает противодействие или возражение (dagegenhalten, dagegenstemmen).",
		parts: [p("da-"), p("gegen-")],
		examples: ["dagegenhalten", "dagegenstemmen"],
	},
	{
		form: "daher-",
		en: "along / casually hither",
		ru: "сюда, мимоходом, откуда-то",
		detailEn:
			"Marks coming along or speaking loosely (daherkommen, daherreden, daherlaufen).",
		detailRu: "Появление или небрежное действие (daherkommen, daherreden).",
		parts: [p("da-"), p("her-")],
		examples: ["daherkommen", "daherreden"],
	},
	{
		form: "dahin-",
		en: "away / along / fading out",
		ru: "туда, вдаль, на нет",
		detailEn:
			"Marks drifting onward, leaving undecided, or fading away (dahinstellen, dahingehen, dahinvegetieren).",
		detailRu:
			"Движение вдаль, неопределённость или угасание (dahinstellen, dahingehen).",
		parts: [p("da-"), p("hin-")],
		examples: ["dahinstellen", "dahingehen", "dahinsagen"],
	},
	{
		form: "dahinter-",
		en: "behind it / catching on",
		ru: "за этим, до сути",
		detailEn:
			"Marks uncovering what lies behind something (dahinterkommen, dahinterstecken, dahinterklemmen).",
		detailRu:
			"Раскрытие скрытой сути или усердие (dahinterkommen, dahinterstecken).",
		parts: [p("da-"), p("hinter-")],
		examples: ["dahinterkommen", "dahinterstecken"],
	},
	{
		form: "daneben-",
		en: "beside / missing the mark",
		ru: "рядом, мимо цели",
		detailEn:
			"Marks missing the target, misbehaving, or standing next to (danebengehen, sich danebenbenehmen, danebenliegen).",
		detailRu:
			"Промах, неудачный шаг или плохое поведение (danebengehen, danebenliegen).",
		parts: [p("da-")],
		examples: ["danebengehen", "danebenliegen", "danebenbenehmen"],
	},
	{
		form: "danieder-",
		en: "prostrate / down / depressed (elevated)",
		ru: "в упадке, прикованным (книжн.)",
		detailEn:
			"Formal particle in daniederliegen ('lie prostrate, be in slump').",
		detailRu:
			"Книжная частица в daniederliegen («быть в упадке / лежать больным»).",
		parts: [p("da-"), p("nieder-")],
		examples: ["daniederliegen"],
	},
	{
		form: "darauf-",
		en: "onto it / thereon",
		ru: "на это, сверху",
		detailEn:
			"Standard form of drauf- in compound verbs (darauflegen, daraufzahlen).",
		detailRu: "Полная форма частицы drauf- (darauflegen, daraufzahlen).",
		parts: [p("dar-"), p("auf-")],
		examples: ["darauflegen", "daraufzahlen"],
	},
	{
		form: "darnieder-",
		en: "prostrate / laid low (archaic variant of danieder-)",
		ru: "в упадке (устар. вариант danieder-)",
		detailEn: "Literary variant of danieder- (darniederliegen).",
		detailRu: "Книжный вариант danieder- (darniederliegen).",
		parts: [p("dar-"), p("nieder-")],
		examples: ["darniederliegen"],
	},
	{
		form: "darüber-",
		en: "over it / across / beyond",
		ru: "поверх, через это",
		detailEn:
			"Marks placing or moving over something (darüberlegen, darüberstehen).",
		detailRu:
			"Расположение или движение поверх чего-либо (darüberlegen, darüberstehen).",
		parts: [p("dar-"), p("über-")],
		examples: ["darüberlegen", "darüberstehen"],
	},
	{
		form: "darunter-",
		en: "underneath / among",
		ru: "под этим, среди",
		detailEn:
			"Marks placing underneath or mixing in (darunterlegen, daruntermischen).",
		detailRu:
			"Размещение снизу или примешивание (darunterlegen, daruntermischen).",
		parts: [p("dar-"), p("unter-")],
		examples: ["darunterlegen", "daruntermischen"],
	},
	{
		form: "davor-",
		en: "in front of it",
		ru: "перед этим, спереди",
		detailEn:
			"Marks placing or positioning in front of something (davorstellen, davorsetzen).",
		detailRu: "Размещение перед чем-либо (davorstellen, davorsetzen).",
		parts: [p("da-"), p("vor-")],
		examples: ["davorstellen", "davorsetzen"],
	},
	{
		form: "dazwischen-",
		en: "in between / interrupting",
		ru: "между, поперёк, вмешательство",
		detailEn:
			"Marks intervening, coming up unexpectedly, or interrupting (dazwischenkommen, dazwischenfunken, dazwischenreden).",
		detailRu:
			"Вмешательство, прерывание или внезапное препятствие (dazwischenkommen, dazwischenreden).",
		parts: [p("da-"), p("zwischen-")],
		examples: ["dazwischenkommen", "dazwischenreden", "dazwischenfunken"],
	},
	{
		form: "draus-",
		en: "out of it (colloquial for daraus-)",
		ru: "из этого (разг. от daraus-)",
		detailEn:
			"Colloquial shorthand of daraus- (drauskommen 'lose the thread').",
		detailRu:
			"Разговорная форма от daraus- (drauskommen «сбиться с мысли»).",
		parts: [p("dar-"), p("aus-")],
		examples: ["drauskommen"],
	},
	{
		form: "drin-",
		en: "inside / possible (colloquial for darin-)",
		ru: "внутри / возможно (разг. от darin-)",
		detailEn:
			"Colloquial shorthand of darin- (drinbleiben, drinsitzen, drinstecken).",
		detailRu: "Разговорная форма от darin- (drinbleiben, drinstecken).",
		parts: [p("dar-"), p("ein-")],
		examples: ["drinbleiben", "drinstecken", "drinsitzen"],
	},
	{
		form: "drum-",
		en: "around it (colloquial for darum-)",
		ru: "вокруг этого (разг. от darum-)",
		detailEn: "Colloquial shorthand of darum- (drumlegen, drumbinden).",
		detailRu: "Разговорная форма от darum- (drumlegen, drumbinden).",
		parts: [p("dar-"), p("um-")],
		examples: ["drumlegen", "drumbinden"],
	},
	{
		form: "drüber-",
		en: "over it (colloquial for darüber-)",
		ru: "поверх (разг. от darüber-)",
		detailEn:
			"Colloquial shorthand of darüber- (drüberstehen, drüberziehen, drübersehen).",
		detailRu: "Разговорная форма от darüber- (drüberstehen, drüberziehen).",
		parts: [p("dar-"), p("über-")],
		examples: ["drüberstehen", "drüberziehen"],
	},
	{
		form: "drunter-",
		en: "underneath (colloquial for darunter-)",
		ru: "снизу, под этим (разг. от darunter-)",
		detailEn:
			"Colloquial shorthand of darunter- (drunterhalten, drunterlegen).",
		detailRu:
			"Разговорная форма от darunter- (drunterhalten, drunterlegen).",
		parts: [p("dar-"), p("unter-")],
		examples: ["drunterhalten", "drunterlegen"],
	},
	{
		form: "durcheinander-",
		en: "in confusion / jumbled / mixed up",
		ru: "вперемешку, в беспорядке",
		detailEn:
			"Marks confusion, mixing up, or disorder (durcheinanderbringen, durcheinanderkommen, durcheinanderreden).",
		detailRu:
			"Беспорядок, путаница или перебивание (durcheinanderbringen, durcheinanderkommen).",
		parts: [p("durch-")],
		examples: ["durcheinanderbringen", "durcheinanderkommen"],
	},
	{
		form: "einher-",
		en: "along with / hand in hand",
		ru: "рядом, в сопровождении",
		detailEn:
			"Formal particle in einhergehen ('go hand in hand with, accompany').",
		detailRu:
			"Книжная частица в einhergehen («сопровождаться, идти рука об руку»).",
		parts: [p("ein-"), p("her-")],
		examples: ["einhergehen", "einherstolzieren"],
	},
	{
		form: "entzwei-",
		en: "in two / broken apart",
		ru: "пополам, надвое",
		detailEn:
			"Marks splitting or breaking cleanly in two (entzweibrechen, entzweigehen, entzweischneiden).",
		detailRu: "Разлом или разрыв надвое (entzweibrechen, entzweigehen).",
		parts: [p("ent-")],
		examples: ["entzweibrechen", "entzweigehen"],
	},
	{
		form: "gegeneinander-",
		en: "against one another",
		ru: "друг против друга",
		detailEn:
			"Marks pitting, comparing, or colliding opposite sides (gegeneinanderstellen, gegeneinanderprallen).",
		detailRu:
			"Противопоставление или столкновение сторон (gegeneinanderstellen, gegeneinanderprallen).",
		parts: [p("gegen-")],
		examples: ["gegeneinanderstellen", "gegeneinanderprallen"],
	},
	{
		form: "gegenüber-",
		en: "opposite / facing / comparing",
		ru: "напротив, лицом к лицу, сопоставление",
		detailEn:
			"Marks facing, confronting, or contrasting (gegenüberstehen, gegenüberstellen, gegenübertreten).",
		detailRu:
			"Противостояние или сопоставление (gegenüberstehen, gegenüberstellen).",
		parts: [p("gegen-"), p("über-")],
		examples: ["gegenüberstehen", "gegenüberstellen", "gegenübertreten"],
	},
	{
		form: "herab-",
		en: "down from above (toward speaker) / belittling",
		ru: "вниз (к говорящему) / умаление",
		detailEn:
			"Formal downward motion or lowering/degrading (herabsetzen, herabsteigen, herabblicken).",
		detailRu:
			"Книжное движение вниз или принижение (herabsetzen, herabsteigen).",
		parts: [p("her-"), p("ab-")],
		examples: ["herabsetzen", "herabsteigen", "herabblicken"],
	},
	{
		form: "heran-",
		en: "up close / approaching / growing up",
		ru: "ближе, вплотную, подрастание",
		detailEn:
			"Approach toward the speaker or reaching a standard (herankommen, heranwachsen, heranziehen).",
		detailRu:
			"Приближение, взросление или привлечение (herankommen, heranwachsen, heranziehen).",
		parts: [p("her-"), p("an-")],
		examples: ["herankommen", "heranwachsen", "heranziehen"],
	},
	{
		form: "herauf-",
		en: "up toward the speaker / conjuring up",
		ru: "вверх (к говорящему) / накликать",
		detailEn:
			"Upward movement toward the speaker or bringing on (heraufbeschwören, heraufkommen, heraufsetzen).",
		detailRu:
			"Подъём к говорящему или накликание (heraufbeschwören, heraufkommen).",
		parts: [p("her-"), p("auf-")],
		examples: ["heraufbeschwören", "heraufkommen", "heraufsetzen"],
	},
	{
		form: "herbei-",
		en: "hither / bringing about / summoning",
		ru: "сюда, вызов, достижение",
		detailEn:
			"Marks bringing on an event or rushing near (herbeiführen, herbeieilen, herbeisehnen).",
		detailRu: "Вызов события или приближение (herbeiführen, herbeisehnen).",
		parts: [p("her-"), p("bei-")],
		examples: ["herbeiführen", "herbeieilen", "herbeisehnen"],
	},
	{
		form: "hernieder-",
		en: "downward from above (poetic/elevated)",
		ru: "свыше вниз (высок./поэт.)",
		detailEn:
			"Elevated literary particle for descending from above (herniedergehen, herniederfahren).",
		detailRu: "Возвышенная частица нисхождения сверху (herniedergehen).",
		parts: [p("her-"), p("nieder-")],
		examples: ["herniedergehen"],
	},
	{
		form: "herüber-",
		en: "over / across toward the speaker",
		ru: "через, сюда (к говорящему)",
		detailEn:
			"Crossing over toward the speaker's side (herüberkommen, herüberreichen, herüberschauen).",
		detailRu:
			"Переход на сторону говорящего (herüberkommen, herüberreichen).",
		parts: [p("her-"), p("über-")],
		examples: ["herüberkommen", "herüberreichen"],
	},
	{
		form: "herzu-",
		en: "near / up to the speaker (literary)",
		ru: "сюда, ближе (книжн.)",
		detailEn:
			"Literary particle for coming or stepping near (herzutreten, herzukommen).",
		detailRu: "Книжная частица приближения (herzutreten, herzukommen).",
		parts: [p("her-"), p("zu-")],
		examples: ["herzutreten", "herzukommen"],
	},
	{
		form: "hinab-",
		en: "down away from the speaker",
		ru: "вниз (от говорящего)",
		detailEn:
			"Downward motion away from the speaker (hinabsteigen, hinabgehen, hinabschauen).",
		detailRu: "Спуск от говорящего вниз (hinabsteigen, hinabschauen).",
		parts: [p("hin-"), p("ab-")],
		examples: ["hinabsteigen", "hinabschauen", "hinabfallen"],
	},
	{
		form: "hinan-",
		en: "upward / up onto (literary)",
		ru: "вверх, в гору (книжн.)",
		detailEn: "Literary upward approach (hinansteigen, hinanklettern).",
		detailRu: "Книжный подъём вверх (hinansteigen).",
		parts: [p("hin-"), p("an-")],
		examples: ["hinansteigen"],
	},
	{
		form: "hinauf-",
		en: "up away from the speaker",
		ru: "вверх (от говорящего)",
		detailEn:
			"Upward movement away from the speaker (hinaufgehen, hinaufsteigen, hinaufschauen).",
		detailRu: "Подъём от говорящего (hinaufgehen, hinaufsteigen).",
		parts: [p("hin-"), p("auf-")],
		examples: ["hinaufgehen", "hinaufsteigen", "hinaufschauen"],
	},
	{
		form: "hindurch-",
		en: "through and away",
		ru: "сквозь (от говорящего)",
		detailEn:
			"Passing all the way through away from the speaker (hindurchgehen, hindurchsehen).",
		detailRu:
			"Прохождение насквозь от говорящего (hindurchgehen, hindurchfahren).",
		parts: [p("hin-"), p("durch-")],
		examples: ["hindurchgehen", "hindurchfahren"],
	},
	{
		form: "hintan-",
		en: "at the back / putting second",
		ru: "на задний план, откладывать",
		detailEn:
			"Formal particle in hintanstellen ('put aside, subordinate').",
		detailRu:
			"Книжная частица в hintanstellen («отодвигать на второй план»).",
		parts: [p("hinter-"), p("an-")],
		examples: ["hintanstellen", "hintansetzen"],
	},
	{
		form: "hintenüber-",
		en: "over backward",
		ru: "навзничь, назад",
		detailEn:
			"Marks falling or leaning over backwards (hintenüberfallen, hintenüberkippen).",
		detailRu:
			"Падение или опрокидывание навзничь (hintenüberfallen, hintenüberkippen).",
		parts: [p("hinter-"), p("über-")],
		examples: ["hintenüberfallen", "hintenüberkippen"],
	},
	{
		form: "hinterdrein-",
		en: "trailing behind / afterwards",
		ru: "следом, вдогонку",
		detailEn:
			"Marks following behind after someone/something (hinterdreingehen, hinterdreinlaufen).",
		detailRu:
			"Следование позади, вдогонку (hinterdreingehen, hinterdreinlaufen).",
		parts: [p("hinter-")],
		examples: ["hinterdreingehen", "hinterdreinlaufen"],
	},
];
