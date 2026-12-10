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
			"Marks separation, taking apart, or engaging closely with a topic (sich auseinandersetzen, auseinandergehen).",
		detailRu:
			"Обозначает разделение, разбор на части или детальное рассмотрение (sich auseinandersetzen, auseinandergehen).",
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
			"Signals being present at an event or keeping something on hand (dabeisein, dabeibleiben, dabeihaben).",
		detailRu:
			"Обозначает присутствие или участие (dabeisein, dabeibleiben, dabeihaben).",
		parts: [p("da-"), p("bei-")],
		examples: ["dabeisein", "dabeibleiben", "dabeihaben"],
	},
	{
		form: "dazu-",
		tier: "core",
		en: "in addition / joining in / belonging to",
		ru: "к этому, вдобавок, впридачу",
		detailEn:
			"Marks adding onto something or joining a group (dazugehören, dazukommen, dazulegen).",
		detailRu:
			"Обозначает добавление или присоединение (dazugehören, dazukommen).",
		parts: [p("da-"), p("zu-")],
		examples: ["dazugehören", "dazukommen", "dazusagen"],
	},
	{
		form: "davon-",
		tier: "core",
		en: "away / off / escaping with",
		ru: "прочь, в сторону, с собой",
		detailEn:
			"Marks escaping, running away, or getting away with an outcome (davonkommen, davonlaufen, davontragen).",
		detailRu:
			"Обозначает бегство, уход или исход (davonkommen, davonlaufen, davontragen).",
		parts: [p("da-")],
		examples: ["davonkommen", "davonlaufen", "davontragen"],
	},
	{
		form: "dran-",
		tier: "core",
		en: "on it / next in turn (colloquial for daran-)",
		ru: "за дело / на очереди (разг. от daran-)",
		detailEn:
			"Colloquial shorthand particle for sticking with something or being next in turn (dranbleiben, drankommen).",
		detailRu:
			"Разговорный вариант daran- (dranbleiben «не сдаваться», drankommen «дождаться очереди»).",
		parts: [p("dar-"), p("an-")],
		examples: ["dranbleiben", "drankommen", "drangeben"],
	},
	{
		form: "drauf-",
		tier: "core",
		en: "onto / paying extra / perishing (colloquial for darauf-)",
		ru: "сверх / наверх (разг. от darauf-)",
		detailEn:
			"Colloquial shorthand of darauf- in fixed verbs (draufgehen 'perish/be used up', draufzahlen 'pay extra').",
		detailRu:
			"Разговорный вариант darauf- в устойчивых глаголах (draufgehen, draufzahlen).",
		parts: [p("dar-"), p("auf-")],
		examples: ["draufgehen", "draufzahlen", "drauflegen"],
	},
	{
		form: "heraus-",
		tier: "core",
		en: "out toward the speaker / discovering",
		ru: "наружу (к говорящему) / выяснение",
		detailEn:
			"Outward motion toward the speaker or uncovering something (herausfinden, herauskommen, herausgeben).",
		detailRu:
			"Движение наружу к говорящему или выявление (herausfinden, herauskommen, herausgeben).",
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
			"Inward motion toward the speaker (hereinkommen, hereinlassen) or falling for a trick (hereinfallen).",
		detailRu:
			"Движение внутрь к говорящему (hereinkommen, hereinlassen) или обман (hereinfallen).",
		parts: [p("her-"), p("ein-")],
		examples: ["hereinkommen", "hereinlassen", "hereinfallen"],
	},
	{
		form: "herum-",
		tier: "core",
		en: "around / about (often aimlessly)",
		ru: "вокруг, кругом, без цели",
		detailEn:
			"Marks circular motion or aimless, leisurely activity (herumlaufen, herumsitzen, herumstehen).",
		detailRu:
			"Обозначает движение вокруг или бесцельное занятие (herumlaufen, herumsitzen).",
		parts: [p("her-"), p("um-")],
		examples: ["herumlaufen", "herumstehen", "herumsitzen", "herumkommen"],
	},
	{
		form: "herunter-",
		tier: "core",
		en: "down toward the speaker / downloading",
		ru: "вниз (к говорящему) / скачивание",
		detailEn:
			"Downward motion toward the speaker, lowering, or downloading (herunterladen, herunterkommen, herunterfallen).",
		detailRu:
			"Движение вниз к говорящему, снижение или загрузка (herunterladen, herunterfallen).",
		parts: [p("her-"), p("unter-")],
		examples: ["herunterladen", "herunterfallen", "herunterkommen"],
	},
	{
		form: "hervor-",
		tier: "core",
		en: "forth / out into prominence / highlighting",
		ru: "наружу, вперёд, выделение",
		detailEn:
			"Marks emerging into view, highlighting, or causing (hervorheben, hervorrufen, hervorgehen).",
		detailRu:
			"Обозначает выделение, появление или вызов реакции (hervorheben, hervorrufen, hervorgehen).",
		parts: [p("her-"), p("vor-")],
		examples: ["hervorheben", "hervorrufen", "hervorgehen"],
	},
	{
		form: "hinaus-",
		tier: "core",
		en: "out away from the speaker / beyond",
		ru: "наружу (от говорящего) / за пределы",
		detailEn:
			"Outward movement away from the speaker or extending beyond (hinausgehen, hinauslaufen, hinauswerfen).",
		detailRu:
			"Движение наружу от говорящего или выход за пределы (hinausgehen, hinauslaufen).",
		parts: [p("hin-"), p("aus-")],
		examples: ["hinausgehen", "hinauslaufen", "hinauswerfen"],
	},
	{
		form: "hinein-",
		tier: "core",
		en: "in / into (away from the speaker)",
		ru: "внутрь (от говорящего)",
		detailEn:
			"Inward movement away from the speaker or entering a situation (hineingehen, hineinkommen, hineinversetzen).",
		detailRu:
			"Движение внутрь от говорящего (hineingehen, sich hineinversetzen).",
		parts: [p("hin-"), p("ein-")],
		examples: ["hineingehen", "hineinversetzen", "hineinfallen"],
	},
	{
		form: "hinzu-",
		tier: "core",
		en: "in addition / adding onto",
		ru: "к этому, добавление",
		detailEn:
			"Formal particle for adding something extra or joining (hinzufügen, hinzukommen, hinzuziehen).",
		detailRu:
			"Книжная частица добавления или присоединения (hinzufügen, hinzukommen).",
		parts: [p("hin-"), p("zu-")],
		examples: ["hinzufügen", "hinzukommen", "hinzuziehen"],
	},
	{
		form: "raus-",
		tier: "core",
		en: "out (spoken shorthand for heraus-/hinaus-)",
		ru: "наружу (разг. от heraus-/hinaus-)",
		detailEn:
			"Spoken German umbrella shorthand for heraus- and hinaus- (rausgehen, rausfliegen, rausfinden).",
		detailRu:
			"Разговорная стяжённая форма от heraus-/hinaus- (rausgehen, rausfliegen).",
		parts: [p("aus-")],
		examples: ["rausgehen", "rausfliegen", "rausfinden"],
	},
	{
		form: "rein-",
		tier: "core",
		en: "in / into (spoken shorthand for herein-/hinein-)",
		ru: "внутрь (разг. от herein-/hinein-)",
		detailEn:
			"Spoken German shorthand for herein- and hinein- (reinkommen, reinpassen, reinfallen).",
		detailRu:
			"Разговорная стяжённая форма от herein-/hinein- (reinkommen, reinpassen).",
		parts: [p("ein-")],
		examples: ["reinkommen", "reinpassen", "reinfallen"],
	},
	{
		form: "rum-",
		tier: "core",
		en: "around (spoken shorthand for herum-)",
		ru: "вокруг (разг. от herum-)",
		detailEn:
			"Colloquial shorthand for herum- in everyday verbs (rumlaufen, rumkriegen, rumhängen).",
		detailRu:
			"Разговорная форма от herum- (rumlaufen, rumkriegen, rumhängen).",
		parts: [p("um-")],
		examples: ["rumkriegen", "rumlaufen", "rumhängen"],
	},
	{
		form: "runter-",
		tier: "core",
		en: "down (spoken shorthand for herunter-/hinunter-)",
		ru: "вниз (разг. от herunter-/hinunter-)",
		detailEn:
			"Spoken shorthand for herunter- and hinunter- (runterladen, runterfallen, runterkommen).",
		detailRu:
			"Разговорная форма от herunter-/hinunter- (runterladen, runterfallen).",
		parts: [p("unter-")],
		examples: ["runterladen", "runterfallen", "runterkommen"],
	},
	{
		form: "voran-",
		tier: "core",
		en: "ahead / forward / progressing",
		ru: "вперёд, продвижение",
		detailEn:
			"Marks forward progress or leading ahead (vorankommen, voranbringen, vorangehen).",
		detailRu:
			"Обозначает продвижение вперёд (vorankommen, voranbringen, vorangehen).",
		parts: [p("vor-"), p("an-")],
		examples: ["vorankommen", "voranbringen", "vorangehen"],
	},
	{
		form: "voraus-",
		tier: "core",
		en: "ahead / in advance / presupposing",
		ru: "вперёд, заранее, предпосылка",
		detailEn:
			"Signals looking ahead, predicting, or requiring in advance (voraussetzen, voraussagen, voraussehen).",
		detailRu:
			"Указывает на опережение, прогноз или предпосылку (voraussetzen, voraussagen).",
		parts: [p("vor-"), p("aus-")],
		examples: ["voraussetzen", "voraussagen", "voraussehen"],
	},
	{
		form: "vorbei-",
		tier: "core",
		en: "past / by / dropping in / over",
		ru: "мимо, зайти по пути, позади",
		detailEn:
			"Marks passing by or dropping in for a visit (vorbeikommen, vorbeigehen, vorbeischauen).",
		detailRu:
			"Движение мимо или визит по пути (vorbeikommen, vorbeigehen, vorbeischauen).",
		parts: [p("vor-"), p("bei-")],
		examples: ["vorbeikommen", "vorbeigehen", "vorbeischauen"],
	},
	{
		form: "vorher-",
		tier: "core",
		en: "beforehand / in advance / forecasting",
		ru: "заранее, предварительно",
		detailEn:
			"Places an action before a future event (vorhersagen, vorhersehen, vorherbestimmen).",
		detailRu:
			"Обозначает предвидение или предсказание заранее (vorhersagen, vorhersehen).",
		parts: [p("vor-"), p("her-")],
		examples: ["vorhersagen", "vorhersehen", "vorherbestimmen"],
	},
	{
		form: "zurecht-",
		tier: "core",
		en: "into order / coping / finding one's way",
		ru: "в порядок, справляться, ориентироваться",
		detailEn:
			"Marks getting by, arranging properly, or reprimanding (zurechtkommen, sich zurechtfinden, zurechtweisen).",
		detailRu:
			"Обозначает наведение порядка, ориентацию или умение справляться (zurechtkommen, sich zurechtfinden).",
		parts: [p("zu-")],
		examples: ["zurechtkommen", "zurechtfinden", "zurechtweisen"],
	},

	// ── Remaining compound & specialized particles (`catalogTier: "compound"`) ──
	{
		form: "abhanden-",
		en: "missing / lost",
		ru: "потеряться, пропасть",
		detailEn: "Used in abhandenkommen ('go missing, get lost').",
		detailRu:
			"Встречается в глаголе abhandenkommen («пропасть, затеряться»).",
		parts: [p("ab-")],
		examples: ["abhandenkommen"],
	},
	{
		form: "abwärts-",
		en: "downward / downhill",
		ru: "вниз, под уклон",
		detailEn:
			"Directional particle for moving or declining downward (abwärtsgehen, abwärtsfahren).",
		detailRu: "Направление вниз или спад (abwärtsgehen, abwärtsfahren).",
		parts: [p("ab-"), s("-wärts")],
		examples: ["abwärtsgehen", "abwärtsfahren"],
	},
	{
		form: "aneinander-",
		en: "against / next to one another",
		ru: "друг к другу, рядом, впритык",
		detailEn:
			"Marks contact or alignment between two sides (aneinandergeraten, aneinanderreihen).",
		detailRu:
			"Обозначает соприкосновение, столкновение или примыкание (aneinandergeraten, aneinanderreihen).",
		parts: [p("an-")],
		examples: ["aneinandergeraten", "aneinanderreihen"],
	},
	{
		form: "anheim-",
		en: "over to / falling prey to (elevated)",
		ru: "во власть, на усмотрение (книжн.)",
		detailEn:
			"Formal particle in anheimfallen ('fall victim to') and anheimstellen ('leave to one's discretion').",
		detailRu:
			"Книжная частица в anheimfallen («стать жертвой») и anheimstellen («оставить на усмотрение»).",
		parts: [p("an-"), p("heim-")],
		examples: ["anheimfallen", "anheimstellen"],
	},
	{
		form: "aufeinander-",
		en: "upon / into one another",
		ru: "друг на друга, навстречу друг другу",
		detailEn:
			"Marks meeting, colliding, or stacking (aufeinandertreffen, aufeinanderfolgen, aufeinanderprallen).",
		detailRu:
			"Встреча, столкновение или следование подряд (aufeinandertreffen, aufeinanderfolgen).",
		parts: [p("auf-")],
		examples: ["aufeinandertreffen", "aufeinanderfolgen"],
	},
	{
		form: "aufwärts-",
		en: "upward / uphill",
		ru: "вверх, в гору",
		detailEn:
			"Directional particle for rising or improving (aufwärtsgehen, aufwärtssteigen).",
		detailRu: "Движение вверх или подъём (aufwärtsgehen, aufwärtssteigen).",
		parts: [p("auf-"), s("-wärts")],
		examples: ["aufwärtsgehen", "aufwärtssteigen"],
	},
	{
		form: "beieinander-",
		en: "together / close by one another",
		ru: "вместе, рядом друг с другом",
		detailEn:
			"Marks being or staying together in one place (beieinandersitzen, beieinanderbleiben).",
		detailRu:
			"Пребывание вместе рядом (beieinandersitzen, beieinanderbleiben).",
		parts: [p("bei-")],
		examples: ["beieinandersitzen", "beieinanderbleiben"],
	},
	{
		form: "beisammen-",
		en: "together / assembled",
		ru: "вместе, в сборе",
		detailEn:
			"Marks gathering or keeping things together (beisammensitzen, beisammenhalten).",
		detailRu:
			"Собрание вместе или удержание воедино (beisammensitzen, beisammenhalten).",
		parts: [p("bei-")],
		examples: ["beisammensitzen", "beisammenhalten"],
	},
	{
		form: "beiseite-",
		en: "aside / out of the way",
		ru: "в сторону, про запас",
		detailEn:
			"Marks setting aside, removing, or stepping aside (beiseitelegen, beiseiteschieben, beiseitetreten).",
		detailRu:
			"Откладывание в сторону или устранение (beiseitelegen, beiseiteschieben).",
		parts: [p("bei-")],
		examples: ["beiseitelegen", "beiseiteschieben", "beiseitetreten"],
	},
];
