import type { BridgeEntry } from "./model";

export const bridgeEntriesPart3: readonly BridgeEntry[] = [
	{
		unitId: "baenke",
		lemmaKey: "bank",
		label: "Bänke",
		archetype: "doublet",
		compressibleRegularRule: false,
		genderTone: "feminine",
		readingCount: 2,
		reading: {
			emoji: "🪑",
			title: "Bank",
			article: "die",
			ipa: "baŋk",
			gloss: "bench",
			definition:
				"A long seat for two or more people, often made of wood in a park or station.",
			quote: "Auf dem Platz standen zwei hölzerne Bänke vor den großen Banken.",
			quoteMarks: ["Bänke"],
			tags: ["Noun", "Feminine", "Plural: Bänke"],
		},
		surface: {
			title: "Bänke",
			caption: "plural of",
			nextTitle: "die Bank",
			diffKind: "affix",
			morphSummary: "Bank → B[ä]nk · [e] (locks 🪑 bench)",
			lathe: [
				{
					id: "page",
					label: "Page",
					pieces: [
						{ id: "ctx", text: "zwei hölzerne", role: "context" },
						{ id: "w", text: "Bänke", role: "stem" },
					],
					caption:
						"Nominative plural — umlaut + -e locks the bench reading.",
				},
				{
					id: "morphemes",
					label: "Morphemes",
					pieces: [
						{ id: "b", text: "B", role: "stem" },
						{ id: "a", text: "ä", role: "vowel", tag: "Umlaut" },
						{ id: "nk", text: "nk", role: "stem" },
						{ id: "e", text: "e", role: "affix", tag: "Pl · 🪑" },
					],
					caption:
						"Only the 🪑 bench sense takes umlaut + -e; 🏦 bank takes Banken.",
				},
				{
					id: "lemma",
					label: "Lemma",
					pieces: [
						{ id: "art", text: "die", role: "context" },
						{
							id: "lem",
							text: "Bank",
							role: "stem",
							tag: "2 readings",
						},
					],
					caption:
						"Lemma die Bank splits into two plurals by meaning.",
				},
			],
			rule: {
				chip: "Sense-Lock · ä + -e",
				headline: "The plural form disambiguates die Bank immediately",
				explanation:
					"In the singular, die Bank is ambiguous. In the plural, German separates the two meanings cleanly: die Bänke (🪑 benches) vs. die Banken (🏦 financial banks).",
				sightings: ["zwei hölzerne Bänke", "vor den großen Banken"],
			},
			spotlight: {
				cols: ["🪑 Bench", "🏦 Bank"],
				rows: ["Singular", "Plural"],
				cells: [
					{
						row: "Singular",
						col: "🪑 Bench",
						article: "die",
						form: "Bank",
						met: true,
					},
					{
						row: "Singular",
						col: "🏦 Bank",
						article: "die",
						form: "Bank",
					},
					{
						row: "Plural",
						col: "🪑 Bench",
						article: "die",
						form: "Bänke",
						active: true,
						met: true,
					},
					{
						row: "Plural",
						col: "🏦 Bank",
						article: "die",
						form: "Banken",
						met: true,
					},
				],
			},
			encounter: {
				firstContrast: {
					label: "Plural splits the two meanings",
					pairs: [
						{
							form: "die Bänke",
							gloss: "🪑 benches (umlaut + -e)",
							current: true,
						},
						{ form: "die Banken", gloss: "🏦 banks (-en)" },
					],
				},
				fifthTransfer: [
					"Städte (Stadt)",
					"Hände (Hand)",
					"Nächte (Nacht)",
				],
				masteredOneLiner:
					"Plural Bänke (ä + -e) selects the 🪑 bench reading of Bank.",
				lapseOrigin: {
					when: "18 days ago",
					source: "«Stadtpark» ¶3",
					quote: "Alle Bänke am Teich waren schon besetzt.",
				},
				leechContrast: {
					title: "Do not swap the two plurals of Bank",
					items: [
						{
							form: "die Bänke",
							gloss: "🪑 park/wooden benches",
							current: true,
						},
						{
							form: "die Banken",
							gloss: "🏦 financial institutions",
						},
					],
				},
			},
		},
		lemma: {
			title: "die Bank",
			caption: "2 readings: 🪑 🏦",
			principalParts: ["die Bank", "die Bänke (🪑)", "die Banken (🏦)"],
			siblings: [
				{
					id: "bank-baenke",
					unitId: "baenke",
					form: "Bänke",
					role: "Nom.Pl · 🪑",
					metByDefault: true,
					paragraphLabel: "¶1",
					quote: "Auf dem Platz standen zwei hölzerne Bänke vor den großen Banken.",
					ruleNote: "Umlaut + -e locks the bench reading.",
				},
				{
					id: "bank-banken",
					form: "Banken",
					role: "Dat.Pl · 🏦",
					metByDefault: true,
					paragraphLabel: "¶1",
					quote: "… vor den großen Banken.",
					ruleNote: "-en plural locks the financial bank reading.",
				},
			],
			licenceGroups: [
				{
					id: "bench",
					emoji: "🪑",
					gloss: "bench",
					singular: "die Bank",
					plural: "die Bänke",
					pattern: "Umlaut + -e",
					active: true,
				},
				{
					id: "finance",
					emoji: "🏦",
					gloss: "financial bank",
					singular: "die Bank",
					plural: "die Banken",
					pattern: "-en",
					active: false,
				},
			],
		},
		cover: {
			family: [
				{
					word: "Parkbank",
					gloss: "park bench",
					relation: "Compound (🪑)",
				},
				{
					word: "Sitzbank",
					gloss: "bench seat",
					relation: "Compound (🪑)",
				},
				{
					word: "Bankkonto",
					gloss: "bank account",
					relation: "Compound (🏦)",
				},
			],
			patternCohort: [
				{ form: "Hände", lemma: "die Hand", note: "Fem umlaut + -e" },
				{ form: "Städte", lemma: "die Stadt", note: "Fem umlaut + -e" },
				{ form: "Nächte", lemma: "die Nacht", note: "Fem umlaut + -e" },
			],
			clauseFrame: {
				pattern: "zwei hölzerne Bänke (Nom.Pl)",
				trigger: "Subject of standen",
				note: "Adjective hölzerne confirms physical wooden benches.",
			},
			spelling: [
				{
					form: "die Bänke",
					reading: "🪑 bench",
					note: "Umlaut + -e plural — seats & workbenches.",
				},
				{
					form: "die Banken",
					reading: "🏦 bank",
					note: "-en plural — financial institutions.",
				},
			],
		},
	},
	{
		unitId: "anfangen",
		lemmaKey: "anfangen",
		label: "fängt … an",
		archetype: "discontinuous-split",
		compressibleRegularRule: false,
		readingCount: 1,
		reading: {
			emoji: "▶️",
			title: "an|fangen",
			ipa: "ˈanˌfaŋən",
			gloss: "to begin, to start",
			definition: "To start happening or to initiate an action or event.",
			quote: "„Wann fängt das Konzert heute Abend an?“, fragte eine Reisende.",
			quoteMarks: ["fängt", "an"],
			tags: ["Verb", "Separable", "Strong a–i–a"],
		},
		attestation: {
			title: "fängt … an",
			caption: "split form of",
			nextTitle: "anfängt",
			rawTokens: ["fängt", "das", "Konzert", "heute", "Abend", "an"],
			surfaceTokens: ["an", "fängt"],
			trigger: {
				governor: "fängt (V2)",
				relation: "Satzklammer",
				target: "an (end)",
			},
		},
		surface: {
			title: "anfängt",
			caption: "present of",
			nextTitle: "an|fangen",
			diffKind: "ablaut",
			morphSummary: "an|f[a]ngen → f[ä]ng·[t] … an",
			lathe: [
				{
					id: "page",
					label: "Page",
					pieces: [
						{ id: "v", text: "fängt", role: "stem" },
						{
							id: "mid",
							text: "das Konzert heute Abend",
							role: "context",
						},
						{ id: "p", text: "an", role: "prefix", tag: "sep" },
					],
					caption:
						"In a main clause, separable prefix an moves to the very end.",
				},
				{
					id: "morphemes",
					label: "Morphemes",
					pieces: [
						{ id: "p2", text: "an", role: "prefix", tag: "sep" },
						{ id: "f", text: "f", role: "stem" },
						{ id: "uml", text: "ä", role: "vowel", tag: "a→ä" },
						{ id: "ng", text: "ng", role: "stem" },
						{ id: "t", text: "t", role: "affix", tag: "3.Sg" },
					],
					caption:
						"Rejoined form shows strong present vowel fronting a → ä + -t.",
				},
				{
					id: "lemma",
					label: "Lemma",
					pieces: [
						{ id: "p3", text: "an", role: "prefix" },
						{ id: "bar", text: "|", role: "context" },
						{
							id: "lem",
							text: "fangen",
							role: "stem",
							tag: "Infinitiv",
						},
					],
					caption:
						"Separable strong verb an|fangen (fängt an · fing an · angefangen).",
				},
			],
			rule: {
				chip: "Sep · Strong a→ä",
				headline:
					"Separable prefix goes to clause end; strong a-verbs umlaut in 2./3.Sg",
				explanation:
					"Finite fängt stays in position 2 while its prefix an closes the clause. Strong verbs with stem vowel a front to ä in du/er/sie/es (fängt, fährt, schläft).",
				sightings: ["fängt … an", "stiegen … ein", "stiegen … aus"],
			},
			spotlight: {
				cols: ["Präsens", "Präteritum", "Partizip II"],
				rows: ["3.Sg"],
				cells: [
					{
						row: "3.Sg",
						col: "Präsens",
						form: "fängt … an",
						active: true,
						met: true,
					},
					{ row: "3.Sg", col: "Präteritum", form: "fing … an" },
					{ row: "3.Sg", col: "Partizip II", form: "angefangen" },
				],
			},
			encounter: {
				firstContrast: {
					label: "Main clause vs. subordinate clause",
					pairs: [
						{
							form: "Wann fängt es an?",
							gloss: "main clause — prefix splits to end",
							current: true,
						},
						{
							form: "… weil es bald anfängt.",
							gloss: "subordinate — rejoins",
						},
					],
				},
				fifthTransfer: [
					"fährt ab (abfahren)",
					"schläft ein (einschlafen)",
				],
				masteredOneLiner:
					"Separable Satzklammer + strong 3.Sg umlaut a→ä (an|fangen).",
				lapseOrigin: {
					when: "22 days ago",
					source: "«Konzert» ¶1",
					quote: "Um acht Uhr fängt das Stück endlich an.",
				},
				leechContrast: {
					title: "Separable vs. inseparable -fangen",
					items: [
						{
							form: "an|fangen",
							gloss: "begin (separable: fängt … an)",
							current: true,
						},
						{
							form: "empfangen",
							gloss: "receive (inseparable: empfängt)",
						},
						{ form: "fangen", gloss: "catch (base verb)" },
					],
				},
			},
		},
		lemma: {
			title: "an|fangen",
			caption: "1 met form",
			principalParts: ["an|fangen", "fängt an", "fing an", "angefangen"],
			siblings: [
				{
					id: "anf-pres",
					unitId: "anfangen",
					form: "fängt … an",
					role: "Präsens · 3.Sg",
					metByDefault: true,
					paragraphLabel: "¶3",
					quote: "„Wann fängt das Konzert heute Abend an?“",
					ruleNote: "Discontinuous main-clause bracket + a→ä.",
				},
				{
					id: "anf-past",
					form: "fing … an",
					role: "Präteritum · 3.Sg",
					metByDefault: false,
					ruleNote: "Derived — strong a–i–a.",
				},
				{
					id: "anf-part",
					form: "angefangen",
					role: "Partizip II",
					metByDefault: false,
					ruleNote: "Derived — separable -ge-.",
				},
			],
		},
		cover: {
			family: [
				{
					word: "Anfang",
					gloss: "beginning",
					relation: "Derived noun",
				},
				{ word: "anfänglich", gloss: "initial", relation: "Adjective" },
				{ word: "fangen", gloss: "to catch", relation: "Base verb" },
			],
			patternCohort: [
				{ form: "fährt ab", lemma: "ab|fahren", note: "Sep + a→ä" },
				{
					form: "schläft ein",
					lemma: "ein|schlafen",
					note: "Sep + a→ä",
				},
				{ form: "trägt vor", lemma: "vor|tragen", note: "Sep + a→ä" },
			],
			clauseFrame: {
				pattern: "fängt … an",
				trigger: "V2 finite verb + clause-final separable particle",
				note: "The subject and time adverbial sit inside the verbal bracket.",
			},
		},
	},
	{
		unitId: "hund",
		lemmaKey: "hund",
		label: "der Hund",
		archetype: "bare-grundform",
		compressibleRegularRule: false,
		genderTone: "masculine",
		readingCount: 1,
		reading: {
			emoji: "🐕",
			title: "Hund",
			article: "der",
			ipa: "hʊnt",
			gloss: "dog",
			definition:
				"A domesticated four-legged animal kept as a companion or working animal.",
			quote: "Neben dem Eingang saß der Hund ruhig im Schatten.",
			quoteMarks: ["der", "Hund"],
			tags: ["Noun", "Masculine", "Grundform (Nom.Sg)"],
		},
		lemma: {
			title: "der Hund",
			caption: "Grundform",
			principalParts: ["der Hund", "die Hunde"],
			siblings: [
				{
					id: "hund-nom",
					unitId: "hund",
					form: "der Hund",
					role: "Nom.Sg",
					metByDefault: true,
					paragraphLabel: "¶2",
					quote: "Neben dem Eingang saß der Hund ruhig im Schatten.",
					ruleNote:
						"Nominative singular Grundform — no interim card needed.",
				},
			],
		},
		cover: {
			family: [
				{ word: "Hündin", gloss: "female dog", relation: "Feminine" },
				{
					word: "Hundeleine",
					gloss: "dog leash",
					relation: "Compound",
				},
			],
			patternCohort: [
				{
					form: "der Tisch",
					lemma: "der Tisch",
					note: "Bare Nom.Sg Grundform",
				},
				{
					form: "der Zug",
					lemma: "der Zug",
					note: "Bare Nom.Sg Grundform",
				},
			],
			clauseFrame: {
				pattern: "der Hund (Nom.Sg)",
				trigger: "Subject of saß",
				note: "Article-wrapped Nom.Sg suppresses hollow Attestation & Surface tails.",
			},
		},
	},
	{
		unitId: "unabhaengigkeit",
		lemmaKey: "unabhaengigkeit",
		label: "Unabhängigkeit",
		archetype: "derivation",
		compressibleRegularRule: false,
		genderTone: "feminine",
		readingCount: 1,
		reading: {
			emoji: "🕊️",
			title: "Unabhängigkeit",
			article: "die",
			ipa: "ˈʊnʔapˌhɛŋɪçkaɪ̯t",
			gloss: "independence",
			definition:
				"The state of being free from outside control or reliance on others.",
			quote: "Sie genoss ihre neue Unabhängigkeit.",
			quoteMarks: ["Unabhängigkeit"],
			tags: ["Noun", "Feminine", "Derivation"],
		},
		lemma: {
			title: "die Unabhängigkeit",
			caption: "breakdown · 5 parts",
			principalParts: [
				"die Unabhängigkeit",
				"Un · ab · häng · ig · keit",
			],
			siblings: [
				{
					id: "unab-nom",
					unitId: "unabhaengigkeit",
					form: "Unabhängigkeit",
					role: "Acc.Sg (Grundform)",
					metByDefault: true,
					paragraphLabel: "¶4",
					quote: "Sie genoss ihre neue Unabhängigkeit.",
					ruleNote:
						"Feminine singular has no inflectional change; meaning comes from word formation.",
				},
			],
			derivation: {
				pieces: [
					{ id: "un", text: "Un", role: "prefix", tag: "not" },
					{ id: "ab", text: "ab", role: "prefix", tag: "off" },
					{ id: "haeng", text: "häng", role: "stem", tag: "hang" },
					{ id: "ig", text: "ig", role: "affix", tag: "Adj" },
					{
						id: "keit",
						text: "keit",
						role: "affix",
						tag: "Fem -ness",
					},
				],
				literal: "un- + off- + hang + -y + -ness",
				note: "No inflectional Surface card needed — -keit automatically assigns Feminine gender (die).",
			},
		},
		cover: {
			family: [
				{
					word: "abhängig",
					gloss: "dependent",
					relation: "Base adjective",
				},
				{
					word: "ab|hängen",
					gloss: "to depend",
					relation: "Root verb",
				},
				{
					word: "unabhängig",
					gloss: "independent",
					relation: "Negated adj.",
				},
			],
			patternCohort: [
				{
					form: "Möglichkeit",
					lemma: "die Möglichkeit",
					note: "-ig + -keit → Fem",
				},
				{
					form: "Fähigkeit",
					lemma: "die Fähigkeit",
					note: "-ig + -keit → Fem",
				},
				{
					form: "Schwierigkeit",
					lemma: "die Schwierigkeit",
					note: "-ig + -keit → Fem",
				},
			],
			clauseFrame: {
				pattern: "ihre neue Unabhängigkeit (Acc.Sg)",
				trigger: "Direct object of genoss",
				note: "Derivational Grundform elevates word breakdown onto the Lemma card instead of a hollow Surface card.",
			},
		},
	},
];
