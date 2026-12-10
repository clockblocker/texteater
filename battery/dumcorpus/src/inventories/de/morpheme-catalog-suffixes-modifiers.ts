import {
	type MorphemeCatalogEntry,
	singleSenseMorpheme,
} from "../morpheme-catalog-types.js";

export const germanModifierSuffixMorphemeCatalog: readonly MorphemeCatalogEntry[] =
	[
		// ── Adjective-forming suffixes ──
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-bar",
			kind: "Suffix",
			derivedPos: "ADJ",
			gloss: {
				en: "-able / -ible (can be done)",
				ru: "способность подвергнуться действию («-емый/-имый»)",
			},
			coreFunction: {
				en: "Derives passive-potential adjectives from transitive verbs (lesen → lesbar, lösen → lösbar, danken → dankbar).",
				ru: "Образует прилагательные возможности действия от глаголов (machbar, sichtbar, vergleichbar).",
			},
			examples: ["machbar", "sichtbar", "vergleichbar", "dankbar"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-lich",
			kind: "Suffix",
			derivedPos: "ADJ",
			gloss: {
				en: "-ly / -ish / pertaining to / periodic",
				ru: "свойство, принадлежность, периодичность",
			},
			coreFunction: {
				en: "Productive adjective suffix for relation (freundlich), frequency (täglich), or feasibility (verständlich).",
				ru: "Прилагательные свойства (freundlich), периодичности (täglich) или возможности (verständlich).",
			},
			examples: ["freundlich", "möglich", "täglich", "verständlich"],
		}),
		{
			language: "de",
			canonicalForm: "-ig",
			kind: "Suffix",
			catalogTier: "core",
			showFormations: true,
			gloss: {
				en: "-y / having a trait · verb-forming (-igen)",
				ru: "обладающий признаком · глагольный суффикс (-igen)",
			},
			coreFunction: {
				en: "Derives adjectives meaning 'having X' (sonnig, ruhig, heutig) and also forms factitive/causative verbs in -igen (reinigen, beschäftigen).",
				ru: "Образует прилагательные «имеющий X» (sonnig, ruhig) и глаголы действия на -igen (reinigen, beschäftigen).",
			},
			senses: [
				{
					label: {
						en: "Adjective suffix",
						ru: "Суффикс прилагательных",
					},
					derivedPos: "ADJ",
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
					label: {
						en: "Verbal suffix (-igen)",
						ru: "Глагольный суффикс (-igen)",
					},
					derivedPos: "VERB",
					gloss: {
						en: "causative/factitive verb suffix (-igen)",
						ru: "глагольный суффикс действия (-igen)",
					},
					coreFunction: {
						en: "Derives transitive verbs from adjectives or nouns meaning 'make X' or 'cause X' (rein → reinigen, Ende → beendigen, Angst → verängstigen).",
						ru: "Образует переходные глаголы от прилагательных и существительных (reinigen, beschäftigen, bestätigen).",
					},
					examples: [
						"reinigen",
						"beschäftigen",
						"bestätigen",
						"kündigen",
					],
				},
			],
			examples: ["wichtig", "sonnig", "reinigen", "beschäftigen"],
		},
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-isch",
			kind: "Suffix",
			derivedPos: "ADJ",
			gloss: {
				en: "-ic / -ish / origin, style, or pejorative similarity",
				ru: "принадлежность, стиль, происхождение («-ский/-ический»)",
			},
			coreFunction: {
				en: "Marks geographic or domain origin (europäisch, technisch) or evaluative manner (kindisch vs kindlich).",
				ru: "Обозначает происхождение/сферу (technisch, politisch) или оттенок оценки (kindisch).",
			},
			examples: ["technisch", "typisch", "praktisch", "kindisch"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-los",
			kind: "Suffix",
			derivedPos: "ADJ",
			gloss: {
				en: "-less / without",
				ru: "отсутствие признака («без-»)",
			},
			coreFunction: {
				en: "Derives privative adjectives from nouns meaning 'without X' (Arbeit → arbeitslos, Sinn → sinnlos).",
				ru: "Образует прилагательные отсутствия чего-либо (arbeitslos, sinnlos, kostenlos).",
			},
			examples: ["arbeitslos", "sinnlos", "kostenlos", "hilflos"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-voll",
			kind: "Suffix",
			derivedPos: "ADJ",
			gloss: {
				en: "-ful / full of",
				ru: "полный чего-либо («-полный»)",
			},
			coreFunction: {
				en: "Derives adjectives from nouns meaning 'full of X' (Sinn → sinnvoll, Wert → wertvoll).",
				ru: "Образует прилагательные со значением «полный X» (sinnvoll, wertvoll, liebevoll).",
			},
			examples: ["sinnvoll", "wertvoll", "liebevoll", "mühevoll"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-haft",
			kind: "Suffix",
			derivedPos: "ADJ",
			gloss: {
				en: "like / inclined to / having the quality of",
				ru: "подобный, склонный к, обладающий качеством",
			},
			coreFunction: {
				en: "Derives qualitative adjectives from nouns and verbs (Zweifel → zweifelhaft, Märchen → märchenhaft).",
				ru: "Образует качественные прилагательные (zweifelhaft, dauerhaft, ernsthaft).",
			},
			examples: ["ernsthaft", "dauerhaft", "zweifelhaft", "märchenhaft"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-sam",
			kind: "Suffix",
			derivedPos: "ADJ",
			gloss: {
				en: "tending to / characterized by (-some)",
				ru: "склонный к, характеризующийся",
			},
			coreFunction: {
				en: "Derives adjectives of tendency or manner (sparen → sparsam, Aufmerksamkeit → aufmerksam, gemeinsam).",
				ru: "Образует прилагательные склонности или способа (sparsam, aufmerksam, gemeinsam).",
			},
			examples: ["gemeinsam", "aufmerksam", "sparsam", "langsam"],
		}),

		// ── Adverb-forming suffixes ──
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-weise",
			kind: "Suffix",
			derivedPos: "ADV",
			gloss: {
				en: "in the manner of / -wise / by units",
				ru: "способом / по частям / с точки зрения",
			},
			coreFunction: {
				en: "Derives manner and comment adverbs (glücklicherweise, teilweise, schrittweise).",
				ru: "Образует наречия образа действия или оценки (glücklicherweise, teilweise, beispielsweise).",
			},
			examples: [
				"teilweise",
				"beispielsweise",
				"glücklicherweise",
				"normalerweise",
			],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-wärts",
			kind: "Suffix",
			derivedPos: "ADV",
			gloss: {
				en: "-ward(s) / in the direction of",
				ru: "в направлении чего-либо («-вперёд/-назад»)",
			},
			coreFunction: {
				en: "Derives directional adverbs from adverbs or nouns (vorwärts, rückwärts, aufwärts, heimwärts).",
				ru: "Образует наречия направления (vorwärts, rückwärts, aufwärts, heimwärts).",
			},
			examples: ["vorwärts", "rückwärts", "aufwärts", "heimwärts"],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-s",
			kind: "Suffix",
			derivedPos: "ADV",
			gloss: {
				en: "adverbial suffix (time, place, or manner)",
				ru: "наречный суффикс (время, место, способ)",
			},
			coreFunction: {
				en: "Forms adverbs from nouns and adjectives (Anfang → anfangs, Nachmittag → nachmittags, recht → rechts, bereit → bereits); distinct from the compound interfix -s-.",
				ru: "Образует наречия от существительных и прилагательных (anfangs, nachmittags, rechts, bereits); отличается от соединительного -s-.",
			},
			examples: ["anfangs", "bereits", "rechts", "nachmittags"],
		}),

		// ── Verb-forming suffixes (spelled without citation ending -en/-n) ──
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-ier",
			kind: "Suffix",
			derivedPos: "VERB",
			gloss: {
				en: "foreign-stem verb suffix (-ieren; no ge- in Partizip II)",
				ru: "глагольный суффикс заимствований (-ieren; без ge-)",
			},
			coreFunction: {
				en: "Forms regular weak verbs (studieren, funktionieren, informieren) that carry stress on -ier- and omit ge- in Partizip II.",
				ru: "Образует слабые глаголы с ударением на -ier- без ge- в Partizip II (studieren → studiert).",
			},
			examples: [
				"studieren",
				"funktionieren",
				"informieren",
				"diskutieren",
			],
			seeGuideId: "de/participles",
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-isier",
			kind: "Suffix",
			derivedPos: "VERB",
			gloss: {
				en: "-ize / make or equip with (-isieren; no ge-)",
				ru: "«-изировать», придавать качество (-isieren; без ge-)",
			},
			coreFunction: {
				en: "Productive verb suffix meaning 'make into / provide with' (modern → modernisieren, Organ → organisieren); omits ge- in Partizip II.",
				ru: "Продуктивный суффикс «делать каким-либо / наделять» (modernisieren, organisieren); без ge- в Partizip II.",
			},
			examples: [
				"organisieren",
				"modernisieren",
				"normalisieren",
				"harmonisieren",
			],
			seeGuideId: "de/participles",
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-ifizier",
			kind: "Suffix",
			derivedPos: "VERB",
			gloss: {
				en: "-ify / turn into or establish (-ifizieren; no ge-)",
				ru: "«-ифицировать», превращать/устанавливать (без ge-)",
			},
			coreFunction: {
				en: "Latinate verb suffix corresponding to English -ify (identifizieren, klassifizieren, verifizieren); omits ge- in Partizip II.",
				ru: "Глагольный суффикс, соответствующий -ифицировать (identifizieren, klassifizieren); без ge- в Partizip II.",
			},
			examples: [
				"identifizieren",
				"klassifizieren",
				"verifizieren",
				"elektrifizieren",
			],
			seeGuideId: "de/participles",
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-el",
			kind: "Suffix",
			derivedPos: "VERB",
			gloss: {
				en: "diminutive / iterative verb suffix (-eln)",
				ru: "уменьшительный/повторный глагольный суффикс (-eln)",
			},
			coreFunction: {
				en: "Derives weak verbs expressing gentle, repeated, or playful action (lachen → lächeln, Hand → handeln, klingen → klingeln); takes the -n infinitive ending.",
				ru: "Образует слабые глаголы ослабленного или повторяющегося действия (lächeln, handeln, klingeln) с окончанием -n.",
			},
			examples: ["lächeln", "handeln", "sammeln", "klingeln"],
		}),
	];
