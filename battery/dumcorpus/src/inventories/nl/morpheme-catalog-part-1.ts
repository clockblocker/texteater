import {
	type MorphemeCatalogEntry,
	singleSenseMorpheme,
} from "../morpheme-catalog-types.js";

export const dutchMorphemeCatalogPart1: readonly MorphemeCatalogEntry[] = [
	// ── Inseparable verbal prefixes (geen ge- in voltooid deelwoord) ──
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "be-",
		kind: "Prefix",
		separability: "Inseparable",
		derivedPos: "VERB",
		gloss: {
			en: "transitivizing / directing action onto an object",
			ru: "делает глагол переходным, направляет на объект",
		},
		coreFunction: {
			en: "Unstressed inseparable prefix that omits ge- in the past participle (betalen → betaald, bekijken → bekeken).",
			ru: "Безударная неразделяемая приставка без ge- в причастии (betalen → betaald, bekijken → bekeken).",
		},
		examples: ["betalen", "bekijken", "begrijpen", "bezoeken"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "er-",
		kind: "Prefix",
		separability: "Inseparable",
		derivedPos: "VERB",
		gloss: {
			en: "experiencing / acknowledging (inseparable)",
			ru: "испытывать, признавать (неразделяемая)",
		},
		coreFunction: {
			en: "Small high-frequency group of inseparable verbs omitting ge- in the past participle (ervaren → ervaren, erkennen → erkend).",
			ru: "Небольшая группа неразделяемых глаголов без ge- в причастии (ervaren, erkennen).",
		},
		examples: ["ervaren", "erkennen"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "ge-",
		kind: "Prefix",
		separability: "Inseparable",
		gloss: {
			en: "lexicalized verb prefix / collective noun prefix",
			ru: "лексикализованная приставка / собирательные существительные",
		},
		coreFunction: {
			en: "Forms inseparable verbs without double ge- (geloven → geloofd, gebeuren → gebeurd) and neuter collective nouns (het gebergte, het gebouw).",
			ru: "Образует неразделяемые глаголы без двойного ge- (geloven, gebeuren) и существительные с het (het gebouw).",
		},
		examples: ["geloven", "gebeuren", "gebruiken", "gebouw"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "her-",
		kind: "Prefix",
		separability: "Inseparable",
		derivedPos: "VERB",
		gloss: {
			en: "re- / again / recalling",
			ru: "пере-, снова, восстановление",
		},
		coreFunction: {
			en: "Marks repetition, renewal, or recollection without ge- in the past participle (herhalen → herhaald, herkennen → herkend).",
			ru: "Обозначает повтор, обновление или узнавание без ge- (herhalen, herkennen, herinneren).",
		},
		examples: ["herhalen", "herkennen", "herinneren", "herstellen"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "ont-",
		kind: "Prefix",
		separability: "Inseparable",
		derivedPos: "VERB",
		gloss: {
			en: "un- / away / removal / inception",
			ru: "удаление, лишение, начало, открытие",
		},
		coreFunction: {
			en: "Marks removal, discovery, escape, or beginning without ge- in the past participle (ontdekken → ontdekt, ontstaan → ontstaan).",
			ru: "Обозначает снятие, открытие, избавление или возникновение без ge- (ontdekken, ontstaan, ontvangen).",
		},
		examples: ["ontdekken", "ontstaan", "ontvangen", "ontmoeten"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "ver-",
		kind: "Prefix",
		separability: "Inseparable",
		derivedPos: "VERB",
		gloss: {
			en: "change of state / away / mistake / completion",
			ru: "изменение состояния, ошибка, удаление, завершение",
		},
		coreFunction: {
			en: "Dutch's most productive inseparable prefix: change (veranderen), loss (verliezen), mistake (zich vergissen), or completion; takes no ge-.",
			ru: "Самая продуктивная неразделяемая приставка: изменение (veranderen), потеря (verliezen), ошибка; без ge-.",
		},
		examples: ["veranderen", "vergeten", "verliezen", "vertellen"],
	}),

	// ── Separable Dutch verb particles (`dutchSeparableParticles`) ──
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "aan-",
		kind: "Prefix",
		separability: "Separable",
		derivedPos: "VERB",
		gloss: {
			en: "on / at / toward / starting",
			ru: "на-, к-, включение, начало",
		},
		coreFunction: {
			en: "Arrival (aankomen), switching on (aanzetten), putting on (aantrekken), or addressing (aanspreken).",
			ru: "Прибытие (aankomen), включение (aanzetten), надевание (aantrekken).",
		},
		examples: ["aankomen", "aanzetten", "aantrekken", "aanbieden"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "achter-",
		kind: "Prefix",
		separability: "Separable",
		derivedPos: "VERB",
		gloss: {
			en: "behind / leaving behind / pursuing",
			ru: "позади, оставлять, преследовать",
		},
		coreFunction: {
			en: "Marks remaining or leaving behind (achterblijven, achterlaten) or following closely (achternagaan).",
			ru: "Отставание или оставление позади (achterblijven, achterlaten).",
		},
		examples: ["achterlaten", "achterblijven", "achtervolgen"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "af-",
		kind: "Prefix",
		separability: "Separable",
		derivedPos: "VERB",
		gloss: {
			en: "off / down / finishing / agreeing",
			ru: "от-, с-, завершение, договорённость",
		},
		coreFunction: {
			en: "Completion (afmaken), separation (afsnijden), decline/cancellation (afzeggen), or arranging (afspreken).",
			ru: "Завершение (afmaken), отделение, отмена (afzeggen) или договорённость (afspreken).",
		},
		examples: ["afspreken", "afmaken", "afwachten", "afzeggen"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "bij-",
		kind: "Prefix",
		separability: "Separable",
		derivedPos: "VERB",
		gloss: {
			en: "with / adding / contributing / catching up",
			ru: "при-, добавление, вклад",
		},
		coreFunction: {
			en: "Adding, contributing, or keeping track (bijdragen, bijhouden, bijwonen).",
			ru: "Вклад, добавление или учёт (bijdragen, bijhouden, bijwonen).",
		},
		examples: ["bijdragen", "bijhouden", "bijwonen"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "binnen-",
		kind: "Prefix",
		separability: "Separable",
		derivedPos: "VERB",
		gloss: {
			en: "inside / indoors / entering",
			ru: "внутрь, в помещение",
		},
		coreFunction: {
			en: "Movement into an interior space or arrival (binnenkomen, binnenlopen, binnengaan).",
			ru: "Движение внутрь помещения или поступление (binnenkomen, binnenlopen).",
		},
		examples: ["binnenkomen", "binnenlopen", "binnengaan"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "boven-",
		kind: "Prefix",
		separability: "Separable",
		derivedPos: "VERB",
		gloss: {
			en: "up / above / surfacing",
			ru: "наверх, выше, всплытие",
		},
		coreFunction: {
			en: "Surfacing or rising above (bovenkomen, bovendrijven).",
			ru: "Всплытие на поверхность или преобладание (bovenkomen, bovendrijven).",
		},
		examples: ["bovenkomen", "bovendrijven"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "buiten-",
		kind: "Prefix",
		separability: "Separable",
		derivedPos: "VERB",
		gloss: {
			en: "outside / excluding",
			ru: "снаружи, исключение",
		},
		coreFunction: {
			en: "Shutting or keeping out (buitensluiten, buitenstaan).",
			ru: "Исключение, оставление снаружи (buitensluiten).",
		},
		examples: ["buitensluiten", "buitenspelen"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "in-",
		kind: "Prefix",
		separability: "Separable",
		derivedPos: "VERB",
		gloss: {
			en: "in / into / filling in",
			ru: "в-, внутрь, заполнение",
		},
		coreFunction: {
			en: "Inward movement (instappen), submitting or filling in (invullen, inleveren), or putting to use (inzetten).",
			ru: "Движение внутрь (instappen), заполнение и сдача (invullen, inleveren).",
		},
		examples: ["invullen", "instappen", "inleveren", "inzetten"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "langs-",
		kind: "Prefix",
		separability: "Separable",
		derivedPos: "VERB",
		gloss: {
			en: "by / along / dropping by",
			ru: "мимо, зайти по пути",
		},
		coreFunction: {
			en: "Passing by or stopping in for a visit (langskomen, langsgaan, langslopen).",
			ru: "Движение мимо или визит (langskomen, langsgaan).",
		},
		examples: ["langskomen", "langsgaan", "langslopen"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "mee-",
		kind: "Prefix",
		separability: "Separable",
		derivedPos: "VERB",
		gloss: {
			en: "with / along / participating",
			ru: "с собой, вместе, участие",
		},
		coreFunction: {
			en: "Accompaniment, taking along, or participating (meekomen, meenemen, meedoen, meemaken).",
			ru: "Сопровождение или совместное участие (meekomen, meenemen, meedoen).",
		},
		examples: ["meenemen", "meedoen", "meemaken", "meekomen"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "na-",
		kind: "Prefix",
		separability: "Separable",
		derivedPos: "VERB",
		gloss: {
			en: "after / checking / thinking over / imitating",
			ru: "после, проверка, раздумье, подражание",
		},
		coreFunction: {
			en: "Reflecting (nadenken), checking (nakijken, nagaan), or imitating (nadoen).",
			ru: "Размышление (nadenken), проверка (nakijken, nagaan), подражание (nadoen).",
		},
		examples: ["nadenken", "nakijken", "nagaan", "nadoen"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "neer-",
		kind: "Prefix",
		separability: "Separable",
		derivedPos: "VERB",
		gloss: {
			en: "down / placing down",
			ru: "вниз, опускание",
		},
		coreFunction: {
			en: "Setting down, descending, or writing down (neerzetten, neerleggen, neerkomen).",
			ru: "Постановка вниз, спуск или сведение к сути (neerzetten, neerleggen, neerkomen).",
		},
		examples: ["neerzetten", "neerleggen", "neerkomen"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "op-",
		kind: "Prefix",
		separability: "Separable",
		derivedPos: "VERB",
		gloss: {
			en: "up / open / finishing up / picking up",
			ru: "вверх, открывание, до конца, подъём",
		},
		coreFunction: {
			en: "Upward motion (opstaan), solving/tidying (oplossen, opruimen), consuming completely (opeten), or phoning (opbellen).",
			ru: "Движение вверх (opstaan), решение и уборка (oplossen, opruimen), полное завершение (opeten).",
		},
		examples: ["opstaan", "oplossen", "opruimen", "opmerken"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "rond-",
		kind: "Prefix",
		separability: "Separable",
		derivedPos: "VERB",
		gloss: {
			en: "around / all about",
			ru: "вокруг, по кругу",
		},
		coreFunction: {
			en: "Moving or looking around, or touring/distributing (rondlopen, rondkijken, rondleiden).",
			ru: "Движение или осмотр вокруг (rondlopen, rondkijken, rondleiden).",
		},
		examples: ["rondlopen", "rondkijken", "rondleiden"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "samen-",
		kind: "Prefix",
		separability: "Separable",
		derivedPos: "VERB",
		gloss: {
			en: "together / co- / combining",
			ru: "вместе, сотрудничество, объединение",
		},
		coreFunction: {
			en: "Joint action, summarizing, or combining (samenwerken, samenvatten, samenstellen).",
			ru: "Совместная работа, обобщение или составление (samenwerken, samenvatten).",
		},
		examples: ["samenwerken", "samenvatten", "samenstellen", "samenwonen"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "tegen-",
		kind: "Prefix",
		separability: "Separable",
		derivedPos: "VERB",
		gloss: {
			en: "against / meeting / disappointing",
			ru: "против, навстречу, вопреки",
		},
		coreFunction: {
			en: "Encountering (tegenkomen), resisting (tegenhouden), or falling short of expectations (tegenvallen).",
			ru: "Встреча (tegenkomen), сдерживание (tegenhouden), разочарование (tegenvallen).",
		},
		examples: ["tegenkomen", "tegenhouden", "tegenvallen"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "terug-",
		kind: "Prefix",
		separability: "Separable",
		derivedPos: "VERB",
		gloss: {
			en: "back / returning",
			ru: "назад, обратно, возврат",
		},
		coreFunction: {
			en: "Returning to origin or replying/looking back (terugkomen, teruggeven, terugkijken).",
			ru: "Возвращение, отдача или взгляд назад (terugkomen, teruggeven, terugkijken).",
		},
		examples: ["terugkomen", "teruggeven", "terugkijken", "terugkeren"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "toe-",
		kind: "Prefix",
		separability: "Separable",
		derivedPos: "VERB",
		gloss: {
			en: "to / toward / adding / allowing",
			ru: "к-, добавление, допуск, рост",
		},
		coreFunction: {
			en: "Adding (toevoegen), allowing/admitting (toelaten, toegeven), applying (toepassen), or increasing (toenemen).",
			ru: "Добавление (toevoegen), разрешение (toelaten), применение (toepassen), рост (toenemen).",
		},
		examples: ["toevoegen", "toepassen", "toenemen", "toegeven"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "tussen-",
		kind: "Prefix",
		separability: "Separable",
		derivedPos: "VERB",
		gloss: {
			en: "between / intervening",
			ru: "между, вмешательство",
		},
		coreFunction: {
			en: "Coming between or intervening (tussenkomen, tussenvoegen).",
			ru: "Вмешательство или вставка между (tussenkomen, tussenvoegen).",
		},
		examples: ["tussenkomen", "tussenvoegen"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "uit-",
		kind: "Prefix",
		separability: "Separable",
		derivedPos: "VERB",
		gloss: {
			en: "out / off / explaining / carrying out",
			ru: "из-, вы-, объяснение, выполнение",
		},
		coreFunction: {
			en: "Outward motion (uitgaan), explaining (uitleggen), inviting (uitnodigen), or carrying out (uitvoeren).",
			ru: "Выход наружу (uitgaan), объяснение (uitleggen), приглашение (uitnodigen), исполнение (uitvoeren).",
		},
		examples: ["uitleggen", "uitnodigen", "uitvoeren", "uitzoeken"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "voorbij-",
		kind: "Prefix",
		separability: "Separable",
		catalogTier: "compound",
		derivedPos: "VERB",
		gloss: {
			en: "past / passing by / overtaking",
			ru: "мимо, обгон",
		},
		coreFunction: {
			en: "Moving past or overtaking (voorbijgaan, voorbijlopen, voorbijrijden).",
			ru: "Движение мимо или обгон (voorbijgaan, voorbijlopen).",
		},
		parts: [
			{ kind: "Prefix", canonicalForm: "voor-" },
			{ kind: "Prefix", canonicalForm: "bij-" },
		],
		examples: ["voorbijgaan", "voorbijlopen", "voorbijrijden"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "vooruit-",
		kind: "Prefix",
		separability: "Separable",
		catalogTier: "compound",
		derivedPos: "VERB",
		gloss: {
			en: "forward / ahead / advancing",
			ru: "вперёд, прогресс, заранее",
		},
		coreFunction: {
			en: "Advancing, looking ahead, or paying in advance (vooruitgaan, vooruitkijken, vooruitlopen).",
			ru: "Продвижение вперёд или взгляд в будущее (vooruitgaan, vooruitkijken).",
		},
		parts: [
			{ kind: "Prefix", canonicalForm: "voor-" },
			{ kind: "Prefix", canonicalForm: "uit-" },
		],
		examples: ["vooruitgaan", "vooruitkijken", "vooruitlopen"],
	}),
];
