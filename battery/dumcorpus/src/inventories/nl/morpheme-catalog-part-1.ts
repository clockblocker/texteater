import {
	type MorphemeCatalogEntry,
	type MorphemeFormalCue,
	singleSenseMorpheme,
} from "../morpheme-catalog-types.js";

const NL_INSEP_CUES: readonly MorphemeFormalCue[] = [
	{
		guideId: "nl/separable-verbs",
		bandId: "inseparable",
		certainty: "always",
		formationFilter: { pos: "VERB" },
	},
	{
		guideId: "nl/voltooid-deelwoord",
		bandId: "no-ge",
		certainty: "always",
		formationFilter: { pos: "VERB" },
	},
];

const NL_CORE_SEP_CUES: readonly MorphemeFormalCue[] = [
	{
		guideId: "nl/separable-verbs",
		bandId: "separable",
		certainty: "always",
		slotVisibility: "skeleton",
		formationFilter: { pos: "VERB" },
	},
];

const NL_EARNED_SEP_CUES: readonly MorphemeFormalCue[] = [
	{
		guideId: "nl/separable-verbs",
		bandId: "separable",
		certainty: "always",
		slotVisibility: "earned",
		formationFilter: { pos: "VERB" },
	},
];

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
			en: "Unstressed inseparable verbal prefix that directs action onto an object and omits ge- in the past participle.",
			ru: "Безударная неразделяемая глагольная приставка, направляющая действие на объект; причастие образуется без ge-.",
		},
		formalCues: NL_INSEP_CUES,
		examples: ["betalen", "bekijken", "begrijpen", "bezoeken"],
	}),
	singleSenseMorpheme({
		language: "nl",
		canonicalForm: "er-",
		kind: "Prefix",
		separability: "Inseparable",
		derivedPos: "VERB",
		gloss: {
			en: "experiencing / acknowledging",
			ru: "испытывать, признавать",
		},
		coreFunction: {
			en: "Small high-frequency group of unstressed inseparable verbs omitting ge- in the past participle.",
			ru: "Небольшая группа безударных неразделяемых глаголов без ge- в причастии.",
		},
		formalCues: NL_INSEP_CUES,
		examples: ["ervaren", "erkennen"],
	}),
	{
		language: "nl",
		canonicalForm: "ge-",
		kind: "Prefix",
		separability: "Inseparable",
		catalogTier: "core",
		showFormations: true,
		gloss: {
			en: "lexicalized verb prefix · collective noun prefix",
			ru: "глагольная приставка · собирательные существительные",
		},
		coreFunction: {
			en: "Forms unstressed inseparable verbs without double ge- in the past participle, and derives mostly neuter collective nouns.",
			ru: "Образует неразделяемые глаголы без двойного ge- в причастии и собирательные существительные среднего рода.",
		},
		senses: [
			{
				label: {
					en: "Verbal prefix",
					ru: "Глагольная приставка",
				},
				derivedPos: "VERB",
				gloss: {
					en: "lexicalized inseparable verb prefix",
					ru: "лексикализованная неразделяемая приставка",
				},
				coreFunction: {
					en: "Forms unstressed inseparable verbs that take no extra ge- in the past participle.",
					ru: "Образует безударные неразделяемые глаголы без второго ge- в причастии.",
				},
				formalCues: NL_INSEP_CUES,
				examples: ["geloven", "gebeuren", "gebruiken"],
			},
			{
				label: {
					en: "Collective noun prefix",
					ru: "Собирательная приставка",
				},
				derivedPos: "NOUN",
				derivedGender: "Neut",
				gloss: {
					en: "collective or result noun",
					ru: "собирательное существительное",
				},
				coreFunction: {
					en: "Derives collective, repeated-action, or result nouns, usually taking het.",
					ru: "Образует собирательные существительные и существительные результата, обычно среднего рода (het).",
				},
				formalCues: [
					{
						guideId: "nl/gender",
						bandId: "neut",
						certainty: "usually",
						formationFilter: { pos: "NOUN" },
					},
				],
				examples: ["gebouw", "gebergte", "gesprek"],
			},
		],
		examples: ["geloven", "gebeuren", "gebruiken", "gebouw"],
	},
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
			en: "Marks repetition, renewal, restoration, or recollection on inseparable verbs without ge- in the past participle.",
			ru: "Обозначает повтор, обновление, восстановление или узнавание у неразделяемых глаголов без ge-.",
		},
		formalCues: NL_INSEP_CUES,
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
			en: "Marks removal, discovery, escape, reception, or inception without ge- in the past participle.",
			ru: "Обозначает снятие, открытие, избавление или возникновение без ge- в причастии.",
		},
		formalCues: NL_INSEP_CUES,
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
			en: "Dutch's most productive inseparable prefix: expresses change of state, loss, error, or completion without ge-.",
			ru: "Самая продуктивная неразделяемая приставка: изменение состояния, потеря, ошибка или завершение без ge-.",
		},
		formalCues: NL_INSEP_CUES,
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
			en: "Expresses arrival, switching on, putting on, offering, or addressing someone.",
			ru: "Выражает прибытие, включение, надевание, предложение или обращение.",
		},
		formalCues: NL_CORE_SEP_CUES,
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
			en: "Marks remaining behind, leaving behind, or following closely after.",
			ru: "Обозначает отставание, оставление позади или преследование.",
		},
		formalCues: NL_EARNED_SEP_CUES,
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
			en: "Expresses completion, separation, declining or canceling, or making an arrangement.",
			ru: "Выражает завершение, отделение, отмену или договорённость.",
		},
		formalCues: NL_CORE_SEP_CUES,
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
			en: "Expresses adding, contributing, attending, or keeping up to date.",
			ru: "Выражает вклад, добавление, присутствие или ведение учёта.",
		},
		formalCues: NL_EARNED_SEP_CUES,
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
			en: "Expresses movement into an interior space or incoming arrival.",
			ru: "Выражает движение внутрь помещения или поступление.",
		},
		formalCues: NL_EARNED_SEP_CUES,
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
			en: "Expresses surfacing, rising above, or prevailing.",
			ru: "Выражает всплытие на поверхность, подъём или преобладание.",
		},
		formalCues: NL_EARNED_SEP_CUES,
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
			en: "Expresses shutting out, excluding, or acting outdoors.",
			ru: "Выражает исключение, оставление снаружи или действие на улице.",
		},
		formalCues: NL_EARNED_SEP_CUES,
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
			en: "Expresses inward movement, submitting or filling in forms, or deploying into use.",
			ru: "Выражает движение внутрь, заполнение и сдачу или ввод в действие.",
		},
		formalCues: NL_CORE_SEP_CUES,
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
			en: "Expresses passing by or stopping in for a brief visit.",
			ru: "Выражает движение мимо или короткий визит по пути.",
		},
		formalCues: NL_EARNED_SEP_CUES,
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
			en: "Expresses accompaniment, taking along, participating, or experiencing alongside others.",
			ru: "Выражает сопровождение, совместное участие или переживание.",
		},
		formalCues: NL_CORE_SEP_CUES,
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
			en: "Expresses reflecting, double-checking, investigating, or imitating.",
			ru: "Выражает размышление, проверку, выяснение или подражание.",
		},
		formalCues: NL_EARNED_SEP_CUES,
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
			en: "Expresses setting down, descending, writing down, or boiling down to an essence.",
			ru: "Выражает постановку вниз, спуск, запись или сведение к сути.",
		},
		formalCues: NL_EARNED_SEP_CUES,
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
			en: "Expresses upward motion, solving or tidying, consuming completely, or initiating contact.",
			ru: "Выражает движение вверх, решение и уборку, доведение до конца или обращение.",
		},
		formalCues: NL_CORE_SEP_CUES,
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
			en: "Expresses moving or looking around, guiding a tour, or distributing.",
			ru: "Выражает движение или осмотр вокруг, экскурсию или раздачу.",
		},
		formalCues: NL_EARNED_SEP_CUES,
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
			en: "Expresses joint action, summarizing, compiling, or combining elements.",
			ru: "Выражает совместную работу, обобщение, составление или объединение.",
		},
		formalCues: NL_EARNED_SEP_CUES,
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
			en: "Expresses encountering by chance, holding back or resisting, or falling short of expectations.",
			ru: "Выражает встречу, сдерживание, противодействие или разочарование.",
		},
		formalCues: NL_EARNED_SEP_CUES,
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
			en: "Expresses returning to an origin, giving back, replying, or looking back.",
			ru: "Выражает возвращение, отдачу, ответ или взгляд назад.",
		},
		formalCues: NL_CORE_SEP_CUES,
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
			en: "Expresses adding, allowing or admitting, applying in practice, or increasing.",
			ru: "Выражает добавление, разрешение, применение или рост.",
		},
		formalCues: NL_CORE_SEP_CUES,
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
			en: "Expresses coming between, intervening, or inserting in the middle.",
			ru: "Выражает вмешательство или вставку между элементами.",
		},
		formalCues: NL_EARNED_SEP_CUES,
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
			en: "Expresses outward motion, explaining, inviting, selecting, or carrying out.",
			ru: "Выражает выход наружу, объяснение, приглашение, выбор или исполнение.",
		},
		formalCues: NL_CORE_SEP_CUES,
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
			en: "Expresses moving past, passing by, or overtaking.",
			ru: "Выражает движение мимо, прохождение или обгон.",
		},
		formalCues: NL_EARNED_SEP_CUES,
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
			en: "Expresses advancing, looking ahead, or acting in advance.",
			ru: "Выражает продвижение вперёд, взгляд в будущее или действие заранее.",
		},
		formalCues: NL_EARNED_SEP_CUES,
		parts: [
			{ kind: "Prefix", canonicalForm: "voor-" },
			{ kind: "Prefix", canonicalForm: "uit-" },
		],
		examples: ["vooruitgaan", "vooruitkijken", "vooruitlopen"],
	}),
];
