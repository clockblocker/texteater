import {
	type MorphemeCatalogEntry,
	type MorphemeFormalCue,
	singleSenseMorpheme,
} from "../morpheme-catalog-types.js";

const NL_EARNED_SEP_CUES: readonly MorphemeFormalCue[] = [
	{
		guideId: "nl/separable-verbs",
		bandId: "separable",
		certainty: "always",
		slotVisibility: "earned",
		formationFilter: { pos: "VERB" },
	},
];

const NL_DUAL_SEP_CUES: readonly MorphemeFormalCue[] = [
	{
		guideId: "nl/separable-verbs",
		bandId: "dual",
		certainty: "split",
		formationFilter: { pos: "VERB", separability: "separable" },
	},
];

const NL_DUAL_INSEP_CUES: readonly MorphemeFormalCue[] = [
	{
		guideId: "nl/separable-verbs",
		bandId: "dual",
		certainty: "split",
		formationFilter: { pos: "VERB", separability: "inseparable" },
	},
	{
		guideId: "nl/voltooid-deelwoord",
		bandId: "no-ge",
		certainty: "always",
		slotVisibility: "earned",
		formationFilter: { pos: "VERB", separability: "inseparable" },
	},
];

export const dutchMorphemeCatalogPart2: readonly MorphemeCatalogEntry[] = [
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "voort-",
		kind: "Prefix",
		separability: "Separable",
		derivedPos: "VERB",
		gloss: {
			en: "forth / onward / continuing",
			ru: "далее, продолжение, происхождение",
		},
		coreFunction: {
			en: "Expresses continuing onward, lasting, or stemming from an origin.",
			ru: "Выражает продолжение, длительность или происхождение.",
		},
		formalCues: NL_EARNED_SEP_CUES,
		examples: ["voortzetten", "voortkomen", "voortduren"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "weg-",
		kind: "Prefix",
		separability: "Separable",
		derivedPos: "VERB",
		gloss: {
			en: "away / off / gone",
			ru: "прочь, у-, в сторону",
		},
		coreFunction: {
			en: "Expresses departure, removal, discarding, or omission.",
			ru: "Выражает уход, удаление, выбрасывание или пропуск.",
		},
		formalCues: NL_EARNED_SEP_CUES,
		examples: ["weggaan", "weggooien", "weglaten", "wegbrengen"],
	}),

	// ── All 6 Dual Dutch verb prefixes ──
	{
		language: "nl",
		canonicalForm: "door-",
		kind: "Prefix",
		separability: "Dual",
		catalogTier: "core",
		showFormations: true,
		gloss: {
			en: "through / continuing / penetrating",
			ru: "сквозь, дальше, пронизывание",
		},
		coreFunction: {
			en: "Stressed separable for continuing or passing along; unstressed inseparable for penetrating or grasping completely.",
			ru: "Ударная разделяемая — продолжение или передача дальше; безударная неразделяемая — сквозное понимание или прорыв.",
		},
		senses: [
			{
				label: {
					en: "Separable (stressed)",
					ru: "Разделяемая (ударная)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "continuing / passing along",
					ru: "продолжение, передача дальше",
				},
				coreFunction: {
					en: "Detaches in main clauses and inserts -ge- in the past participle.",
					ru: "Отделяется в главном предложении и принимает -ge- внутрь причастия.",
				},
				formalCues: NL_DUAL_SEP_CUES,
				examples: ["doorgaan", "doorgeven", "doorlezen"],
			},
			{
				label: {
					en: "Inseparable (unstressed)",
					ru: "Неразделяемая (безударная)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "seeing through / breaking through",
					ru: "видеть насквозь, прорывать",
				},
				coreFunction: {
					en: "Unstressed and inseparable with no ge- in the past participle.",
					ru: "Безударная и неразделяемая, образует причастие без ge-.",
				},
				formalCues: NL_DUAL_INSEP_CUES,
				examples: ["doorzien", "doorzoeken", "doorbreken"],
			},
		],
		examples: ["doorgaan", "doorgeven", "doorzien", "doorbreken"],
	},
	{
		language: "nl",
		canonicalForm: "om-",
		kind: "Prefix",
		separability: "Dual",
		catalogTier: "core",
		showFormations: true,
		gloss: {
			en: "around / over / change / enclosing",
			ru: "вокруг, пере-, смена / охват",
		},
		coreFunction: {
			en: "Separable for changing, turning around, or handling; inseparable for enclosing, embracing, or surrounding.",
			ru: "Разделяемая — смена, разворот или обращение; неразделяемая — охват, окружение или объятие.",
		},
		senses: [
			{
				label: {
					en: "Separable (stressed)",
					ru: "Разделяемая (ударная)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "turning, changing, or handling",
					ru: "поворот, переодевание, обращение",
				},
				coreFunction: {
					en: "Stressed separable prefix inserting -ge- inside the past participle.",
					ru: "Ударная разделяемая приставка с -ge- внутри причастия.",
				},
				formalCues: NL_DUAL_SEP_CUES,
				examples: ["omgaan", "omdraaien", "omkleden"],
			},
			{
				label: {
					en: "Inseparable (unstressed)",
					ru: "Неразделяемая (безударная)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "surrounding, embracing, or encompassing",
					ru: "окружение, охват, объятие",
				},
				coreFunction: {
					en: "Unstressed inseparable prefix omitting ge- in the past participle.",
					ru: "Безударная неразделяемая приставка без ge- в причастии.",
				},
				formalCues: NL_DUAL_INSEP_CUES,
				examples: ["omarmen", "omvatten", "omringen"],
			},
		],
		examples: ["omgaan", "omdraaien", "omarmen", "omvatten"],
	},
	{
		language: "nl",
		canonicalForm: "onder-",
		kind: "Prefix",
		separability: "Dual",
		catalogTier: "core",
		showFormations: true,
		gloss: {
			en: "under / below / examining / supporting",
			ru: "под-, ниже / исследование, поддержка",
		},
		coreFunction: {
			en: "Separable for going down, sinking, or sheltering; inseparable for investigating, signing, undergoing, or supporting.",
			ru: "Разделяемая — закат, погружение или размещение; неразделяемая — исследование, подписание или поддержка.",
		},
		senses: [
			{
				label: {
					en: "Inseparable (unstressed)",
					ru: "Неразделяемая (безударная)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "examining, supporting, undergoing, or signing",
					ru: "исследование, поддержка, подписание, испытание",
				},
				coreFunction: {
					en: "Unstressed inseparable prefix omitting ge- in the past participle.",
					ru: "Безударная неразделяемая приставка без ge- в причастии.",
				},
				formalCues: NL_DUAL_INSEP_CUES,
				examples: ["onderzoeken", "ondersteunen", "ondernemen"],
			},
			{
				label: {
					en: "Separable (stressed)",
					ru: "Разделяемая (ударная)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "going down, sinking, or housing",
					ru: "закат, погружение, размещение",
				},
				coreFunction: {
					en: "Stressed separable prefix inserting -ge- inside the past participle.",
					ru: "Ударная разделяемая приставка с -ge- внутри причастия.",
				},
				formalCues: NL_DUAL_SEP_CUES,
				examples: ["ondergaan", "onderbrengen", "onderduiken"],
			},
		],
		examples: ["onderzoeken", "ondersteunen", "ondergaan", "onderbrengen"],
	},
	{
		language: "nl",
		canonicalForm: "over-",
		kind: "Prefix",
		separability: "Dual",
		catalogTier: "core",
		showFormations: true,
		gloss: {
			en: "over / across / convincing / overcoming",
			ru: "пере-, через- / убеждение, преодоление",
		},
		coreFunction: {
			en: "Separable for crossing, transferring, or taking over; inseparable for convincing, considering, or surviving.",
			ru: "Разделяемая — переход или передача; неразделяемая — убеждение, обдумывание или выживание.",
		},
		senses: [
			{
				label: {
					en: "Separable (stressed)",
					ru: "Разделяемая (ударная)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "crossing, transferring, or taking over",
					ru: "переход, передача, принятие",
				},
				coreFunction: {
					en: "Stressed separable prefix inserting -ge- inside the past participle.",
					ru: "Ударная разделяемая приставка с -ge- внутри причастия.",
				},
				formalCues: NL_DUAL_SEP_CUES,
				examples: ["oversteken", "overnemen", "overleggen"],
			},
			{
				label: {
					en: "Inseparable (unstressed)",
					ru: "Неразделяемая (безударная)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "convincing, considering, surviving, or overpowering",
					ru: "убеждение, обдумывание, выживание",
				},
				coreFunction: {
					en: "Unstressed inseparable prefix omitting ge- in the past participle.",
					ru: "Безударная неразделяемая приставка без ge- в причастии.",
				},
				formalCues: NL_DUAL_INSEP_CUES,
				examples: ["overtuigen", "overwegen", "overleven"],
			},
		],
		examples: ["oversteken", "overnemen", "overtuigen", "overleven"],
	},
	{
		language: "nl",
		canonicalForm: "voor-",
		kind: "Prefix",
		separability: "Dual",
		catalogTier: "core",
		showFormations: true,
		gloss: {
			en: "before / forward / proposing / preventing",
			ru: "перед-, пред- / предложение, предотвращение",
		},
		coreFunction: {
			en: "Mostly stressed separable for presenting, preparing, proposing, or occurring; unstressed inseparable for preventing, predicting, or providing.",
			ru: "Обычно ударная разделяемая (представление, подготовка, предложение); безударная неразделяемая в значениях предотвращения и предсказания.",
		},
		senses: [
			{
				label: {
					en: "Separable (default)",
					ru: "Разделяемая (основная)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "presenting, preparing, proposing, or occurring",
					ru: "представление, подготовка, предложение",
				},
				coreFunction: {
					en: "Stressed separable prefix inserting -ge- inside the past participle.",
					ru: "Ударная разделяемая приставка с -ge- внутри причастия.",
				},
				formalCues: NL_DUAL_SEP_CUES,
				examples: ["voorstellen", "voorbereiden", "voorlezen"],
			},
			{
				label: {
					en: "Inseparable (prevent / predict)",
					ru: "Неразделяемая (предотвращать / предсказывать)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "preventing, predicting, or providing",
					ru: "предотвращение, предсказание, обеспечение",
				},
				coreFunction: {
					en: "Unstressed inseparable prefix omitting ge- in the past participle.",
					ru: "Безударная неразделяемая приставка без ge- в причастии.",
				},
				formalCues: NL_DUAL_INSEP_CUES,
				examples: ["voorkomen", "voorspellen", "voorzien"],
			},
		],
		examples: ["voorstellen", "voorbereiden", "voorkomen", "voorspellen"],
	},
	{
		language: "nl",
		canonicalForm: "weer-",
		kind: "Prefix",
		separability: "Dual",
		catalogTier: "core",
		showFormations: true,
		gloss: {
			en: "back / echoing / counter- / resisting",
			ru: "обратно, отражение / сопротивление",
		},
		coreFunction: {
			en: "Separable for returning, rendering, or echoing back; inseparable for resisting, refuting, or holding back.",
			ru: "Разделяемая — передача, отражение или отзвук; неразделяемая — сопротивление или опровержение.",
		},
		senses: [
			{
				label: {
					en: "Separable (stressed)",
					ru: "Разделяемая (ударная)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "rendering, reflecting, or echoing back",
					ru: "передача, отражение, отзвук",
				},
				coreFunction: {
					en: "Stressed separable prefix inserting -ge- inside the past participle.",
					ru: "Ударная разделяемая приставка с -ge- внутри причастия.",
				},
				formalCues: NL_DUAL_SEP_CUES,
				examples: ["weergeven", "weerklinken"],
			},
			{
				label: {
					en: "Inseparable (unstressed)",
					ru: "Неразделяемая (безударная)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "resisting, refuting, or holding back",
					ru: "сопротивление, опровержение, удержание",
				},
				coreFunction: {
					en: "Unstressed inseparable prefix omitting ge- in the past participle.",
					ru: "Безударная неразделяемая приставка без ge- в причастии.",
				},
				formalCues: NL_DUAL_INSEP_CUES,
				examples: ["weerstaan", "weerleggen", "weerhouden"],
			},
		],
		examples: ["weergeven", "weerstaan", "weerleggen"],
	},

	// ── Productive Dutch derivational suffixes ──
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "-je",
		kind: "Suffix",
		derivedPos: "NOUN",
		derivedGender: "Neut",
		allomorphs: ["-tje", "-etje", "-pje", "-kje"],
		gloss: {
			en: "diminutive (-je/-tje/-etje/-pje/-kje)",
			ru: "уменьшительный суффикс (-je/-tje/-etje/-pje/-kje)",
		},
		coreFunction: {
			en: "Forms neuter diminutives with phonological variants -tje, -etje, -pje, and -kje; overrides the base noun's original gender.",
			ru: "Образует уменьшительные существительные среднего рода с фонетическими вариантами -tje, -etje, -pje, -kje; перекрывает исходный род основы.",
		},
		formalCues: [
			{
				guideId: "nl/gender",
				bandId: "neut",
				certainty: "always",
				formationFilter: { pos: "NOUN" },
			},
		],
		examples: ["huisje", "kopje", "bloemetje", "boompje"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "-heid",
		kind: "Suffix",
		derivedPos: "NOUN",
		derivedGender: "Com",
		gloss: {
			en: "quality or state noun (-ness / -ity)",
			ru: "качество или состояние",
		},
		coreFunction: {
			en: "Derives common-gender nouns of quality, property, or state from adjectives.",
			ru: "Образует существительные общего рода со значением свойства или состояния от прилагательных.",
		},
		formalCues: [
			{
				guideId: "nl/gender",
				bandId: "common",
				certainty: "always",
				formationFilter: { pos: "NOUN" },
			},
		],
		examples: ["vrijheid", "waarheid", "mogelijkheid", "snelheid"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "-schap",
		kind: "Suffix",
		derivedPos: "NOUN",
		gloss: {
			en: "state, collective, or domain (-ship)",
			ru: "состояние, сообщество или область",
		},
		coreFunction: {
			en: "Forms abstract states and fields (typically de) as well as collectives and territories (typically het).",
			ru: "Образует существительные состояния или сферы (чаще de), а также совокупностей и территорий (чаще het).",
		},
		formalCues: [
			{
				guideId: "nl/gender",
				bandId: "split",
				certainty: "split",
				formationFilter: { pos: "NOUN" },
			},
		],
		examples: ["vriendschap", "wetenschap", "landschap", "boodschap"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "-lijk",
		kind: "Suffix",
		derivedPos: "ADJ",
		gloss: {
			en: "-ly / pertaining to / feasible",
			ru: "свойство, принадлежность, возможность",
		},
		coreFunction: {
			en: "Productive adjective suffix expressing relation, frequency, manner, or feasibility.",
			ru: "Продуктивный суффикс прилагательных со значением свойства, периодичности или возможности.",
		},
		examples: ["vriendelijk", "mogelijk", "duidelijk", "persoonlijk"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "-baar",
		kind: "Suffix",
		derivedPos: "ADJ",
		gloss: {
			en: "-able / -ible (can be done)",
			ru: "способность подвергнуться действию («-емый/-имый»)",
		},
		coreFunction: {
			en: "Derives passive-potential adjectives from verbs expressing that an action can be performed.",
			ru: "Образует от глаголов прилагательные со значением возможности действия.",
		},
		examples: ["leesbaar", "zichtbaar", "bruikbaar", "dankbaar"],
	}),
];
