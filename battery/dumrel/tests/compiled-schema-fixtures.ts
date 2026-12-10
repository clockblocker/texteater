import {
	alLemma,
	aufLemma,
	berlinLemma,
	houseLemma,
	houseReading,
	onLemma,
	opLemma,
	prefixLemma,
	wartenReading,
} from "./fixtures";

const shadow = {
	language: "de",
	family: "Lexeme",
	kind: "NOUN",
	canonicalForm: "Haus",
};
export const samples: Record<string, unknown[]> = {
	readingKnowledge: [
		{},
		{
			definition: "  Geba\u0308ude  ",
			translations: { en: [[{ kind: "Text", text: " house " }]] },
		},
		{ semanticRelations: { synonym: [houseLemma] } },
		{ locutionType: "Idiom" },
		{ sayingType: { type: "WingedWord", attribution: "  Shakespeare " } },
		{ sayingType: { type: "Proverb" } },
		{ formulaRole: "Sympathy" },
		{
			valency: [
				[
					{ kind: "Case", governedCase: "Nom" },
					{
						kind: "Preposition",
						preposition: aufLemma,
						governedCase: "Acc",
					},
				],
				[
					{ kind: "Case", governedCase: "Nom" },
					{ kind: "Clause", form: "Dass", preposition: aufLemma },
				],
				[
					{ kind: "Case", governedCase: "Nom" },
					{ kind: "Adverbial", standIn: "Place" },
				],
			],
		},
		{ valency: [[]] },
		{
			semanticRelations: {
				targetKind: "reading",
				synonym: [houseReading],
			},
		},
		{
			breakdown: {
				constituents: [
					{ letters: "un", target: prefixLemma },
					{ letters: "haus", target: shadow },
				],
				morphemes: [{ letters: "" }],
			},
		},
	],
	knowledgeChange: [
		{ kind: "Contribute", aspect: "definition", value: " x " },
		{ kind: "Retract", aspect: "translations", language: "en" },
		{
			kind: "Correct",
			aspect: "semanticRelations",
			relation: "synonym",
			targetKind: "reading",
			value: [houseReading],
		},
		{
			kind: "Contribute",
			aspect: "valency",
			value: [
				[
					{
						kind: "Preposition",
						preposition: aufLemma,
						governedCase: "Acc",
					},
				],
			],
		},
		{ kind: "Retract", aspect: "valency" },
		{
			kind: "Retract",
			aspect: "valency",
			pattern: [{ kind: "Case", governedCase: "Dat" }],
		},
		{
			kind: "Retract",
			aspect: "valency",
			pattern: [{ kind: "Predicative", marker: "Für" }],
		},
		{
			kind: "Contribute",
			aspect: "source",
			value: { target: wartenReading.lemma, meaning: "Drifted" },
		},
		{ kind: "Retract", aspect: "source" },
		{
			kind: "Correct",
			aspect: "breakdown",
			part: "morphemes",
			value: [{ letters: "un", target: shadow }],
		},
		{ kind: "Retract", aspect: "breakdown", part: "constituents" },
		{ kind: "Contribute", aspect: "locutionType", value: "Collocation" },
		{
			kind: "Correct",
			aspect: "sayingType",
			value: { type: "WingedWord", attribution: "Goethe" },
		},
		{ kind: "Contribute", aspect: "formulaRole", value: "Apology" },
		{ kind: "Retract", aspect: "locutionType" },
		{ kind: "Retract", aspect: "sayingType" },
		{ kind: "Retract", aspect: "formulaRole" },
	],
	pluralPattern: ["NoEnding", "UmlautEr", "Other"],
	conjugationClass: ["Strong", "Weak", "Mixed"],
	dimensionId: ["plural", "preterite", "present2"],
	paradigmProvenance: ["Produced", "Attested"],
	paradigmVariant: [
		{ id: "bänke", value: " Bänke", provenance: "Produced" },
		{ id: "NoPlural", value: "NoPlural", provenance: "Authored" },
	],
	paradigmDimension: [
		{
			variants: [
				{ id: "sandte", value: "sandte", provenance: "Attested" },
			],
			licences: {},
		},
		{
			variants: [
				{ id: "sandte", value: "sandte", provenance: "Produced" },
				{ id: "sendete", value: "sendete", provenance: "Produced" },
			],
			licences: { reading: ["sandte", "sendete"] },
		},
	],
	lemmaParadigm: [
		{ dimensions: {} },
		{
			dimensions: {
				plural: {
					variants: [
						{
							id: "pizzen",
							value: "Pizzen",
							provenance: "Produced",
						},
					],
					licences: {},
				},
				present2: {
					variants: [
						{
							id: "fährst",
							value: "fährst ",
							provenance: "Produced",
						},
					],
					licences: { reading: ["fährst"] },
				},
			},
		},
	],
	paradigmChange: [
		{
			kind: "Contribute",
			dimension: "plural",
			value: " Pizzas",
			provenance: "Attested",
		},
		{
			kind: "Correct",
			dimension: "preterite",
			variant: "wiegte",
			value: "wog",
		},
		{
			kind: "License",
			dimension: "plural",
			reading: houseReading,
			variants: ["häuser"],
		},
		{
			kind: "Unlicense",
			dimension: "plural",
			reading: houseReading,
			variants: ["häuser"],
		},
		{ kind: "Retract", dimension: "subjunctivePast", variant: "brächte" },
	],
	locutionType: ["Idiom", "Collocation"],
	sayingType: [
		{ type: "Proverb" },
		{ type: "WingedWord", attribution: " Büchmann " },
	],
	formulaRole: ["Greeting", "Sympathy", "Transition"],
	participleMeaning: ["Verbal", "Drifted"],
	source: [
		{ target: wartenReading.lemma, meaning: "Verbal" },
		{ target: shadow },
	],
	sourceProjection: [
		{
			source: houseReading,
			relation: "source",
			target: wartenReading.lemma,
			meaning: "Verbal",
			provenance: "direct",
		},
		{
			source: wartenReading.lemma,
			relation: "participialAdjective",
			target: houseReading,
			provenance: "inferred",
		},
	],
	governedCase: ["Acc", "Gen"],
	valencyComplement: [
		{ kind: "Case", governedCase: "Gen" },
		// A complement names no referent.
		{ kind: "Case", governedCase: "Gen", referent: "Something" },
		// The field is governedCase; the Feature Pool's case is no Knowledge field.
		{ kind: "Case", case: "Gen" },
		{
			kind: "Preposition",
			preposition: aufLemma,
			governedCase: "Dat",
		},
		{ kind: "Adverbial", standIn: "Duration" },
		{ kind: "Adverbial", standIn: "Place", referent: "Something" },
		{ kind: "Predicative", marker: "Als" },
		{ kind: "Predicative", marker: "Als", case: "Nom" },
		{ kind: "Clause", form: "ZuInfinitive" },
		{ kind: "Clause", form: "Ob", preposition: aufLemma },
		{ kind: "Clause", form: "Wenn" },
		{ kind: "Subject" },
		{ kind: "Preposition", preposition: alLemma },
		// Each language's Preposition keeps to its own ADP Lemmas.
		{
			kind: "Preposition",
			preposition: alLemma,
			governedCase: "Acc",
		},
		{ kind: "Preposition", preposition: aufLemma },
		{ kind: "IndirectObject" },
		{ kind: "Preposition", preposition: onLemma },
		{
			kind: "Preposition",
			preposition: onLemma,
			governedCase: "Acc",
		},
	],
	germanValencyComplement: [
		{ kind: "Case", governedCase: "Nom" },
		{ kind: "Subject" },
		{ kind: "Adverbial", standIn: "Measure" },
		{ kind: "Predicative", marker: "None" },
		{ kind: "Clause", form: "BareInfinitive" },
	],
	hebrewValencyComplement: [
		{ kind: "DirectObject" },
		{ kind: "Preposition", preposition: alLemma },
		{ kind: "Case", governedCase: "Nom" },
		{ kind: "IndirectObject" },
		{ kind: "Adverbial", standIn: "Place" },
	],
	englishValencyComplement: [
		{ kind: "IndirectObject" },
		{ kind: "Preposition", preposition: onLemma },
		{ kind: "Preposition", preposition: alLemma },
		{ kind: "Case", governedCase: "Dat" },
		{ kind: "Clause", form: "Dass" },
	],
	dutchValencyComplement: [
		{ kind: "Subject" },
		{ kind: "IndirectObject" },
		{ kind: "Preposition", preposition: opLemma },
		{ kind: "Adverbial", standIn: "Place" },
		{ kind: "Predicative", marker: "Voor" },
		{ kind: "Clause", form: "TeInfinitive", preposition: opLemma },
		{ kind: "Reflexive", preposition: opLemma },
		{ kind: "Case", governedCase: "Dat" },
		{ kind: "Preposition", preposition: opLemma, governedCase: "Acc" },
		{ kind: "Clause", form: "Dass" },
	],
	valencyPattern: [
		[
			{
				kind: "Preposition",
				preposition: aufLemma,
				governedCase: "Acc",
			},
			{ kind: "Clause", form: "ZuInfinitive" },
		],
		[],
		{
			status: "Optional",
			complements: [{ kind: "Adverbial", standIn: "Direction" }],
		},
	],
	governmentRelation: ["governs", "governedBy"],
	governmentProjection: [
		{
			source: wartenReading,
			relation: "governs",
			target: aufLemma,
			governedCase: "Acc",
			provenance: "direct",
		},
		{
			source: wartenReading,
			relation: "governs",
			target: alLemma,
			governedCase: null,
			provenance: "direct",
		},
	],
	knowledgeSettings: [
		{},
		{ definition: false, semanticRelations: { synonym: true } },
	],
	knowledgeRequestMask: [{}, { translations: { en: null } }],
	knowledgeSelectionInput: [
		{
			route: { language: "de", family: "Lexeme", kind: "NOUN" },
			settings: { definition: false },
		},
	],
	pendingSemanticRelation: [
		{ relation: "nearSynonym", target: shadow },
		{
			relation: "causativeOf",
			target: shadow,
			coreFeaturesFilter: { gender: "Masc", hasSepPrefix: "auf" },
			displayFormHint: "auf·machen",
			senseGlossHint: "open",
			rejectedReadingKeys: ["de|Lexeme|VERB|aufmachen|🔑"],
		},
	],
	pendingCoreFeaturesFilter: [
		{},
		{ gender: "Fem" },
		{ hasSepPrefix: true },
		{ hasSepPrefix: "auf" },
	],
	register: ["Colloquial", "Neutral", "Formal", "Archaic"],
	attitude: ["Pejorative", "Jocular", "Euphemistic", "Affectionate"],
	variety: ["DE", "AT", "CH", "MSA", "EGY", "StadinSlangi"],
	lexicalStratum: ["Wago", "Kango", "Gairaigo", "Hybrid"],
	keigoLevel: ["Plain", "Polite", "Honorific", "Humble", "PoliteHumble"],
	unitShadow: [shadow],
	linkTarget: [shadow, houseLemma],
	breakdownPart: ["constituents", "morphemes"],
	breakdownPiece: [{ letters: "" }, { letters: "Haus", target: houseLemma }],
	breakdown: [
		{},
		{ morphemes: [{ letters: "haus", target: shadow }] },
		{
			constituents: [{ letters: "Haus", target: houseLemma }],
			headPieceIndex: 0,
		},
	],
	semanticRelations: [
		{
			targetKind: "reading",
			synonym: [houseReading],
			antonym: [houseReading],
		},
		{
			targetKind: "mixed",
			synonym: [houseReading, houseLemma],
			converse: [houseReading],
		},
		{ hypernym: [houseLemma] },
		{ endonym: [berlinLemma] },
	],
	semanticProjectionInput: [
		[{ reading: houseReading, knowledge: { definition: " home " } }],
	],
	semanticRelationProjection: [
		{
			source: houseReading,
			relation: "hyponym",
			target: houseLemma,
			provenance: "inferred",
		},
		{
			source: houseReading,
			relation: "baseVerbOf",
			target: houseReading,
			provenance: "inferred",
		},
	],
	directSemanticRelation: [
		"synonym",
		"converse",
		"causativeOf",
		"passiveOf",
		"holonym",
		"endonym",
	],
	semanticRelation: [
		"converse",
		"causativeOf",
		"baseVerbOf",
		"passiveOf",
		"activeOf",
		"hyponym",
		"meronym",
		"exonym",
	],
	translationLanguage: ["en", "ru"],
	translationPieceKind: ["Text", "Preposition", "Slot", "Word"],
	translationPiece: [
		{ kind: "Slot", text: " someone " },
		{ kind: "Text", text: "" },
		{ kind: "Preposition" },
	],
	translation: [
		[
			{ kind: "Text", text: "have to do" },
			{ kind: "Preposition", text: "with" },
			{ kind: "Slot", text: "something" },
		],
		[],
		["have to do with"],
	],
};
