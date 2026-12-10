import type { MorphemeCatalogEntry } from "./morpheme-catalog.js";

export const germanParticleMorphemeCatalog: readonly MorphemeCatalogEntry[] = [
	// ── Core separable & dual verb particles ──
	{
		language: "de",
		canonicalForm: "ab-",
		kind: "Prefix",
		separability: "Separable",
		gloss: {
			en: "off / away / down / cancellation",
			ru: "от-, с-, вниз, отмена, завершение",
		},
		coreFunction: {
			en: "Departure, detachment, downward movement, or canceling (abfahren, abnehmen, absagen).",
			ru: "Отправление, отделение, движение вниз или отмена (abfahren, abnehmen, absagen).",
		},
		examples: ["abfahren", "abholen", "absagen", "abnehmen"],
	},
	{
		language: "de",
		canonicalForm: "an-",
		kind: "Prefix",
		separability: "Separable",
		gloss: {
			en: "at / on / toward / beginning / switching on",
			ru: "при-, к-, на-, начало, включение",
		},
		coreFunction: {
			en: "Approach/arrival (ankommen), attachment (anziehen), onset (anfangen), or switching on (anmachen).",
			ru: "Приближение (ankommen), присоединение (anziehen), начало (anfangen), включение (anmachen).",
		},
		examples: ["ankommen", "anfangen", "ansehen", "anrufen"],
	},
	{
		language: "de",
		canonicalForm: "auf-",
		kind: "Prefix",
		separability: "Separable",
		gloss: {
			en: "up / open / onto / completion",
			ru: "вверх, открывание, на-, завершение",
		},
		coreFunction: {
			en: "Upward motion (aufstehen), opening (aufmachen), stopping/finishing (aufhören, aufessen).",
			ru: "Движение вверх (aufstehen), открытие (aufmachen), завершение (aufhören, aufräumen).",
		},
		examples: ["aufstehen", "aufmachen", "aufhören", "aufpassen"],
	},
	{
		language: "de",
		canonicalForm: "aus-",
		kind: "Prefix",
		separability: "Separable",
		gloss: {
			en: "out / off / completely / selection",
			ru: "из-, вы-, выключение, до конца",
		},
		coreFunction: {
			en: "Outward motion (ausgehen), switching off (ausmachen), thoroughness (ausschlafen), selection (auswählen).",
			ru: "Движение наружу (ausgehen), выключение (ausmachen), выбор (auswählen), полнота (ausruhen).",
		},
		examples: ["ausgehen", "aussehen", "auswählen", "ausdrücken"],
	},
	{
		language: "de",
		canonicalForm: "bei-",
		kind: "Prefix",
		separability: "Separable",
		gloss: {
			en: "alongside / adding / contributing / teaching",
			ru: "при-, добавление, участие, содействие",
		},
		coreFunction: {
			en: "Joining, adding, or contributing (beitragen, beitreten, beibringen).",
			ru: "Присоединение, вклад, обучение (beitragen, beitreten, beibringen).",
		},
		examples: ["beitragen", "beibringen", "beitreten", "beibehalten"],
	},
	{
		language: "de",
		canonicalForm: "ein-",
		kind: "Prefix",
		separability: "Separable",
		gloss: {
			en: "in / into / inward / settling in",
			ru: "в-, внутрь, привыкание, покупка",
		},
		coreFunction: {
			en: "Inward movement (einsteigen, eintreten), taking in (einkaufen, einladen), or falling into a state (einschlafen).",
			ru: "Движение внутрь (einsteigen), вовлечение (einladen, einkaufen), вход в состояние (einschlafen).",
		},
		examples: ["einkaufen", "einladen", "einsteigen", "einschlafen"],
	},
	{
		language: "de",
		canonicalForm: "fort-",
		kind: "Prefix",
		separability: "Separable",
		gloss: {
			en: "away / forth / continuing",
			ru: "прочь / продолжение дальше",
		},
		coreFunction: {
			en: "Moving away (fortgehen) or continuing onwards (fortsetzen, fortfahren).",
			ru: "Удаление (fortgehen) или продолжение (fortsetzen).",
		},
		examples: ["fortsetzen", "fortfahren", "fortschreiten"],
	},
	{
		language: "de",
		canonicalForm: "her-",
		kind: "Prefix",
		separability: "Separable",
		gloss: {
			en: "hither / toward the speaker",
			ru: "сюда, по направлению к говорящему",
		},
		coreFunction: {
			en: "Deictic direction toward the speaker's viewpoint (herkommen, herstellen).",
			ru: "Направление к говорящему (herkommen, herbringen), также в производных (herstellen).",
		},
		examples: ["herkommen", "herstellen", "herausfinden"],
	},
	{
		language: "de",
		canonicalForm: "hin-",
		kind: "Prefix",
		separability: "Separable",
		gloss: {
			en: "thither / away from the speaker / down onto",
			ru: "туда, от говорящего / вниз",
		},
		coreFunction: {
			en: "Deictic direction away from the speaker (hingehen, hinweisen) or settling down (sich hinsetzen).",
			ru: "Направление от говорящего (hingehen, hinweisen) или опускание (sich hinsetzen).",
		},
		examples: ["hingehen", "hinweisen", "hinsetzen", "hinzufügen"],
	},
	{
		language: "de",
		canonicalForm: "los-",
		kind: "Prefix",
		separability: "Separable",
		gloss: {
			en: "off / loose / starting abruptly",
			ru: "резкое начало, отрыв, освобождение",
		},
		coreFunction: {
			en: "Sudden onset (losgehen, losfahren) or releasing/detaching (loslassen, loswerden).",
			ru: "Резкий старт (losgehen, losfahren) или освобождение (loslassen, loswerden).",
		},
		examples: ["losgehen", "losfahren", "loslassen", "loswerden"],
	},
	{
		language: "de",
		canonicalForm: "mit-",
		kind: "Prefix",
		separability: "Separable",
		gloss: {
			en: "with / along / co- / together",
			ru: "с-, со-, вместе, участие",
		},
		coreFunction: {
			en: "Accompaniment or joint participation (mitkommen, mitnehmen, mitmachen, mitteilen).",
			ru: "Совместное действие или сопровождение (mitkommen, mitnehmen, mitarbeiten).",
		},
		examples: ["mitkommen", "mitnehmen", "mitmachen", "mitteilen"],
	},
	{
		language: "de",
		canonicalForm: "nach-",
		kind: "Prefix",
		separability: "Separable",
		gloss: {
			en: "after / following / checking / imitating",
			ru: "вслед, за-, повторная проверка, размышление",
		},
		coreFunction: {
			en: "Following/repeating (nachmachen), reflecting/checking (nachdenken, nachsehen), yielding (nachgeben).",
			ru: "Следование и повторение (nachmachen), проверка и раздумье (nachdenken, nachsehen).",
		},
		examples: ["nachdenken", "nachsehen", "nachfragen", "nachgeben"],
	},
	{
		language: "de",
		canonicalForm: "vor-",
		kind: "Prefix",
		separability: "Separable",
		gloss: {
			en: "before / forward / in front / presenting / planning",
			ru: "перед-, вперёд, заранее, показ, замысел",
		},
		coreFunction: {
			en: "Advance preparation (vorbereiten), presentation/imagination (vorstellen), precedence (vorziehen), planning (vorhaben).",
			ru: "Подготовка заранее (vorbereiten), представление (vorstellen), преимущество (vorziehen).",
		},
		examples: ["vorstellen", "vorbereiten", "vorschlagen", "vorhaben"],
	},
	{
		language: "de",
		canonicalForm: "weg-",
		kind: "Prefix",
		separability: "Separable",
		gloss: {
			en: "away / off / gone",
			ru: "прочь, у-, в сторону",
		},
		coreFunction: {
			en: "Removal or departure from a place (weggehen, wegnehmen, wegwerfen).",
			ru: "Удаление, уход, выбрасывание (weggehen, wegnehmen, wegwerfen).",
		},
		examples: ["weggehen", "wegnehmen", "wegwerfen", "weglassen"],
	},
	{
		language: "de",
		canonicalForm: "weiter-",
		kind: "Prefix",
		separability: "Separable",
		gloss: {
			en: "further / continuing / passing on",
			ru: "дальше, продолжение, передача далее",
		},
		coreFunction: {
			en: "Continuing an action (weitergehen, weitermachen) or passing something onward (weitergeben).",
			ru: "Продолжение действия (weitergehen, weiterlesen) или передача дальше (weitergeben).",
		},
		examples: [
			"weitergehen",
			"weitermachen",
			"weitergeben",
			"weiterhelfen",
		],
	},
	{
		language: "de",
		canonicalForm: "zu-",
		kind: "Prefix",
		separability: "Separable",
		gloss: {
			en: "closed / toward / adding / agreeing",
			ru: "закрытие, к-, добавление, согласие",
		},
		coreFunction: {
			en: "Closing (zumachen), paying attention/directed toward (zuhören, zusehen), agreeing (zustimmen), increasing (zunehmen).",
			ru: "Закрывание (zumachen), внимание к объекту (zuhören), согласие (zustimmen), рост (zunehmen).",
		},
		examples: ["zumachen", "zuhören", "zustimmen", "zunehmen"],
	},
	{
		language: "de",
		canonicalForm: "zurück-",
		kind: "Prefix",
		separability: "Separable",
		gloss: {
			en: "back / returning / receding",
			ru: "назад, обратно, возврат",
		},
		coreFunction: {
			en: "Return to origin or previous state (zurückkommen, zurückgeben, zurückkehren).",
			ru: "Возвращение в исходную точку или состояние (zurückkommen, zurückgeben).",
		},
		examples: [
			"zurückkommen",
			"zurückgeben",
			"zurückkehren",
			"zurückhalten",
		],
	},
	{
		language: "de",
		canonicalForm: "zusammen-",
		kind: "Prefix",
		separability: "Separable",
		gloss: {
			en: "together / combining / collapsing",
			ru: "вместе, соединение, сведение / крушение",
		},
		coreFunction: {
			en: "Joining/summarizing (zusammenfassen, zusammenarbeiten) or collapsing together (zusammenbrechen).",
			ru: "Объединение и обобщение (zusammenfassen, zusammenarbeiten) или обрушение (zusammenbrechen).",
		},
		examples: [
			"zusammenfassen",
			"zusammenarbeiten",
			"zusammenhängen",
			"zusammenbrechen",
		],
	},

	// ── Dual prefixes (trennbar = konkret/betont vs untrennbar = abstrakt/unbetont) ──
	{
		language: "de",
		canonicalForm: "durch-",
		kind: "Prefix",
		separability: "Dual",
		gloss: {
			en: "through / across / thoroughly (separable = physical; inseparable = figurative/penetrating)",
			ru: "сквозь, через, насквозь (разд. = буквально; неразд. = переносно/полностью)",
		},
		coreFunction: {
			en: "Stressed separable for concrete/complete passage (durchführen, durchlesen); unstressed inseparable for penetrating/abstract action (durchdenken).",
			ru: "Ударная разделяемая — конкретное прохождение (durchführen); безударная неразделяемая — сквозное осмысление (durchdenken).",
		},
		examples: ["durchführen", "durchsetzen", "durchdenken", "durchbrechen"],
	},
	{
		language: "de",
		canonicalForm: "über-",
		kind: "Prefix",
		separability: "Dual",
		gloss: {
			en: "over / across / excess (separable = physical crossing; inseparable = figurative/excess)",
			ru: "пере-, через-, сверх- (разд. = физически через; неразд. = переносно/избыток)",
		},
		coreFunction: {
			en: "Separable for crossing/overflow (überlaufen, übersetzen 'ferry across'); inseparable for figurative transfer or oversight (übersetzen 'translate', überlegen, überraschen).",
			ru: "Разделяемая — переправа/перелив (übersetzen «перевезти»); неразделяемая — перевод, обдумывание, избыток (übersetzen «перевести», überlegen).",
		},
		examples: ["übersetzen", "überlegen", "übernehmen", "überraschen"],
	},
	{
		language: "de",
		canonicalForm: "um-",
		kind: "Prefix",
		separability: "Dual",
		gloss: {
			en: "around / change / knock over (separable = change/turn; inseparable = surround/bypass)",
			ru: "пере-, вокруг, опрокидывание (разд. = смена/поворот; неразд. = обход/охват)",
		},
		coreFunction: {
			en: "Separable marks reversal, change, or knocking down (umziehen 'move house', umfahren 'run over'); inseparable marks surrounding or bypassing (umfahren 'drive around', umarmen).",
			ru: "Разделяемая — смена, сбивание (umziehen «переезжать», umfahren «сбить»); неразделяемая — обход/объятие (umfahren «объехать», umarmen).",
		},
		examples: ["umziehen", "umfahren", "umgehen", "umfassen"],
	},
	{
		language: "de",
		canonicalForm: "unter-",
		kind: "Prefix",
		separability: "Dual",
		gloss: {
			en: "under / below / among (separable = downward; inseparable = support/suppress/undertake)",
			ru: "под-, ниже (разд. = вниз/под; неразд. = предпринимать, прерывать, подавлять)",
		},
		coreFunction: {
			en: "Separable for concrete sinking/shelter (untergehen, unterbringen); inseparable for abstract actions (unterscheiden, unterstützen, unternehmen).",
			ru: "Разделяемая — погружение/размещение (untergehen, unterbringen); неразделяемая — абстрактные значения (unterscheiden, unterstützen).",
		},
		examples: [
			"unterscheiden",
			"unterstützen",
			"unternehmen",
			"untergehen",
		],
	},
	{
		language: "de",
		canonicalForm: "wieder-",
		kind: "Prefix",
		separability: "Dual",
		gloss: {
			en: "again / back (mostly separable; inseparable in wiederholen 'repeat')",
			ru: "снова, обратно (обычно разд.; неразд. в wiederholen «повторять»)",
		},
		coreFunction: {
			en: "Repetition or restoration (wiederkommen, wiederfinden); inseparable in wiederholen ('repeat').",
			ru: "Повтор или возврат (wiederkommen, wiedererkennen); неразделяемая в wiederholen («повторять»).",
		},
		examples: ["wiederholen", "wiederkommen", "wiedererkennen"],
	},
];
