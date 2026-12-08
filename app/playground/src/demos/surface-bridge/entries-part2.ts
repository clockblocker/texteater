import type { BridgeEntry } from "./model";

export const bridgeEntriesPart2: readonly BridgeEntry[] = [
	{
		unitId: "im-wald",
		lemmaKey: "wald",
		label: "im … Wald",
		archetype: "fusion-zero-mark",
		compressibleRegularRule: false,
		genderTone: "masculine",
		readingCount: 1,
		reading: {
			emoji: "🌲",
			title: "Wald",
			article: "der",
			ipa: "valt",
			gloss: "forest, woods",
			definition:
				"A large area densely covered with trees and undergrowth.",
			quote: "Hinter dem Gleis verlor sich der Pfad im stillen Wald.",
			quoteMarks: ["im", "Wald"],
			tags: ["Noun", "Masculine", "Zero-mark Dat.Sg"],
		},
		attestation: {
			title: "im … Wald",
			caption: "im = in dem",
			nextTitle: "Wald",
			rawTokens: ["im", "stillen", "Wald"],
			surfaceTokens: ["in", "dem", "Wald"],
			trigger: {
				governor: "in (wo?)",
				relation: "+Dat",
				target: "dem Wald",
			},
			fusion: {
				fused: "im",
				parts: ["in", "dem"],
				note: "Standard German fuses in + dem → im whenever dem is unstressed.",
			},
			contrast: [
				{
					phrase: "im Wald",
					gloss: "wo? (location → Dative)",
					current: true,
				},
				{
					phrase: "in den Wald",
					gloss: "wohin? (direction → Accusative)",
				},
			],
		},
		surface: {
			title: "Wald",
			caption: "dative of",
			nextTitle: "der Wald",
			diffKind: "zero-mark",
			morphSummary: "Wald = Wald + [∅] (case carried by im)",
			lathe: [
				{
					id: "page",
					label: "Page",
					pieces: [
						{ id: "f", text: "im", role: "affix", tag: "in+dem" },
						{ id: "adj", text: "stillen", role: "context" },
						{ id: "n", text: "Wald", role: "stem" },
					],
					caption:
						"Static location (wo?) sets in to dative; in + dem fuses to im.",
				},
				{
					id: "morphemes",
					label: "Morphemes",
					pieces: [
						{ id: "prep", text: "in", role: "context" },
						{
							id: "det",
							text: "dem",
							role: "affix",
							tag: "Masc.Dat",
						},
						{ id: "stem", text: "Wald", role: "stem" },
						{
							id: "zero",
							text: "∅",
							role: "zero",
							tag: "zero ending",
						},
					],
					caption:
						"Zero-mark trap: Wald looks bare, because dem carries dative alone.",
				},
				{
					id: "lemma",
					label: "Lemma",
					pieces: [
						{ id: "art", text: "der", role: "context" },
						{
							id: "lem",
							text: "Wald",
							role: "stem",
							tag: "Grundform",
						},
					],
					caption: "Masculine noun der Wald (pl. die Wälder).",
				},
			],
			rule: {
				chip: "2-way · wo? → Dat · ∅",
				headline:
					"Zero-marked dative singular — spot case on the fused article im",
				explanation:
					"Modern German dropped the old dative -e (im Walde → im Wald), so the noun matches its nominative spelling while im (= in dem) marks dative.",
				sightings: ["im stillen Wald", "im Schatten", "zum Bahnhof"],
			},
			spotlight: {
				cols: ["Singular", "Plural"],
				rows: ["Nom", "Dat"],
				cells: [
					{
						row: "Nom",
						col: "Singular",
						article: "der",
						form: "Wald",
						met: true,
					},
					{
						row: "Nom",
						col: "Plural",
						article: "die",
						form: "Wälder",
					},
					{
						row: "Dat",
						col: "Singular",
						article: "dem",
						form: "Wald",
						active: true,
						met: true,
					},
					{
						row: "Dat",
						col: "Plural",
						article: "den",
						form: "Wäldern",
					},
				],
			},
			encounter: {
				firstContrast: {
					label: "Wechselpräposition in: wo? vs. wohin?",
					pairs: [
						{
							form: "im Wald",
							gloss: "wo? → Dativ",
							current: true,
						},
						{ form: "in den Wald", gloss: "wohin? → Akkusativ" },
					],
				},
				fifthTransfer: ["im Schatten", "am Morgen", "zum Bahnhof"],
				masteredOneLiner:
					"Zero-marked Masc.Dat.Sg carried by fused im (= in dem).",
				lapseOrigin: {
					when: "28 days ago",
					source: "«Märchen» Ch. 1",
					quote: "Im tiefen Wald war kein Weg mehr zu sehen.",
				},
				leechContrast: {
					title: "Static vs. directional with in",
					items: [
						{
							form: "im Wald (in dem)",
							gloss: "inside the forest (Dat)",
							current: true,
						},
						{ form: "in den Wald", gloss: "into the forest (Acc)" },
						{ form: "im Walde", gloss: "archaic literary Dat -e" },
					],
				},
			},
		},
		lemma: {
			title: "der Wald",
			caption: "2 met forms",
			principalParts: ["der Wald", "die Wälder", "den Wäldern"],
			siblings: [
				{
					id: "wald-dat",
					unitId: "im-wald",
					form: "im … Wald",
					role: "Dat.Sg (∅)",
					metByDefault: true,
					paragraphLabel: "¶3",
					quote: "Hinter dem Gleis verlor sich der Pfad im stillen Wald.",
					ruleNote: "Zero noun ending; in + dem marks dative.",
				},
				{
					id: "wald-nom",
					form: "der Wald",
					role: "Nom.Sg",
					metByDefault: true,
					paragraphLabel: "«Märchen»",
					quote: "Der Wald begann direkt hinter dem Garten.",
					ruleNote: "Citation nominative singular.",
				},
				{
					id: "wald-pl",
					form: "Wälder",
					role: "Nom/Acc.Pl",
					metByDefault: false,
					ruleNote: "Derived — umlaut + -er plural.",
				},
			],
		},
		cover: {
			family: [
				{
					word: "Waldrand",
					gloss: "edge of the forest",
					relation: "Compound",
				},
				{ word: "bewaldet", gloss: "wooded", relation: "Adjective" },
			],
			patternCohort: [
				{
					form: "im Schatten",
					lemma: "der Schatten",
					note: "in + dem fusion",
				},
				{
					form: "zum Bahnhof",
					lemma: "der Bahnhof",
					note: "zu + dem fusion",
				},
				{
					form: "am Morgen",
					lemma: "der Morgen",
					note: "an + dem fusion",
				},
			],
			clauseFrame: {
				pattern: "in + Dat (wo?) / Acc (wohin?)",
				trigger: "im = in + dem",
				note: "Two-way preposition governed by static location (sich verlieren in + Dat).",
			},
			spelling: [
				{
					form: "Wald (Nom.Sg)",
					reading: "der Wald",
					note: "Identical spelling — distinguish via article der vs. dem/im.",
				},
				{
					form: "Wald (Dat.Sg)",
					reading: "im Wald",
					note: "Zero-marked dative singular; archaic variant Walde.",
				},
			],
		},
	},
	{
		unitId: "abgewandt",
		lemmaKey: "abwenden",
		label: "abgewandt",
		archetype: "circumfix",
		compressibleRegularRule: false,
		readingCount: 1,
		reading: {
			emoji: "↩️",
			title: "ab|wenden",
			ipa: "ˈapˌvɛndən",
			gloss: "to turn away; to avert",
			definition:
				"To turn one's face or body away, or prevent something unwanted.",
			quote: "Neben dem Eingang saß der Hund ruhig im Schatten, und ein Mann hatte sich kurz abgewandt.",
			quoteMarks: ["abgewandt"],
			tags: ["Verb", "Separable", "Mixed"],
		},
		surface: {
			title: "abgewandt",
			caption: "participle of",
			nextTitle: "ab|wenden",
			diffKind: "circumfix",
			morphSummary: "ab|wenden → [ab] · [ge] · [wend→wand] · [t]",
			lathe: [
				{
					id: "page",
					label: "Page",
					pieces: [
						{ id: "ctx", text: "hatte sich kurz", role: "context" },
						{ id: "w", text: "abgewandt", role: "stem" },
					],
					caption:
						"Partizip II in Plusquamperfekt (hatte sich abgewandt).",
				},
				{
					id: "morphemes",
					label: "Morphemes",
					pieces: [
						{ id: "pre", text: "ab", role: "prefix", tag: "sep" },
						{ id: "ge", text: "ge", role: "affix", tag: "Part" },
						{ id: "stem", text: "wand", role: "vowel", tag: "e→a" },
						{ id: "t", text: "t", role: "affix", tag: "weak -t" },
					],
					caption:
						"Separable prefix lets ge- slip inside; mixed verb shifts e→a yet keeps -t.",
				},
				{
					id: "lemma",
					label: "Lemma",
					pieces: [
						{ id: "pre2", text: "ab", role: "prefix" },
						{ id: "bar", text: "|", role: "context" },
						{
							id: "lem",
							text: "wenden",
							role: "stem",
							tag: "Infinitiv",
						},
					],
					caption:
						"Separable mixed verb ab|wenden (wandte ab · abgewandt).",
				},
			],
			rule: {
				chip: "Sep + ge- · Mixed",
				headline:
					"Separable prefixes admit -ge- in the middle; mixed verbs shift stem vowel + -t",
				explanation:
					"Because ab- is stressed and separable, Partizip II inserts -ge- right after ab-. Like kennen/nennen/senden, wenden is mixed: vowel shifts e→a alongside weak -t (abgewendet also exists).",
				sightings: ["abgewandt", "angewandt", "zugewandt", "umgewandt"],
			},
			spotlight: {
				cols: ["Präteritum", "Partizip II"],
				rows: ["Mixed", "Weak (also)"],
				cells: [
					{ row: "Mixed", col: "Präteritum", form: "wandte ab" },
					{
						row: "Mixed",
						col: "Partizip II",
						form: "abgewandt",
						active: true,
						met: true,
					},
					{
						row: "Weak (also)",
						col: "Präteritum",
						form: "wendete ab",
					},
					{
						row: "Weak (also)",
						col: "Partizip II",
						form: "abgewendet",
					},
				],
			},
			encounter: {
				firstContrast: {
					label: "Why ge- sits inside the word",
					pairs: [
						{
							form: "ab · ge · wandt",
							gloss: "separable prefix → ge- inside",
							current: true,
						},
						{
							form: "ver · wandt",
							gloss: "inseparable prefix → no ge-",
						},
					],
				},
				fifthTransfer: ["angewandt", "abgebracht", "aufgemacht"],
				masteredOneLiner:
					"Separable -ge- + mixed stem shift e→a (ab|wenden → abgewandt).",
				lapseOrigin: {
					when: "31 days ago",
					source: "«Spaziergang» Ch. 4",
					quote: "Sie hatte den Blick schnell abgewandt.",
				},
				leechContrast: {
					title: "Confusable prefix siblings of -wenden",
					items: [
						{
							form: "ab|wenden",
							gloss: "turn away / avert",
							current: true,
						},
						{ form: "an|wenden", gloss: "apply (a method)" },
						{ form: "zu|wenden", gloss: "turn toward" },
						{
							form: "verwenden",
							gloss: "use (inseparable, no ge-)",
						},
					],
				},
			},
		},
		lemma: {
			title: "ab|wenden",
			caption: "1 met form",
			principalParts: ["ab|wenden", "wandte ab", "abgewandt"],
			siblings: [
				{
					id: "abw-part",
					unitId: "abgewandt",
					form: "abgewandt",
					role: "Partizip II",
					metByDefault: true,
					paragraphLabel: "¶2",
					quote: "… und ein Mann hatte sich kurz abgewandt.",
					ruleNote:
						"Mixed participle (older/literary standard; abgewendet also exists).",
				},
				{
					id: "abw-past",
					form: "wandte … ab",
					role: "Präteritum · 3.Sg",
					metByDefault: false,
					ruleNote: "Derived — not yet met.",
				},
			],
		},
		cover: {
			family: [
				{ word: "wenden", gloss: "to turn", relation: "Base verb" },
				{
					word: "an|wenden",
					gloss: "to apply",
					relation: "Prefix sibling",
				},
				{
					word: "zu|wenden",
					gloss: "to turn toward",
					relation: "Prefix sibling",
				},
				{
					word: "verwenden",
					gloss: "to use",
					relation: "Inseparable sibling",
				},
			],
			patternCohort: [
				{ form: "gekannt", lemma: "kennen", note: "Mixed e→a + -t" },
				{ form: "genannt", lemma: "nennen", note: "Mixed e→a + -t" },
				{ form: "gesandt", lemma: "senden", note: "Mixed e→a + -t" },
			],
			clauseFrame: {
				pattern: "sich (von jD) abwenden",
				trigger: "Reflexive sich + hatte … abgewandt",
				note: "Reflexive pronoun marks turning oneself away.",
			},
		},
	},
];
