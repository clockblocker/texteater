import type { BridgeEntry } from "./model";

const gehenSiblings = [
	{
		id: "gehen-ging",
		unitId: "ging",
		form: "ging",
		role: "Präteritum · 3.Sg",
		metByDefault: true,
		paragraphLabel: "¶1",
		quote: "Am frühen Morgen ging Lena an den alten Häusern vorbei zum Bahnhof.",
		ruleNote: "Suppletive past stem (ging) — learned as a principal part.",
	},
	{
		id: "gehen-geht",
		unitId: "geht",
		form: "geht",
		role: "Präsens · 3.Sg",
		metByDefault: true,
		paragraphLabel: "¶2",
		quote: "Jeden Tag geht sie denselben Weg.",
		ruleNote: "Regular present stem geh- + -t.",
	},
	{
		id: "gehen-gegangen",
		unitId: "gegangen",
		form: "ist … gegangen",
		role: "Perfekt · 3.Sg",
		metByDefault: false,
		paragraphLabel: "¶4",
		quote: "Später ist Lena allein weiter gegangen.",
		ruleNote: "Motion verb takes sein + participle ge·gang·en.",
	},
	{
		id: "gehen-ginge",
		form: "ginge",
		role: "Konjunktiv II · 3.Sg",
		metByDefault: false,
		ruleNote: "Derived — not yet met in reading.",
	},
] as const;

export const bridgeEntriesPart1: readonly BridgeEntry[] = [
	{
		unitId: "haeusern",
		lemmaKey: "haus",
		label: "Häusern",
		archetype: "regular-inflection",
		compressibleRegularRule: true,
		collarLabel: "Häusern · Dat.Pl +n",
		genderTone: "neuter",
		readingCount: 1,
		reading: {
			emoji: "🏠",
			title: "Haus",
			article: "das",
			ipa: "haʊ̯s",
			gloss: "house, building",
			definition:
				"A building designed for people to live in or gather inside.",
			quote: "Am frühen Morgen ging Lena an den alten Häusern vorbei zum Bahnhof.",
			quoteMarks: ["Häusern"],
			tags: ["Noun", "Neuter", "Umlaut + -er"],
		},
		surface: {
			title: "Häusern",
			caption: "dative plural of",
			nextTitle: "das Haus",
			diffKind: "affix",
			morphSummary: "Haus → H[äu]s · [er] · [n]",
			lathe: [
				{
					id: "page",
					label: "Page",
					pieces: [
						{ id: "ctx", text: "an den alten", role: "context" },
						{ id: "word", text: "Häusern", role: "stem" },
					],
					caption:
						"Preposition an + den triggers dative plural on the noun.",
				},
				{
					id: "morphemes",
					label: "Morphemes",
					pieces: [
						{ id: "h", text: "H", role: "stem" },
						{ id: "uml", text: "äu", role: "vowel", tag: "Umlaut" },
						{ id: "s", text: "s", role: "stem" },
						{ id: "pl", text: "er", role: "affix", tag: "Pl" },
						{ id: "dat", text: "n", role: "affix", tag: "Dat.Pl" },
					],
					caption:
						"Stem fronts au → äu, takes -er plural, then adds dative -n.",
				},
				{
					id: "lemma",
					label: "Lemma",
					pieces: [
						{ id: "art", text: "das", role: "context" },
						{
							id: "lem",
							text: "Haus",
							role: "stem",
							tag: "Grundform",
						},
					],
					caption:
						"Citation form: neuter noun das Haus (pl. die Häuser).",
				},
			],
			rule: {
				chip: "Dat.Pl → +n",
				headline:
					"German dative plural adds -n whenever the plural doesn't end in -n or -s",
				explanation:
					"Plural die Häuser ends in -r, so dative plural appends -n (den Häusern). The umlaut + -er belongs to the plural stem itself.",
				sightings: [
					"an den alten Häusern",
					"mit den Kindern",
					"aus dicken Büchern",
					"bei den Männern",
				],
			},
			spotlight: {
				cols: ["Singular", "Plural"],
				rows: ["Nom", "Dat"],
				cells: [
					{
						row: "Nom",
						col: "Singular",
						article: "das",
						form: "Haus",
						met: true,
					},
					{
						row: "Nom",
						col: "Plural",
						article: "die",
						form: "Häuser",
						met: true,
					},
					{
						row: "Dat",
						col: "Singular",
						article: "dem",
						form: "Haus",
					},
					{
						row: "Dat",
						col: "Plural",
						article: "den",
						form: "Häusern",
						active: true,
						met: true,
					},
				],
			},
			encounter: {
				firstContrast: {
					label: "Why -n appears here",
					pairs: [
						{ form: "die Häuser", gloss: "Nom/Acc Pl — no -n" },
						{
							form: "den Häusern",
							gloss: "Dat Pl — +n required",
							current: true,
						},
					],
				},
				fifthTransfer: ["Kindern", "Büchern", "Männern"],
				masteredOneLiner:
					"Regular Dat.Pl +n on umlaut -er plural (das Haus → Häuser → Häusern).",
				lapseOrigin: {
					when: "24 days ago",
					source: "«Winterreise» Ch. 2",
					quote: "Zwischen den dunklen Häusern lag noch Schnee.",
				},
				leechContrast: {
					title: "Frequently confused endings of Haus",
					items: [
						{
							form: "den Häusern",
							gloss: "Dat.Pl (with plural -er + -n)",
							current: true,
						},
						{ form: "die Häuser", gloss: "Nom/Acc.Pl (no -n)" },
						{
							form: "des Hauses",
							gloss: "Gen.Sg (-es, no umlaut)",
						},
					],
				},
			},
		},
		lemma: {
			title: "das Haus",
			caption: "3 met forms",
			principalParts: ["das Haus", "die Häuser", "den Häusern"],
			siblings: [
				{
					id: "haus-haeusern",
					unitId: "haeusern",
					form: "Häusern",
					role: "Dat.Pl",
					metByDefault: true,
					paragraphLabel: "¶1",
					quote: "Am frühen Morgen ging Lena an den alten Häusern vorbei zum Bahnhof.",
					ruleNote: "Plural Häuser + dative -n.",
				},
				{
					id: "haus-haeuser",
					form: "Häuser",
					role: "Nom/Acc.Pl",
					metByDefault: true,
					paragraphLabel: "«Winterreise»",
					quote: "Die alten Häuser standen dicht am Fluss.",
					ruleNote: "Umlaut au → äu + -er plural.",
				},
				{
					id: "haus-haus",
					form: "Haus",
					role: "Nom/Dat/Acc.Sg",
					metByDefault: true,
					paragraphLabel: "«Winterreise»",
					quote: "Das Haus war still am Sonntagmorgen.",
					ruleNote: "Bare Grundform.",
				},
				{
					id: "haus-hauses",
					form: "Hauses",
					role: "Gen.Sg",
					metByDefault: false,
					ruleNote: "Derived — not yet met.",
				},
			],
		},
		cover: {
			family: [
				{ word: "Haustür", gloss: "front door", relation: "Compound" },
				{
					word: "Gästehaus",
					gloss: "guesthouse",
					relation: "Compound",
				},
				{ word: "häuslich", gloss: "domestic", relation: "Adjective" },
			],
			patternCohort: [
				{ form: "Kindern", lemma: "das Kind", note: "-er + Dat.Pl -n" },
				{
					form: "Büchern",
					lemma: "das Buch",
					note: "Umlaut + -er + -n",
				},
				{
					form: "Dörfern",
					lemma: "das Dorf",
					note: "Umlaut + -er + -n",
				},
			],
			clauseFrame: {
				pattern: "an + Dat + vorbei",
				trigger: "an … vorbei (+Dat)",
				note: "Passing past a landmark takes dative in German.",
			},
		},
	},
	{
		unitId: "gegangen",
		lemmaKey: "gehen",
		label: "ist … gegangen",
		archetype: "discontinuous-split",
		compressibleRegularRule: false,
		readingCount: 1,
		reading: {
			emoji: "🚶",
			title: "gehen",
			ipa: "ˈɡeːən",
			gloss: "to go, to walk",
			definition: "To move on foot or proceed from one place to another.",
			quote: "Später ist Lena allein weiter gegangen.",
			quoteMarks: ["ist", "gegangen"],
			tags: ["Verb", "Strong", "aux: sein"],
		},
		attestation: {
			title: "ist … gegangen",
			caption: "split form of",
			nextTitle: "gegangen ist",
			rawTokens: ["ist", "Lena", "allein", "weiter", "gegangen"],
			surfaceTokens: ["gegangen", "ist"],
			trigger: {
				governor: "ist (V2)",
				relation: "Satzklammer",
				target: "gegangen (end)",
			},
		},
		surface: {
			title: "ist … gegangen",
			caption: "perfect of",
			nextTitle: "gehen",
			diffKind: "suppletive",
			morphSummary: "gehen · ging · ist gegangen",
			lathe: [
				{
					id: "page",
					label: "Page",
					pieces: [
						{ id: "aux", text: "ist", role: "affix", tag: "sein" },
						{ id: "gap", text: "…", role: "context" },
						{
							id: "part",
							text: "gegangen",
							role: "stem",
							tag: "Part.II",
						},
					],
					caption:
						"Verb bracket puts finite ist in V2 and participle at clause end.",
				},
				{
					id: "morphemes",
					label: "Morphemes",
					pieces: [
						{
							id: "aux2",
							text: "ist",
							role: "context",
							tag: "aux",
						},
						{ id: "ge", text: "ge", role: "prefix", tag: "Part" },
						{
							id: "gang",
							text: "gang",
							role: "vowel",
							tag: "suppl. stem",
						},
						{ id: "en", text: "en", role: "affix", tag: "strong" },
					],
					caption:
						"Motion verb uses sein; strong participle ge- + gang- + -en.",
				},
				{
					id: "lemma",
					label: "Lemma",
					pieces: [
						{
							id: "lem",
							text: "gehen",
							role: "stem",
							tag: "Infinitiv",
						},
					],
					caption: "Principal parts: gehen · ging · ist gegangen.",
				},
			],
			rule: {
				chip: "Perfekt · sein",
				headline:
					"Change-of-location verbs build Perfekt with sein, not haben",
				explanation:
					"gehen is suppletive across stems (geh- / ging / gang-) and always takes sein as its auxiliary when expressing movement.",
				sightings: [
					"ist Lena allein weiter gegangen",
					"ging Lena zum Bahnhof",
					"geht sie denselben Weg",
				],
			},
			spotlight: {
				cols: ["Präsens", "Präteritum", "Perfekt"],
				rows: ["3.Sg"],
				cells: [
					{ row: "3.Sg", col: "Präsens", form: "geht", met: true },
					{ row: "3.Sg", col: "Präteritum", form: "ging", met: true },
					{
						row: "3.Sg",
						col: "Perfekt",
						form: "ist gegangen",
						active: true,
						met: true,
					},
				],
			},
			encounter: {
				firstContrast: {
					label: "Principal parts (no regular stem rule)",
					pairs: [
						{ form: "sie geht", gloss: "present" },
						{ form: "sie ging", gloss: "past (suppletive)" },
						{
							form: "sie ist gegangen",
							gloss: "perfect (sein + ge-gang-en)",
							current: true,
						},
					],
				},
				fifthTransfer: [
					"ist gefahren",
					"ist gekommen",
					"ist geblieben",
				],
				masteredOneLiner:
					"Suppletive Perfekt with sein (gehen · ging · ist gegangen).",
				lapseOrigin: {
					when: "19 days ago",
					source: "«Am Bahnhof» ¶1",
					quote: "Am frühen Morgen ging Lena an den alten Häusern vorbei.",
				},
				leechContrast: {
					title: "Auxiliary trap: sein vs. haben",
					items: [
						{
							form: "sie ist gegangen",
							gloss: "movement → sein",
							current: true,
						},
						{
							form: "sie hat gewartet",
							gloss: "no movement → haben",
						},
					],
				},
			},
		},
		lemma: {
			title: "gehen",
			caption: "3 forms met in this text",
			principalParts: ["gehen", "ging", "ist gegangen"],
			siblings: gehenSiblings,
		},
		cover: {
			family: [
				{
					word: "weitergehen",
					gloss: "to walk on",
					relation: "Separable",
				},
				{
					word: "Eingang",
					gloss: "entrance",
					relation: "Noun (gang-)",
				},
				{ word: "Ausgang", gloss: "exit", relation: "Noun (gang-)" },
			],
			patternCohort: [
				{
					form: "ist gekommen",
					lemma: "kommen",
					note: "Motion verb + sein",
				},
				{
					form: "ist gefahren",
					lemma: "fahren",
					note: "Motion verb + sein",
				},
				{
					form: "ist gelaufen",
					lemma: "laufen",
					note: "Motion verb + sein",
				},
			],
			clauseFrame: {
				pattern: "ist … gegangen",
				trigger: "V2 auxiliary + clause-final Partizip II",
				note: "The middle field (Lena allein weiter) sits inside the verbal bracket.",
			},
		},
	},
	{
		unitId: "ging",
		lemmaKey: "gehen",
		label: "ging",
		archetype: "suppletive",
		compressibleRegularRule: false,
		readingCount: 1,
		reading: {
			emoji: "🚶",
			title: "gehen",
			ipa: "ˈɡeːən",
			gloss: "to go, to walk",
			definition: "To move on foot or proceed from one place to another.",
			quote: "Am frühen Morgen ging Lena an den alten Häusern vorbei zum Bahnhof.",
			quoteMarks: ["ging"],
			tags: ["Verb", "Strong", "aux: sein"],
		},
		surface: {
			title: "ging",
			caption: "past of",
			nextTitle: "gehen",
			diffKind: "suppletive",
			morphSummary: "gehen · ging · gegangen",
			lathe: [
				{
					id: "page",
					label: "Page",
					pieces: [
						{
							id: "ctx",
							text: "Am frühen Morgen",
							role: "context",
						},
						{
							id: "w",
							text: "ging",
							role: "vowel",
							tag: "Past 3.Sg",
						},
					],
					caption: "Narrative past (Präteritum) in V2 position.",
				},
				{
					id: "morphemes",
					label: "Morphemes",
					pieces: [
						{
							id: "s",
							text: "ging",
							role: "vowel",
							tag: "Suppletive",
						},
						{ id: "z", text: "∅", role: "zero", tag: "1./3.Sg" },
					],
					caption:
						"Whole stem replaces geh-; 1st & 3rd singular carry zero ending.",
				},
				{
					id: "lemma",
					label: "Lemma",
					pieces: [
						{
							id: "l",
							text: "gehen",
							role: "stem",
							tag: "Infinitiv",
						},
					],
					caption:
						"Memorized as the three-part anchor: gehen · ging · gegangen.",
				},
			],
			rule: {
				chip: "Suppletive · ∅",
				headline:
					"Suppletive past — learn the three-form anchor instead of letter rules",
				explanation:
					"No mechanical affix links geh- to ging. Strong & suppletive Präteritum verbs take no ending in 1st and 3rd person singular.",
				sightings: ["ging Lena zum Bahnhof", "geht sie denselben Weg"],
			},
			spotlight: {
				cols: ["Präsens", "Präteritum", "Perfekt"],
				rows: ["3.Sg"],
				cells: [
					{ row: "3.Sg", col: "Präsens", form: "geht", met: true },
					{
						row: "3.Sg",
						col: "Präteritum",
						form: "ging",
						active: true,
						met: true,
					},
					{ row: "3.Sg", col: "Perfekt", form: "ist gegangen" },
				],
			},
			encounter: {
				firstContrast: {
					label: "Principal parts",
					pairs: [
						{ form: "gehen", gloss: "infinitive" },
						{
							form: "ging",
							gloss: "past (3.Sg = 1.Sg)",
							current: true,
						},
						{ form: "ist gegangen", gloss: "perfect" },
					],
				},
				fifthTransfer: ["stand (stehen)", "war (sein)", "tat (tun)"],
				masteredOneLiner:
					"Suppletive past of gehen (gehen · ging · gegangen).",
				lapseOrigin: {
					when: "21 days ago",
					source: "«Winterreise» Ch. 1",
					quote: "Er ging schweigend über die Brücke.",
				},
				leechContrast: {
					title: "Similar-looking past stems",
					items: [
						{ form: "ging", gloss: "gehen (went)", current: true },
						{ form: "fing", gloss: "fangen (caught)" },
						{ form: "hing", gloss: "hängen (hung)" },
					],
				},
			},
		},
		lemma: {
			title: "gehen",
			caption: "3 forms met in this text",
			principalParts: ["gehen", "ging", "ist gegangen"],
			siblings: gehenSiblings,
		},
		cover: {
			family: [
				{
					word: "Eingang",
					gloss: "entrance",
					relation: "Derived noun",
				},
				{ word: "Vorgang", gloss: "process", relation: "Derived noun" },
			],
			patternCohort: [
				{ form: "stand", lemma: "stehen", note: "Suppletive stem" },
				{ form: "war", lemma: "sein", note: "Suppletive stem" },
			],
			clauseFrame: {
				pattern: "ging … vorbei",
				trigger: "Präteritum narrative verb",
				note: "V2 finite verb in main clause.",
			},
		},
	},
	{
		unitId: "geht",
		lemmaKey: "gehen",
		label: "geht",
		archetype: "regular-inflection",
		compressibleRegularRule: true,
		collarLabel: "geht · Pres 3.Sg -t",
		readingCount: 1,
		reading: {
			emoji: "🚶",
			title: "gehen",
			ipa: "ˈɡeːən",
			gloss: "to go, to walk",
			definition: "To move on foot or proceed from one place to another.",
			quote: "Jeden Tag geht sie denselben Weg.",
			quoteMarks: ["geht"],
			tags: ["Verb", "Strong", "aux: sein"],
		},
		surface: {
			title: "geht",
			caption: "present of",
			nextTitle: "gehen",
			diffKind: "affix",
			morphSummary: "geh·en → geh·[t]",
			lathe: [
				{
					id: "page",
					label: "Page",
					pieces: [
						{ id: "w", text: "geht", role: "stem" },
						{ id: "c", text: "sie", role: "context" },
					],
					caption: "Present tense, 3rd person singular (sie geht).",
				},
				{
					id: "morphemes",
					label: "Morphemes",
					pieces: [
						{ id: "s", text: "geh", role: "stem" },
						{ id: "e", text: "t", role: "affix", tag: "3.Sg" },
					],
					caption:
						"Drop infinitive -en and attach regular 3rd singular -t.",
				},
				{
					id: "lemma",
					label: "Lemma",
					pieces: [
						{ id: "s2", text: "geh", role: "stem" },
						{ id: "en", text: "en", role: "affix", tag: "Inf" },
					],
					caption: "Infinitive: gehen.",
				},
			],
			rule: {
				chip: "Pres.3.Sg → -t",
				headline: "Standard 3rd person singular present ending -t",
				explanation:
					"Even though gehen is suppletive in the past (ging), its present tense is completely regular: stem geh- + -t.",
				sightings: [
					"geht sie denselben Weg",
					"fragt er",
					"steht auf dem Platz",
				],
			},
			spotlight: {
				cols: ["Sg", "Pl"],
				rows: ["1.", "3."],
				cells: [
					{ row: "1.", col: "Sg", form: "gehe" },
					{ row: "1.", col: "Pl", form: "gehen" },
					{
						row: "3.",
						col: "Sg",
						form: "geht",
						active: true,
						met: true,
					},
					{ row: "3.", col: "Pl", form: "gehen" },
				],
			},
			encounter: {
				fifthTransfer: ["macht", "steht", "kommt"],
				masteredOneLiner: "Regular present 3.Sg -t on stem geh-.",
				lapseOrigin: {
					when: "16 days ago",
					source: "«Am Bahnhof» ¶2",
					quote: "Jeden Tag geht sie denselben Weg.",
				},
				leechContrast: {
					title: "Present vs. past of gehen",
					items: [
						{
							form: "sie geht",
							gloss: "present (regular -t)",
							current: true,
						},
						{ form: "sie ging", gloss: "past (suppletive)" },
					],
				},
			},
		},
		lemma: {
			title: "gehen",
			caption: "3 forms met in this text",
			principalParts: ["gehen", "ging", "ist gegangen"],
			siblings: gehenSiblings,
		},
		cover: {
			family: [
				{
					word: "begehen",
					gloss: "to commit / walk along",
					relation: "Prefix",
				},
				{
					word: "vergehen",
					gloss: "to pass (time)",
					relation: "Prefix",
				},
			],
			patternCohort: [
				{
					form: "steht",
					lemma: "stehen",
					note: "Regular Pres.3.Sg -t",
				},
				{
					form: "kommt",
					lemma: "kommen",
					note: "Regular Pres.3.Sg -t",
				},
			],
			clauseFrame: {
				pattern: "geht + Acc (Weg)",
				trigger: "Regular V2 finite verb",
				note: "Inversion after fronted adverbial (Jeden Tag).",
			},
		},
	},
];
