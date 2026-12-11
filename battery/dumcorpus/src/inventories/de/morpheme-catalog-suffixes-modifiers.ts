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
				en: "Derives passive-potential adjectives from transitive verbs, expressing that an action can be done.",
				ru: "Образует прилагательные возможности действия от переходных глаголов.",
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
				en: "Productive adjective suffix expressing relation, characteristic manner, periodic frequency, or feasibility.",
				ru: "Продуктивный суффикс прилагательных со значением свойства, принадлежности, периодичности или возможности.",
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
				en: "Derives adjectives expressing possession of a trait or relation, and also forms factitive or causative verbs ending in -igen.",
				ru: "Образует прилагательные со значением обладания признаком и переходные глаголы действия на -igen.",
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
						en: "Derives adjectives from nouns and adverbs meaning 'having or characterized by the base'.",
						ru: "Образует прилагательные от существительных и наречий со значением обладания признаком.",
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
						en: "Derives weak transitive verbs from adjectives or nouns expressing making or causing a state.",
						ru: "Образует слабые переходные глаголы от прилагательных и существительных со значением придания состояния.",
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
				en: "Derives adjectives marking geographic or domain origin, disciplinary relation, or evaluative similarity.",
				ru: "Образует прилагательные географического или тематического происхождения, а также оценочного сходства.",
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
				en: "Derives privative adjectives from nouns expressing the absence of the base noun.",
				ru: "Образует от существительных прилагательные со значением отсутствия чего-либо.",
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
				en: "Derives adjectives from nouns expressing abundance or being filled with the base quality.",
				ru: "Образует от существительных прилагательные со значением полноты признака.",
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
				en: "Derives qualitative adjectives from nouns and verbs expressing resemblance, tendency, or possession of a trait.",
				ru: "Образует качественные прилагательные от существительных и глаголов со значением сходства или склонности.",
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
				en: "Derives adjectives of tendency, capability, or characteristic manner from verbs and nouns.",
				ru: "Образует прилагательные склонности, способности или характерного способа от глаголов и существительных.",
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
				en: "Derives manner, degree, and speaker-comment adverbs from nouns and adjectives.",
				ru: "Образует наречия образа действия, меры или оценки говорящего от существительных и прилагательных.",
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
				en: "Derives directional adverbs from spatial adverbs or nouns.",
				ru: "Образует наречия направления от пространственных наречий и существительных.",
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
				en: "Forms temporal, spatial, and manner adverbs from nouns and adjectives; distinct from the compound interfix -s-.",
				ru: "Образует наречия времени, места и способа от существительных и прилагательных; отличается от соединительного -s-.",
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
				en: "foreign-stem verb suffix (-ieren)",
				ru: "глагольный суффикс заимствований (-ieren)",
			},
			coreFunction: {
				en: "Forms regular weak verbs from international stems; carries primary stress on -ier- and omits ge- in Partizip II.",
				ru: "Образует регулярные слабые глаголы от интернациональных основ с ударением на -ier- и без ge- в Partizip II.",
			},
			formalCues: [
				{
					guideId: "de/participles",
					bandId: "no-ge",
					certainty: "always",
					formationFilter: { pos: "VERB" },
				},
			],
			examples: [
				"studieren",
				"funktionieren",
				"informieren",
				"diskutieren",
			],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-isier",
			kind: "Suffix",
			derivedPos: "VERB",
			gloss: {
				en: "-ize / make or equip with (-isieren)",
				ru: "«-изировать», придавать качество (-isieren)",
			},
			coreFunction: {
				en: "Productive verb suffix meaning 'make into' or 'provide with'; stressed on -ier- and omits ge- in Partizip II.",
				ru: "Продуктивный глагольный суффикс «делать каким-либо / наделять»; ударение на -ier-, без ge- в Partizip II.",
			},
			formalCues: [
				{
					guideId: "de/participles",
					bandId: "no-ge",
					certainty: "always",
					formationFilter: { pos: "VERB" },
				},
			],
			examples: [
				"organisieren",
				"modernisieren",
				"normalisieren",
				"harmonisieren",
			],
		}),
		singleSenseMorpheme({
			language: "de",
			canonicalForm: "-ifizier",
			kind: "Suffix",
			derivedPos: "VERB",
			gloss: {
				en: "-ify / turn into or establish (-ifizieren)",
				ru: "«-ифицировать», превращать или устанавливать",
			},
			coreFunction: {
				en: "Latinate verb suffix corresponding to English -ify; carries stress on -ier- and omits ge- in Partizip II.",
				ru: "Интернациональный глагольный суффикс со значением «превращать / устанавливать»; без ge- в Partizip II.",
			},
			formalCues: [
				{
					guideId: "de/participles",
					bandId: "no-ge",
					certainty: "always",
					formationFilter: { pos: "VERB" },
				},
			],
			examples: [
				"identifizieren",
				"klassifizieren",
				"verifizieren",
				"elektrifizieren",
			],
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
				en: "Derives weak verbs expressing gentle, repeated, or playful action; always takes the shortened -n infinitive ending.",
				ru: "Образует слабые глаголы ослабленного или повторяющегося действия; всегда берёт окончание инфинитива -n.",
			},
			examples: ["lächeln", "handeln", "sammeln", "klingeln"],
		}),
	];
