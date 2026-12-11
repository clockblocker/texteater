import {
	type CompoundParticleSpec,
	p,
	s,
} from "./morpheme-catalog-compound-spec.js";

export const compoundParticleSpecsPart3: readonly CompoundParticleSpec[] = [
	{
		form: "hintereinander-",
		en: "one after another / in sequence",
		ru: "друг за другом, подряд",
		detailEn: "Marks linear succession one behind the next.",
		detailRu:
			"Обозначает движение или расположение гуськом, подряд друг за другом.",
		parts: [p("hinter-")],
		examples: ["hintereinandergehen", "hintereinanderreihen"],
	},
	{
		form: "hinterher-",
		en: "behind / after / chasing / catching up",
		ru: "вслед, вдогонку, позади",
		detailEn:
			"Marks following behind, lagging, chasing after, or keeping up.",
		detailRu: "Обозначает бег вдогонку, отставание или следование позади.",
		parts: [p("hinter-"), p("her-")],
		examples: ["hinterherlaufen", "hinterherhinken", "hinterherkommen"],
	},
	{
		form: "hinüber-",
		en: "over / across (away from the speaker)",
		ru: "через, на ту сторону (от говорящего)",
		detailEn:
			"Marks crossing or looking over to the other side away from the speaker.",
		detailRu:
			"Обозначает переход или взгляд на другую сторону от говорящего.",
		parts: [p("hin-"), p("über-")],
		examples: ["hinübergehen", "hinüberschauen"],
	},
	{
		form: "hinunter-",
		en: "down (away from the speaker)",
		ru: "вниз (от говорящего)",
		detailEn: "Marks downward motion directed away from the speaker.",
		detailRu: "Обозначает движение вниз в направлении от говорящего.",
		parts: [p("hin-"), p("unter-")],
		examples: ["hinuntergehen", "hinunterschlucken", "hinunterfallen"],
	},
	{
		form: "hinweg-",
		en: "away over / brushing past / overcoming",
		ru: "поверх, мимо, преодоление",
		detailEn:
			"Marks overlooking, getting over a setback, or passing right beyond.",
		detailRu:
			"Обозначает закрывание глаз на что-либо, преодоление или переступание через преграду.",
		parts: [p("hin-"), p("weg-")],
		examples: ["hinwegsehen", "hinwegkommen", "hinwegtäuschen"],
	},
	{
		form: "ineinander-",
		en: "into one another / interlocking",
		ru: "друг в друга, переплетаясь",
		detailEn:
			"Marks interlocking, merging, blending, or nesting into one another.",
		detailRu: "Обозначает взаимное сцепление, слияние или переплетение.",
		parts: [p("ein-")],
		examples: ["ineinandergreifen", "ineinanderfließen"],
	},
	{
		form: "nebeneinander-",
		en: "side by side / alongside each other",
		ru: "рядом друг с другом, бок о бок",
		detailEn: "Marks placing, existing, or comparing side by side.",
		detailRu: "Обозначает расположение или существование бок о бок, рядом.",
		examples: ["nebeneinanderstellen", "nebeneinanderliegen"],
	},
	{
		form: "nebenher-",
		en: "alongside / on the side",
		ru: "рядом, попутно, заодно",
		detailEn: "Marks walking alongside or running in parallel on the side.",
		detailRu:
			"Обозначает движение рядом или параллельное течение наряду с основным делом.",
		parts: [p("her-")],
		examples: ["nebenhergehen", "nebenherlaufen"],
	},
	{
		form: "ran-",
		en: "close up / getting at (spoken for heran-)",
		ru: "вплотную, в ход (разг. от heran-)",
		detailEn:
			"Spoken shorthand for heran- expressing getting close or tackling a task.",
		detailRu:
			"Разговорная форма от heran-: приближение вплотную или взятие за дело.",
		parts: [p("an-")],
		examples: ["rankommen", "rangehen", "ranmachen"],
	},
	{
		form: "rauf-",
		en: "up (spoken shorthand for herauf-/hinauf-)",
		ru: "вверх (разг. от herauf-/hinauf-)",
		detailEn: "Spoken shorthand replacing both herauf- and hinauf-.",
		detailRu: "Разговорная форма, объединяющая herauf- и hinauf-.",
		parts: [p("auf-")],
		examples: ["raufgehen", "raufklettern"],
	},
	{
		form: "rüber-",
		en: "over / across (spoken for herüber-/hinüber-)",
		ru: "на другую сторону (разг. от herüber-/hinüber-)",
		detailEn:
			"Spoken shorthand replacing herüber- and hinüber- for crossing over or getting a point across.",
		detailRu:
			"Разговорная форма от herüber-/hinüber- для перехода на другую сторону или донесения смысла.",
		parts: [p("über-")],
		examples: ["rüberkommen", "rüberbringen"],
	},
	{
		form: "rückwärts-",
		en: "backward / in reverse",
		ru: "назад, задом наперёд",
		detailEn:
			"Directional particle expressing moving, driving, or walking in reverse.",
		detailRu: "Направительная частица движения назад, задним ходом.",
		parts: [s("-wärts")],
		examples: ["rückwärtsfahren", "rückwärtsgehen"],
	},
	{
		form: "überein-",
		en: "in accord / matching / agreeing",
		ru: "в согласии, в соответствии",
		detailEn:
			"Marks agreement, matching, or reaching an accord between parties.",
		detailRu:
			"Обозначает совпадение, согласие или достижение договорённости.",
		parts: [p("über-"), p("ein-")],
		examples: ["übereinstimmen", "übereinkommen"],
	},
	{
		form: "überhand-",
		en: "out of hand / excessive",
		ru: "через край, чрезмерно",
		detailEn:
			"Bound particle expressing getting out of hand or proliferating excessively.",
		detailRu:
			"Связанная частица со значением чрезмерного разрастания и выхода из-под контроля.",
		parts: [p("über-")],
		examples: ["überhandnehmen"],
	},
	{
		form: "übereinander-",
		en: "one on top of another / layered",
		ru: "друг на друга, слоями",
		detailEn: "Marks stacking or layering vertically one atop another.",
		detailRu: "Обозначает наложение или укладку слоями друг на друга.",
		parts: [p("über-")],
		examples: ["übereinanderlegen", "übereinanderliegen"],
	},
	{
		form: "umher-",
		en: "about / wandering around",
		ru: "вокруг, туда-сюда, вразброс",
		detailEn:
			"Slightly more literary counterpart of herum- for wandering or glancing around.",
		detailRu:
			"Более книжный вариант herum- для блуждания или оглядывания вокруг.",
		parts: [p("um-"), p("her-")],
		examples: ["umherirren", "umherziehen", "umherblicken"],
	},
	{
		form: "umhin-",
		en: "around / avoiding (fixed idiom)",
		ru: "миновать (устойчивый оборот)",
		detailEn:
			"Bound particle occurring in negated idioms expressing that one cannot help doing something.",
		detailRu:
			"Связанная частица в отрицательных оборотах со значением невозможности избежать действия.",
		parts: [p("um-"), p("hin-")],
		examples: ["umhinkönnen"],
	},
	{
		form: "voneinander-",
		en: "from one another / apart",
		ru: "друг от друга",
		detailEn:
			"Marks separating, parting, or pulling two items apart from one another.",
		detailRu:
			"Обозначает разъединение, расставание или удаление друг от друга.",
		examples: ["voneinanderreißen", "voneinandergehen"],
	},
	{
		form: "vorlieb-",
		en: "making do / settling for",
		ru: "довольствоваться тем, что есть",
		detailEn:
			"Bound particle expressing making do with or settling for what is available.",
		detailRu:
			"Связанная частица со значением довольствования тем, что имеется.",
		parts: [p("vor-")],
		examples: ["vorliebnehmen"],
	},
	{
		form: "vornüber-",
		en: "forward / headlong",
		ru: "вперёд, ничком",
		detailEn: "Marks pitching, leaning, or toppling forward.",
		detailRu: "Обозначает наклон, выпад или падение вперёд.",
		parts: [p("vor-"), p("über-")],
		examples: ["vornüberfallen", "vornüberbeugen"],
	},
	{
		form: "vorüber-",
		en: "past / by / passing over (literary)",
		ru: "мимо, проходя (книжн.)",
		detailEn:
			"Literary counterpart of vorbei- expressing passing by or moving past.",
		detailRu: "Книжный синоним vorbei-, обозначающий прохождение мимо.",
		parts: [p("vor-"), p("über-")],
		examples: ["vorübergehen", "vorüberziehen", "vorüberfahren"],
	},
	{
		form: "vorwärts-",
		en: "forward / onward",
		ru: "вперёд, поступательно",
		detailEn:
			"Directional particle expressing moving forward, advancing, or pushing ahead.",
		detailRu:
			"Направительная частица поступательного движения вперёд или прогресса.",
		parts: [p("vor-"), s("-wärts")],
		examples: ["vorwärtsgehen", "vorwärtskommen", "vorwärtsbringen"],
	},
	{
		form: "vorweg-",
		en: "ahead / anticipating / preempting",
		ru: "наперёд, предвосхищая",
		detailEn:
			"Marks anticipating, stating in advance, or preempting something ahead of time.",
		detailRu: "Обозначает предвосхищение, оговорку заранее или опережение.",
		parts: [p("vor-"), p("weg-")],
		examples: ["vorwegnehmen", "vorwegschicken"],
	},
	{
		form: "vonstatten-",
		en: "underway / proceeding",
		ru: "в ход, продвигаться",
		detailEn:
			"Formal particle expressing proceeding smoothly or getting underway.",
		detailRu:
			"Книжная частица со значением хода дела или плавного протекания процесса.",
		examples: ["vonstattengehen"],
	},
	{
		form: "zueinander-",
		en: "toward one another",
		ru: "друг к другу",
		detailEn:
			"Marks mutual approach, finding connection, or fitting well together.",
		detailRu:
			"Обозначает сближение, взаимное тяготение или соответствие друг другу.",
		parts: [p("zu-")],
		examples: ["zueinanderfinden", "zueinanderpassen"],
	},
	{
		form: "zugute-",
		en: "to the benefit / in favor of",
		ru: "на пользу, в зачёт",
		detailEn:
			"Bound particle expressing benefiting someone or crediting something in their favor.",
		detailRu: "Связанная частица со значением пользы или зачёта в заслугу.",
		parts: [p("zu-")],
		examples: ["zugutekommen", "zugutehalten"],
	},
	{
		form: "zuvor-",
		en: "beforehand / beating someone to it",
		ru: "прежде, опережая",
		detailEn:
			"Marks forestalling, anticipating, or getting ahead of someone.",
		detailRu: "Обозначает опережение или предупредительность.",
		parts: [p("zu-"), p("vor-")],
		examples: ["zuvorkommen"],
	},
	{
		form: "zunichte-",
		en: "to naught / ruined / foiled",
		ru: "насмарку, в ничто",
		detailEn:
			"Bound particle expressing ruining, foiling, or coming to naught.",
		detailRu: "Связанная частица со значением сведения на нет или краха.",
		parts: [p("zu-")],
		examples: ["zunichtemachen", "zunichtewerden"],
	},
	{
		form: "zustatten-",
		en: "in handy / useful",
		ru: "кстати, на руку",
		detailEn:
			"Bound particle expressing coming in handy or standing in good stead.",
		detailRu: "Связанная частица со значением своевременной пользы.",
		parts: [p("zu-")],
		examples: ["zustattenkommen"],
	},
	{
		form: "zuteil-",
		en: "allotted / bestowed upon",
		ru: "в удел, выпадать на долю",
		detailEn:
			"Formal particle expressing being bestowed upon or falling to someone's lot.",
		detailRu:
			"Книжная частица со значением выпадения на долю или наделения.",
		parts: [p("zu-")],
		examples: ["zuteilwerden"],
	},
	{
		form: "zuwider-",
		en: "contrary to / violating",
		ru: "вопреки, наперекор",
		detailEn:
			"Formal particle expressing acting contrary to, violating, or running counter to a rule.",
		detailRu:
			"Книжная частица со значением действия вопреки или противоречия правилу.",
		parts: [p("zu-"), p("wider-")],
		examples: ["zuwiderhandeln", "zuwiderlaufen"],
	},
];
