import type { MorphemeCatalogEntry } from "../morpheme-catalog-types.js";

export const germanDualParticlesPart1: readonly MorphemeCatalogEntry[] = [
	// ── All 8 Dual prefixes (trennbar = betont/konkret vs untrennbar = unbetont/abstrakt) ──
	{
		language: "de",
		canonicalForm: "durch-",
		kind: "Prefix",
		separability: "Dual",
		catalogTier: "core",
		showFormations: true,
		gloss: {
			en: "through / across / thoroughly (separable or inseparable)",
			ru: "сквозь, через, насквозь (разд. и неразд.)",
		},
		coreFunction: {
			en: "Stressed separable for concrete or complete passage (durchführen, durchlesen); unstressed inseparable for penetrating or abstract coverage (durchdenken, durchbrechen).",
			ru: "Ударная разделяемая — конкретное прохождение (durchführen); безударная неразделяемая — сквозное осмысление/прорыв (durchdenken).",
		},
		senses: [
			{
				label: {
					en: "Separable (stressed)",
					ru: "Разделяемая (ударная)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "through to completion / carrying out",
					ru: "насквозь, до конца, проведение",
				},
				coreFunction: {
					en: "Carries stress, separates in main clauses, and forms Partizip II with -ge- (durchführen → durchgeführt).",
					ru: "Ударная, отделяется в главном предложении, в Partizip II принимает -ge- (durchführen → durchgeführt).",
				},
				examples: ["durchführen", "durchsetzen", "durchlesen"],
			},
			{
				label: {
					en: "Inseparable (unstressed)",
					ru: "Неразделяемая (безударная)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "penetrating / thinking through / breaking through",
					ru: "сквозное охватное/переносное действие",
				},
				coreFunction: {
					en: "Stays attached, unstressed, and takes no ge- in Partizip II (durchdenken → durchdacht, durchbrechen → durchbrochen).",
					ru: "Не отделяется, безударна, без ge- в Partizip II (durchdenken → durchdacht).",
				},
				examples: ["durchdenken", "durchschauen", "durchbrechen"],
			},
		],
		examples: ["durchführen", "durchsetzen", "durchdenken", "durchbrechen"],
		seeGuideId: "de/separable-verbs",
	},
	{
		language: "de",
		canonicalForm: "hinter-",
		kind: "Prefix",
		separability: "Dual",
		catalogTier: "core",
		showFormations: true,
		gloss: {
			en: "behind / leaving behind / deceiving (mostly inseparable)",
			ru: "за-, позади, оставлять после себя (чаще неразд.)",
		},
		coreFunction: {
			en: "In standard German almost always inseparable (hinterlassen 'leave behind', hintergehen 'deceive', hinterfragen 'question'); colloquially separable for spatial 'to the back/down'.",
			ru: "В литературном языке почти всегда неразделяемая (hinterlassen «оставить», hinterfragen «ставить под сомнение»); разговорно разделяемая — движение назад/вглубь.",
		},
		senses: [
			{
				label: {
					en: "Inseparable (standard)",
					ru: "Неразделяемая (основная)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "behind / leaving behind / questioning / deceiving",
					ru: "оставлять позади, подвергать сомнению, обходить",
				},
				coreFunction: {
					en: "Unstressed and inseparable with no ge- in Partizip II (hinterlassen → hinterlassen, hinterfragen → hinterfragt).",
					ru: "Безударная и неразделяемая, без ge- в Partizip II (hinterlassen, hinterfragen).",
				},
				examples: ["hinterlassen", "hinterfragen", "hintergehen"],
			},
			{
				label: {
					en: "Separable (colloquial spatial)",
					ru: "Разделяемая (разг. пространственная)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "to the back / down (colloquial)",
					ru: "назад / вглубь (разг.)",
				},
				coreFunction: {
					en: "Stressed separable in colloquial motion/transfer verbs (hinterbringen, hintergehen 'go to the back').",
					ru: "Ударная разделяемая в разговорных глаголах движения назад (hintergehen).",
				},
				examples: ["hinterbringen", "hintergehen"],
			},
		],
		examples: ["hinterlassen", "hinterfragen", "hintergehen"],
		seeGuideId: "de/separable-verbs",
	},
	{
		language: "de",
		canonicalForm: "über-",
		kind: "Prefix",
		separability: "Dual",
		catalogTier: "core",
		showFormations: true,
		gloss: {
			en: "over / across / excess (separable = physical; inseparable = figurative)",
			ru: "пере-, через-, сверх- (разд. = буквально; неразд. = переносно)",
		},
		coreFunction: {
			en: "Separable for physical crossing or overflow (überlaufen, übersetzen 'ferry across'); inseparable for figurative transfer, excess, or oversight (übersetzen 'translate', überlegen, überraschen).",
			ru: "Разделяемая — переправа/перелив (übersetzen «перевезти»); неразделяемая — перевод, обдумывание, избыток (übersetzen «перевести», überlegen).",
		},
		senses: [
			{
				label: {
					en: "Inseparable (unstressed)",
					ru: "Неразделяемая (безударная)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "figurative transfer, excess, or overcoming",
					ru: "перевод, обдумывание, избыток, преодоление",
				},
				coreFunction: {
					en: "Very productive inseparable prefix without ge- in Partizip II (übersetzen 'translate' → übersetzt, übernehmen → übernommen).",
					ru: "Очень продуктивна, без ge- в Partizip II (übersetzen «переводить» → übersetzt, übernehmen).",
				},
				examples: [
					"übersetzen",
					"übernehmen",
					"überlegen",
					"überraschen",
				],
			},
			{
				label: {
					en: "Separable (stressed)",
					ru: "Разделяемая (ударная)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "physically crossing over or spilling over",
					ru: "физическая переправа, перелив через край",
				},
				coreFunction: {
					en: "Stressed concrete movement over/across with -ge- in Partizip II (überlaufen → übergelaufen, übersetzen 'ferry across' → übergesetzt).",
					ru: "Ударное конкретное движение через край с -ge- в Partizip II (überlaufen → übergelaufen).",
				},
				examples: ["überlaufen", "übergehen", "überkochen"],
			},
		],
		examples: ["übersetzen", "überlegen", "übernehmen", "überraschen"],
		seeGuideId: "de/separable-verbs",
	},
	{
		language: "de",
		canonicalForm: "um-",
		kind: "Prefix",
		separability: "Dual",
		catalogTier: "core",
		showFormations: true,
		gloss: {
			en: "around / change / knock over (separable = change; inseparable = surround)",
			ru: "пере-, вокруг, сбивание (разд. = смена; неразд. = обход/охват)",
		},
		coreFunction: {
			en: "Separable marks reversal, change, or knocking down (umziehen 'move house', umfahren 'run over'); inseparable marks surrounding or bypassing (umfahren 'drive around', umarmen).",
			ru: "Разделяемая — смена, переезд, сбивание (umziehen, umfahren «сбить»); неразделяемая — обход/объятие (umfahren «объехать», umarmen).",
		},
		senses: [
			{
				label: {
					en: "Separable (stressed)",
					ru: "Разделяемая (ударная)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "change, turn around, or knock down",
					ru: "смена, разворот, переделка, опрокидывание",
				},
				coreFunction: {
					en: "Stressed separable with -ge- in Partizip II (umziehen → umgezogen, umsteigen → umgestiegen, umfahren 'run over' → umgefahren).",
					ru: "Ударная разделяемая с -ge- в Partizip II (umziehen → umgezogen, umsteigen → umgestiegen).",
				},
				examples: ["umziehen", "umsteigen", "umdrehen", "umfahren"],
			},
			{
				label: {
					en: "Inseparable (unstressed)",
					ru: "Неразделяемая (безударная)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "surrounding, enclosing, or bypassing",
					ru: "окружение, охват, объезд",
				},
				coreFunction: {
					en: "Unstressed inseparable without ge- in Partizip II (umarmen → umarmt, umfassen → umfasst, umfahren 'bypass' → umfahren).",
					ru: "Безударная неразделяемая без ge- в Partizip II (umarmen → umarmt, umfassen → umfasst).",
				},
				examples: ["umarmen", "umfassen", "umgeben", "umgehen"],
			},
		],
		examples: ["umziehen", "umfahren", "umgehen", "umfassen"],
		seeGuideId: "de/separable-verbs",
	},
	{
		language: "de",
		canonicalForm: "unter-",
		kind: "Prefix",
		separability: "Dual",
		catalogTier: "core",
		showFormations: true,
		gloss: {
			en: "under / below / among (separable = downward; inseparable = support/undertake)",
			ru: "под-, ниже (разд. = вниз/под; неразд. = предпринимать, поддерживать)",
		},
		coreFunction: {
			en: "Separable for concrete sinking or sheltering (untergehen, unterbringen); inseparable for abstract actions (unterscheiden, unterstützen, unternehmen).",
			ru: "Разделяемая — погружение/размещение (untergehen, unterbringen); неразделяемая — абстрактные значения (unterscheiden, unterstützen).",
		},
		senses: [
			{
				label: {
					en: "Inseparable (unstressed)",
					ru: "Неразделяемая (безударная)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "distinguishing, supporting, interrupting, or undertaking",
					ru: "различение, поддержка, прерывание, начинание",
				},
				coreFunction: {
					en: "Unstressed inseparable without ge- in Partizip II (unterscheiden → unterschieden, unterstützen → unterstützt).",
					ru: "Безударная неразделяемая без ge- в Partizip II (unterscheiden, unterstützen, unternehmen).",
				},
				examples: [
					"unterscheiden",
					"unterstützen",
					"unternehmen",
					"unterbrechen",
				],
			},
			{
				label: {
					en: "Separable (stressed)",
					ru: "Разделяемая (ударная)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "going down, sinking, or accommodating",
					ru: "погружение, закат, размещение под крышей",
				},
				coreFunction: {
					en: "Stressed separable with -ge- in Partizip II (untergehen → untergegangen, unterbringen → untergebracht).",
					ru: "Ударная разделяемая с -ge- в Partizip II (untergehen → untergegangen, unterbringen).",
				},
				examples: ["untergehen", "unterbringen", "untertauchen"],
			},
		],
		examples: [
			"unterscheiden",
			"unterstützen",
			"unternehmen",
			"untergehen",
		],
		seeGuideId: "de/separable-verbs",
	},
	{
		language: "de",
		canonicalForm: "voll-",
		kind: "Prefix",
		separability: "Dual",
		catalogTier: "core",
		showFormations: true,
		gloss: {
			en: "full / accomplishing completely (separable = fill up; inseparable = fulfill)",
			ru: "полнота, свершение (разд. = наполнить; неразд. = осуществить)",
		},
		coreFunction: {
			en: "Inseparable in formal accomplishment verbs (vollbringen, vollenden, vollziehen); separable in literal filling verbs (volltanken, vollmachen).",
			ru: "Неразделяемая в книжных глаголах свершения (vollbringen, vollenden, vollziehen); разделяемая в буквальном наполнении (volltanken).",
		},
		senses: [
			{
				label: {
					en: "Inseparable (unstressed)",
					ru: "Неразделяемая (безударная)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "accomplishing, executing, or completing",
					ru: "свершение, завершение, исполнение",
				},
				coreFunction: {
					en: "Unstressed inseparable without ge- in Partizip II (vollbringen → vollbracht, vollenden → vollendet, vollziehen → vollzogen).",
					ru: "Безударная неразделяемая без ge- в Partizip II (vollbringen, vollenden, vollziehen).",
				},
				examples: ["vollbringen", "vollenden", "vollziehen"],
			},
			{
				label: {
					en: "Separable (stressed)",
					ru: "Разделяемая (ударная)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "filling completely",
					ru: "наполнение доверху",
				},
				coreFunction: {
					en: "Stressed concrete filling up with -ge- in Partizip II (volltanken → vollgetankt, vollgießen → vollgegossen).",
					ru: "Ударная разделяемая с -ge- в Partizip II (volltanken → vollgetankt).",
				},
				examples: ["volltanken", "vollgießen", "vollmachen"],
			},
		],
		examples: ["vollbringen", "vollenden", "vollziehen", "volltanken"],
		seeGuideId: "de/separable-verbs",
	},
	{
		language: "de",
		canonicalForm: "wider-",
		kind: "Prefix",
		separability: "Dual",
		catalogTier: "core",
		showFormations: true,
		gloss: {
			en: "against / counter- / reflecting back (mostly inseparable)",
			ru: "против, вопреки / отражение (чаще неразд.)",
		},
		coreFunction: {
			en: "Usually inseparable for opposition or resistance (widersprechen 'contradict', widerstehen 'resist', widerlegen 'refute'); separable for echoing/reflecting (widerspiegeln, widerhallen).",
			ru: "Обычно неразделяемая со значением противодействия (widersprechen, widerstehen); разделяемая в глаголах отражения (widerspiegeln, widerhallen).",
		},
		senses: [
			{
				label: {
					en: "Inseparable (opposition)",
					ru: "Неразделяемая (противодействие)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "against / contradicting / resisting",
					ru: "против, возражение, сопротивление",
				},
				coreFunction: {
					en: "Unstressed inseparable without ge- in Partizip II (widersprechen → widersprochen, widerstehen → widerstanden).",
					ru: "Безударная неразделяемая без ge- в Partizip II (widersprechen, widerstehen, widerlegen).",
				},
				examples: ["widersprechen", "widerstehen", "widerlegen"],
			},
			{
				label: {
					en: "Separable (reflection)",
					ru: "Разделяемая (отражение)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "mirroring or echoing back",
					ru: "отражение, отзвук",
				},
				coreFunction: {
					en: "Stressed separable in reflection/echo verbs (widerspiegeln → widergespiegelt, widerhallen).",
					ru: "Ударная разделяемая в глаголах отражения (widerspiegeln → widergespiegelt).",
				},
				examples: ["widerspiegeln", "widerhallen"],
			},
		],
		examples: [
			"widersprechen",
			"widerstehen",
			"widerlegen",
			"widerspiegeln",
		],
		seeGuideId: "de/separable-verbs",
	},
];
