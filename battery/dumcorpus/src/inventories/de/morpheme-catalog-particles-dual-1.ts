import type {
	MorphemeCatalogEntry,
	MorphemeFormalCue,
} from "../morpheme-catalog-types.js";

const DUAL_SEP_CUES: readonly MorphemeFormalCue[] = [
	{
		guideId: "de/separable-verbs",
		bandId: "dual",
		certainty: "split",
		formationFilter: { pos: "VERB", separability: "separable" },
	},
];

const DUAL_INSEP_CUES: readonly MorphemeFormalCue[] = [
	{
		guideId: "de/separable-verbs",
		bandId: "dual",
		certainty: "split",
		formationFilter: { pos: "VERB", separability: "inseparable" },
	},
	{
		guideId: "de/participles",
		bandId: "no-ge",
		certainty: "always",
		slotVisibility: "earned",
		formationFilter: { pos: "VERB", separability: "inseparable" },
	},
];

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
			en: "through / across / thoroughly",
			ru: "сквозь, через, насквозь",
		},
		coreFunction: {
			en: "Stressed separable for concrete or complete passage; unstressed inseparable for penetrating or abstract coverage.",
			ru: "Ударная разделяемая — конкретное прохождение до конца; безударная неразделяемая — сквозное осмысление или прорыв.",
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
					en: "Carries stress, detaches in main clauses, and forms Partizip II with -ge-.",
					ru: "Несёт ударение, отделяется в главном предложении и принимает -ge- в Partizip II.",
				},
				formalCues: DUAL_SEP_CUES,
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
					ru: "сквозное охватное или переносное действие",
				},
				coreFunction: {
					en: "Stays attached, unstressed, and takes no ge- in Partizip II.",
					ru: "Остаётся при корне, безударна и образует Partizip II без ge-.",
				},
				formalCues: DUAL_INSEP_CUES,
				examples: ["durchdenken", "durchschauen", "durchbrechen"],
			},
		],
		examples: ["durchführen", "durchsetzen", "durchdenken", "durchbrechen"],
	},
	{
		language: "de",
		canonicalForm: "hinter-",
		kind: "Prefix",
		separability: "Dual",
		catalogTier: "core",
		showFormations: true,
		gloss: {
			en: "behind / leaving behind / deceiving",
			ru: "за-, позади, оставлять после себя",
		},
		coreFunction: {
			en: "In standard German almost always inseparable for leaving behind, questioning, or deceiving; colloquially separable for spatial motion to the back.",
			ru: "В литературном языке почти всегда неразделяемая; в разговорной речи бывает разделяемой при движении назад.",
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
					en: "Unstressed and inseparable with no ge- in Partizip II.",
					ru: "Безударная и неразделяемая, образует Partizip II без ge-.",
				},
				formalCues: DUAL_INSEP_CUES,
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
					en: "Stressed separable in colloquial spatial motion and transfer verbs.",
					ru: "Ударная разделяемая в разговорных глаголах пространственного движения назад.",
				},
				formalCues: DUAL_SEP_CUES,
				examples: ["hinterbringen", "hintergehen"],
			},
		],
		examples: ["hinterlassen", "hinterfragen", "hintergehen"],
	},
	{
		language: "de",
		canonicalForm: "über-",
		kind: "Prefix",
		separability: "Dual",
		catalogTier: "core",
		showFormations: true,
		gloss: {
			en: "over / across / excess",
			ru: "пере-, через-, сверх-",
		},
		coreFunction: {
			en: "Separable for physical crossing or overflowing; inseparable for figurative transfer, excess, reflection, or oversight.",
			ru: "Разделяемая — физический переход или перелив; неразделяемая — переносное значение, обдумывание или избыток.",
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
					en: "Highly productive unstressed inseparable prefix that omits ge- in Partizip II.",
					ru: "Очень продуктивная безударная неразделяемая приставка без ge- в Partizip II.",
				},
				formalCues: DUAL_INSEP_CUES,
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
					en: "Stressed concrete movement over or across, taking -ge- inside Partizip II.",
					ru: "Ударное конкретное движение через край или преграду с -ge- внутри Partizip II.",
				},
				formalCues: DUAL_SEP_CUES,
				examples: ["überlaufen", "übergehen", "überkochen"],
			},
		],
		examples: ["übersetzen", "überlegen", "übernehmen", "überraschen"],
	},
	{
		language: "de",
		canonicalForm: "um-",
		kind: "Prefix",
		separability: "Dual",
		catalogTier: "core",
		showFormations: true,
		gloss: {
			en: "around / change / knock over",
			ru: "пере-, вокруг, сбивание",
		},
		coreFunction: {
			en: "Separable marks reversal, change, relocation, or knocking down; inseparable marks surrounding, enclosing, or bypassing.",
			ru: "Разделяемая — смена, переделка, переезд или сбивание; неразделяемая — окружение, охват или обход.",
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
					en: "Stressed separable prefix taking -ge- inside Partizip II.",
					ru: "Ударная разделяемая приставка, принимающая -ge- внутрь Partizip II.",
				},
				formalCues: DUAL_SEP_CUES,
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
					en: "Unstressed inseparable prefix forming Partizip II without ge-.",
					ru: "Безударная неразделяемая приставка, образующая Partizip II без ge-.",
				},
				formalCues: DUAL_INSEP_CUES,
				examples: ["umarmen", "umfassen", "umgeben", "umgehen"],
			},
		],
		examples: ["umziehen", "umfahren", "umgehen", "umfassen"],
	},
	{
		language: "de",
		canonicalForm: "unter-",
		kind: "Prefix",
		separability: "Dual",
		catalogTier: "core",
		showFormations: true,
		gloss: {
			en: "under / below / among",
			ru: "под-, ниже, среди",
		},
		coreFunction: {
			en: "Separable for concrete sinking, going under, or sheltering; inseparable for abstract actions like distinguishing, supporting, or undertaking.",
			ru: "Разделяемая — конкретное погружение или размещение; неразделяемая — абстрактные действия (различение, поддержка, начинание).",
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
					en: "Unstressed inseparable prefix forming Partizip II without ge-.",
					ru: "Безударная неразделяемая приставка без ge- в Partizip II.",
				},
				formalCues: DUAL_INSEP_CUES,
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
					en: "Stressed separable prefix taking -ge- inside Partizip II.",
					ru: "Ударная разделяемая приставка с -ge- внутри Partizip II.",
				},
				formalCues: DUAL_SEP_CUES,
				examples: ["untergehen", "unterbringen", "untertauchen"],
			},
		],
		examples: [
			"unterscheiden",
			"unterstützen",
			"unternehmen",
			"untergehen",
		],
	},
	{
		language: "de",
		canonicalForm: "voll-",
		kind: "Prefix",
		separability: "Dual",
		catalogTier: "core",
		showFormations: true,
		gloss: {
			en: "full / accomplishing completely",
			ru: "полнота, свершение",
		},
		coreFunction: {
			en: "Inseparable in formal verbs of accomplishment or execution; separable in literal verbs of filling completely.",
			ru: "Неразделяемая в книжных глаголах свершения и исполнения; разделяемая в буквальном наполнении доверху.",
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
					en: "Unstressed inseparable prefix forming Partizip II without ge-.",
					ru: "Безударная неразделяемая приставка без ge- в Partizip II.",
				},
				formalCues: DUAL_INSEP_CUES,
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
					en: "Stressed concrete filling up, taking -ge- inside Partizip II.",
					ru: "Ударное буквальное наполнение с -ge- внутри Partizip II.",
				},
				formalCues: DUAL_SEP_CUES,
				examples: ["volltanken", "vollgießen", "vollmachen"],
			},
		],
		examples: ["vollbringen", "vollenden", "vollziehen", "volltanken"],
	},
	{
		language: "de",
		canonicalForm: "wider-",
		kind: "Prefix",
		separability: "Dual",
		catalogTier: "core",
		showFormations: true,
		gloss: {
			en: "against / counter- / reflecting back",
			ru: "против, вопреки / отражение",
		},
		coreFunction: {
			en: "Usually inseparable for opposition, contradiction, or resistance; separable for mirroring or echoing back.",
			ru: "Обычно неразделяемая со значением противодействия; разделяемая в глаголах отражения и отзвука.",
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
					en: "Unstressed inseparable prefix forming Partizip II without ge-.",
					ru: "Безударная неразделяемая приставка без ge- в Partizip II.",
				},
				formalCues: DUAL_INSEP_CUES,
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
					en: "Stressed separable prefix in reflection and echo verbs, taking -ge- inside Partizip II.",
					ru: "Ударная разделяемая приставка в глаголах отражения с -ge- внутри Partizip II.",
				},
				formalCues: DUAL_SEP_CUES,
				examples: ["widerspiegeln", "widerhallen"],
			},
		],
		examples: [
			"widersprechen",
			"widerstehen",
			"widerlegen",
			"widerspiegeln",
		],
	},
];
