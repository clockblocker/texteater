import {
	type MorphemeCatalogEntry,
	singleSenseMorpheme,
} from "../morpheme-catalog-types.js";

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
				en: "Turns intransitive verbs transitive (antworten → beantworten) or derives verbs from nouns and adjectives (decken → bedecken). Always unstressed and omits ge- in the past participle.",
				ru: "Превращает непереходный глагол в переходный (arbeiten → bearbeiten) или образует глагол от существительного. Всегда безударна, без ge- в Partizip II.",
			},
			examples: ["beantworten", "besuchen", "bearbeiten", "beschreiben"],
			seeGuideId: "de/separable-verbs",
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
			examples: ["empfangen", "empfehlen", "empfinden"],
			seeGuideId: "de/separable-verbs",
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
				en: "Marks separation, removal, or deprivation (entfernen, entdecken), or coming into being (entstehen).",
				ru: "Обозначает отделение, снятие (entdecken, entfernen) или возникновение (entstehen).",
			},
			examples: ["entdecken", "entscheiden", "entstehen", "entfernen"],
			seeGuideId: "de/separable-verbs",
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
				en: "Often marks successful attainment or completion (erreichen, erfahren) or entering a state (erkranken, erwachen).",
				ru: "Часто выражает достижение цели (erreichen, erkennen) или переход в состояние (erkranken).",
			},
			examples: ["erreichen", "erklären", "erkennen", "erfahren"],
			seeGuideId: "de/separable-verbs",
		}),
		{
			language: "de",
			canonicalForm: "ge-",
			kind: "Prefix",
			separability: "Inseparable",
			catalogTier: "core",
			showFormations: true,
			gloss: {
				en: "collective nouns / lexicalized verb prefix",
				ru: "собирательные существительные / лексикализованная приставка",
			},
			coreFunction: {
				en: "Forms neuter collective nouns (Gebirge, Geschwister) and lexicalized inseparable verbs (gehören, gelingen).",
				ru: "Образует собирательные существительные ср. рода (Gebirge) и неразделяемые глаголы (gehören, gelingen).",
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
						en: "Forms inseparable verbs that take no extra ge- in Partizip II (gehören → gehört, gelingen → gelungen).",
						ru: "Образует неразделяемые глаголы без второго ge- в Partizip II (gehören → gehört).",
					},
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
						en: "neuter collective or result noun",
						ru: "собирательное существительное ср. рода (das)",
					},
					coreFunction: {
						en: "Derives mostly neuter collective or repeated-action nouns (Berg → das Gebirge, sprechen → das Gespräch).",
						ru: "Образует преимущественно существительные ср. рода со значением совокупности или результата (das Gebirge, das Gespräch).",
					},
					examples: ["Gebirge", "Gespräch", "Geschwister", "Gebäude"],
				},
			],
			examples: ["gehören", "gelingen", "Gebirge", "Gespräch"],
			seeGuideId: "de/separable-verbs",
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
				en: "Marks failure, error, or negative inversion on verbs, nouns, and adjectives (missverstehen, Misserfolg).",
				ru: "Выражает ошибку, неудачу или отрицательный смысл у глаголов и существительных (missverstehen, Misstrauen).",
			},
			examples: [
				"missverstehen",
				"misslingen",
				"Misstrauen",
				"Misserfolg",
			],
			seeGuideId: "de/separable-verbs",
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
				en: "German's most versatile inseparable prefix: transformation (verändern), error (sich verlaufen), spending (verbrauchen), or moving away (verlassen).",
				ru: "Самая продуктивная неразделяемая приставка: изменение (verändern), ошибка (sich verlaufen), расходование (verbrauchen), уход (verlassen).",
			},
			examples: ["verstehen", "verändern", "vergessen", "verlieren"],
			seeGuideId: "de/separable-verbs",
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
				en: "Consistently signals breaking apart or destruction (zerbrechen, zerstören, zerreißen).",
				ru: "Почти всегда указывает на разрушение или распад на куски (zerbrechen, zerstören).",
			},
			examples: ["zerstören", "zerbrechen", "zerreißen", "zerlegen"],
			seeGuideId: "de/separable-verbs",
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
				en: "Negates adjectives and nouns (unglücklich, Unsinn) or marks unpleasant excess (Unwetter, Unmenge).",
				ru: "Отрицает прилагательные и существительные (unmöglich, Unsinn) или выражает дурную крайность (Unwetter).",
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
				en: "Marks origin or antiquity on nouns (Ursprung, Urgroßmutter) or intensifies adjectives (uralt, urgemütlich).",
				ru: "Указывает на первоисточник (Ursprung) или крайнюю степень у прилагательных (uralt).",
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
				en: "Marks highest rank in titles (Erzbischof) or an extreme degree on nouns and adjectives (Erzfeind, erzkonservativ).",
				ru: "Обозначает высший ранг (Erzbischof) или крайнюю степень признака (Erzfeind, erzkonservativ).",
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
				en: "Expresses opposition, countermeasures, or reversal on nouns and adjectives (Antikörper, antiautoritär).",
				ru: "Выражает противодействие или противоположность (Antikörper, antiautoritär).",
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
				en: "Negates or reverses a state or process in Latin/French loanwords (Desinteresse, desinfizieren).",
				ru: "Обозначает отсутствие или обратный процесс в заимствованиях (Desinteresse, desinfizieren).",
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
				en: "Marks negation, mismatch, or separation in international vocabulary (Disharmonie, disqualifizieren).",
				ru: "Указывает на нарушение, отрицание или разделение (Disharmonie, disqualifizieren).",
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
				en: "Marks a former role or relationship (Exfreund, Exminister) or outward movement in Latinate roots (Export).",
				ru: "Обозначает бывший статус (Exfreund, Exminister) или движение наружу (Export).",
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
				en: "Expresses relation or exchange between two or more domains (international, interkulturell, Interaktion).",
				ru: "Обозначает связь или взаимодействие между сторонами (international, interkulturell).",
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
				en: "Places an era, condition, or event after a reference point (Postmoderne, postoperativ).",
				ru: "Указывает на время или состояние после события/эпохи (Postmoderne, postoperativ).",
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
				en: "Places something earlier in time or position (prähistorisch, Präfix, präventiv).",
				ru: "Указывает на предшествование во времени или положении (prähistorisch, Präfix).",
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
				en: "Marks support or alignment (proeuropäisch) or forward/preliminary status (Proseminar, Projekt).",
				ru: "Обозначает поддержку (proeuropäisch) или предварительность/движение вперёд (Proseminar).",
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
				en: "Signals repetition, restoration, or return in loanwords (Rekonstruktion, reaktivieren, Reform).",
				ru: "Обозначает повтор, возврат или восстановление (Rekonstruktion, reaktivieren).",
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
				en: "Intensifies nouns and adjectives to an exceptional degree (Supermarkt, Superheld, supermodern).",
				ru: "Усиливает существительные и прилагательные до превосходной степени (Supermarkt, supermodern).",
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
				en: "Marks crossing, transfer, or going beyond a boundary (transatlantisch, Transport, transparent).",
				ru: "Обозначает пересечение границы, перенос или переход (transatlantisch, Transport).",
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
				en: "Short for elektronisch before a hyphen in modern compounds (E-Mail, E-Book, E-Auto).",
				ru: "Сокращение от elektronisch перед дефисом в современных сложных словах (E-Mail, E-Book, E-Auto).",
			},
			examples: ["E-Mail", "E-Book", "E-Auto"],
		}),
	];
