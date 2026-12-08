// Generated from canonical Zod unit schemas. Run bun run generate.
import type {
	ArticleEvidence,
	AttestationMember,
	NoKind,
	NonForeignKinds,
	NonLexemeKinds,
	NonLocutionKinds,
	NonMorphemeKinds,
	NonSayingKinds,
	SurfaceFeatures,
	SurfaceSpelling,
	UnitKind,
} from "../../unit-parts.js";

type NlValencyEvidence = Array<{
	member: number | null;
	complement:
		| { kind: "Subject" }
		| { kind: "DirectObject" }
		| { kind: "IndirectObject" }
		| {
				kind: "Preposition";
				preposition: {
					unitKind: "Lemma";
					language: "nl";
					family: "Lexeme";
					kind: "ADP";
					canonicalForm: string;
					coreFeatures: Record<string, never>;
				};
		  }
		| {
				kind: "Reflexive";
				preposition?:
					| {
							unitKind: "Lemma";
							language: "nl";
							family: "Lexeme";
							kind: "ADP";
							canonicalForm: string;
							coreFeatures: Record<string, never>;
					  }
					| undefined;
		  };
}>;
type NlForeignForeignLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Foreign";
	kind: "Foreign";
	canonicalForm: string;
	coreFeatures: { sourceLang: string };
};
type NlForeignForeignSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlForeignForeignLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type NlForeignForeignReading = {
	unitKind: "Reading";
	lemma: NlForeignForeignLemma;
};
type NlForeignForeignAttestation = {
	unitKind: "Attestation";
	surface: NlForeignForeignSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlLexemeAdjLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Lexeme";
	kind: "ADJ";
	canonicalForm: string;
	coreFeatures: { comparable: "Yes" | null };
};
type NlLexemeAdjSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLexemeAdjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		case: "Par" | null;
		definite: ("Def" | "Ind") | null;
		degree: ("Cmp" | "Pos" | "Sup") | null;
		gender: ("Com" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
	} | null;
};
type NlLexemeAdjReading = {
	unitKind: "Reading";
	lemma: NlLexemeAdjLemma;
	emojiDescription: string;
};
type NlLexemeAdjAttestation = {
	unitKind: "Attestation";
	surface: NlLexemeAdjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	articleEvidence: ArticleEvidence | null;
	valencyEvidence: NlValencyEvidence;
};
type NlLexemeAdpLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Lexeme";
	kind: "ADP";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type NlLexemeAdpSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLexemeAdpLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type NlLexemeAdpReading = {
	unitKind: "Reading";
	lemma: NlLexemeAdpLemma;
	emojiDescription: string;
};
type NlLexemeAdpAttestation = {
	unitKind: "Attestation";
	surface: NlLexemeAdpSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlLexemeAdvLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Lexeme";
	kind: "ADV";
	canonicalForm: string;
	coreFeatures: { comparable: "Yes" | null };
};
type NlLexemeAdvSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLexemeAdvLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: { degree: ("Cmp" | "Pos" | "Sup") | null } | null;
};
type NlLexemeAdvReading = {
	unitKind: "Reading";
	lemma: NlLexemeAdvLemma;
	emojiDescription: string;
};
type NlLexemeAdvAttestation = {
	unitKind: "Attestation";
	surface: NlLexemeAdvSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlLexemeAuxLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Lexeme";
	kind: "AUX";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type NlLexemeAuxSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLexemeAuxLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures:
		| (
				| {
						mood: ("Ind" | "Sub") | null;
						number: ("Plur" | "Sing") | null;
						person: ("1" | "2" | "3") | null;
						tense: ("Past" | "Pres") | null;
						verbForm: "Fin";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: null;
						passive: null;
				  }
				| {
						mood: ("Ind" | "Sub") | null;
						number: ("Plur" | "Sing") | null;
						person: ("1" | "2" | "3") | null;
						tense: ("Past" | "Pres") | null;
						verbForm: "Fin";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: "Pass";
						passive: "Process" | "Recipient";
				  }
				| {
						mood: ("Ind" | "Sub") | null;
						number: ("Plur" | "Sing") | null;
						person: ("1" | "2" | "3") | null;
						tense: ("Past" | "Pres") | null;
						verbForm: "Fin";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: "Cau";
						passive: null;
				  }
				| {
						mood: "Imp";
						number: ("Plur" | "Sing") | null;
						person: ("1" | "2" | "3") | null;
						tense: null;
						verbForm: "Fin";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: null;
						passive: null;
				  }
				| {
						mood: "Imp";
						number: ("Plur" | "Sing") | null;
						person: ("1" | "2" | "3") | null;
						tense: null;
						verbForm: "Fin";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: "Pass";
						passive: "Process" | "Recipient";
				  }
				| {
						mood: "Imp";
						number: ("Plur" | "Sing") | null;
						person: ("1" | "2" | "3") | null;
						tense: null;
						verbForm: "Fin";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: "Cau";
						passive: null;
				  }
				| {
						mood: null;
						number: null;
						person: null;
						tense: null;
						verbForm: "Inf";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: null;
						passive: null;
				  }
				| {
						mood: null;
						number: null;
						person: null;
						tense: null;
						verbForm: "Inf";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: "Pass";
						passive: "Process" | "Recipient";
				  }
				| {
						mood: null;
						number: null;
						person: null;
						tense: null;
						verbForm: "Inf";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: "Cau";
						passive: null;
				  }
				| {
						mood: null;
						number: null;
						person: null;
						tense: null;
						verbForm: "Part";
						participleForm: ("Present" | "Past") | null;
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: null;
						passive: null;
				  }
				| {
						mood: null;
						number: null;
						person: null;
						tense: null;
						verbForm: "Part";
						participleForm: ("Present" | "Past") | null;
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: "Pass";
						passive: "Process" | "Recipient";
				  }
				| {
						mood: null;
						number: null;
						person: null;
						tense: null;
						verbForm: "Part";
						participleForm: ("Present" | "Past") | null;
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: "Cau";
						passive: null;
				  }
		  )
		| null;
};
type NlLexemeAuxReading = {
	unitKind: "Reading";
	lemma: NlLexemeAuxLemma;
	emojiDescription: string;
};
type NlLexemeAuxAttestation = {
	unitKind: "Attestation";
	surface: NlLexemeAuxSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	expletiveEvidence: AttestationMember | null;
	valencyEvidence: NlValencyEvidence;
};
type NlLexemeCconjLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Lexeme";
	kind: "CCONJ";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type NlLexemeCconjSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLexemeCconjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type NlLexemeCconjReading = {
	unitKind: "Reading";
	lemma: NlLexemeCconjLemma;
	emojiDescription: string;
};
type NlLexemeCconjAttestation = {
	unitKind: "Attestation";
	surface: NlLexemeCconjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlLexemeDetLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Lexeme";
	kind: "DET";
	canonicalForm: string;
	coreFeatures: {
		gender: ("Com" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
		person: ("1" | "2" | "3") | null;
		polite: "Form" | null;
		poss: "Yes" | null;
		pronType:
			| ("Art" | "Dem" | "Ind" | "Int" | "Neg" | "Prs" | "Rel" | "Tot")
			| null;
	};
};
type NlLexemeDetSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLexemeDetLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		degree: ("Cmp" | "Pos" | "Sup") | null;
		gender: ("Com" | "Neut") | null;
		"gender[psor]":
			| (
					| ("Com" | "Fem" | "Masc" | "Neut")
					| [
							"Com" | "Fem" | "Masc" | "Neut",
							"Com" | "Fem" | "Masc" | "Neut",
							...Array<"Com" | "Fem" | "Masc" | "Neut">,
					  ]
			  )
			| null;
		number: ("Plur" | "Sing") | null;
		"number[psor]": ("Plur" | "Sing") | null;
	} | null;
};
type NlLexemeDetReading = {
	unitKind: "Reading";
	lemma: NlLexemeDetLemma;
	emojiDescription: string;
};
type NlLexemeDetAttestation = {
	unitKind: "Attestation";
	surface: NlLexemeDetSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlLexemeIntjLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Lexeme";
	kind: "INTJ";
	canonicalForm: string;
	coreFeatures: { partType: "Res" | null };
};
type NlLexemeIntjSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLexemeIntjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type NlLexemeIntjReading = {
	unitKind: "Reading";
	lemma: NlLexemeIntjLemma;
	emojiDescription: string;
};
type NlLexemeIntjAttestation = {
	unitKind: "Attestation";
	surface: NlLexemeIntjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlLexemeNounLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Lexeme";
	kind: "NOUN";
	canonicalForm: string;
	coreFeatures: {
		gender:
			| (
					| ("Com" | "Neut")
					| {
							mixed: [
								"Com" | "Neut",
								"Com" | "Neut",
								...Array<"Com" | "Neut">,
							];
					  }
			  )
			| null;
	};
};
type NlLexemeNounSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLexemeNounLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: { number: ("Plur" | "Sing") | null } | null;
};
type NlLexemeNounReading = {
	unitKind: "Reading";
	lemma: NlLexemeNounLemma;
	emojiDescription: string;
};
type NlLexemeNounAttestation = {
	unitKind: "Attestation";
	surface: NlLexemeNounSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	articleEvidence: ArticleEvidence | null;
	valencyEvidence: NlValencyEvidence;
};
type NlLexemeNumLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Lexeme";
	kind: "NUM";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type NlLexemeNumSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLexemeNumLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type NlLexemeNumReading = {
	unitKind: "Reading";
	lemma: NlLexemeNumLemma;
	emojiDescription: string;
};
type NlLexemeNumAttestation = {
	unitKind: "Attestation";
	surface: NlLexemeNumSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	articleEvidence: ArticleEvidence | null;
};
type NlLexemePartLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Lexeme";
	kind: "PART";
	canonicalForm: string;
	coreFeatures: { partType: ("Inf" | "Mod") | null; polarity: "Neg" | null };
};
type NlLexemePartSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLexemePartLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type NlLexemePartReading = {
	unitKind: "Reading";
	lemma: NlLexemePartLemma;
	emojiDescription: string;
};
type NlLexemePartAttestation = {
	unitKind: "Attestation";
	surface: NlLexemePartSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlLexemePronPlainLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Lexeme";
	kind: "PRON";
	canonicalForm: string;
	coreFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		gender: ("Com" | "Fem" | "Masc" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
		person: ("1" | "2" | "3") | null;
		polite: "Form" | null;
		poss: "Yes" | null;
		pronType:
			| ("Dem" | "Ind" | "Int" | "Neg" | "Prs" | "Rcp" | "Rel" | "Tot")
			| null;
		variant: "Short" | null;
	};
};
type NlLexemePronLemmaSyncretic = [
	(
		| "case"
		| "gender"
		| "number"
		| "person"
		| "polite"
		| "poss"
		| "pronType"
		| "variant"
	),
	...Array<
		| "case"
		| "gender"
		| "number"
		| "person"
		| "polite"
		| "poss"
		| "pronType"
		| "variant"
	>,
];
type NlLexemePronLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Lexeme";
	kind: "PRON";
	canonicalForm: string;
	coreFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		gender: ("Com" | "Fem" | "Masc" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
		person: ("1" | "2" | "3") | null;
		polite: "Form" | null;
		poss: "Yes" | null;
		pronType:
			| ("Dem" | "Ind" | "Int" | "Neg" | "Prs" | "Rcp" | "Rel" | "Tot")
			| null;
		variant: "Short" | null;
	};
	syncretic?: NlLexemePronLemmaSyncretic | undefined;
	syncretized?:
		| [
				NlLexemePronPlainLemma,
				NlLexemePronPlainLemma,
				...Array<NlLexemePronPlainLemma>,
		  ]
		| undefined;
};
type NlLexemePronLemmaSyncretism = {
	unitKind: "Lemma";
	language: "nl";
	family: "Lexeme";
	kind: "PRON";
	canonicalForm: string;
	coreFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		gender: ("Com" | "Fem" | "Masc" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
		person: ("1" | "2" | "3") | null;
		polite: "Form" | null;
		poss: "Yes" | null;
		pronType:
			| ("Dem" | "Ind" | "Int" | "Neg" | "Prs" | "Rcp" | "Rel" | "Tot")
			| null;
		variant: "Short" | null;
	};
	syncretic: NlLexemePronLemmaSyncretic;
	syncretized: [
		NlLexemePronPlainLemma,
		NlLexemePronPlainLemma,
		...Array<NlLexemePronPlainLemma>,
	];
};
type NlLexemePronLemmaSyncretismView = {
	unitKind: "Lemma";
	language: "nl";
	family: "Lexeme";
	kind: "PRON";
	canonicalForm: string;
	coreFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		gender: ("Com" | "Fem" | "Masc" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
		person: ("1" | "2" | "3") | null;
		polite: "Form" | null;
		poss: "Yes" | null;
		pronType:
			| ("Dem" | "Ind" | "Int" | "Neg" | "Prs" | "Rcp" | "Rel" | "Tot")
			| null;
		variant: "Short" | null;
	};
	syncretic: NlLexemePronLemmaSyncretic;
};
type NlLexemePronPlainSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLexemePronLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		gender: ("Com" | "Fem" | "Masc" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
		"gender[psor]":
			| (
					| ("Com" | "Fem" | "Masc" | "Neut")
					| [
							"Com" | "Fem" | "Masc" | "Neut",
							"Com" | "Fem" | "Masc" | "Neut",
							...Array<"Com" | "Fem" | "Masc" | "Neut">,
					  ]
			  )
			| null;
		"number[psor]": ("Plur" | "Sing") | null;
	} | null;
};
type NlLexemePronSurfaceSyncretic = [
	"case" | "gender" | "number" | "gender[psor]" | "number[psor]",
	...Array<"case" | "gender" | "number" | "gender[psor]" | "number[psor]">,
];
type NlLexemePronSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLexemePronLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		gender: ("Com" | "Fem" | "Masc" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
		"gender[psor]":
			| (
					| ("Com" | "Fem" | "Masc" | "Neut")
					| [
							"Com" | "Fem" | "Masc" | "Neut",
							"Com" | "Fem" | "Masc" | "Neut",
							...Array<"Com" | "Fem" | "Masc" | "Neut">,
					  ]
			  )
			| null;
		"number[psor]": ("Plur" | "Sing") | null;
	} | null;
	syncretic?: NlLexemePronSurfaceSyncretic | undefined;
	syncretized?:
		| [
				NlLexemePronPlainSurface,
				NlLexemePronPlainSurface,
				...Array<NlLexemePronPlainSurface>,
		  ]
		| undefined;
};
type NlLexemePronSurfaceSyncretism = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLexemePronLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		gender: ("Com" | "Fem" | "Masc" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
		"gender[psor]":
			| (
					| ("Com" | "Fem" | "Masc" | "Neut")
					| [
							"Com" | "Fem" | "Masc" | "Neut",
							"Com" | "Fem" | "Masc" | "Neut",
							...Array<"Com" | "Fem" | "Masc" | "Neut">,
					  ]
			  )
			| null;
		"number[psor]": ("Plur" | "Sing") | null;
	} | null;
	syncretic: NlLexemePronSurfaceSyncretic;
	syncretized: [
		NlLexemePronPlainSurface,
		NlLexemePronPlainSurface,
		...Array<NlLexemePronPlainSurface>,
	];
};
type NlLexemePronSurfaceSyncretismView = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLexemePronLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		gender: ("Com" | "Fem" | "Masc" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
		"gender[psor]":
			| (
					| ("Com" | "Fem" | "Masc" | "Neut")
					| [
							"Com" | "Fem" | "Masc" | "Neut",
							"Com" | "Fem" | "Masc" | "Neut",
							...Array<"Com" | "Fem" | "Masc" | "Neut">,
					  ]
			  )
			| null;
		"number[psor]": ("Plur" | "Sing") | null;
	} | null;
	syncretic: NlLexemePronSurfaceSyncretic;
};
type NlLexemePronReading = {
	unitKind: "Reading";
	lemma: NlLexemePronLemma;
	emojiDescription: string;
};
type NlLexemePronAttestation = {
	unitKind: "Attestation";
	surface: NlLexemePronSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	articleEvidence: ArticleEvidence | null;
};
type NlLexemePropnLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Lexeme";
	kind: "PROPN";
	canonicalForm: string;
	coreFeatures: {
		article: "Definite" | null;
		gender: ("Com" | "Neut") | null;
	};
};
type NlLexemePropnSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLexemePropnLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		gender: ("Com" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
	} | null;
};
type NlLexemePropnReading = {
	unitKind: "Reading";
	lemma: NlLexemePropnLemma;
	emojiDescription: string;
};
type NlLexemePropnAttestation = {
	unitKind: "Attestation";
	surface: NlLexemePropnSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	articleEvidence: ArticleEvidence | null;
};
type NlLexemePunctLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Lexeme";
	kind: "PUNCT";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type NlLexemePunctSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLexemePunctLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type NlLexemePunctReading = {
	unitKind: "Reading";
	lemma: NlLexemePunctLemma;
	emojiDescription: string;
};
type NlLexemePunctAttestation = {
	unitKind: "Attestation";
	surface: NlLexemePunctSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlLexemeSconjLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Lexeme";
	kind: "SCONJ";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type NlLexemeSconjSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLexemeSconjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type NlLexemeSconjReading = {
	unitKind: "Reading";
	lemma: NlLexemeSconjLemma;
	emojiDescription: string;
};
type NlLexemeSconjAttestation = {
	unitKind: "Attestation";
	surface: NlLexemeSconjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlLexemeSymLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Lexeme";
	kind: "SYM";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type NlLexemeSymSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLexemeSymLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type NlLexemeSymReading = {
	unitKind: "Reading";
	lemma: NlLexemeSymLemma;
	emojiDescription: string;
};
type NlLexemeSymAttestation = {
	unitKind: "Attestation";
	surface: NlLexemeSymSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlLexemeVerbLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Lexeme";
	kind: "VERB";
	canonicalForm: string;
	coreFeatures: { hasSepPrefix: string | null };
};
type NlLexemeVerbSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLexemeVerbLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures:
		| (
				| {
						mood: ("Ind" | "Sub") | null;
						number: ("Plur" | "Sing") | null;
						person: ("1" | "2" | "3") | null;
						tense: ("Past" | "Pres") | null;
						verbForm: "Fin";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: null;
						passive: null;
				  }
				| {
						mood: ("Ind" | "Sub") | null;
						number: ("Plur" | "Sing") | null;
						person: ("1" | "2" | "3") | null;
						tense: ("Past" | "Pres") | null;
						verbForm: "Fin";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: "Pass";
						passive: "Process" | "Recipient";
				  }
				| {
						mood: ("Ind" | "Sub") | null;
						number: ("Plur" | "Sing") | null;
						person: ("1" | "2" | "3") | null;
						tense: ("Past" | "Pres") | null;
						verbForm: "Fin";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: "Cau";
						passive: null;
				  }
				| {
						mood: "Imp";
						number: ("Plur" | "Sing") | null;
						person: ("1" | "2" | "3") | null;
						tense: null;
						verbForm: "Fin";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: null;
						passive: null;
				  }
				| {
						mood: "Imp";
						number: ("Plur" | "Sing") | null;
						person: ("1" | "2" | "3") | null;
						tense: null;
						verbForm: "Fin";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: "Pass";
						passive: "Process" | "Recipient";
				  }
				| {
						mood: "Imp";
						number: ("Plur" | "Sing") | null;
						person: ("1" | "2" | "3") | null;
						tense: null;
						verbForm: "Fin";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: "Cau";
						passive: null;
				  }
				| {
						mood: null;
						number: null;
						person: null;
						tense: null;
						verbForm: "Inf";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: null;
						passive: null;
				  }
				| {
						mood: null;
						number: null;
						person: null;
						tense: null;
						verbForm: "Inf";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: "Pass";
						passive: "Process" | "Recipient";
				  }
				| {
						mood: null;
						number: null;
						person: null;
						tense: null;
						verbForm: "Inf";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: "Cau";
						passive: null;
				  }
				| {
						mood: null;
						number: null;
						person: null;
						tense: null;
						verbForm: "Part";
						participleForm: ("Present" | "Past") | null;
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: null;
						passive: null;
				  }
				| {
						mood: null;
						number: null;
						person: null;
						tense: null;
						verbForm: "Part";
						participleForm: ("Present" | "Past") | null;
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: "Pass";
						passive: "Process" | "Recipient";
				  }
				| {
						mood: null;
						number: null;
						person: null;
						tense: null;
						verbForm: "Part";
						participleForm: ("Present" | "Past") | null;
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: "Cau";
						passive: null;
				  }
		  )
		| null;
};
type NlLexemeVerbReading = {
	unitKind: "Reading";
	lemma: NlLexemeVerbLemma;
	emojiDescription: string;
};
type NlLexemeVerbAttestation = {
	unitKind: "Attestation";
	surface: NlLexemeVerbSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	expletiveEvidence: AttestationMember | null;
	valencyEvidence: NlValencyEvidence;
};
type NlLocutionAdjLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Locution";
	kind: "ADJ";
	canonicalForm: string;
	coreFeatures: { comparable: "Yes" | null };
};
type NlLocutionAdjSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLocutionAdjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		case: "Par" | null;
		definite: ("Def" | "Ind") | null;
		degree: ("Cmp" | "Pos" | "Sup") | null;
		gender: ("Com" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
	} | null;
};
type NlLocutionAdjReading = {
	unitKind: "Reading";
	lemma: NlLocutionAdjLemma;
	emojiDescription: string;
};
type NlLocutionAdjAttestation = {
	unitKind: "Attestation";
	surface: NlLocutionAdjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	valencyEvidence: NlValencyEvidence;
};
type NlLocutionAdpLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Locution";
	kind: "ADP";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type NlLocutionAdpSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLocutionAdpLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type NlLocutionAdpReading = {
	unitKind: "Reading";
	lemma: NlLocutionAdpLemma;
	emojiDescription: string;
};
type NlLocutionAdpAttestation = {
	unitKind: "Attestation";
	surface: NlLocutionAdpSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlLocutionAdvLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Locution";
	kind: "ADV";
	canonicalForm: string;
	coreFeatures: { comparable: "Yes" | null };
};
type NlLocutionAdvSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLocutionAdvLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: { degree: ("Cmp" | "Pos" | "Sup") | null } | null;
};
type NlLocutionAdvReading = {
	unitKind: "Reading";
	lemma: NlLocutionAdvLemma;
	emojiDescription: string;
};
type NlLocutionAdvAttestation = {
	unitKind: "Attestation";
	surface: NlLocutionAdvSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlLocutionCconjLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Locution";
	kind: "CCONJ";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type NlLocutionCconjSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLocutionCconjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type NlLocutionCconjReading = {
	unitKind: "Reading";
	lemma: NlLocutionCconjLemma;
	emojiDescription: string;
};
type NlLocutionCconjAttestation = {
	unitKind: "Attestation";
	surface: NlLocutionCconjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlLocutionDetLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Locution";
	kind: "DET";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type NlLocutionDetSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLocutionDetLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		gender: ("Com" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
	} | null;
};
type NlLocutionDetReading = {
	unitKind: "Reading";
	lemma: NlLocutionDetLemma;
	emojiDescription: string;
};
type NlLocutionDetAttestation = {
	unitKind: "Attestation";
	surface: NlLocutionDetSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlLocutionIntjLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Locution";
	kind: "INTJ";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type NlLocutionIntjSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLocutionIntjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type NlLocutionIntjReading = {
	unitKind: "Reading";
	lemma: NlLocutionIntjLemma;
	emojiDescription: string;
};
type NlLocutionIntjAttestation = {
	unitKind: "Attestation";
	surface: NlLocutionIntjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlLocutionNounLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Locution";
	kind: "NOUN";
	canonicalForm: string;
	coreFeatures: { gender: ("Com" | "Neut") | null };
};
type NlLocutionNounSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLocutionNounLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: { number: ("Plur" | "Sing") | null } | null;
};
type NlLocutionNounReading = {
	unitKind: "Reading";
	lemma: NlLocutionNounLemma;
	emojiDescription: string;
};
type NlLocutionNounAttestation = {
	unitKind: "Attestation";
	surface: NlLocutionNounSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	articleEvidence?: (ArticleEvidence | null) | undefined;
	valencyEvidence: NlValencyEvidence;
};
type NlLocutionNumLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Locution";
	kind: "NUM";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type NlLocutionNumSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLocutionNumLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type NlLocutionNumReading = {
	unitKind: "Reading";
	lemma: NlLocutionNumLemma;
	emojiDescription: string;
};
type NlLocutionNumAttestation = {
	unitKind: "Attestation";
	surface: NlLocutionNumSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlLocutionPronLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Locution";
	kind: "PRON";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type NlLocutionPronSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLocutionPronLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		gender: ("Com" | "Fem" | "Masc" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
	} | null;
};
type NlLocutionPronReading = {
	unitKind: "Reading";
	lemma: NlLocutionPronLemma;
	emojiDescription: string;
};
type NlLocutionPronAttestation = {
	unitKind: "Attestation";
	surface: NlLocutionPronSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlLocutionSconjLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Locution";
	kind: "SCONJ";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type NlLocutionSconjSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLocutionSconjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type NlLocutionSconjReading = {
	unitKind: "Reading";
	lemma: NlLocutionSconjLemma;
	emojiDescription: string;
};
type NlLocutionSconjAttestation = {
	unitKind: "Attestation";
	surface: NlLocutionSconjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlLocutionVerbLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Locution";
	kind: "VERB";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type NlLocutionVerbSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlLocutionVerbLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures:
		| (
				| {
						mood: ("Ind" | "Sub") | null;
						number: ("Plur" | "Sing") | null;
						person: ("1" | "2" | "3") | null;
						tense: ("Past" | "Pres") | null;
						verbForm: "Fin";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: null;
						passive: null;
				  }
				| {
						mood: ("Ind" | "Sub") | null;
						number: ("Plur" | "Sing") | null;
						person: ("1" | "2" | "3") | null;
						tense: ("Past" | "Pres") | null;
						verbForm: "Fin";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: "Pass";
						passive: "Process" | "Recipient";
				  }
				| {
						mood: ("Ind" | "Sub") | null;
						number: ("Plur" | "Sing") | null;
						person: ("1" | "2" | "3") | null;
						tense: ("Past" | "Pres") | null;
						verbForm: "Fin";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: "Cau";
						passive: null;
				  }
				| {
						mood: "Imp";
						number: ("Plur" | "Sing") | null;
						person: ("1" | "2" | "3") | null;
						tense: null;
						verbForm: "Fin";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: null;
						passive: null;
				  }
				| {
						mood: "Imp";
						number: ("Plur" | "Sing") | null;
						person: ("1" | "2" | "3") | null;
						tense: null;
						verbForm: "Fin";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: "Pass";
						passive: "Process" | "Recipient";
				  }
				| {
						mood: "Imp";
						number: ("Plur" | "Sing") | null;
						person: ("1" | "2" | "3") | null;
						tense: null;
						verbForm: "Fin";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: "Cau";
						passive: null;
				  }
				| {
						mood: null;
						number: null;
						person: null;
						tense: null;
						verbForm: "Inf";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: null;
						passive: null;
				  }
				| {
						mood: null;
						number: null;
						person: null;
						tense: null;
						verbForm: "Inf";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: "Pass";
						passive: "Process" | "Recipient";
				  }
				| {
						mood: null;
						number: null;
						person: null;
						tense: null;
						verbForm: "Inf";
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: "Cau";
						passive: null;
				  }
				| {
						mood: null;
						number: null;
						person: null;
						tense: null;
						verbForm: "Part";
						participleForm: ("Present" | "Past") | null;
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: null;
						passive: null;
				  }
				| {
						mood: null;
						number: null;
						person: null;
						tense: null;
						verbForm: "Part";
						participleForm: ("Present" | "Past") | null;
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: "Pass";
						passive: "Process" | "Recipient";
				  }
				| {
						mood: null;
						number: null;
						person: null;
						tense: null;
						verbForm: "Part";
						participleForm: ("Present" | "Past") | null;
						expletive: "Subject" | null;
						perfect: "Yes" | null;
						future: "Yes" | null;
						voice: "Cau";
						passive: null;
				  }
		  )
		| null;
};
type NlLocutionVerbReading = {
	unitKind: "Reading";
	lemma: NlLocutionVerbLemma;
	emojiDescription: string;
};
type NlLocutionVerbAttestation = {
	unitKind: "Attestation";
	surface: NlLocutionVerbSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	expletiveEvidence: AttestationMember | null;
	valencyEvidence: NlValencyEvidence;
};
type NlMorphemeCircumfixLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Morpheme";
	kind: "Circumfix";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type NlMorphemeCircumfixSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlMorphemeCircumfixLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type NlMorphemeCircumfixReading = {
	unitKind: "Reading";
	lemma: NlMorphemeCircumfixLemma;
	emojiDescription: string;
};
type NlMorphemeCircumfixAttestation = {
	unitKind: "Attestation";
	surface: NlMorphemeCircumfixSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlMorphemeDuplifixLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Morpheme";
	kind: "Duplifix";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type NlMorphemeDuplifixSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlMorphemeDuplifixLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type NlMorphemeDuplifixReading = {
	unitKind: "Reading";
	lemma: NlMorphemeDuplifixLemma;
	emojiDescription: string;
};
type NlMorphemeDuplifixAttestation = {
	unitKind: "Attestation";
	surface: NlMorphemeDuplifixSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlMorphemeEndingLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Morpheme";
	kind: "Ending";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type NlMorphemeEndingSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlMorphemeEndingLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type NlMorphemeEndingReading = {
	unitKind: "Reading";
	lemma: NlMorphemeEndingLemma;
	emojiDescription: string;
};
type NlMorphemeEndingAttestation = {
	unitKind: "Attestation";
	surface: NlMorphemeEndingSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlMorphemeInfixLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Morpheme";
	kind: "Infix";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type NlMorphemeInfixSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlMorphemeInfixLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type NlMorphemeInfixReading = {
	unitKind: "Reading";
	lemma: NlMorphemeInfixLemma;
	emojiDescription: string;
};
type NlMorphemeInfixAttestation = {
	unitKind: "Attestation";
	surface: NlMorphemeInfixSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlMorphemeInterfixLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Morpheme";
	kind: "Interfix";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type NlMorphemeInterfixSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlMorphemeInterfixLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type NlMorphemeInterfixReading = {
	unitKind: "Reading";
	lemma: NlMorphemeInterfixLemma;
	emojiDescription: string;
};
type NlMorphemeInterfixAttestation = {
	unitKind: "Attestation";
	surface: NlMorphemeInterfixSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlMorphemePrefixLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Morpheme";
	kind: "Prefix";
	canonicalForm: string;
	coreFeatures: { hasSepPrefix: string | null };
};
type NlMorphemePrefixSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlMorphemePrefixLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type NlMorphemePrefixReading = {
	unitKind: "Reading";
	lemma: NlMorphemePrefixLemma;
	emojiDescription: string;
};
type NlMorphemePrefixAttestation = {
	unitKind: "Attestation";
	surface: NlMorphemePrefixSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlMorphemeRootLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Morpheme";
	kind: "Root";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type NlMorphemeRootSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlMorphemeRootLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type NlMorphemeRootReading = {
	unitKind: "Reading";
	lemma: NlMorphemeRootLemma;
	emojiDescription: string;
};
type NlMorphemeRootAttestation = {
	unitKind: "Attestation";
	surface: NlMorphemeRootSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlMorphemeSuffixLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Morpheme";
	kind: "Suffix";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type NlMorphemeSuffixSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlMorphemeSuffixLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type NlMorphemeSuffixReading = {
	unitKind: "Reading";
	lemma: NlMorphemeSuffixLemma;
	emojiDescription: string;
};
type NlMorphemeSuffixAttestation = {
	unitKind: "Attestation";
	surface: NlMorphemeSuffixSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlMorphemeSuffixoidLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Morpheme";
	kind: "Suffixoid";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type NlMorphemeSuffixoidSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlMorphemeSuffixoidLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type NlMorphemeSuffixoidReading = {
	unitKind: "Reading";
	lemma: NlMorphemeSuffixoidLemma;
	emojiDescription: string;
};
type NlMorphemeSuffixoidAttestation = {
	unitKind: "Attestation";
	surface: NlMorphemeSuffixoidSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type NlSayingSayingLemma = {
	unitKind: "Lemma";
	language: "nl";
	family: "Saying";
	kind: "Saying";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type NlSayingSayingSurface = {
	unitKind: "Surface";
	language: "nl";
	lemma: NlSayingSayingLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type NlSayingSayingReading = {
	unitKind: "Reading";
	lemma: NlSayingSayingLemma;
	emojiDescription: string;
};
type NlSayingSayingAttestation = {
	unitKind: "Attestation";
	surface: NlSayingSayingSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
export interface UnitMap {
	"nl/Foreign/Foreign": {
		Lemma: NlForeignForeignLemma;
		Surface: NlForeignForeignSurface;
		Reading: NlForeignForeignReading;
		Attestation: NlForeignForeignAttestation;
	};
	"nl/Lexeme/ADJ": {
		Lemma: NlLexemeAdjLemma;
		Surface: NlLexemeAdjSurface;
		Reading: NlLexemeAdjReading;
		Attestation: NlLexemeAdjAttestation;
	};
	"nl/Lexeme/ADP": {
		Lemma: NlLexemeAdpLemma;
		Surface: NlLexemeAdpSurface;
		Reading: NlLexemeAdpReading;
		Attestation: NlLexemeAdpAttestation;
	};
	"nl/Lexeme/ADV": {
		Lemma: NlLexemeAdvLemma;
		Surface: NlLexemeAdvSurface;
		Reading: NlLexemeAdvReading;
		Attestation: NlLexemeAdvAttestation;
	};
	"nl/Lexeme/AUX": {
		Lemma: NlLexemeAuxLemma;
		Surface: NlLexemeAuxSurface;
		Reading: NlLexemeAuxReading;
		Attestation: NlLexemeAuxAttestation;
	};
	"nl/Lexeme/CCONJ": {
		Lemma: NlLexemeCconjLemma;
		Surface: NlLexemeCconjSurface;
		Reading: NlLexemeCconjReading;
		Attestation: NlLexemeCconjAttestation;
	};
	"nl/Lexeme/DET": {
		Lemma: NlLexemeDetLemma;
		Surface: NlLexemeDetSurface;
		Reading: NlLexemeDetReading;
		Attestation: NlLexemeDetAttestation;
	};
	"nl/Lexeme/INTJ": {
		Lemma: NlLexemeIntjLemma;
		Surface: NlLexemeIntjSurface;
		Reading: NlLexemeIntjReading;
		Attestation: NlLexemeIntjAttestation;
	};
	"nl/Lexeme/NOUN": {
		Lemma: NlLexemeNounLemma;
		Surface: NlLexemeNounSurface;
		Reading: NlLexemeNounReading;
		Attestation: NlLexemeNounAttestation;
	};
	"nl/Lexeme/NUM": {
		Lemma: NlLexemeNumLemma;
		Surface: NlLexemeNumSurface;
		Reading: NlLexemeNumReading;
		Attestation: NlLexemeNumAttestation;
	};
	"nl/Lexeme/PART": {
		Lemma: NlLexemePartLemma;
		Surface: NlLexemePartSurface;
		Reading: NlLexemePartReading;
		Attestation: NlLexemePartAttestation;
	};
	"nl/Lexeme/PRON": {
		Lemma: NlLexemePronLemma;
		Surface: NlLexemePronSurface;
		Reading: NlLexemePronReading;
		Attestation: NlLexemePronAttestation;
	};
	"nl/Lexeme/PROPN": {
		Lemma: NlLexemePropnLemma;
		Surface: NlLexemePropnSurface;
		Reading: NlLexemePropnReading;
		Attestation: NlLexemePropnAttestation;
	};
	"nl/Lexeme/PUNCT": {
		Lemma: NlLexemePunctLemma;
		Surface: NlLexemePunctSurface;
		Reading: NlLexemePunctReading;
		Attestation: NlLexemePunctAttestation;
	};
	"nl/Lexeme/SCONJ": {
		Lemma: NlLexemeSconjLemma;
		Surface: NlLexemeSconjSurface;
		Reading: NlLexemeSconjReading;
		Attestation: NlLexemeSconjAttestation;
	};
	"nl/Lexeme/SYM": {
		Lemma: NlLexemeSymLemma;
		Surface: NlLexemeSymSurface;
		Reading: NlLexemeSymReading;
		Attestation: NlLexemeSymAttestation;
	};
	"nl/Lexeme/VERB": {
		Lemma: NlLexemeVerbLemma;
		Surface: NlLexemeVerbSurface;
		Reading: NlLexemeVerbReading;
		Attestation: NlLexemeVerbAttestation;
	};
	"nl/Locution/ADJ": {
		Lemma: NlLocutionAdjLemma;
		Surface: NlLocutionAdjSurface;
		Reading: NlLocutionAdjReading;
		Attestation: NlLocutionAdjAttestation;
	};
	"nl/Locution/ADP": {
		Lemma: NlLocutionAdpLemma;
		Surface: NlLocutionAdpSurface;
		Reading: NlLocutionAdpReading;
		Attestation: NlLocutionAdpAttestation;
	};
	"nl/Locution/ADV": {
		Lemma: NlLocutionAdvLemma;
		Surface: NlLocutionAdvSurface;
		Reading: NlLocutionAdvReading;
		Attestation: NlLocutionAdvAttestation;
	};
	"nl/Locution/CCONJ": {
		Lemma: NlLocutionCconjLemma;
		Surface: NlLocutionCconjSurface;
		Reading: NlLocutionCconjReading;
		Attestation: NlLocutionCconjAttestation;
	};
	"nl/Locution/DET": {
		Lemma: NlLocutionDetLemma;
		Surface: NlLocutionDetSurface;
		Reading: NlLocutionDetReading;
		Attestation: NlLocutionDetAttestation;
	};
	"nl/Locution/INTJ": {
		Lemma: NlLocutionIntjLemma;
		Surface: NlLocutionIntjSurface;
		Reading: NlLocutionIntjReading;
		Attestation: NlLocutionIntjAttestation;
	};
	"nl/Locution/NOUN": {
		Lemma: NlLocutionNounLemma;
		Surface: NlLocutionNounSurface;
		Reading: NlLocutionNounReading;
		Attestation: NlLocutionNounAttestation;
	};
	"nl/Locution/NUM": {
		Lemma: NlLocutionNumLemma;
		Surface: NlLocutionNumSurface;
		Reading: NlLocutionNumReading;
		Attestation: NlLocutionNumAttestation;
	};
	"nl/Locution/PRON": {
		Lemma: NlLocutionPronLemma;
		Surface: NlLocutionPronSurface;
		Reading: NlLocutionPronReading;
		Attestation: NlLocutionPronAttestation;
	};
	"nl/Locution/SCONJ": {
		Lemma: NlLocutionSconjLemma;
		Surface: NlLocutionSconjSurface;
		Reading: NlLocutionSconjReading;
		Attestation: NlLocutionSconjAttestation;
	};
	"nl/Locution/VERB": {
		Lemma: NlLocutionVerbLemma;
		Surface: NlLocutionVerbSurface;
		Reading: NlLocutionVerbReading;
		Attestation: NlLocutionVerbAttestation;
	};
	"nl/Morpheme/Circumfix": {
		Lemma: NlMorphemeCircumfixLemma;
		Surface: NlMorphemeCircumfixSurface;
		Reading: NlMorphemeCircumfixReading;
		Attestation: NlMorphemeCircumfixAttestation;
	};
	"nl/Morpheme/Duplifix": {
		Lemma: NlMorphemeDuplifixLemma;
		Surface: NlMorphemeDuplifixSurface;
		Reading: NlMorphemeDuplifixReading;
		Attestation: NlMorphemeDuplifixAttestation;
	};
	"nl/Morpheme/Ending": {
		Lemma: NlMorphemeEndingLemma;
		Surface: NlMorphemeEndingSurface;
		Reading: NlMorphemeEndingReading;
		Attestation: NlMorphemeEndingAttestation;
	};
	"nl/Morpheme/Infix": {
		Lemma: NlMorphemeInfixLemma;
		Surface: NlMorphemeInfixSurface;
		Reading: NlMorphemeInfixReading;
		Attestation: NlMorphemeInfixAttestation;
	};
	"nl/Morpheme/Interfix": {
		Lemma: NlMorphemeInterfixLemma;
		Surface: NlMorphemeInterfixSurface;
		Reading: NlMorphemeInterfixReading;
		Attestation: NlMorphemeInterfixAttestation;
	};
	"nl/Morpheme/Prefix": {
		Lemma: NlMorphemePrefixLemma;
		Surface: NlMorphemePrefixSurface;
		Reading: NlMorphemePrefixReading;
		Attestation: NlMorphemePrefixAttestation;
	};
	"nl/Morpheme/Root": {
		Lemma: NlMorphemeRootLemma;
		Surface: NlMorphemeRootSurface;
		Reading: NlMorphemeRootReading;
		Attestation: NlMorphemeRootAttestation;
	};
	"nl/Morpheme/Suffix": {
		Lemma: NlMorphemeSuffixLemma;
		Surface: NlMorphemeSuffixSurface;
		Reading: NlMorphemeSuffixReading;
		Attestation: NlMorphemeSuffixAttestation;
	};
	"nl/Morpheme/Suffixoid": {
		Lemma: NlMorphemeSuffixoidLemma;
		Surface: NlMorphemeSuffixoidSurface;
		Reading: NlMorphemeSuffixoidReading;
		Attestation: NlMorphemeSuffixoidAttestation;
	};
	"nl/Saying/Saying": {
		Lemma: NlSayingSayingLemma;
		Surface: NlSayingSayingSurface;
		Reading: NlSayingSayingReading;
		Attestation: NlSayingSayingAttestation;
	};
}
interface NlRouteKeyForeign extends NonForeignKinds {
	Foreign: "nl/Foreign/Foreign";
}
interface NlRouteKeyLexeme extends NonLexemeKinds {
	ADJ: "nl/Lexeme/ADJ";
	ADP: "nl/Lexeme/ADP";
	ADV: "nl/Lexeme/ADV";
	AUX: "nl/Lexeme/AUX";
	CCONJ: "nl/Lexeme/CCONJ";
	DET: "nl/Lexeme/DET";
	INTJ: "nl/Lexeme/INTJ";
	NOUN: "nl/Lexeme/NOUN";
	NUM: "nl/Lexeme/NUM";
	PART: "nl/Lexeme/PART";
	PRON: "nl/Lexeme/PRON";
	PROPN: "nl/Lexeme/PROPN";
	PUNCT: "nl/Lexeme/PUNCT";
	SCONJ: "nl/Lexeme/SCONJ";
	SYM: "nl/Lexeme/SYM";
	VERB: "nl/Lexeme/VERB";
}
interface NlRouteKeyLocution extends NonLocutionKinds {
	ADJ: "nl/Locution/ADJ";
	ADP: "nl/Locution/ADP";
	ADV: "nl/Locution/ADV";
	CCONJ: "nl/Locution/CCONJ";
	DET: "nl/Locution/DET";
	INTJ: "nl/Locution/INTJ";
	NOUN: "nl/Locution/NOUN";
	NUM: "nl/Locution/NUM";
	PRON: "nl/Locution/PRON";
	SCONJ: "nl/Locution/SCONJ";
	VERB: "nl/Locution/VERB";
}
interface NlRouteKeyMorpheme extends NonMorphemeKinds {
	Circumfix: "nl/Morpheme/Circumfix";
	Duplifix: "nl/Morpheme/Duplifix";
	Ending: "nl/Morpheme/Ending";
	Infix: "nl/Morpheme/Infix";
	Interfix: "nl/Morpheme/Interfix";
	Prefix: "nl/Morpheme/Prefix";
	Root: "nl/Morpheme/Root";
	Suffix: "nl/Morpheme/Suffix";
	Suffixoid: "nl/Morpheme/Suffixoid";
	Transfix: never;
}
interface NlRouteKeySaying extends NonSayingKinds {
	Saying: "nl/Saying/Saying";
}
export interface RouteKeyGrid {
	Foreign: NlRouteKeyForeign;
	Lexeme: NlRouteKeyLexeme;
	Locution: NlRouteKeyLocution;
	Morpheme: NlRouteKeyMorpheme;
	Saying: NlRouteKeySaying;
}
export type NlLemmaRoute =
	| { language: "nl"; family: "Foreign"; kind: "Foreign" }
	| { language: "nl"; family: "Lexeme"; kind: "ADJ" }
	| { language: "nl"; family: "Lexeme"; kind: "ADP" }
	| { language: "nl"; family: "Lexeme"; kind: "ADV" }
	| { language: "nl"; family: "Lexeme"; kind: "AUX" }
	| { language: "nl"; family: "Lexeme"; kind: "CCONJ" }
	| { language: "nl"; family: "Lexeme"; kind: "DET" }
	| { language: "nl"; family: "Lexeme"; kind: "INTJ" }
	| { language: "nl"; family: "Lexeme"; kind: "NOUN" }
	| { language: "nl"; family: "Lexeme"; kind: "NUM" }
	| { language: "nl"; family: "Lexeme"; kind: "PART" }
	| { language: "nl"; family: "Lexeme"; kind: "PRON" }
	| { language: "nl"; family: "Lexeme"; kind: "PROPN" }
	| { language: "nl"; family: "Lexeme"; kind: "PUNCT" }
	| { language: "nl"; family: "Lexeme"; kind: "SCONJ" }
	| { language: "nl"; family: "Lexeme"; kind: "SYM" }
	| { language: "nl"; family: "Lexeme"; kind: "VERB" }
	| { language: "nl"; family: "Locution"; kind: "ADJ" }
	| { language: "nl"; family: "Locution"; kind: "ADP" }
	| { language: "nl"; family: "Locution"; kind: "ADV" }
	| { language: "nl"; family: "Locution"; kind: "CCONJ" }
	| { language: "nl"; family: "Locution"; kind: "DET" }
	| { language: "nl"; family: "Locution"; kind: "INTJ" }
	| { language: "nl"; family: "Locution"; kind: "NOUN" }
	| { language: "nl"; family: "Locution"; kind: "NUM" }
	| { language: "nl"; family: "Locution"; kind: "PRON" }
	| { language: "nl"; family: "Locution"; kind: "SCONJ" }
	| { language: "nl"; family: "Locution"; kind: "VERB" }
	| { language: "nl"; family: "Morpheme"; kind: "Circumfix" }
	| { language: "nl"; family: "Morpheme"; kind: "Duplifix" }
	| { language: "nl"; family: "Morpheme"; kind: "Ending" }
	| { language: "nl"; family: "Morpheme"; kind: "Infix" }
	| { language: "nl"; family: "Morpheme"; kind: "Interfix" }
	| { language: "nl"; family: "Morpheme"; kind: "Prefix" }
	| { language: "nl"; family: "Morpheme"; kind: "Root" }
	| { language: "nl"; family: "Morpheme"; kind: "Suffix" }
	| { language: "nl"; family: "Morpheme"; kind: "Suffixoid" }
	| { language: "nl"; family: "Saying"; kind: "Saying" };
export type NlUnitRoute =
	| { language: "nl"; family: "Foreign"; kind: "Foreign"; unitKind: UnitKind }
	| { language: "nl"; family: "Lexeme"; kind: "ADJ"; unitKind: UnitKind }
	| { language: "nl"; family: "Lexeme"; kind: "ADP"; unitKind: UnitKind }
	| { language: "nl"; family: "Lexeme"; kind: "ADV"; unitKind: UnitKind }
	| { language: "nl"; family: "Lexeme"; kind: "AUX"; unitKind: UnitKind }
	| { language: "nl"; family: "Lexeme"; kind: "CCONJ"; unitKind: UnitKind }
	| { language: "nl"; family: "Lexeme"; kind: "DET"; unitKind: UnitKind }
	| { language: "nl"; family: "Lexeme"; kind: "INTJ"; unitKind: UnitKind }
	| { language: "nl"; family: "Lexeme"; kind: "NOUN"; unitKind: UnitKind }
	| { language: "nl"; family: "Lexeme"; kind: "NUM"; unitKind: UnitKind }
	| { language: "nl"; family: "Lexeme"; kind: "PART"; unitKind: UnitKind }
	| { language: "nl"; family: "Lexeme"; kind: "PRON"; unitKind: UnitKind }
	| { language: "nl"; family: "Lexeme"; kind: "PROPN"; unitKind: UnitKind }
	| { language: "nl"; family: "Lexeme"; kind: "PUNCT"; unitKind: UnitKind }
	| { language: "nl"; family: "Lexeme"; kind: "SCONJ"; unitKind: UnitKind }
	| { language: "nl"; family: "Lexeme"; kind: "SYM"; unitKind: UnitKind }
	| { language: "nl"; family: "Lexeme"; kind: "VERB"; unitKind: UnitKind }
	| { language: "nl"; family: "Locution"; kind: "ADJ"; unitKind: UnitKind }
	| { language: "nl"; family: "Locution"; kind: "ADP"; unitKind: UnitKind }
	| { language: "nl"; family: "Locution"; kind: "ADV"; unitKind: UnitKind }
	| { language: "nl"; family: "Locution"; kind: "CCONJ"; unitKind: UnitKind }
	| { language: "nl"; family: "Locution"; kind: "DET"; unitKind: UnitKind }
	| { language: "nl"; family: "Locution"; kind: "INTJ"; unitKind: UnitKind }
	| { language: "nl"; family: "Locution"; kind: "NOUN"; unitKind: UnitKind }
	| { language: "nl"; family: "Locution"; kind: "NUM"; unitKind: UnitKind }
	| { language: "nl"; family: "Locution"; kind: "PRON"; unitKind: UnitKind }
	| { language: "nl"; family: "Locution"; kind: "SCONJ"; unitKind: UnitKind }
	| { language: "nl"; family: "Locution"; kind: "VERB"; unitKind: UnitKind }
	| {
			language: "nl";
			family: "Morpheme";
			kind: "Circumfix";
			unitKind: UnitKind;
	  }
	| {
			language: "nl";
			family: "Morpheme";
			kind: "Duplifix";
			unitKind: UnitKind;
	  }
	| { language: "nl"; family: "Morpheme"; kind: "Ending"; unitKind: UnitKind }
	| { language: "nl"; family: "Morpheme"; kind: "Infix"; unitKind: UnitKind }
	| {
			language: "nl";
			family: "Morpheme";
			kind: "Interfix";
			unitKind: UnitKind;
	  }
	| { language: "nl"; family: "Morpheme"; kind: "Prefix"; unitKind: UnitKind }
	| { language: "nl"; family: "Morpheme"; kind: "Root"; unitKind: UnitKind }
	| { language: "nl"; family: "Morpheme"; kind: "Suffix"; unitKind: UnitKind }
	| {
			language: "nl";
			family: "Morpheme";
			kind: "Suffixoid";
			unitKind: UnitKind;
	  }
	| { language: "nl"; family: "Saying"; kind: "Saying"; unitKind: UnitKind };
interface NlLemmaSyncretismLexeme extends NonLexemeKinds {
	ADJ: never;
	ADP: never;
	ADV: never;
	AUX: never;
	CCONJ: never;
	DET: never;
	INTJ: never;
	NOUN: never;
	NUM: never;
	PART: never;
	PRON: NlLexemePronLemmaSyncretism;
	PROPN: never;
	PUNCT: never;
	SCONJ: never;
	SYM: never;
	VERB: never;
}
export interface LemmaSyncretismGrid {
	Foreign: NoKind;
	Lexeme: NlLemmaSyncretismLexeme;
	Locution: NoKind;
	Morpheme: NoKind;
	Saying: NoKind;
}
interface NlLemmaSyncretismViewLexeme extends NonLexemeKinds {
	ADJ: never;
	ADP: never;
	ADV: never;
	AUX: never;
	CCONJ: never;
	DET: never;
	INTJ: never;
	NOUN: never;
	NUM: never;
	PART: never;
	PRON: NlLexemePronLemmaSyncretismView;
	PROPN: never;
	PUNCT: never;
	SCONJ: never;
	SYM: never;
	VERB: never;
}
export interface LemmaSyncretismViewGrid {
	Foreign: NoKind;
	Lexeme: NlLemmaSyncretismViewLexeme;
	Locution: NoKind;
	Morpheme: NoKind;
	Saying: NoKind;
}
interface NlSurfaceSyncretismLexeme extends NonLexemeKinds {
	ADJ: never;
	ADP: never;
	ADV: never;
	AUX: never;
	CCONJ: never;
	DET: never;
	INTJ: never;
	NOUN: never;
	NUM: never;
	PART: never;
	PRON: NlLexemePronSurfaceSyncretism;
	PROPN: never;
	PUNCT: never;
	SCONJ: never;
	SYM: never;
	VERB: never;
}
export interface SurfaceSyncretismGrid {
	Foreign: NoKind;
	Lexeme: NlSurfaceSyncretismLexeme;
	Locution: NoKind;
	Morpheme: NoKind;
	Saying: NoKind;
}
interface NlSurfaceSyncretismViewLexeme extends NonLexemeKinds {
	ADJ: never;
	ADP: never;
	ADV: never;
	AUX: never;
	CCONJ: never;
	DET: never;
	INTJ: never;
	NOUN: never;
	NUM: never;
	PART: never;
	PRON: NlLexemePronSurfaceSyncretismView;
	PROPN: never;
	PUNCT: never;
	SCONJ: never;
	SYM: never;
	VERB: never;
}
export interface SurfaceSyncretismViewGrid {
	Foreign: NoKind;
	Lexeme: NlSurfaceSyncretismViewLexeme;
	Locution: NoKind;
	Morpheme: NoKind;
	Saying: NoKind;
}
