import type { MorphemeCatalogEntry } from "./morpheme-catalog.js";

export const germanSuffixMorphemeCatalog: readonly MorphemeCatalogEntry[] = [
	// ── Productive derivational suffixes (aligned with affixes.ts) ──
	{
		language: "de",
		canonicalForm: "-ung",
		kind: "Suffix",
		gloss: {
			en: "action, process, or result noun (always die, Fem)",
			ru: "процесс или результат действия (всегда жен. род, die)",
		},
		coreFunction: {
			en: "Derives feminine abstract/result nouns from verbs (entscheiden → die Entscheidung).",
			ru: "Образует существительные женского рода от глаголов (erklären → die Erklärung).",
		},
		examples: ["Entscheidung", "Erklärung", "Bedeutung", "Wohnung"],
	},
	{
		language: "de",
		canonicalForm: "-heit",
		kind: "Suffix",
		gloss: {
			en: "quality or state noun (-heit / -keit / -igkeit; always die, Fem)",
			ru: "качество или состояние (-heit/-keit/-igkeit; всегда жен. род, die)",
		},
		coreFunction: {
			en: "Derives feminine state/quality nouns from adjectives and nouns (frei → Freiheit, möglich → Möglichkeit).",
			ru: "Образует существительные жен. рода со значением свойства/состояния (frei → Freiheit, möglich → Möglichkeit).",
		},
		examples: ["Freiheit", "Möglichkeit", "Wahrheit", "Genauigkeit"],
	},
	{
		language: "de",
		canonicalForm: "-schaft",
		kind: "Suffix",
		gloss: {
			en: "collective group, state, or domain (always die, Fem)",
			ru: "сообщество, состояние или сфера (всегда жен. род, die)",
		},
		coreFunction: {
			en: "Forms feminine collectives and states from nouns/adjectives (Freund → Freundschaft, wissen → Wissenschaft).",
			ru: "Образует собирательные и абстрактные существительные жен. рода (Freundschaft, Wirtschaft).",
		},
		examples: [
			"Freundschaft",
			"Wissenschaft",
			"Gesellschaft",
			"Eigenschaft",
		],
	},
	{
		language: "de",
		canonicalForm: "-tum",
		kind: "Suffix",
		gloss: {
			en: "realm, condition, or collective (usually das, Neut)",
			ru: "область, состояние, совокупность (обычно ср. род, das)",
		},
		coreFunction: {
			en: "Derives mostly neuter abstract/collective nouns (Eigentum, Wachstum; exceptions: der Irrtum, der Reichtum).",
			ru: "Обычно ср. род (Eigentum, Wachstum), исключения м. рода: der Irrtum, der Reichtum.",
		},
		examples: ["Eigentum", "Wachstum", "Irrtum", "Reichtum"],
	},
	{
		language: "de",
		canonicalForm: "-nis",
		kind: "Suffix",
		gloss: {
			en: "result, event, or state noun (mostly das, some die)",
			ru: "результат, событие или состояние (обычно das, часть die)",
		},
		coreFunction: {
			en: "Forms result/state nouns from verbs and adjectives (Ergebnis, Verständnis, Kenntnis).",
			ru: "Образует существительные результата/состояния (das Ergebnis, die Kenntnis).",
		},
		examples: ["Ergebnis", "Verständnis", "Erlebnis", "Kenntnis"],
	},
	{
		language: "de",
		canonicalForm: "-er",
		kind: "Suffix",
		gloss: {
			en: "agent, tool, or inhabitant noun (der, Masc)",
			ru: "деятель, прибор или житель (муж. род, der)",
		},
		coreFunction: {
			en: "Derives masculine agent/instrument nouns from verbs (lehren → Lehrer, drucken → Drucker) and inhabitants (Berliner).",
			ru: "Образует существительные муж. рода: профессия/деятель (Lehrer), прибор (Drucker), житель (Berliner).",
		},
		examples: ["Lehrer", "Fahrer", "Drucker", "Besucher"],
	},
	{
		language: "de",
		canonicalForm: "-in",
		kind: "Suffix",
		gloss: {
			en: "female person / occupation marker (always die, Fem)",
			ru: "женский род профессии/лица (всегда die)",
		},
		coreFunction: {
			en: "Derives feminine counterparts of person nouns (Lehrer → Lehrerin, Arzt → Ärztin).",
			ru: "Образует женские формы существительных-лиц (Lehrerin, Ärztin).",
		},
		examples: ["Lehrerin", "Ärztin", "Freundin", "Studentin"],
	},
	{
		language: "de",
		canonicalForm: "-chen",
		kind: "Suffix",
		gloss: {
			en: "diminutive / affectionate (always das, Neut; often umlauts stem)",
			ru: "уменьшительно-ласкательный суффикс (всегда ср. род, das)",
		},
		coreFunction: {
			en: "Forms neuter diminutives, usually with stem umlaut (Haus → Häuschen, Brot → Brötchen).",
			ru: "Образует уменьшительные существительные ср. рода, часто с умлаутом (Häuschen, Brötchen).",
		},
		examples: ["Brötchen", "Mädchen", "Häuschen", "Stückchen"],
	},
	{
		language: "de",
		canonicalForm: "-lein",
		kind: "Suffix",
		gloss: {
			en: "diminutive (literary/southern; always das, Neut)",
			ru: "уменьшительный суффикс (книжн./южн.; всегда das)",
		},
		coreFunction: {
			en: "Forms neuter diminutives, especially after -ch/-g or in southern/literary German (Buch → Büchlein).",
			ru: "Образует уменьшительные существительные ср. рода, особенно после -ch/-g (Büchlein, Fräulein).",
		},
		examples: ["Büchlein", "Tischlein", "Vöglein"],
	},
	{
		language: "de",
		canonicalForm: "-bar",
		kind: "Suffix",
		gloss: {
			en: "-able / -ible (can be done)",
			ru: "способность подвергнуться действию («-емый/-имый»)",
		},
		coreFunction: {
			en: "Derives passive-potential adjectives from transitive verbs (lesen → lesbar, lösen → lösbar, danken → dankbar).",
			ru: "Образует прилагательные возможности действия от глаголов (machbar, sichtbar, vergleichbar).",
		},
		examples: ["machbar", "sichtbar", "vergleichbar", "dankbar"],
	},
	{
		language: "de",
		canonicalForm: "-lich",
		kind: "Suffix",
		gloss: {
			en: "-ly / -ish / pertaining to / periodic",
			ru: "свойство, принадлежность, периодичность",
		},
		coreFunction: {
			en: "Productive adjective suffix for relation (freundlich), frequency (täglich), or feasibility (verständlich).",
			ru: "Прилагательные свойства (freundlich), периодичности (täglich) или возможности (verständlich).",
		},
		examples: ["freundlich", "möglich", "täglich", "verständlich"],
	},
	{
		language: "de",
		canonicalForm: "-ig",
		kind: "Suffix",
		gloss: {
			en: "-y / having or characterized by",
			ru: "обладающий признаком («-истый/-ный»)",
		},
		coreFunction: {
			en: "Derives adjectives meaning 'having X' from nouns and adverbs (Ruhe → ruhig, Sonne → sonnig, heute → heutig).",
			ru: "Образует прилагательные «имеющий X» от существительных и наречий (sonnig, wichtig, heutig).",
		},
		examples: ["wichtig", "ruhig", "sonnig", "häufig"],
	},
	{
		language: "de",
		canonicalForm: "-isch",
		kind: "Suffix",
		gloss: {
			en: "-ic / -ish / origin, style, or pejorative similarity",
			ru: "принадлежность, стиль, происхождение («-ский/-ический»)",
		},
		coreFunction: {
			en: "Marks geographic/domain origin (deutsch/europäisch, technisch) or evaluative manner (kindisch vs kindlich).",
			ru: "Обозначает происхождение/сферу (technisch, politisch) или оттенок оценки (kindisch).",
		},
		examples: ["technisch", "typisch", "praktisch", "kindisch"],
	},
	{
		language: "de",
		canonicalForm: "-los",
		kind: "Suffix",
		gloss: {
			en: "-less / without",
			ru: "отсутствие признака («без-»)",
		},
		coreFunction: {
			en: "Derives privative adjectives from nouns meaning 'without X' (Arbeit → arbeitslos, Sinn → sinnlos).",
			ru: "Образует прилагательные отсутствия чего-либо (arbeitslos, sinnlos, kostenlos).",
		},
		examples: ["arbeitslos", "sinnlos", "kostenlos", "hilflos"],
	},
	{
		language: "de",
		canonicalForm: "-voll",
		kind: "Suffix",
		gloss: {
			en: "-ful / full of",
			ru: "полный чего-либо («-полный»)",
		},
		coreFunction: {
			en: "Derives adjectives from nouns meaning 'full of X' (Sinn → sinnvoll, Wert → wertvoll).",
			ru: "Образует прилагательные со значением «полный X» (sinnvoll, wertvoll, liebevoll).",
		},
		examples: ["sinnvoll", "wertvoll", "liebevoll", "mühevoll"],
	},
	{
		language: "de",
		canonicalForm: "-haft",
		kind: "Suffix",
		gloss: {
			en: "like / inclined to / having the quality of",
			ru: "подобный, склонный к, обладающий качеством",
		},
		coreFunction: {
			en: "Derives qualitative adjectives from nouns/verbs (Zweifel → zweifelhaft, Märchen → märchenhaft).",
			ru: "Образует качественные прилагательные (zweifelhaft, dauerhaft, ernsthaft).",
		},
		examples: ["ernsthaft", "dauerhaft", "zweifelhaft", "märchenhaft"],
	},
	{
		language: "de",
		canonicalForm: "-sam",
		kind: "Suffix",
		gloss: {
			en: "tending to / characterized by (-some)",
			ru: "склонный к, характеризующийся",
		},
		coreFunction: {
			en: "Derives adjectives of tendency or manner (sparen → sparsam, Aufmerksamkeit → aufmerksam, gemeinsam).",
			ru: "Образует прилагательные склонности или способа (sparsam, aufmerksam, gemeinsam).",
		},
		examples: ["gemeinsam", "aufmerksam", "sparsam", "langsam"],
	},
	{
		language: "de",
		canonicalForm: "-weise",
		kind: "Suffix",
		gloss: {
			en: "in the manner of / -wise / by units",
			ru: "способом / по частям / с точки зрения",
		},
		coreFunction: {
			en: "Derives manner/comment adverbs (glücklicherweise, teilweise, schrittweise).",
			ru: "Образует наречия образа действия или оценки (glücklicherweise, teilweise, beispielsweise).",
		},
		examples: [
			"teilweise",
			"beispielsweise",
			"glücklicherweise",
			"normalerweise",
		],
	},
	{
		language: "de",
		canonicalForm: "-ier",
		kind: "Suffix",
		gloss: {
			en: "foreign-stem verb suffix (-ieren; no ge- in Partizip II)",
			ru: "глагольный суффикс заимствований (-ieren; без ge- в Partizip II)",
		},
		coreFunction: {
			en: "Forms regular weak verbs (studieren, funktionieren, informieren) that omit ge- in the past participle.",
			ru: "Образует слабые глаголы (studieren, funktionieren), не принимающие ge- в Partizip II.",
		},
		examples: ["studieren", "funktionieren", "informieren", "diskutieren"],
	},
];
