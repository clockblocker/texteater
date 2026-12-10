import {
	type MorphemeCatalogEntry,
	singleSenseMorpheme,
} from "../morpheme-catalog-types.js";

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
			en: "Continuing onwards (voortzetten, voortduren) or stemming from (voortkomen).",
			ru: "Продолжение (voortzetten, voortduren) или происхождение (voortkomen).",
		},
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
			en: "Departure, removal, or discarding (weggaan, weggooien, weglaten).",
			ru: "Уход, выбрасывание или пропуск (weggaan, weggooien, weglaten).",
		},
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
			en: "through / continuing (separable = continue; inseparable = penetrate)",
			ru: "сквозь, дальше (разд. = продолжать; неразд. = пронизывать)",
		},
		coreFunction: {
			en: "Stressed separable for continuing or passing through (doorgaan, doorgeven); unstressed inseparable for penetrating or grasping completely (doorzien, doorbreken).",
			ru: "Ударная разделяемая — продолжение (doorgaan); безударная неразделяемая — сквозное понимание/прорыв (doorzien, doorbreken).",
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
					en: "Separates in main clauses and inserts -ge- in the participle (doorgaan → doorgegaan).",
					ru: "Отделяется в главном предложении, в причастии с -ge- (doorgaan → doorgegaan).",
				},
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
					en: "Unstressed and inseparable with no ge- (doorzien → doorzien, doorzoeken → doorzocht).",
					ru: "Безударная и неразделяемая без ge- (doorzien, doorzoeken).",
				},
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
			en: "around / over / change (separable = turn/change; inseparable = enclose)",
			ru: "вокруг, пере- (разд. = смена/поворот; неразд. = охват)",
		},
		coreFunction: {
			en: "Separable for changing, turning around, or dealing with (omkleden, omdraaien, omgaan); inseparable for enclosing or embracing (omarmen, omvatten, omringen).",
			ru: "Разделяемая — смена, разворот, обращение (omgaan, omdraaien); неразделяемая — охват, объятие (omarmen, omvatten).",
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
					en: "Stressed separable with -ge- (omgaan → omgegaan, omdraaien → omgedraaid).",
					ru: "Ударная разделяемая с -ge- (omgaan → omgegaan, omdraaien).",
				},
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
					en: "Unstressed inseparable without ge- (omarmen → omarmd, omvatten → omvat).",
					ru: "Безударная неразделяемая без ge- (omarmen, omvatten, omringen).",
				},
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
			en: "under / below (separable = down; inseparable = examine/support/undergo)",
			ru: "под-, ниже (разд. = вниз; неразд. = исследовать, поддерживать)",
		},
		coreFunction: {
			en: "Separable for going down or sheltering (ondergaan 'set/sink', onderbrengen); inseparable for investigating, signing, or supporting (onderzoeken, ondertekenen, ondersteunen).",
			ru: "Разделяемая — закат/размещение (ondergaan «заходить», onderbrengen); неразделяемая — исследование/поддержка (onderzoeken, ondersteunen).",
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
					en: "Unstressed inseparable without ge- (onderzoeken → onderzocht, ondersteunen → ondersteund).",
					ru: "Безударная неразделяемая без ge- (onderzoeken, ondersteunen, ondernemen).",
				},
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
					en: "Stressed separable with -ge- (ondergaan → ondergegaan, onderbrengen → ondergebracht).",
					ru: "Ударная разделяемая с -ge- (ondergaan → ondergegaan, onderbrengen).",
				},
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
			en: "over / across (separable = transfer/cross; inseparable = convince/overcome)",
			ru: "пере-, через- (разд. = переход/передача; неразд. = убеждать/преодолевать)",
		},
		coreFunction: {
			en: "Separable for crossing, handing over, or taking over (oversteken, overnemen); inseparable for convincing, reflecting, or surviving (overtuigen, overwegen, overleven).",
			ru: "Разделяемая — переход, принятие (oversteken, overnemen); неразделяемая — убеждение, обдумывание, выживание (overtuigen, overwegen, overleven).",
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
					en: "Stressed separable with -ge- (oversteken → overgestoken, overnemen → overgenomen).",
					ru: "Ударная разделяемая с -ge- (oversteken, overnemen, overgeven).",
				},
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
					en: "Unstressed inseparable without ge- (overtuigen → overtuigd, overleven → overleefd).",
					ru: "Безударная неразделяемая без ge- (overtuigen, overwegen, overleven).",
				},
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
			en: "before / forward / proposing (mostly separable; inseparable in voorkomen 'prevent')",
			ru: "перед-, пред- (обычно разд.; неразд. в voorkomen «предотвращать»)",
		},
		coreFunction: {
			en: "Mostly stressed separable (voorstellen 'propose/introduce', voorbereiden, voorkomen 'occur'); unstressed inseparable in voorkomen ('prevent') and voorspellen ('predict').",
			ru: "Обычно разделяемая (voorstellen, voorbereiden, voorkomen «встречаться»); неразделяемая в voorkomen («предотвращать») и voorspellen («предсказывать»).",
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
					en: "Stressed separable with -ge- (voorstellen → voorgesteld, voorkomen 'occur' → voorgekomen).",
					ru: "Ударная разделяемая с -ge- (voorstellen, voorbereiden, voorlezen).",
				},
				examples: ["voorstellen", "voorbereiden", "voorlezen"],
			},
			{
				label: {
					en: "Inseparable (prevent/predict)",
					ru: "Неразделяемая (предотвращать/предсказывать)",
				},
				derivedPos: "VERB",
				gloss: {
					en: "preventing, predicting, or providing",
					ru: "предотвращение, предсказание, обеспечение",
				},
				coreFunction: {
					en: "Unstressed inseparable without ge- (voorkomen 'prevent' → voorkomen, voorspellen → voorspeld).",
					ru: "Безударная неразделяемая без ge- (voorkomen «предотвращать», voorspellen).",
				},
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
			en: "back / again / counter- (separable = echo/mirror; inseparable = resist)",
			ru: "обратно, против (разд. = отражение; неразд. = сопротивление)",
		},
		coreFunction: {
			en: "Separable for returning/echoing (weergeven 'render', weerklinken); inseparable for resisting or refuting (weerstaan, weerleggen).",
			ru: "Разделяемая — передача/отзвук (weergeven, weerklinken); неразделяемая — сопротивление/опровержение (weerstaan, weerleggen).",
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
					en: "Stressed separable with -ge- (weergeven → weergegeven, weerklinken).",
					ru: "Ударная разделяемая с -ge- (weergeven → weergegeven).",
				},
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
					en: "Unstressed inseparable without ge- (weerstaan → weerstaan, weerleggen → weerlegd).",
					ru: "Безударная неразделяемая без ge- (weerstaan, weerleggen, weerhouden).",
				},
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
			en: "diminutive (-je/-tje/-etje/-pje/-kje; always het)",
			ru: "уменьшительный суффикс (всегда het)",
		},
		coreFunction: {
			en: "Forms neuter (het) diminutives with phonological variants -tje, -etje, -pje, and -kje (huisje, tafeltje, bloemetje, boompje, koninkje).",
			ru: "Образует уменьшительные существительные среднего рода (het) с вариантами -tje/-etje/-pje/-kje (huisje, bloemetje, boompje).",
		},
		examples: ["huisje", "kopje", "bloemetje", "boompje"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "-heid",
		kind: "Suffix",
		derivedPos: "NOUN",
		derivedGender: "Com",
		gloss: {
			en: "quality or state noun (-ness / -ity; always de)",
			ru: "качество или состояние (всегда de)",
		},
		coreFunction: {
			en: "Derives de-nouns of quality or state from adjectives (vrij → vrijheid, waar → waarheid, mogelijk → mogelijkheid).",
			ru: "Образует существительные общего рода (de) от прилагательных (vrijheid, waarheid, mogelijkheid).",
		},
		examples: ["vrijheid", "waarheid", "mogelijkheid", "snelheid"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "-schap",
		kind: "Suffix",
		derivedPos: "NOUN",
		gloss: {
			en: "state, group, or domain (-ship; de or het)",
			ru: "состояние, сообщество или область (de/het)",
		},
		coreFunction: {
			en: "Forms abstract states and domains (de vriendschap, de wetenschap, het gezelschap, het landschap).",
			ru: "Образует существительные состояния или сферы (de vriendschap, de wetenschap, het landschap).",
		},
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
			en: "Productive adjective suffix for relation, frequency, or possibility (vriendelijk, mogelijk, dagelijks, duidelijk).",
			ru: "Продуктивный суффикс прилагательных (vriendelijk, mogelijk, duidelijk, persoonlijk).",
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
			en: "Derives potential adjectives from verbs and nouns (leesbaar, zichtbaar, betaalbaar, dankbaar).",
			ru: "Образует прилагательные возможности действия (leesbaar, zichtbaar, betaalbaar).",
		},
		examples: ["zichtbaar", "leesbaar", "betaalbaar", "dankbaar"],
	}),
];
