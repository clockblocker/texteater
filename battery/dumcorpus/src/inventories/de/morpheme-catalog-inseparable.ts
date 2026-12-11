import {
	type MorphemeCatalogEntry,
	singleSenseMorpheme,
} from "../morpheme-catalog-types.js";

const INSEPARABLE_VERB_CUES = [
	{
		guideId: "de/separable-verbs",
		bandId: "inseparable",
		certainty: "always",
		formationFilter: { pos: "VERB" },
	},
	{
		guideId: "de/participles",
		bandId: "no-ge",
		certainty: "always",
		formationFilter: { pos: "VERB" },
	},
] as const;

/**
 * Curated German non-particle prefixes covering 100% of `germanPrefixes` and
 * `germanHyphenPrefixes` (`affixes.ts`): inseparable verb prefixes, native
 * nominal/adjectival prefixes, and foreign/hyphen prefixes (ADR 0051, ADR 0059).
 */
export const germanInseparableMorphemeCatalog: readonly MorphemeCatalogEntry[] =
	[
		// ── Inseparable verb prefixes (unbetont, kein ge- im Partizip II) ──
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "be-",
			kind: "Prefix",
			separability: "Inseparable",
			derivedPos: "VERB",
			gloss: {
				en: "transitivizing / directing action onto an object",
				ru: "делает глагол переходным, направляет на объект",
			},
			coreFunction: {
				en: "Turns intransitive verbs transitive or derives verbs from nouns and adjectives. Always unstressed, never detaches, and omits ge- in Partizip II.",
				ru: "Превращает непереходный глагол в переходный или образует глагол от существительного. Всегда безударна, не отделяется и обходится без ge- в Partizip II.",
			},
			formalCues: INSEPARABLE_VERB_CUES,
			examples: ["beantworten", "besuchen", "bearbeiten", "beschreiben"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "emp-",
			kind: "Prefix",
			separability: "Inseparable",
			derivedPos: "VERB",
			gloss: {
				en: "receiving / perceiving (variant of ent- before f-)",
				ru: "получение, восприятие (вариант ent- перед f-)",
			},
			coreFunction: {
				en: "Historical assimilation of ent- before f-: appears in a small high-frequency group marking reception, recommendation, or sensation.",
				ru: "Исторический вариант ent- перед f-: обозначает приём, рекомендацию или ощущение.",
			},
			formalCues: INSEPARABLE_VERB_CUES,
			examples: ["empfangen", "empfehlen", "empfinden"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "ent-",
			kind: "Prefix",
			separability: "Inseparable",
			derivedPos: "VERB",
			gloss: {
				en: "away / removal / beginning / reversal",
				ru: "удаление, лишение, начало, отмена",
			},
			coreFunction: {
				en: "Marks separation, removal, deprivation, escape, or coming into being on verbs.",
				ru: "Обозначает отделение, снятие, лишение, избавление или возникновение у глаголов.",
			},
			formalCues: INSEPARABLE_VERB_CUES,
			examples: ["entdecken", "entscheiden", "entstehen", "entfernen"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "er-",
			kind: "Prefix",
			separability: "Inseparable",
			derivedPos: "VERB",
			gloss: {
				en: "achieving / completion / entering a state",
				ru: "достижение результата, завершение, становление",
			},
			coreFunction: {
				en: "Marks successful attainment, completion, or entering a new state on verbs.",
				ru: "Выражает достижение цели, завершение действия или переход в новое состояние.",
			},
			formalCues: INSEPARABLE_VERB_CUES,
			examples: ["erreichen", "erklären", "erkennen", "erfahren"],
		}),
		{
			language: "de",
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
				en: "Forms lexicalized inseparable verbs without a second ge- in Partizip II, and derives mostly neuter collective or repeated-action nouns.",
				ru: "Образует неразделяемые глаголы без второго ge- в Partizip II и собирательные существительные преимущественно среднего рода.",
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
						en: "Forms unstressed inseparable verbs that take no extra ge- in Partizip II.",
						ru: "Образует безударные неразделяемые глаголы без второго ge- в Partizip II.",
					},
					formalCues: INSEPARABLE_VERB_CUES,
					examples: ["gehören", "gelingen", "gewinnen", "gestehen"],
				},
				{
					label: {
						en: "Collective noun prefix",
						ru: "Собирательная приставка",
					},
					derivedPos: "NOUN",
					derivedGender: "Neut",
					gloss: {
						en: "collective or repeated-action noun",
						ru: "собирательное существительное",
					},
					coreFunction: {
						en: "Derives collective, result, or repeated-action nouns from nouns and verbs; mostly neuter with occasional feminine exceptions.",
						ru: "Образует собирательные существительные и существительные результата; обычно среднего рода с редкими исключениями.",
					},
					formalCues: [
						{
							guideId: "de/gender",
							bandId: "neut",
							certainty: "usually",
							formationFilter: { pos: "NOUN" },
						},
					],
					examples: ["Gebirge", "Gespräch", "Geschwister", "Gebäude"],
				},
			],
			examples: ["gehören", "gelingen", "Gebirge", "Gespräch"],
		},
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "miss-",
			kind: "Prefix",
			separability: "Inseparable",
			gloss: {
				en: "wrongly / failure / opposite (mis-)",
				ru: "неправильно, неудачно, противоположность",
			},
			coreFunction: {
				en: "Marks failure, error, or negative inversion on verbs, nouns, and adjectives.",
				ru: "Выражает ошибку, неудачу или отрицательный смысл у глаголов, существительных и прилагательных.",
			},
			formalCues: INSEPARABLE_VERB_CUES,
			examples: [
				"missverstehen",
				"misslingen",
				"Misstrauen",
				"Misserfolg",
			],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "ver-",
			kind: "Prefix",
			separability: "Inseparable",
			derivedPos: "VERB",
			gloss: {
				en: "change of state / away / mistake / completion",
				ru: "изменение, ошибка, расходование, завершение",
			},
			coreFunction: {
				en: "German's most versatile inseparable prefix: expresses transformation, error or going astray, using up, or moving away.",
				ru: "Самая продуктивная неразделяемая приставка: выражает изменение состояния, ошибку, расходование или удаление.",
			},
			formalCues: INSEPARABLE_VERB_CUES,
			examples: ["verstehen", "verändern", "vergessen", "verlieren"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "zer-",
			kind: "Prefix",
			separability: "Inseparable",
			derivedPos: "VERB",
			gloss: {
				en: "apart / to pieces / destruction",
				ru: "разрушение, раздробление на части",
			},
			coreFunction: {
				en: "Consistently signals breaking apart, fragmentation, or destruction on verbs.",
				ru: "Последовательно указывает на разрушение, распад или раздробление на части.",
			},
			formalCues: INSEPARABLE_VERB_CUES,
			examples: ["zerstören", "zerbrechen", "zerreißen", "zerlegen"],
		}),

		// ── Native nominal / adjectival prefixes ──
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "un-",
			kind: "Prefix",
			separability: "Nominal",
			gloss: {
				en: "not / un- / opposite / bad excess",
				ru: "отрицание «не-», противоположность, крайность",
			},
			coreFunction: {
				en: "Negates adjectives and nouns or marks an unpleasant, extreme excess.",
				ru: "Отрицает прилагательные и существительные или выражает нежелательную крайность.",
			},
			examples: ["unmöglich", "unglücklich", "Unsinn", "Unrecht"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "ur-",
			kind: "Prefix",
			separability: "Nominal",
			gloss: {
				en: "original / primordial / very (proto-)",
				ru: "изначальный, древнейший, «пра-» / очень",
			},
			coreFunction: {
				en: "Marks primordial origin or antiquity on nouns, or intensifies adjectives to an extreme degree.",
				ru: "Указывает на первоисточник или древность у существительных либо усиливает прилагательные до крайней степени.",
			},
			examples: ["Ursprung", "Ursache", "uralt", "Urlaub"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "erz-",
			kind: "Prefix",
			separability: "Nominal",
			gloss: {
				en: "arch- / chief / extreme",
				ru: "архи-, главный, крайний",
			},
			coreFunction: {
				en: "Marks highest rank in titles or an extreme degree on nouns and adjectives.",
				ru: "Обозначает высший ранг в титулах или крайнюю степень признака у существительных и прилагательных.",
			},
			examples: ["Erzfeind", "Erzbischof", "erzkonservativ"],
		}),

		// ── Foreign & international prefixes (affixes.ts) ──
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "anti-",
			kind: "Prefix",
			separability: "Nominal",
			gloss: {
				en: "anti- / against / opposing",
				ru: "анти-, против, противоположный",
			},
			coreFunction: {
				en: "Expresses opposition, countermeasures, or reversal on nouns and adjectives.",
				ru: "Выражает противодействие, защиту против чего-либо или противоположность.",
			},
			examples: ["Antikörper", "Antivirus", "antiautoritär"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "des-",
			kind: "Prefix",
			separability: "Nominal",
			gloss: {
				en: "dis- / de- / lack or undoing",
				ru: "дез-, отсутствие, снятие, отмена",
			},
			coreFunction: {
				en: "Negates, removes, or reverses a state or process in international vocabulary.",
				ru: "Обозначает отсутствие, снятие или обратный процесс в интернациональной лексике.",
			},
			examples: ["Desinteresse", "Desinformation", "desinfizieren"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "dis-",
			kind: "Prefix",
			separability: "Nominal",
			gloss: {
				en: "dis- / apart / negation",
				ru: "дис-, разлад, отрицание, разделение",
			},
			coreFunction: {
				en: "Marks negation, mismatch, disruption, or separation in international vocabulary.",
				ru: "Указывает на нарушение, отрицание, расхождение или разделение в интернациональной лексике.",
			},
			examples: ["Disharmonie", "Disqualifikation", "diskontinuierlich"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "ex-",
			kind: "Prefix",
			separability: "Nominal",
			gloss: {
				en: "ex- / former / out of",
				ru: "экс-, бывший / наружу",
			},
			coreFunction: {
				en: "Marks a former role or relationship on nouns, or outward movement in Latinate roots.",
				ru: "Обозначает бывший статус или роль у существительных, а в латинских корнях — движение наружу.",
			},
			examples: ["Exfreund", "Exminister", "Export"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "inter-",
			kind: "Prefix",
			separability: "Nominal",
			gloss: {
				en: "inter- / between / mutual",
				ru: "интер-, меж-, взаимный",
			},
			coreFunction: {
				en: "Expresses relation, connection, or exchange between two or more domains or parties.",
				ru: "Обозначает связь, пространство или взаимодействие между сторонами и областями.",
			},
			examples: ["international", "interkulturell", "Interaktion"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "post-",
			kind: "Prefix",
			separability: "Nominal",
			gloss: {
				en: "post- / after / following",
				ru: "пост-, после, следующий за",
			},
			coreFunction: {
				en: "Places an era, condition, or event after a reference point in time.",
				ru: "Указывает на время, эпоху или состояние после определённого события.",
			},
			examples: ["Postmoderne", "postoperativ", "Postskriptum"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "prä-",
			kind: "Prefix",
			separability: "Nominal",
			gloss: {
				en: "pre- / before / prior to",
				ru: "пре-, до-, предшествующий",
			},
			coreFunction: {
				en: "Places something earlier in time, order, or position.",
				ru: "Указывает на предшествование во времени, порядке или положении.",
			},
			examples: ["prähistorisch", "Präfix", "präventiv"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "pro-",
			kind: "Prefix",
			separability: "Nominal",
			gloss: {
				en: "pro- / in favor of / forward",
				ru: "про-, в поддержку / вперёд",
			},
			coreFunction: {
				en: "Marks support or alignment, or forward and preliminary status in international nouns and adjectives.",
				ru: "Обозначает поддержку и приверженность либо предварительность и движение вперёд.",
			},
			examples: ["proeuropäisch", "Proseminar", "Projekt"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "re-",
			kind: "Prefix",
			separability: "Nominal",
			gloss: {
				en: "re- / again / back",
				ru: "ре-, заново, обратно, восстановление",
			},
			coreFunction: {
				en: "Signals repetition, restoration, or return in international vocabulary.",
				ru: "Обозначает повтор, возврат или восстановление в заимствованной лексике.",
			},
			examples: ["Rekonstruktion", "reaktivieren", "Reform"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "super-",
			kind: "Prefix",
			separability: "Nominal",
			gloss: {
				en: "super- / extreme / above",
				ru: "супер-, сверх-, чрезвычайно",
			},
			coreFunction: {
				en: "Intensifies nouns and adjectives to an exceptional or above-normal degree.",
				ru: "Усиливает существительные и прилагательные до исключительной или превосходной степени.",
			},
			examples: ["Supermarkt", "Superheld", "supermodern"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "trans-",
			kind: "Prefix",
			separability: "Nominal",
			gloss: {
				en: "trans- / across / beyond",
				ru: "транс-, через, сквозь, за пределы",
			},
			coreFunction: {
				en: "Marks crossing, transfer, or going beyond a boundary.",
				ru: "Обозначает пересечение границы, перенос или выход за пределы.",
			},
			examples: ["transatlantisch", "Transport", "transparent"],
		}),

		// ── Hyphen-only prefixes (`germanHyphenPrefixes`, ADR 0054) ──
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "e-",
			kind: "Prefix",
			separability: "Nominal",
			gloss: {
				en: "electronic / digital (before a hyphen)",
				ru: "электронный, цифровой (перед дефисом)",
			},
			coreFunction: {
				en: "Short for elektronisch before a hyphen in modern compounds.",
				ru: "Сокращение от elektronisch перед дефисом в современных сложных словах.",
			},
			examples: ["E-Mail", "E-Book", "E-Auto"],
		}),
	];
