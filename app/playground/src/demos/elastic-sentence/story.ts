import type { ElasticCase, ProseParagraph } from "./model";

const w = (
	id: string,
	text: string,
	opts?: {
		readonly caseId?: string;
		readonly slot?: string;
		readonly genderTone?: ElasticCase["genderTone"];
	},
) => ({ kind: "word" as const, id, text, ...opts });

const g = (text: string) => ({ kind: "gap" as const, text });

export const elasticParagraphs: readonly ProseParagraph[] = [
	{
		id: "p1",
		tokens: [
			g("„"),
			w("w1", "Wann"),
			g(" "),
			w("w2", "fängt", { caseId: "anfangen", slot: "faengt" }),
			g(" "),
			w("w3", "das", { slot: "mid-anf-1" }),
			g(" "),
			w("w4", "Konzert", { slot: "mid-anf-2" }),
			g(" "),
			w("w5", "heute", { slot: "mid-anf-3" }),
			g(" "),
			w("w6", "Abend", { slot: "mid-anf-4" }),
			g(" "),
			w("w7", "an", { caseId: "anfangen", slot: "an" }),
			g("?“, "),
			w("w8", "fragte"),
			g(" "),
			w("w9", "der"),
			g(" "),
			w("w10", "ältere"),
			g(" "),
			w("w11", "Herr"),
			g(". "),
			w("w12", "Am"),
			g(" "),
			w("w13", "Eingang"),
			g(" "),
			w("w14", "hilft", { caseId: "der-frau", slot: "hilft" }),
			g(" "),
			w("w15", "er"),
			g(" "),
			w("w16", "der", {
				caseId: "der-frau",
				slot: "der-frau-art",
				genderTone: "feminine",
			}),
			g(" "),
			w("w17", "Frau", {
				caseId: "der-frau",
				slot: "der-frau-n",
				genderTone: "feminine",
			}),
			g(" "),
			w("w18", "mit"),
			g(" "),
			w("w19", "dem"),
			g(" "),
			w("w20", "schweren"),
			g(" "),
			w("w21", "Koffer"),
			g("."),
		],
	},
	{
		id: "p2",
		tokens: [
			w("w22", "Draußen"),
			g(" "),
			w("w23", "wartete"),
			g(" "),
			w("w24", "Lena"),
			g(" "),
			w("w25", "mit", { caseId: "den-kindern", slot: "mit" }),
			g(" "),
			w("w26", "den", { caseId: "den-kindern", slot: "den-k" }),
			g(" "),
			w("w27", "Kindern", {
				caseId: "den-kindern",
				slot: "kindern",
				genderTone: "neuter",
			}),
			g(" "),
			w("w28", "vor"),
			g(" "),
			w("w29", "dem"),
			g(" "),
			w("w30", "alten"),
			g(" "),
			w("w31", "Haus"),
			g(". "),
			w("w32", "Jeden"),
			g(" "),
			w("w33", "Morgen"),
			g(" "),
			w("w34", "ging"),
			g(" "),
			w("w35", "sie"),
			g(" "),
			w("w36", "früh"),
			g(" "),
			w("w37", "zum", { caseId: "zum-bahnhof", slot: "zum" }),
			g(" "),
			w("w38", "Bahnhof", {
				caseId: "zum-bahnhof",
				slot: "bahnhof",
				genderTone: "masculine",
			}),
			g(", "),
			w("w39", "wo"),
			g(" "),
			w("w40", "sich"),
			g(" "),
			w("w41", "der"),
			g(" "),
			w("w42", "Pfad"),
			g(" "),
			w("w43", "im", { caseId: "im-wald", slot: "im" }),
			g(" "),
			w("w44", "stillen"),
			g(" "),
			w("w45", "Wald", {
				caseId: "im-wald",
				slot: "wald",
				genderTone: "masculine",
			}),
			g(" "),
			w("w46", "verlor"),
			g("."),
		],
	},
	{
		id: "p3",
		tokens: [
			w("w47", "Am"),
			g(" "),
			w("w48", "Gleis"),
			g(" "),
			w("w49", "lachten", { caseId: "die-maedchen", slot: "lachten" }),
			g(" "),
			w("w50", "die", { caseId: "die-maedchen", slot: "die-m" }),
			g(" "),
			w("w51", "Mädchen", {
				caseId: "die-maedchen",
				slot: "maedchen",
				genderTone: "neuter",
			}),
			g(" "),
			w("w52", "über"),
			g(" "),
			w("w53", "einen"),
			g(" "),
			w("w54", "kleinen"),
			g(" "),
			w("w55", "Hund"),
			g(". "),
			w("w56", "Das"),
			g(" "),
			w("w57", "hatte", { caseId: "hatte-zu-tun", slot: "hatte" }),
			g(" "),
			w("w58", "wohl", { slot: "mid-zt-1" }),
			g(" "),
			w("w59", "etwas", { slot: "mid-zt-2" }),
			g(" "),
			w("w60", "damit", { caseId: "hatte-zu-tun", slot: "damit" }),
			g(" "),
			w("w61", "zu", { caseId: "hatte-zu-tun", slot: "zu" }),
			g(" "),
			w("w62", "tun", { caseId: "hatte-zu-tun", slot: "tun" }),
			g(", "),
			w("w63", "dass"),
			g(" "),
			w("w64", "der"),
			g(" "),
			w("w65", "Zug"),
			g(" "),
			w("w66", "ausfiel"),
			g("."),
		],
	},
];

export const elasticCases: readonly ElasticCase[] = [
	{
		id: "anfangen",
		label: "fängt … an",
		reading: {
			emoji: "▶️",
			title: "an|fangen",
			ipa: "ˈanˌfaŋən",
			gloss: "to begin, to start",
			definition: "To start happening or to initiate an action or event.",
			quote: "„Wann fängt das Konzert heute Abend an?“",
			quoteMarks: ["fängt", "an"],
			tags: ["Verb", "Separable", "Strong a–i–a"],
		},
		attestation: {
			title: "fängt … an",
			caption: "split form of",
			surfaceLine: "anfängt",
			arcs: [
				{
					id: "arc-anf",
					fromSlot: "faengt",
					toSlot: "an",
					placement: "below",
					style: "solid",
					label: "Satzklammer",
					roleText:
						"Separable prefix an closes the main-clause verb bracket.",
				},
			],
			telescope: {
				memberSlots: ["faengt", "an"],
				interveningSlots: [
					"mid-anf-1",
					"mid-anf-2",
					"mid-anf-3",
					"mid-anf-4",
				],
				collapsedTokens: ["an", "fängt"],
				caption:
					"Collapses the middle field (das Konzert heute Abend) so prefix + stem meet.",
			},
			roles: [
				{
					slot: "faengt",
					label: "V2 stem: fängt",
					detail: "Finite verb (3.Sg, a→ä)",
				},
				{
					slot: "an",
					label: "End prefix: an",
					detail: "Separable particle closing the bracket",
				},
			],
		},
		surface: {
			title: "anfängt",
			caption: "present of",
			nextTitle: "an|fangen",
			morphemes: [
				{ text: "an", tag: "sep", accent: true },
				{ text: "f" },
				{ text: "ä", tag: "a→ä", accent: true },
				{ text: "ng" },
				{ text: "t", tag: "3.Sg", accent: true },
			],
			ruleChip: "Sep · Strong a→ä",
			note: "Rejoined in base order, the strong stem fronts a → ä and takes -t.",
		},
		lemma: {
			title: "an|fangen",
			caption: "Separable strong verb",
			principalParts: ["an|fangen", "fängt an", "fing an", "angefangen"],
			summary:
				"Splits in main clauses (fängt … an) and rejoins in subordinate clauses (weil es anfängt).",
		},
	},
	{
		id: "der-frau",
		label: "hilft der Frau",
		genderTone: "feminine",
		reading: {
			emoji: "👩",
			title: "Frau",
			article: "die",
			ipa: "fʁaʊ̯",
			gloss: "woman",
			definition: "An adult female person.",
			quote: "Am Eingang hilft er der Frau mit dem schweren Koffer.",
			quoteMarks: ["hilft", "der", "Frau"],
			tags: ["Noun", "Feminine", "Dative singular"],
		},
		attestation: {
			title: "der Frau",
			caption: "governed by hilft (+Dat)",
			surfaceLine: "der Frau",
			arcs: [
				{
					id: "arc-hilft",
					fromSlot: "hilft",
					toSlot: "der-frau-art",
					placement: "above",
					style: "solid",
					label: "+Dat",
					roleText:
						"helfen always governs a dative beneficiary, turning die → der.",
				},
			],
			roles: [
				{
					slot: "hilft",
					label: "Governor: hilft",
					detail: "Dative-governing verb (helfen + Dat)",
				},
				{
					slot: "der-frau-art",
					label: "Article: der",
					detail: "Feminine dative (not masculine!)",
				},
				{
					slot: "der-frau-n",
					label: "Noun: Frau",
					detail: "Feminine noun (die Frau)",
				},
			],
		},
		surface: {
			title: "der Frau",
			caption: "dative feminine of",
			nextTitle: "die Frau",
			morphemes: [
				{ text: "der", tag: "Fem.Dat", accent: true },
				{ text: "Frau" },
				{ text: "∅", tag: "no noun shift", zero: true },
			],
			ruleChip: "helfen + Dat · die→der",
			note: "Rose gender tone locks Frau as Feminine, so der can only be Dative here.",
		},
		lemma: {
			title: "die Frau",
			caption: "Feminine noun",
			principalParts: ["die Frau", "der Frau (Dat/Gen)", "die Frauen"],
			summary:
				"Singular stays Frau in every case; case rides solely on the article.",
		},
	},
	{
		id: "den-kindern",
		label: "mit den Kindern",
		genderTone: "neuter",
		reading: {
			emoji: "🧒",
			title: "Kind",
			article: "das",
			ipa: "kɪnt",
			gloss: "child",
			definition: "A young human being, son or daughter.",
			quote: "Draußen wartete Lena mit den Kindern vor dem alten Haus.",
			quoteMarks: ["mit", "den", "Kindern"],
			tags: ["Noun", "Neuter", "Dative plural"],
		},
		attestation: {
			title: "mit den Kindern",
			caption: "governed by mit (+Dat)",
			surfaceLine: "Kindern",
			arcs: [
				{
					id: "arc-mit",
					fromSlot: "mit",
					toSlot: "kindern",
					placement: "above",
					style: "solid",
					label: "+Dat",
					roleText:
						"mit always governs dative — setting both den and plural +n on Kindern.",
				},
			],
			roles: [
				{
					slot: "mit",
					label: "Governor: mit",
					detail: "Always-dative preposition",
				},
				{
					slot: "den-k",
					label: "Article: den",
					detail: "Dative plural article",
				},
				{
					slot: "kindern",
					label: "Noun: Kindern",
					detail: "Plural Kinder + dative -n",
				},
			],
		},
		surface: {
			title: "Kindern",
			caption: "dative plural of",
			nextTitle: "das Kind",
			morphemes: [
				{ text: "Kind" },
				{ text: "er", tag: "Pl", accent: true },
				{ text: "n", tag: "Dat.Pl", accent: true },
			],
			ruleChip: "mit + Dat · +n",
			note: "Preposition mit cascades dative onto den and appends -n to Kinder.",
		},
		lemma: {
			title: "das Kind",
			caption: "Neuter noun",
			principalParts: ["das Kind", "die Kinder", "den Kindern"],
			summary: "Plural adds -er (no umlaut); dative plural appends -n.",
		},
	},
	{
		id: "im-wald",
		label: "im … Wald",
		genderTone: "masculine",
		reading: {
			emoji: "🌲",
			title: "Wald",
			article: "der",
			ipa: "valt",
			gloss: "forest, woods",
			definition: "A large area densely covered with trees.",
			quote: "… wo sich der Pfad im stillen Wald verlor.",
			quoteMarks: ["im", "Wald"],
			tags: ["Noun", "Masculine", "Fusion + Zero-mark"],
		},
		attestation: {
			title: "im … Wald",
			caption: "im = in dem",
			surfaceLine: "in dem Wald",
			arcs: [
				{
					id: "arc-im",
					fromSlot: "im",
					toSlot: "wald",
					placement: "above",
					style: "dashed",
					label: "in+dem · ∅",
					roleText:
						"in (wo?) governs dative; fused im carries dative while Wald stays unmarked.",
				},
			],
			fusion: {
				slot: "im",
				fused: "im",
				parts: ["in", "dem"],
				note: "Static location (wo?) sets Wechselpräposition in to dative; in + dem fuses to im.",
			},
			contrast: [
				{
					phrase: "im Wald (in dem)",
					gloss: "wo? static location → Dativ",
					current: true,
				},
				{
					phrase: "in den Wald",
					gloss: "wohin? motion into → Akkusativ",
				},
			],
			roles: [
				{
					slot: "im",
					label: "Fusion: im = in + dem",
					detail: "Two-way prep (wo?) + Masc.Dat",
				},
				{
					slot: "wald",
					label: "Zero-mark: Wald∅",
					detail: "Matches Nom.Sg spelling; case carried by im",
				},
			],
		},
		surface: {
			title: "Wald",
			caption: "dative (∅) of",
			nextTitle: "der Wald",
			morphemes: [
				{ text: "in + dem", tag: "im", accent: true },
				{ text: "Wald" },
				{ text: "∅", tag: "zero Dat.Sg", zero: true },
			],
			ruleChip: "2-way · wo? → Dat",
			note: "Zero noun ending — crack im → in + dem to see why Wald is dative.",
		},
		lemma: {
			title: "der Wald",
			caption: "Masculine noun",
			principalParts: ["der Wald", "die Wälder", "den Wäldern"],
			summary:
				"Singular Wald stays identical in Nom/Acc/Dat; plural takes umlaut + -er.",
		},
	},
	{
		id: "zum-bahnhof",
		label: "zum Bahnhof",
		genderTone: "masculine",
		reading: {
			emoji: "🚉",
			title: "Bahnhof",
			article: "der",
			ipa: "ˈbaːnhoːf",
			gloss: "train station",
			definition:
				"A station where trains stop for passengers or freight.",
			quote: "Jeden Morgen ging sie früh zum Bahnhof.",
			quoteMarks: ["zum", "Bahnhof"],
			tags: ["Noun", "Masculine", "Fusion: zu + dem"],
		},
		attestation: {
			title: "zum Bahnhof",
			caption: "zum = zu dem",
			surfaceLine: "zu dem Bahnhof",
			arcs: [
				{
					id: "arc-zum",
					fromSlot: "zum",
					toSlot: "bahnhof",
					placement: "above",
					style: "solid",
					label: "zu+dem",
					roleText:
						"zu always governs dative and fuses with masculine/neuter dem → zum.",
				},
			],
			fusion: {
				slot: "zum",
				fused: "zum",
				parts: ["zu", "dem"],
				note: "zu + dem contracts to zum for masculine & neuter nouns (zu + der → zur for feminine).",
			},
			roles: [
				{
					slot: "zum",
					label: "Fusion: zum = zu + dem",
					detail: "Always-dative preposition + Masc.Dat",
				},
				{
					slot: "bahnhof",
					label: "Noun: Bahnhof",
					detail: "Masculine noun (der Bahnhof)",
				},
			],
		},
		surface: {
			title: "Bahnhof",
			caption: "dative of",
			nextTitle: "der Bahnhof",
			morphemes: [
				{ text: "zu + dem", tag: "zum", accent: true },
				{ text: "Bahnhof" },
				{ text: "∅", tag: "Dat.Sg", zero: true },
			],
			ruleChip: "zu + dem → zum",
			note: "Always-dative zu locks Bahnhof into dative singular without changing its spelling.",
		},
		lemma: {
			title: "der Bahnhof",
			caption: "Masculine noun",
			principalParts: ["der Bahnhof", "die Bahnhöfe"],
			summary:
				"Compound of Bahn (track) + Hof (yard); plural umlauts o → ö + -e.",
		},
	},
	{
		id: "die-maedchen",
		label: "die Mädchen",
		genderTone: "neuter",
		reading: {
			emoji: "👧",
			title: "Mädchen",
			article: "das",
			ipa: "ˈmɛːtçən",
			gloss: "girl",
			definition: "A young female child or teenager.",
			quote: "Am Gleis lachten die Mädchen über einen kleinen Hund.",
			quoteMarks: ["lachten", "die", "Mädchen"],
			tags: ["Noun", "Neuter", "Zero-mark plural ∅"],
		},
		attestation: {
			title: "lachten die Mädchen",
			caption: "plural carried by die + lachten",
			surfaceLine: "die Mädchen",
			arcs: [
				{
					id: "arc-m-art",
					fromSlot: "die-m",
					toSlot: "maedchen",
					placement: "above",
					style: "dashed",
					label: "Pl ∅",
					roleText:
						"Article die switches das → die because Mädchen has a zero plural ending.",
				},
				{
					id: "arc-m-verb",
					fromSlot: "lachten",
					toSlot: "maedchen",
					placement: "below",
					style: "dashed",
					label: "3.Pl agree",
					roleText:
						"Plural verb lachten confirms die Mädchen is plural, not singular.",
				},
			],
			roles: [
				{
					slot: "lachten",
					label: "Verb: lachten",
					detail: "3rd plural agreement (-en)",
				},
				{
					slot: "die-m",
					label: "Article: die",
					detail: "Plural carrier (vs. Sg das)",
				},
				{
					slot: "maedchen",
					label: "Noun: Mädchen∅",
					detail: "Zero plural ending (-chen)",
				},
			],
		},
		surface: {
			title: "Mädchen",
			caption: "plural (∅) of",
			nextTitle: "das Mädchen",
			morphemes: [
				{ text: "die", tag: "Pl carrier", accent: true },
				{ text: "Mädchen" },
				{ text: "∅", tag: "zero Pl", zero: true },
			],
			ruleChip: "-chen · Pl = ∅",
			note: "All German -chen diminutives are neuter (das) and stay unchanged in the plural.",
		},
		lemma: {
			title: "das Mädchen",
			caption: "Neuter noun",
			principalParts: ["das Mädchen", "die Mädchen (∅)"],
			summary:
				"Look to the article (das vs. die) and verb agreement to tell singular from plural.",
		},
	},
	{
		id: "hatte-zu-tun",
		label: "hatte … zu tun",
		reading: {
			emoji: "🔗",
			title: "mit jD/etw zu tun haben",
			ipa: "mɪt tsuː tuːn ˈhaːbən",
			gloss: "to have to do with",
			definition:
				"To be connected to, caused by, or involved with something.",
			quote: "Das hatte wohl etwas damit zu tun, dass der Zug ausfiel.",
			quoteMarks: ["hatte", "damit", "zu", "tun"],
			tags: ["Locution", "Discontinuous", "da + mit"],
		},
		attestation: {
			title: "hatte … damit zu tun",
			caption: "split locution of",
			surfaceLine: "damit zu tun hatte",
			arcs: [
				{
					id: "arc-zt-1",
					fromSlot: "hatte",
					toSlot: "tun",
					placement: "below",
					style: "solid",
					label: "Locution bracket",
					roleText:
						"Finite hatte opens the bracket in V2; damit zu tun closes it before the comma.",
				},
			],
			fusion: {
				slot: "damit",
				fused: "damit",
				parts: ["da", "mit"],
				note: "Pronominal adverb da + mit anticipates the following dass-clause.",
			},
			telescope: {
				memberSlots: ["hatte", "damit", "zu", "tun"],
				interveningSlots: ["mid-zt-1", "mid-zt-2"],
				collapsedTokens: ["damit", "zu", "tun", "hatte"],
				caption:
					"Collapses wohl etwas so the 4 locution pieces assemble into canonical verb-final order.",
			},
			roles: [
				{
					slot: "hatte",
					label: "V2 verb: hatte",
					detail: "Past of haben (only inflected member)",
				},
				{
					slot: "damit",
					label: "da+mit: damit",
					detail: "Anticipates dass der Zug ausfiel",
				},
				{
					slot: "tun",
					label: "Fixed: zu tun",
					detail: "Frozen infinitive closing the bracket",
				},
			],
		},
		surface: {
			title: "damit zu tun hatte",
			caption: "past of",
			nextTitle: "mit etw zu tun haben",
			morphemes: [
				{ text: "da·mit", tag: "da+mit", accent: true },
				{ text: "zu tun", tag: "fixed" },
				{ text: "hat·te", tag: "Prät.3.Sg", accent: true },
			],
			ruleChip: "Locution · V2…end",
			note: "Only haben inflects; da+mit + zu tun stays locked as a frame.",
		},
		lemma: {
			title: "mit etw zu tun haben",
			caption: "Multi-word locution",
			principalParts: [
				"hat … zu tun",
				"hatte … zu tun",
				"hat … zu tun gehabt",
			],
			summary:
				"A discontinuous verbal idiom whose preposition mit often merges into damit before a dass-clause.",
		},
	},
];

export const defaultElasticCaseId = "anfangen";

export function elasticCaseById(
	id: string | null | undefined,
): ElasticCase | null {
	if (!id) return null;
	return elasticCases.find((item) => item.id === id) ?? null;
}
