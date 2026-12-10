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
		detailEn:
			"Marks linear succession one behind the next (hintereinandergehen, hintereinanderreihen).",
		detailRu:
			"Движение или расположение гуськом, подряд (hintereinandergehen).",
		parts: [p("hinter-")],
		examples: ["hintereinandergehen", "hintereinanderreihen"],
	},
	{
		form: "hinterher-",
		en: "behind / after / chasing / catching up",
		ru: "вслед, вдогонку, позади",
		detailEn:
			"Following behind, lagging, or chasing after (hinterherlaufen, hinterherhinken, hinterherkommen).",
		detailRu:
			"Бег вдогонку, отставание или следование (hinterherlaufen, hinterherhinken).",
		parts: [p("hinter-"), p("her-")],
		examples: ["hinterherlaufen", "hinterherhinken", "hinterherkommen"],
	},
	{
		form: "hinüber-",
		en: "over / across (away from the speaker)",
		ru: "через, на ту сторону (от говорящего)",
		detailEn:
			"Crossing over away from the speaker (hinübergehen, hinüberschauen, hinüberretten).",
		detailRu:
			"Переход на другую сторону от говорящего (hinübergehen, hinüberschauen).",
		parts: [p("hin-"), p("über-")],
		examples: ["hinübergehen", "hinüberschauen"],
	},
	{
		form: "hinunter-",
		en: "down (away from the speaker)",
		ru: "вниз (от говорящего)",
		detailEn:
			"Downward motion away from the speaker (hinuntergehen, hinunterschlucken, hinunterfallen).",
		detailRu:
			"Движение вниз от говорящего (hinuntergehen, hinunterschlucken).",
		parts: [p("hin-"), p("unter-")],
		examples: ["hinuntergehen", "hinunterschlucken", "hinunterfallen"],
	},
	{
		form: "hinweg-",
		en: "away over / brushing past / overcoming",
		ru: "поверх, мимо, преодоление",
		detailEn:
			"Marks overlooking, getting over, or passing beyond (hinwegsehen, hinwegkommen, hinwegtäuschen).",
		detailRu:
			"Закрывать глаза, преодолевать или переступать (hinwegsehen, hinwegkommen).",
		parts: [p("hin-"), p("weg-")],
		examples: ["hinwegsehen", "hinwegkommen", "hinwegtäuschen"],
	},
	{
		form: "ineinander-",
		en: "into one another / interlocking",
		ru: "друг в друга, переплетаясь",
		detailEn:
			"Marks interlocking, merging, or nesting (ineinandergreifen, ineinanderfließen).",
		detailRu:
			"Взаимное сцепление, слияние (ineinandergreifen, ineinanderfließen).",
		parts: [p("ein-")],
		examples: ["ineinandergreifen", "ineinanderfließen"],
	},
	{
		form: "nebeneinander-",
		en: "side by side / alongside each other",
		ru: "рядом друг с другом, бок о бок",
		detailEn:
			"Marks placing or existing side by side (nebeneinanderstellen, nebeneinanderliegen).",
		detailRu:
			"Расположение бок о бок, рядом (nebeneinanderstellen, nebeneinanderliegen).",
		examples: ["nebeneinanderstellen", "nebeneinanderliegen"],
	},
	{
		form: "nebenher-",
		en: "alongside / on the side",
		ru: "рядом, попутно, заодно",
		detailEn:
			"Marks walking alongside or running on the side (nebenhergehen, nebenherlaufen).",
		detailRu:
			"Движение рядом или параллельное течение (nebenhergehen, nebenherlaufen).",
		parts: [p("her-")],
		examples: ["nebenhergehen", "nebenherlaufen"],
	},
	{
		form: "ran-",
		en: "close up / getting at (spoken for heran-)",
		ru: "вплотную, в ход (разг. от heran-)",
		detailEn:
			"Spoken shorthand for heran- (rankommen, rangehen, ranmachen).",
		detailRu: "Разговорная форма от heran- (rankommen, rangehen).",
		parts: [p("an-")],
		examples: ["rankommen", "rangehen", "ranmachen"],
	},
	{
		form: "rauf-",
		en: "up (spoken shorthand for herauf-/hinauf-)",
		ru: "вверх (разг. от herauf-/hinauf-)",
		detailEn:
			"Spoken shorthand for herauf- and hinauf- (raufgehen, raufklettern).",
		detailRu:
			"Разговорная форма от herauf-/hinauf- (raufgehen, raufklettern).",
		parts: [p("auf-")],
		examples: ["raufgehen", "raufklettern"],
	},
	{
		form: "rüber-",
		en: "over / across (spoken for herüber-/hinüber-)",
		ru: "на другую сторону (разг. от herüber-/hinüber-)",
		detailEn:
			"Spoken shorthand for herüber-/hinüber- (rüberkommen, rüberbringen 'get across').",
		detailRu:
			"Разговорная форма от herüber-/hinüber- (rüberkommen, rüberbringen).",
		parts: [p("über-")],
		examples: ["rüberkommen", "rüberbringen"],
	},
	{
		form: "rückwärts-",
		en: "backward / in reverse",
		ru: "назад, задом наперёд",
		detailEn:
			"Directional particle for moving in reverse (rückwärtsfahren, rückwärtsgehen, rückwärtseinparken).",
		detailRu:
			"Движение назад, задним ходом (rückwärtsfahren, rückwärtsgehen).",
		parts: [s("-wärts")],
		examples: ["rückwärtsfahren", "rückwärtsgehen"],
	},
	{
		form: "überein-",
		en: "in accord / matching / agreeing",
		ru: "в согласии, в соответствии",
		detailEn:
			"Marks agreement or correspondence (übereinstimmen 'agree/match', übereinkommen 'reach agreement').",
		detailRu:
			"Совпадение или договорённость (übereinstimmen, übereinkommen).",
		parts: [p("über-"), p("ein-")],
		examples: ["übereinstimmen", "übereinkommen"],
	},
	{
		form: "überhand-",
		en: "out of hand / excessive",
		ru: "через край, чрезмерно",
		detailEn: "Used in überhandnehmen ('get out of hand, proliferate').",
		detailRu:
			"Встречается в überhandnehmen («брать верх, принимать угрожающие масштабы»).",
		parts: [p("über-")],
		examples: ["überhandnehmen"],
	},
	{
		form: "übereinander-",
		en: "one on top of another / layered",
		ru: "друг на друга, слоями",
		detailEn:
			"Marks stacking or layering vertically (übereinanderlegen, übereinanderliegen).",
		detailRu:
			"Наложение друг на друга (übereinanderlegen, übereinanderliegen).",
		parts: [p("über-")],
		examples: ["übereinanderlegen", "übereinanderliegen"],
	},
	{
		form: "umher-",
		en: "about / wandering around",
		ru: "вокруг, туда-сюда, вразброс",
		detailEn:
			"Slightly more literary counterpart of herum- (umherirren, umherziehen, umherblicken).",
		detailRu:
			"Более книжный вариант herum- (umherirren, umherziehen, umherblicken).",
		parts: [p("um-"), p("her-")],
		examples: ["umherirren", "umherziehen", "umherblicken"],
	},
	{
		form: "umhin-",
		en: "around / avoiding (fixed idiom)",
		ru: "миновать (устойчивый оборот)",
		detailEn:
			"Used in the fixed negative expression nicht umhinkönnen ('cannot help but').",
		detailRu:
			"Употребляется в обороте nicht umhinkönnen («не мочь не сделать»).",
		parts: [p("um-"), p("hin-")],
		examples: ["umhinkönnen"],
	},
	{
		form: "voneinander-",
		en: "from one another / apart",
		ru: "друг от друга",
		detailEn:
			"Marks separating or pulling apart two items (voneinanderreißen, voneinandergehen).",
		detailRu:
			"Разъединение или удаление друг от друга (voneinanderreißen).",
		examples: ["voneinanderreißen", "voneinandergehen"],
	},
	{
		form: "vorlieb-",
		en: "making do / settling for",
		ru: "довольствоваться тем, что есть",
		detailEn: "Used in vorliebnehmen ('make do with, settle for').",
		detailRu: "Встречается в vorliebnehmen («довольствоваться чем-либо»).",
		parts: [p("vor-")],
		examples: ["vorliebnehmen"],
	},
	{
		form: "vornüber-",
		en: "forward / headlong",
		ru: "вперёд, ничком",
		detailEn:
			"Marks pitching or leaning over forward (vornüberfallen, vornüberbeugen).",
		detailRu: "Наклон или падение вперёд (vornüberfallen, vornüberbeugen).",
		parts: [p("vor-"), p("über-")],
		examples: ["vornüberfallen", "vornüberbeugen"],
	},
	{
		form: "vorüber-",
		en: "past / by / passing over (literary)",
		ru: "мимо, проходя (книжн.)",
		detailEn:
			"Literary counterpart of vorbei- (vorübergehen, vorüberziehen, vorüberfahren).",
		detailRu: "Книжный синоним vorbei- (vorübergehen, vorüberziehen).",
		parts: [p("vor-"), p("über-")],
		examples: ["vorübergehen", "vorüberziehen", "vorüberfahren"],
	},
	{
		form: "vorwärts-",
		en: "forward / onward",
		ru: "вперёд, поступательно",
		detailEn:
			"Directional particle for moving or pushing ahead (vorwärtsgehen, vorwärtskommen, vorwärtsbringen).",
		detailRu:
			"Движение вперёд или прогресс (vorwärtsgehen, vorwärtskommen).",
		parts: [p("vor-"), s("-wärts")],
		examples: ["vorwärtsgehen", "vorwärtskommen", "vorwärtsbringen"],
	},
	{
		form: "vorweg-",
		en: "ahead / anticipating / preempting",
		ru: "наперёд, предвосхищая",
		detailEn:
			"Marks anticipating or doing something ahead of time (vorwegnehmen, vorwegschicken).",
		detailRu:
			"Предвосхищение или опережение (vorwegnehmen, vorwegschicken).",
		parts: [p("vor-"), p("weg-")],
		examples: ["vorwegnehmen", "vorwegschicken"],
	},
	{
		form: "vonstatten-",
		en: "underway / proceeding",
		ru: "в ход, продвигаться",
		detailEn:
			"Formal particle in vonstattengehen ('proceed, take place smoothly').",
		detailRu:
			"Книжная частица в vonstattengehen («проходить, идти своим чередом»).",
		examples: ["vonstattengehen"],
	},
	{
		form: "zueinander-",
		en: "toward one another",
		ru: "друг к другу",
		detailEn:
			"Marks mutual approach or connection (zueinanderfinden, zueinanderpassen).",
		detailRu:
			"Сближение или соответствие друг другу (zueinanderfinden, zueinanderpassen).",
		parts: [p("zu-")],
		examples: ["zueinanderfinden", "zueinanderpassen"],
	},
	{
		form: "zugute-",
		en: "to the benefit / in favor of",
		ru: "на пользу, в зачёт",
		detailEn:
			"Used in zugutekommen ('benefit') and zugutehalten ('credit someone for').",
		detailRu:
			"Встречается в zugutekommen («идти на пользу») и zugutehalten («ставить в заслугу»).",
		parts: [p("zu-")],
		examples: ["zugutekommen", "zugutehalten"],
	},
	{
		form: "zuvor-",
		en: "beforehand / beating someone to it",
		ru: "прежде, опережая",
		detailEn:
			"Marks forestalling or anticipating (zuvorkommen 'forestall/anticipate').",
		detailRu: "Опережение или предупредительность (zuvorkommen).",
		parts: [p("zu-"), p("vor-")],
		examples: ["zuvorkommen"],
	},
	{
		form: "zunichte-",
		en: "to naught / ruined / foiled",
		ru: "насмарку, в ничто",
		detailEn:
			"Used in zunichtemachen ('ruin, foil') and zunichtewerden ('come to naught').",
		detailRu: "Встречается в zunichtemachen («свести на нет, разрушить»).",
		parts: [p("zu-")],
		examples: ["zunichtemachen", "zunichtewerden"],
	},
	{
		form: "zustatten-",
		en: "in handy / useful",
		ru: "кстати, на руку",
		detailEn:
			"Used in zustattenkommen ('come in handy, stand in good stead').",
		detailRu: "Встречается в zustattenkommen («прийтись кстати»).",
		parts: [p("zu-")],
		examples: ["zustattenkommen"],
	},
	{
		form: "zuteil-",
		en: "allotted / bestowed upon",
		ru: "в удел, выпадать на долю",
		detailEn:
			"Formal particle in zuteilwerden ('be bestowed upon, fall to someone's lot').",
		detailRu:
			"Книжная частица в zuteilwerden («выпадать на долю, доставаться»).",
		parts: [p("zu-")],
		examples: ["zuteilwerden"],
	},
	{
		form: "zuwider-",
		en: "contrary to / violating",
		ru: "вопреки, наперекор",
		detailEn:
			"Formal particle in zuwiderhandeln ('act contrary to, contravene') and zuwiderlaufen ('run counter to').",
		detailRu:
			"Книжная частица в zuwiderhandeln («действовать вопреки») и zuwiderlaufen.",
		parts: [p("zu-"), p("wider-")],
		examples: ["zuwiderhandeln", "zuwiderlaufen"],
	},
];
