import {
	type CompoundParticleSpec,
	p,
	s,
} from "./morpheme-catalog-compound-spec.js";

export const compoundParticleSpecsPart1: readonly CompoundParticleSpec[] = [
	// ── High-frequency compound & directional particles (core) ──
	{
		form: "auseinander-",
		tier: "core",
		en: "apart / asunder / separately",
		ru: "врозь, порознь, в разные стороны",
		detailEn:
			"Marks separation, taking things apart, telling apart, or engaging closely with a topic.",
		detailRu:
			"Обозначает разделение, разбор на части, различение или детальное рассмотрение.",
		parts: [p("aus-")],
		examples: [
			"auseinandersetzen",
			"auseinandergehen",
			"auseinanderhalten",
		],
	},
	{
		form: "dabei-",
		tier: "core",
		en: "present / along / involved",
		ru: "при этом, рядом, при участии",
		detailEn:
			"Signals being present at an event, sticking with an activity, or keeping something on hand.",
		detailRu: "Обозначает присутствие, участие или наличие при себе.",
		parts: [p("da-"), p("bei-")],
		examples: ["dabeisein", "dabeibleiben", "dabeihaben"],
	},
	{
		form: "dazu-",
		tier: "core",
		en: "in addition / joining in / belonging to",
		ru: "к этому, вдобавок, впридачу",
		detailEn:
			"Marks adding onto something, belonging to a set, or joining a group.",
		detailRu:
			"Обозначает добавление, принадлежность или присоединение к чему-либо.",
		parts: [p("da-"), p("zu-")],
		examples: ["dazugehören", "dazukommen", "dazusagen"],
	},
	{
		form: "davon-",
		tier: "core",
		en: "away / off / escaping with",
		ru: "прочь, в сторону, с собой",
		detailEn:
			"Marks escaping, running away, or coming away with an outcome.",
		detailRu: "Обозначает бегство, уход прочь или исход ситуации.",
		parts: [p("da-")],
		examples: ["davonkommen", "davonlaufen", "davontragen"],
	},
	{
		form: "dran-",
		tier: "core",
		en: "on it / next in turn (colloquial for daran-)",
		ru: "за дело / на очереди (разг. от daran-)",
		detailEn:
			"Colloquial shorthand of daran- for sticking with something or being next in turn.",
		detailRu:
			"Разговорный вариант daran-: держаться цели или дождаться своей очереди.",
		parts: [p("dar-"), p("an-")],
		examples: ["dranbleiben", "drankommen", "drangeben"],
	},
	{
		form: "drauf-",
		tier: "core",
		en: "onto / paying extra / perishing (colloquial for darauf-)",
		ru: "сверх / наверх (разг. от darauf-)",
		detailEn:
			"Colloquial shorthand of darauf- in verbs of adding extra, paying out, or being used up.",
		detailRu:
			"Разговорный вариант darauf- в глаголах доплаты, расходования или добавления сверху.",
		parts: [p("dar-"), p("auf-")],
		examples: ["draufgehen", "draufzahlen", "drauflegen"],
	},
	{
		form: "heraus-",
		tier: "core",
		en: "out toward the speaker / discovering",
		ru: "наружу (к говорящему) / выяснение",
		detailEn:
			"Expresses outward motion toward the speaker, publishing, or uncovering and discovering.",
		detailRu:
			"Выражает движение наружу к говорящему, издание или выявление сути.",
		parts: [p("her-"), p("aus-")],
		examples: [
			"herausfinden",
			"herauskommen",
			"herausgeben",
			"herausstellen",
		],
	},
	{
		form: "herein-",
		tier: "core",
		en: "in toward the speaker / entering",
		ru: "внутрь (к говорящему)",
		detailEn:
			"Expresses inward motion toward the speaker or, figuratively, falling for a trick.",
		detailRu:
			"Выражает движение внутрь к говорящему либо, переносно, попадание впросак.",
		parts: [p("her-"), p("ein-")],
		examples: ["hereinkommen", "hereinlassen", "hereinfallen"],
	},
	{
		form: "herum-",
		tier: "core",
		en: "around / about (often aimlessly)",
		ru: "вокруг, кругом, без цели",
		detailEn:
			"Marks circular motion around a point or aimless, unhurried activity.",
		detailRu:
			"Обозначает движение по кругу или бесцельное, неспешное занятие.",
		parts: [p("her-"), p("um-")],
		examples: ["herumlaufen", "herumstehen", "herumsitzen", "herumkommen"],
	},
	{
		form: "herunter-",
		tier: "core",
		en: "down toward the speaker / downloading",
		ru: "вниз (к говорящему) / скачивание",
		detailEn:
			"Marks downward motion toward the speaker, lowering, declining, or downloading.",
		detailRu:
			"Обозначает движение вниз к говорящему, снижение или скачивание.",
		parts: [p("her-"), p("unter-")],
		examples: ["herunterladen", "herunterfallen", "herunterkommen"],
	},
	{
		form: "hervor-",
		tier: "core",
		en: "forth / out into prominence / highlighting",
		ru: "наружу, вперёд, выделение",
		detailEn:
			"Marks emerging into view, highlighting prominently, or provoking a reaction.",
		detailRu:
			"Обозначает появление на виду, подчёркивание или вызов реакции.",
		parts: [p("her-"), p("vor-")],
		examples: ["hervorheben", "hervorrufen", "hervorgehen"],
	},
	{
		form: "hinaus-",
		tier: "core",
		en: "out away from the speaker / beyond",
		ru: "наружу (от говорящего) / за пределы",
		detailEn:
			"Marks outward movement away from the speaker, expelling, or extending beyond a limit.",
		detailRu:
			"Обозначает движение наружу от говорящего, выдворение или выход за пределы.",
		parts: [p("hin-"), p("aus-")],
		examples: ["hinausgehen", "hinauslaufen", "hinauswerfen"],
	},
	{
		form: "hinein-",
		tier: "core",
		en: "in / into (away from the speaker)",
		ru: "внутрь (от говорящего)",
		detailEn:
			"Marks inward movement away from the speaker or stepping into a situation.",
		detailRu:
			"Обозначает движение внутрь от говорящего или вхождение в ситуацию.",
		parts: [p("hin-"), p("ein-")],
		examples: ["hineingehen", "hineinversetzen", "hineinfallen"],
	},
	{
		form: "hinzu-",
		tier: "core",
		en: "in addition / adding onto",
		ru: "к этому, добавление",
		detailEn:
			"Formal particle expressing adding something extra, joining, or calling in for consultation.",
		detailRu:
			"Книжная частица добавления, присоединения или привлечения к делу.",
		parts: [p("hin-"), p("zu-")],
		examples: ["hinzufügen", "hinzukommen", "hinzuziehen"],
	},
	{
		form: "raus-",
		tier: "core",
		en: "out (spoken shorthand for heraus-/hinaus-)",
		ru: "наружу (разг. от heraus-/hinaus-)",
		detailEn:
			"Spoken German umbrella shorthand replacing both heraus- and hinaus-.",
		detailRu:
			"Разговорная стяжённая форма, объединяющая heraus- и hinaus-.",
		parts: [p("aus-")],
		examples: ["rausgehen", "rausfliegen", "rausfinden"],
	},
	{
		form: "rein-",
		tier: "core",
		en: "in / into (spoken shorthand for herein-/hinein-)",
		ru: "внутрь (разг. от herein-/hinein-)",
		detailEn: "Spoken German shorthand replacing both herein- and hinein-.",
		detailRu:
			"Разговорная стяжённая форма, объединяющая herein- и hinein-.",
		parts: [p("ein-")],
		examples: ["reinkommen", "reinpassen", "reinfallen"],
	},
	{
		form: "rum-",
		tier: "core",
		en: "around (spoken shorthand for herum-)",
		ru: "вокруг (разг. от herum-)",
		detailEn:
			"Colloquial shorthand for herum- in everyday motion and activity verbs.",
		detailRu:
			"Разговорная форма от herum- в повседневных глаголах движения и занятий.",
		parts: [p("um-")],
		examples: ["rumkriegen", "rumlaufen", "rumhängen"],
	},
	{
		form: "runter-",
		tier: "core",
		en: "down (spoken shorthand for herunter-/hinunter-)",
		ru: "вниз (разг. от herunter-/hinunter-)",
		detailEn: "Spoken shorthand replacing both herunter- and hinunter-.",
		detailRu: "Разговорная форма, объединяющая herunter- и hinunter-.",
		parts: [p("unter-")],
		examples: ["runterladen", "runterfallen", "runterkommen"],
	},
	{
		form: "voran-",
		tier: "core",
		en: "ahead / forward / progressing",
		ru: "вперёд, продвижение",
		detailEn: "Marks forward progress, making headway, or leading ahead.",
		detailRu: "Обозначает продвижение вперёд, прогресс или лидерство.",
		parts: [p("vor-"), p("an-")],
		examples: ["vorankommen", "voranbringen", "vorangehen"],
	},
	{
		form: "voraus-",
		tier: "core",
		en: "ahead / in advance / presupposing",
		ru: "вперёд, заранее, предпосылка",
		detailEn:
			"Signals moving ahead, predicting, or presupposing a condition in advance.",
		detailRu:
			"Указывает на опережение, прогноз или необходимую предпосылку заранее.",
		parts: [p("vor-"), p("aus-")],
		examples: ["voraussetzen", "voraussagen", "voraussehen"],
	},
	{
		form: "vorbei-",
		tier: "core",
		en: "past / by / dropping in / over",
		ru: "мимо, зайти по пути, позади",
		detailEn:
			"Marks passing by, moving past, or dropping in briefly on the way.",
		detailRu: "Обозначает движение мимо или короткий визит по пути.",
		parts: [p("vor-"), p("bei-")],
		examples: ["vorbeikommen", "vorbeigehen", "vorbeischauen"],
	},
	{
		form: "vorher-",
		tier: "core",
		en: "beforehand / in advance / forecasting",
		ru: "заранее, предварительно",
		detailEn:
			"Places an action, forecast, or determination ahead of a future event.",
		detailRu:
			"Обозначает предвидение, предсказание или предопределение заранее.",
		parts: [p("vor-"), p("her-")],
		examples: ["vorhersagen", "vorhersehen", "vorherbestimmen"],
	},
	{
		form: "zurecht-",
		tier: "core",
		en: "into order / coping / finding one's way",
		ru: "в порядок, справляться, ориентироваться",
		detailEn:
			"Marks arranging into proper order, coping, finding one's bearings, or reprimanding.",
		detailRu:
			"Обозначает наведение порядка, ориентацию, умение справляться или выговор.",
		parts: [p("zu-")],
		examples: ["zurechtkommen", "zurechtfinden", "zurechtweisen"],
	},

	// ── Remaining compound & specialized particles (`catalogTier: "compound"`) ──
	{
		form: "abhanden-",
		en: "missing / lost",
		ru: "потеряться, пропасть",
		detailEn: "Bound particle expressing going missing or getting lost.",
		detailRu: "Связанная частица со значением пропажи или утраты.",
		parts: [p("ab-")],
		examples: ["abhandenkommen"],
	},
	{
		form: "abwärts-",
		en: "downward / downhill",
		ru: "вниз, под уклон",
		detailEn:
			"Directional particle expressing downward movement or decline.",
		detailRu: "Направительная частица движения вниз или спада.",
		parts: [p("ab-"), s("-wärts")],
		examples: ["abwärtsgehen", "abwärtsfahren"],
	},
	{
		form: "aneinander-",
		en: "against / next to one another",
		ru: "друг к другу, рядом, впритык",
		detailEn:
			"Marks mutual contact, clashing, or lining up next to one another.",
		detailRu:
			"Обозначает соприкосновение, столкновение или примыкание друг к другу.",
		parts: [p("an-")],
		examples: ["aneinandergeraten", "aneinanderreihen"],
	},
	{
		form: "anheim-",
		en: "over to / falling prey to (elevated)",
		ru: "во власть, на усмотрение (книжн.)",
		detailEn:
			"Formal particle expressing falling victim to something or leaving a matter to someone's discretion.",
		detailRu:
			"Книжная частица со значением попадания во власть чего-либо или оставления на усмотрение.",
		parts: [p("an-"), p("heim-")],
		examples: ["anheimfallen", "anheimstellen"],
	},
	{
		form: "aufeinander-",
		en: "upon / into one another",
		ru: "друг на друга, навстречу друг другу",
		detailEn:
			"Marks meeting, colliding, following in sequence, or stacking upon one another.",
		detailRu:
			"Обозначает встречу, столкновение, следование подряд или наложение друг на друга.",
		parts: [p("auf-")],
		examples: ["aufeinandertreffen", "aufeinanderfolgen"],
	},
	{
		form: "aufwärts-",
		en: "upward / uphill",
		ru: "вверх, в гору",
		detailEn:
			"Directional particle expressing rising, climbing, or improving.",
		detailRu: "Направительная частица движения вверх или подъёма.",
		parts: [p("auf-"), s("-wärts")],
		examples: ["aufwärtsgehen", "aufwärtssteigen"],
	},
	{
		form: "beieinander-",
		en: "together / close by one another",
		ru: "вместе, рядом друг с другом",
		detailEn: "Marks being or remaining close together in one place.",
		detailRu: "Обозначает пребывание вместе рядом друг с другом.",
		parts: [p("bei-")],
		examples: ["beieinandersitzen", "beieinanderbleiben"],
	},
	{
		form: "beisammen-",
		en: "together / assembled",
		ru: "вместе, в сборе",
		detailEn:
			"Marks gathering, sitting, or holding things together in one group.",
		detailRu: "Обозначает сбор вместе или удержание воедино.",
		parts: [p("bei-")],
		examples: ["beisammensitzen", "beisammenhalten"],
	},
	{
		form: "beiseite-",
		en: "aside / out of the way",
		ru: "в сторону, про запас",
		detailEn:
			"Marks setting aside, pushing out of the way, removing, or stepping aside.",
		detailRu:
			"Обозначает откладывание в сторону, отстранение или шаг в сторону.",
		parts: [p("bei-")],
		examples: ["beiseitelegen", "beiseiteschieben", "beiseitetreten"],
	},
];
