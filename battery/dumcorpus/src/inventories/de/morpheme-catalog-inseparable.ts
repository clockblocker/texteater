import type { MorphemeCatalogEntry } from "./morpheme-catalog.js";

export const germanInseparableMorphemeCatalog: readonly MorphemeCatalogEntry[] =
	[
		// ── Inseparable verb prefixes (unbetont, kein ge- im Partizip II) ──
		{
			language: "de",
			canonicalForm: "be-",
			kind: "Prefix",
			separability: "Inseparable",
			gloss: {
				en: "transitivizing / directing action onto an object",
				ru: "делает глагол переходным, направляет действие на объект",
			},
			coreFunction: {
				en: "Turns intransitive verbs transitive (antworten → beantworten) or derives verbs from nouns/adjectives (decken → bedecken).",
				ru: "Превращает непереходный глагол в переходный (arbeiten → bearbeiten) или образует глагол от существительного.",
			},
			examples: ["beantworten", "besuchen", "bearbeiten", "beschreiben"],
		},
		{
			language: "de",
			canonicalForm: "emp-",
			kind: "Prefix",
			separability: "Inseparable",
			gloss: {
				en: "receiving / perceiving (allomorph of ent- before f-)",
				ru: "получение, восприятие (вариант ent- перед f-)",
			},
			coreFunction: {
				en: "Historical assimilation of ent- before f-: marks reception, recommendation, or sensation.",
				ru: "Исторический вариант ent- перед f-: обозначает приём, ощущение или рекомендацию.",
			},
			examples: ["empfangen", "empfehlen", "empfinden"],
		},
		{
			language: "de",
			canonicalForm: "ent-",
			kind: "Prefix",
			separability: "Inseparable",
			gloss: {
				en: "away / removal / beginning / reversal",
				ru: "удаление, лишение, начало действия, отмена",
			},
			coreFunction: {
				en: "Marks separation, removal, deprivation (entfernen, entdecken), or inception (entstehen).",
				ru: "Обозначает отделение, снятие (entdecken, entfernen) или возникновение (entstehen).",
			},
			examples: ["entdecken", "entscheiden", "entstehen", "entfernen"],
		},
		{
			language: "de",
			canonicalForm: "er-",
			kind: "Prefix",
			separability: "Inseparable",
			gloss: {
				en: "achieving / completion / result / upward onset",
				ru: "достижение результата, завершение, становление",
			},
			coreFunction: {
				en: "Often marks successful completion or attainment (erreichen, erfahren) or entering a state (erkranken).",
				ru: "Часто выражает достижение цели (erreichen, erkennen) или переход в состояние (erkranken).",
			},
			examples: ["erreichen", "erklären", "erkennen", "erfahren"],
		},
		{
			language: "de",
			canonicalForm: "ge-",
			kind: "Prefix",
			separability: "Inseparable",
			gloss: {
				en: "collective nouns / lexicalized verb prefix",
				ru: "собирательные существительные / лексикализованная приставка",
			},
			coreFunction: {
				en: "Forms neuter collective nouns (Gebirge, Geschwister) and lexicalized inseparable verbs (gehören, gelingen).",
				ru: "Образует собирательные существительные ср. рода (Gebirge) и неразделяемые глаголы (gehören, gelingen).",
			},
			examples: ["gehören", "gelingen", "Gebirge", "Gespräch"],
		},
		{
			language: "de",
			canonicalForm: "miss-",
			kind: "Prefix",
			separability: "Inseparable",
			gloss: {
				en: "wrongly / failure / opposite (mis-)",
				ru: "неправильно, неудачно, противоположность",
			},
			coreFunction: {
				en: "Marks failure, error, or negative inversion on verbs and nouns (missverstehen, Misserfolg).",
				ru: "Выражает ошибку, неудачу или отрицательный смысл (missverstehen, Misstrauen).",
			},
			examples: [
				"missverstehen",
				"misslingen",
				"Misstrauen",
				"Misserfolg",
			],
		},
		{
			language: "de",
			canonicalForm: "ver-",
			kind: "Prefix",
			separability: "Inseparable",
			gloss: {
				en: "change of state / away / mistake / completion",
				ru: "изменение состояния, расходование, ошибка, завершение",
			},
			coreFunction: {
				en: "Germany's most versatile inseparable prefix: transformation (verändern), error (sich verlaufen), spending (verbrauchen), or away (verlassen).",
				ru: "Самая продуктивная приставка: изменение (verändern), ошибка (sich verlaufen), расходование (verbrauchen), уход (verlassen).",
			},
			examples: ["verstehen", "verändern", "vergessen", "verlieren"],
		},
		{
			language: "de",
			canonicalForm: "zer-",
			kind: "Prefix",
			separability: "Inseparable",
			gloss: {
				en: "apart / to pieces / destruction",
				ru: "разрушение, раздробление на части",
			},
			coreFunction: {
				en: "Consistently signals breaking apart or destruction (zerbrechen, zerstören, zerreißen).",
				ru: "Почти всегда указывает на разрушение или распад на куски (zerbrechen, zerstören).",
			},
			examples: ["zerstören", "zerbrechen", "zerreißen", "zerlegen"],
		},

		// ── Nominal / adjectival prefixes ──
		{
			language: "de",
			canonicalForm: "un-",
			kind: "Prefix",
			separability: "Nominal",
			gloss: {
				en: "not / un- / opposite / unnatural",
				ru: "отрицание «не-», противоположность",
			},
			coreFunction: {
				en: "Negates adjectives and nouns (unglücklich, Unsinn) or marks excess/badness (Unwetter).",
				ru: "Отрицает прилагательные и существительные (unmöglich, Unsinn) или выражает дурную крайность (Unwetter).",
			},
			examples: ["unmöglich", "unglücklich", "Unsinn", "Unrecht"],
		},
		{
			language: "de",
			canonicalForm: "ur-",
			kind: "Prefix",
			separability: "Nominal",
			gloss: {
				en: "original / primordial / very (proto-)",
				ru: "изначальный, древнейший, «пра-» / очень",
			},
			coreFunction: {
				en: "Marks origin/antiquity (Ursprung, Urgroßmutter) or intensifies adjectives (uralt, urgemütlich).",
				ru: "Указывает на первоисточник (Ursprung) или крайнюю степень (uralt).",
			},
			examples: ["Ursprung", "Ursache", "uralt", "Urlaub"],
		},
	];
