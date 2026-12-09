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

type DeValencyEvidence = Array<
	| {
			member: number | null;
			complement:
				| { kind: "Case"; governedCase: "Nom" | "Acc" | "Dat" | "Gen" }
				| {
						kind: "Preposition";
						preposition: {
							unitKind: "Lemma";
							language: "de";
							family: "Lexeme";
							kind: "ADP";
							canonicalForm: string;
							coreFeatures: Record<string, never>;
						};
						governedCase: "Acc" | "Dat" | "Gen";
				  }
				| {
						kind: "Reflexive";
						governedCase: "Acc" | "Dat";
						preposition?:
							| {
									unitKind: "Lemma";
									language: "de";
									family: "Lexeme";
									kind: "ADP";
									canonicalForm: string;
									coreFeatures: Record<string, never>;
							  }
							| undefined;
				  };
			realizedCase: "Nom" | "Acc" | "Dat" | "Gen";
	  }
	| {
			member: number | null;
			complement: {
				kind: "Reflexive";
				preposition?:
					| {
							unitKind: "Lemma";
							language: "de";
							family: "Lexeme";
							kind: "ADP";
							canonicalForm: string;
							coreFeatures: Record<string, never>;
					  }
					| undefined;
			};
	  }
>;
type DeAuxiliaryEvidence = Array<{
	canonicalForm: "haben" | "sein" | "werden" | "bekommen" | "lassen";
	emojiDescription: string;
}>;
type DeForeignForeignLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Foreign";
	kind: "Foreign";
	canonicalForm: string;
	coreFeatures: { sourceLang: string };
};
type DeForeignForeignSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeForeignForeignLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type DeForeignForeignReading = {
	unitKind: "Reading";
	lemma: DeForeignForeignLemma;
};
type DeForeignForeignAttestation = {
	unitKind: "Attestation";
	surface: DeForeignForeignSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type DeLexemeAdjLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Lexeme";
	kind: "ADJ";
	canonicalForm: string;
	coreFeatures: { comparable: "Yes" | null };
};
type DeLexemeAdjSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLexemeAdjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		degree: ("Cmp" | "Pos" | "Sup") | null;
		gender: ("Fem" | "Masc" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
	} | null;
};
type DeLexemeAdjReading = {
	unitKind: "Reading";
	lemma: DeLexemeAdjLemma;
	emojiDescription: string;
};
type DeLexemeAdjAttestation = {
	unitKind: "Attestation";
	surface: DeLexemeAdjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	articleEvidence: ArticleEvidence | null;
	valencyEvidence: DeValencyEvidence;
};
type DeLexemeAdpLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Lexeme";
	kind: "ADP";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type DeLexemeAdpSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLexemeAdpLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type DeLexemeAdpReading = {
	unitKind: "Reading";
	lemma: DeLexemeAdpLemma;
	emojiDescription: string;
};
type DeLexemeAdpAttestation = {
	unitKind: "Attestation";
	surface: DeLexemeAdpSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	valencyEvidence: DeValencyEvidence;
};
type DeLexemeAdvLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Lexeme";
	kind: "ADV";
	canonicalForm: string;
	coreFeatures: { comparable: "Yes" | null };
};
type DeLexemeAdvSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLexemeAdvLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: { degree: ("Cmp" | "Pos" | "Sup") | null } | null;
};
type DeLexemeAdvReading = {
	unitKind: "Reading";
	lemma: DeLexemeAdvLemma;
	emojiDescription: string;
};
type DeLexemeAdvAttestation = {
	unitKind: "Attestation";
	surface: DeLexemeAdvSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type DeLexemeAuxLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Lexeme";
	kind: "AUX";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type DeLexemeAuxSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLexemeAuxLemma;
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
type DeLexemeAuxReading = {
	unitKind: "Reading";
	lemma: DeLexemeAuxLemma;
	emojiDescription: string;
};
type DeLexemeAuxAttestation = {
	unitKind: "Attestation";
	surface: DeLexemeAuxSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	expletiveEvidence: AttestationMember | null;
	valencyEvidence: DeValencyEvidence;
	auxiliaryEvidence?: DeAuxiliaryEvidence | undefined;
};
type DeLexemeCconjLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Lexeme";
	kind: "CCONJ";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type DeLexemeCconjSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLexemeCconjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type DeLexemeCconjReading = {
	unitKind: "Reading";
	lemma: DeLexemeCconjLemma;
	emojiDescription: string;
};
type DeLexemeCconjAttestation = {
	unitKind: "Attestation";
	surface: DeLexemeCconjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type DeLexemeDetLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Lexeme";
	kind: "DET";
	canonicalForm: string;
	coreFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		gender: ("Fem" | "Masc" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
		person: ("1" | "2" | "3") | null;
		polite: "Form" | null;
		poss: "Yes" | null;
		pronType:
			| ("Art" | "Dem" | "Ind" | "Int" | "Neg" | "Prs" | "Rel" | "Tot")
			| null;
	};
};
type DeLexemeDetSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLexemeDetLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		degree: ("Cmp" | "Pos" | "Sup") | null;
		gender: ("Fem" | "Masc" | "Neut") | null;
		"gender[psor]":
			| (
					| ("Fem" | "Masc" | "Neut")
					| [
							"Fem" | "Masc" | "Neut",
							"Fem" | "Masc" | "Neut",
							...Array<"Fem" | "Masc" | "Neut">,
					  ]
			  )
			| null;
		number: ("Plur" | "Sing") | null;
		"number[psor]": ("Plur" | "Sing") | null;
	} | null;
};
type DeLexemeDetReading = {
	unitKind: "Reading";
	lemma: DeLexemeDetLemma;
	emojiDescription: string;
};
type DeLexemeDetAttestation = {
	unitKind: "Attestation";
	surface: DeLexemeDetSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type DeLexemeIntjLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Lexeme";
	kind: "INTJ";
	canonicalForm: string;
	coreFeatures: { partType: "Res" | null };
};
type DeLexemeIntjSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLexemeIntjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type DeLexemeIntjReading = {
	unitKind: "Reading";
	lemma: DeLexemeIntjLemma;
	emojiDescription: string;
};
type DeLexemeIntjAttestation = {
	unitKind: "Attestation";
	surface: DeLexemeIntjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type DeLexemeNounLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Lexeme";
	kind: "NOUN";
	canonicalForm: string;
	coreFeatures: {
		gender:
			| (
					| ("Fem" | "Masc" | "Neut")
					| {
							mixed: [
								"Fem" | "Masc" | "Neut",
								"Fem" | "Masc" | "Neut",
								...Array<"Fem" | "Masc" | "Neut">,
							];
					  }
			  )
			| null;
	};
};
type DeLexemeNounSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLexemeNounLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		gender: ("Fem" | "Masc" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
	} | null;
};
type DeLexemeNounReading = {
	unitKind: "Reading";
	lemma: DeLexemeNounLemma;
	emojiDescription: string;
};
type DeLexemeNounAttestation = {
	unitKind: "Attestation";
	surface: DeLexemeNounSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	articleEvidence: ArticleEvidence | null;
	valencyEvidence: DeValencyEvidence;
};
type DeLexemeNumLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Lexeme";
	kind: "NUM";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type DeLexemeNumSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLexemeNumLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		gender: ("Fem" | "Masc" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
	} | null;
};
type DeLexemeNumReading = {
	unitKind: "Reading";
	lemma: DeLexemeNumLemma;
	emojiDescription: string;
};
type DeLexemeNumAttestation = {
	unitKind: "Attestation";
	surface: DeLexemeNumSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	articleEvidence: ArticleEvidence | null;
};
type DeLexemePartLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Lexeme";
	kind: "PART";
	canonicalForm: string;
	coreFeatures: { partType: ("Inf" | "Mod") | null; polarity: "Neg" | null };
};
type DeLexemePartSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLexemePartLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type DeLexemePartReading = {
	unitKind: "Reading";
	lemma: DeLexemePartLemma;
	emojiDescription: string;
};
type DeLexemePartAttestation = {
	unitKind: "Attestation";
	surface: DeLexemePartSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type DeLexemePronPlainLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Lexeme";
	kind: "PRON";
	canonicalForm: string;
	coreFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		number: ("Plur" | "Sing") | null;
		person: ("1" | "2" | "3") | null;
		polite: "Form" | null;
		poss: "Yes" | null;
		pronType:
			| ("Dem" | "Ind" | "Int" | "Neg" | "Prs" | "Rcp" | "Rel" | "Tot")
			| null;
		gender: ("Fem" | "Masc" | "Neut") | null;
	};
};
type DeLexemePronLemmaSyncretic = [
	"case" | "number" | "person" | "polite" | "poss" | "pronType" | "gender",
	...Array<
		"case" | "number" | "person" | "polite" | "poss" | "pronType" | "gender"
	>,
];
type DeLexemePronLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Lexeme";
	kind: "PRON";
	canonicalForm: string;
	coreFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		number: ("Plur" | "Sing") | null;
		person: ("1" | "2" | "3") | null;
		polite: "Form" | null;
		poss: "Yes" | null;
		pronType:
			| ("Dem" | "Ind" | "Int" | "Neg" | "Prs" | "Rcp" | "Rel" | "Tot")
			| null;
		gender: ("Fem" | "Masc" | "Neut") | null;
	};
	syncretic?: DeLexemePronLemmaSyncretic | undefined;
	syncretized?:
		| [
				DeLexemePronPlainLemma,
				DeLexemePronPlainLemma,
				...Array<DeLexemePronPlainLemma>,
		  ]
		| undefined;
};
type DeLexemePronLemmaSyncretism = {
	unitKind: "Lemma";
	language: "de";
	family: "Lexeme";
	kind: "PRON";
	canonicalForm: string;
	coreFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		number: ("Plur" | "Sing") | null;
		person: ("1" | "2" | "3") | null;
		polite: "Form" | null;
		poss: "Yes" | null;
		pronType:
			| ("Dem" | "Ind" | "Int" | "Neg" | "Prs" | "Rcp" | "Rel" | "Tot")
			| null;
		gender: ("Fem" | "Masc" | "Neut") | null;
	};
	syncretic: DeLexemePronLemmaSyncretic;
	syncretized: [
		DeLexemePronPlainLemma,
		DeLexemePronPlainLemma,
		...Array<DeLexemePronPlainLemma>,
	];
};
type DeLexemePronLemmaSyncretismView = {
	unitKind: "Lemma";
	language: "de";
	family: "Lexeme";
	kind: "PRON";
	canonicalForm: string;
	coreFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		number: ("Plur" | "Sing") | null;
		person: ("1" | "2" | "3") | null;
		polite: "Form" | null;
		poss: "Yes" | null;
		pronType:
			| ("Dem" | "Ind" | "Int" | "Neg" | "Prs" | "Rcp" | "Rel" | "Tot")
			| null;
		gender: ("Fem" | "Masc" | "Neut") | null;
	};
	syncretic: DeLexemePronLemmaSyncretic;
};
type DeLexemePronPlainSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLexemePronLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		gender: ("Fem" | "Masc" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
		"gender[psor]":
			| (
					| ("Fem" | "Masc" | "Neut")
					| [
							"Fem" | "Masc" | "Neut",
							"Fem" | "Masc" | "Neut",
							...Array<"Fem" | "Masc" | "Neut">,
					  ]
			  )
			| null;
		"number[psor]": ("Plur" | "Sing") | null;
	} | null;
};
type DeLexemePronSurfaceSyncretic = [
	"case" | "gender" | "number" | "gender[psor]" | "number[psor]",
	...Array<"case" | "gender" | "number" | "gender[psor]" | "number[psor]">,
];
type DeLexemePronSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLexemePronLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		gender: ("Fem" | "Masc" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
		"gender[psor]":
			| (
					| ("Fem" | "Masc" | "Neut")
					| [
							"Fem" | "Masc" | "Neut",
							"Fem" | "Masc" | "Neut",
							...Array<"Fem" | "Masc" | "Neut">,
					  ]
			  )
			| null;
		"number[psor]": ("Plur" | "Sing") | null;
	} | null;
	syncretic?: DeLexemePronSurfaceSyncretic | undefined;
	syncretized?:
		| [
				DeLexemePronPlainSurface,
				DeLexemePronPlainSurface,
				...Array<DeLexemePronPlainSurface>,
		  ]
		| undefined;
};
type DeLexemePronSurfaceSyncretism = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLexemePronLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		gender: ("Fem" | "Masc" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
		"gender[psor]":
			| (
					| ("Fem" | "Masc" | "Neut")
					| [
							"Fem" | "Masc" | "Neut",
							"Fem" | "Masc" | "Neut",
							...Array<"Fem" | "Masc" | "Neut">,
					  ]
			  )
			| null;
		"number[psor]": ("Plur" | "Sing") | null;
	} | null;
	syncretic: DeLexemePronSurfaceSyncretic;
	syncretized: [
		DeLexemePronPlainSurface,
		DeLexemePronPlainSurface,
		...Array<DeLexemePronPlainSurface>,
	];
};
type DeLexemePronSurfaceSyncretismView = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLexemePronLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		gender: ("Fem" | "Masc" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
		"gender[psor]":
			| (
					| ("Fem" | "Masc" | "Neut")
					| [
							"Fem" | "Masc" | "Neut",
							"Fem" | "Masc" | "Neut",
							...Array<"Fem" | "Masc" | "Neut">,
					  ]
			  )
			| null;
		"number[psor]": ("Plur" | "Sing") | null;
	} | null;
	syncretic: DeLexemePronSurfaceSyncretic;
};
type DeLexemePronReading = {
	unitKind: "Reading";
	lemma: DeLexemePronLemma;
	emojiDescription: string;
};
type DeLexemePronAttestation = {
	unitKind: "Attestation";
	surface: DeLexemePronSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	articleEvidence: ArticleEvidence | null;
};
type DeLexemePropnLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Lexeme";
	kind: "PROPN";
	canonicalForm: string;
	coreFeatures: {
		article: "Definite" | null;
		gender: ("Fem" | "Masc" | "Neut") | null;
	};
};
type DeLexemePropnSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLexemePropnLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		gender: ("Fem" | "Masc" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
	} | null;
};
type DeLexemePropnReading = {
	unitKind: "Reading";
	lemma: DeLexemePropnLemma;
	emojiDescription: string;
};
type DeLexemePropnAttestation = {
	unitKind: "Attestation";
	surface: DeLexemePropnSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	articleEvidence: ArticleEvidence | null;
};
type DeLexemePunctLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Lexeme";
	kind: "PUNCT";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type DeLexemePunctSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLexemePunctLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type DeLexemePunctReading = {
	unitKind: "Reading";
	lemma: DeLexemePunctLemma;
	emojiDescription: string;
};
type DeLexemePunctAttestation = {
	unitKind: "Attestation";
	surface: DeLexemePunctSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type DeLexemeSconjLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Lexeme";
	kind: "SCONJ";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type DeLexemeSconjSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLexemeSconjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type DeLexemeSconjReading = {
	unitKind: "Reading";
	lemma: DeLexemeSconjLemma;
	emojiDescription: string;
};
type DeLexemeSconjAttestation = {
	unitKind: "Attestation";
	surface: DeLexemeSconjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type DeLexemeSymLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Lexeme";
	kind: "SYM";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type DeLexemeSymSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLexemeSymLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		gender: ("Fem" | "Masc" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
	} | null;
};
type DeLexemeSymReading = {
	unitKind: "Reading";
	lemma: DeLexemeSymLemma;
	emojiDescription: string;
};
type DeLexemeSymAttestation = {
	unitKind: "Attestation";
	surface: DeLexemeSymSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type DeLexemeVerbLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Lexeme";
	kind: "VERB";
	canonicalForm: string;
	coreFeatures: { hasSepPrefix: string | null };
};
type DeLexemeVerbSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLexemeVerbLemma;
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
type DeLexemeVerbReading = {
	unitKind: "Reading";
	lemma: DeLexemeVerbLemma;
	emojiDescription: string;
};
type DeLexemeVerbAttestation = {
	unitKind: "Attestation";
	surface: DeLexemeVerbSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	expletiveEvidence: AttestationMember | null;
	valencyEvidence: DeValencyEvidence;
	auxiliaryEvidence?: DeAuxiliaryEvidence | undefined;
};
type DeLocutionAdjLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Locution";
	kind: "ADJ";
	canonicalForm: string;
	coreFeatures: { comparable: "Yes" | null };
};
type DeLocutionAdjSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLocutionAdjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		degree: ("Cmp" | "Pos" | "Sup") | null;
		gender: ("Fem" | "Masc" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
	} | null;
};
type DeLocutionAdjReading = {
	unitKind: "Reading";
	lemma: DeLocutionAdjLemma;
	emojiDescription: string;
};
type DeLocutionAdjAttestation = {
	unitKind: "Attestation";
	surface: DeLocutionAdjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	valencyEvidence: DeValencyEvidence;
};
type DeLocutionAdpLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Locution";
	kind: "ADP";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type DeLocutionAdpSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLocutionAdpLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type DeLocutionAdpReading = {
	unitKind: "Reading";
	lemma: DeLocutionAdpLemma;
	emojiDescription: string;
};
type DeLocutionAdpAttestation = {
	unitKind: "Attestation";
	surface: DeLocutionAdpSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	valencyEvidence: DeValencyEvidence;
};
type DeLocutionAdvLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Locution";
	kind: "ADV";
	canonicalForm: string;
	coreFeatures: { comparable: "Yes" | null };
};
type DeLocutionAdvSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLocutionAdvLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: { degree: ("Cmp" | "Pos" | "Sup") | null } | null;
};
type DeLocutionAdvReading = {
	unitKind: "Reading";
	lemma: DeLocutionAdvLemma;
	emojiDescription: string;
};
type DeLocutionAdvAttestation = {
	unitKind: "Attestation";
	surface: DeLocutionAdvSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type DeLocutionCconjLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Locution";
	kind: "CCONJ";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type DeLocutionCconjSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLocutionCconjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type DeLocutionCconjReading = {
	unitKind: "Reading";
	lemma: DeLocutionCconjLemma;
	emojiDescription: string;
};
type DeLocutionCconjAttestation = {
	unitKind: "Attestation";
	surface: DeLocutionCconjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type DeLocutionDetLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Locution";
	kind: "DET";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type DeLocutionDetSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLocutionDetLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		gender: ("Fem" | "Masc" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
	} | null;
};
type DeLocutionDetReading = {
	unitKind: "Reading";
	lemma: DeLocutionDetLemma;
	emojiDescription: string;
};
type DeLocutionDetAttestation = {
	unitKind: "Attestation";
	surface: DeLocutionDetSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type DeLocutionIntjLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Locution";
	kind: "INTJ";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type DeLocutionIntjSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLocutionIntjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type DeLocutionIntjReading = {
	unitKind: "Reading";
	lemma: DeLocutionIntjLemma;
	emojiDescription: string;
};
type DeLocutionIntjAttestation = {
	unitKind: "Attestation";
	surface: DeLocutionIntjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type DeLocutionNounLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Locution";
	kind: "NOUN";
	canonicalForm: string;
	coreFeatures: { gender: ("Fem" | "Masc" | "Neut") | null };
};
type DeLocutionNounSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLocutionNounLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		number: ("Plur" | "Sing") | null;
	} | null;
};
type DeLocutionNounReading = {
	unitKind: "Reading";
	lemma: DeLocutionNounLemma;
	emojiDescription: string;
};
type DeLocutionNounAttestation = {
	unitKind: "Attestation";
	surface: DeLocutionNounSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	articleEvidence?: (ArticleEvidence | null) | undefined;
	valencyEvidence: DeValencyEvidence;
};
type DeLocutionNumLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Locution";
	kind: "NUM";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type DeLocutionNumSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLocutionNumLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		gender: ("Fem" | "Masc" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
	} | null;
};
type DeLocutionNumReading = {
	unitKind: "Reading";
	lemma: DeLocutionNumLemma;
	emojiDescription: string;
};
type DeLocutionNumAttestation = {
	unitKind: "Attestation";
	surface: DeLocutionNumSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type DeLocutionPronLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Locution";
	kind: "PRON";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type DeLocutionPronSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLocutionPronLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		case: ("Acc" | "Dat" | "Gen" | "Nom") | null;
		gender: ("Fem" | "Masc" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
	} | null;
};
type DeLocutionPronReading = {
	unitKind: "Reading";
	lemma: DeLocutionPronLemma;
	emojiDescription: string;
};
type DeLocutionPronAttestation = {
	unitKind: "Attestation";
	surface: DeLocutionPronSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type DeLocutionSconjLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Locution";
	kind: "SCONJ";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type DeLocutionSconjSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLocutionSconjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type DeLocutionSconjReading = {
	unitKind: "Reading";
	lemma: DeLocutionSconjLemma;
	emojiDescription: string;
};
type DeLocutionSconjAttestation = {
	unitKind: "Attestation";
	surface: DeLocutionSconjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type DeLocutionVerbLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Locution";
	kind: "VERB";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type DeLocutionVerbSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeLocutionVerbLemma;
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
type DeLocutionVerbReading = {
	unitKind: "Reading";
	lemma: DeLocutionVerbLemma;
	emojiDescription: string;
};
type DeLocutionVerbAttestation = {
	unitKind: "Attestation";
	surface: DeLocutionVerbSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	expletiveEvidence: AttestationMember | null;
	valencyEvidence: DeValencyEvidence;
	auxiliaryEvidence?: DeAuxiliaryEvidence | undefined;
};
type DeMorphemeCircumfixLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Morpheme";
	kind: "Circumfix";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type DeMorphemeCircumfixSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeMorphemeCircumfixLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type DeMorphemeCircumfixReading = {
	unitKind: "Reading";
	lemma: DeMorphemeCircumfixLemma;
	emojiDescription: string;
};
type DeMorphemeCircumfixAttestation = {
	unitKind: "Attestation";
	surface: DeMorphemeCircumfixSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type DeMorphemeDuplifixLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Morpheme";
	kind: "Duplifix";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type DeMorphemeDuplifixSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeMorphemeDuplifixLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type DeMorphemeDuplifixReading = {
	unitKind: "Reading";
	lemma: DeMorphemeDuplifixLemma;
	emojiDescription: string;
};
type DeMorphemeDuplifixAttestation = {
	unitKind: "Attestation";
	surface: DeMorphemeDuplifixSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type DeMorphemeEndingLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Morpheme";
	kind: "Ending";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type DeMorphemeEndingSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeMorphemeEndingLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type DeMorphemeEndingReading = {
	unitKind: "Reading";
	lemma: DeMorphemeEndingLemma;
	emojiDescription: string;
};
type DeMorphemeEndingAttestation = {
	unitKind: "Attestation";
	surface: DeMorphemeEndingSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type DeMorphemeInfixLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Morpheme";
	kind: "Infix";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type DeMorphemeInfixSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeMorphemeInfixLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type DeMorphemeInfixReading = {
	unitKind: "Reading";
	lemma: DeMorphemeInfixLemma;
	emojiDescription: string;
};
type DeMorphemeInfixAttestation = {
	unitKind: "Attestation";
	surface: DeMorphemeInfixSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type DeMorphemeInterfixLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Morpheme";
	kind: "Interfix";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type DeMorphemeInterfixSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeMorphemeInterfixLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type DeMorphemeInterfixReading = {
	unitKind: "Reading";
	lemma: DeMorphemeInterfixLemma;
	emojiDescription: string;
};
type DeMorphemeInterfixAttestation = {
	unitKind: "Attestation";
	surface: DeMorphemeInterfixSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type DeMorphemePrefixLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Morpheme";
	kind: "Prefix";
	canonicalForm: string;
	coreFeatures: { hasSepPrefix: string | null };
};
type DeMorphemePrefixSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeMorphemePrefixLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type DeMorphemePrefixReading = {
	unitKind: "Reading";
	lemma: DeMorphemePrefixLemma;
	emojiDescription: string;
};
type DeMorphemePrefixAttestation = {
	unitKind: "Attestation";
	surface: DeMorphemePrefixSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type DeMorphemeRootLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Morpheme";
	kind: "Root";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type DeMorphemeRootSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeMorphemeRootLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type DeMorphemeRootReading = {
	unitKind: "Reading";
	lemma: DeMorphemeRootLemma;
	emojiDescription: string;
};
type DeMorphemeRootAttestation = {
	unitKind: "Attestation";
	surface: DeMorphemeRootSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type DeMorphemeSuffixLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Morpheme";
	kind: "Suffix";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type DeMorphemeSuffixSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeMorphemeSuffixLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type DeMorphemeSuffixReading = {
	unitKind: "Reading";
	lemma: DeMorphemeSuffixLemma;
	emojiDescription: string;
};
type DeMorphemeSuffixAttestation = {
	unitKind: "Attestation";
	surface: DeMorphemeSuffixSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type DeMorphemeSuffixoidLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Morpheme";
	kind: "Suffixoid";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type DeMorphemeSuffixoidSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeMorphemeSuffixoidLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type DeMorphemeSuffixoidReading = {
	unitKind: "Reading";
	lemma: DeMorphemeSuffixoidLemma;
	emojiDescription: string;
};
type DeMorphemeSuffixoidAttestation = {
	unitKind: "Attestation";
	surface: DeMorphemeSuffixoidSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type DeSayingSayingLemma = {
	unitKind: "Lemma";
	language: "de";
	family: "Saying";
	kind: "Saying";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type DeSayingSayingSurface = {
	unitKind: "Surface";
	language: "de";
	lemma: DeSayingSayingLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type DeSayingSayingReading = {
	unitKind: "Reading";
	lemma: DeSayingSayingLemma;
	emojiDescription: string;
};
type DeSayingSayingAttestation = {
	unitKind: "Attestation";
	surface: DeSayingSayingSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
export interface UnitMap {
	"de/Foreign/Foreign": {
		Lemma: DeForeignForeignLemma;
		Surface: DeForeignForeignSurface;
		Reading: DeForeignForeignReading;
		Attestation: DeForeignForeignAttestation;
	};
	"de/Lexeme/ADJ": {
		Lemma: DeLexemeAdjLemma;
		Surface: DeLexemeAdjSurface;
		Reading: DeLexemeAdjReading;
		Attestation: DeLexemeAdjAttestation;
	};
	"de/Lexeme/ADP": {
		Lemma: DeLexemeAdpLemma;
		Surface: DeLexemeAdpSurface;
		Reading: DeLexemeAdpReading;
		Attestation: DeLexemeAdpAttestation;
	};
	"de/Lexeme/ADV": {
		Lemma: DeLexemeAdvLemma;
		Surface: DeLexemeAdvSurface;
		Reading: DeLexemeAdvReading;
		Attestation: DeLexemeAdvAttestation;
	};
	"de/Lexeme/AUX": {
		Lemma: DeLexemeAuxLemma;
		Surface: DeLexemeAuxSurface;
		Reading: DeLexemeAuxReading;
		Attestation: DeLexemeAuxAttestation;
	};
	"de/Lexeme/CCONJ": {
		Lemma: DeLexemeCconjLemma;
		Surface: DeLexemeCconjSurface;
		Reading: DeLexemeCconjReading;
		Attestation: DeLexemeCconjAttestation;
	};
	"de/Lexeme/DET": {
		Lemma: DeLexemeDetLemma;
		Surface: DeLexemeDetSurface;
		Reading: DeLexemeDetReading;
		Attestation: DeLexemeDetAttestation;
	};
	"de/Lexeme/INTJ": {
		Lemma: DeLexemeIntjLemma;
		Surface: DeLexemeIntjSurface;
		Reading: DeLexemeIntjReading;
		Attestation: DeLexemeIntjAttestation;
	};
	"de/Lexeme/NOUN": {
		Lemma: DeLexemeNounLemma;
		Surface: DeLexemeNounSurface;
		Reading: DeLexemeNounReading;
		Attestation: DeLexemeNounAttestation;
	};
	"de/Lexeme/NUM": {
		Lemma: DeLexemeNumLemma;
		Surface: DeLexemeNumSurface;
		Reading: DeLexemeNumReading;
		Attestation: DeLexemeNumAttestation;
	};
	"de/Lexeme/PART": {
		Lemma: DeLexemePartLemma;
		Surface: DeLexemePartSurface;
		Reading: DeLexemePartReading;
		Attestation: DeLexemePartAttestation;
	};
	"de/Lexeme/PRON": {
		Lemma: DeLexemePronLemma;
		Surface: DeLexemePronSurface;
		Reading: DeLexemePronReading;
		Attestation: DeLexemePronAttestation;
	};
	"de/Lexeme/PROPN": {
		Lemma: DeLexemePropnLemma;
		Surface: DeLexemePropnSurface;
		Reading: DeLexemePropnReading;
		Attestation: DeLexemePropnAttestation;
	};
	"de/Lexeme/PUNCT": {
		Lemma: DeLexemePunctLemma;
		Surface: DeLexemePunctSurface;
		Reading: DeLexemePunctReading;
		Attestation: DeLexemePunctAttestation;
	};
	"de/Lexeme/SCONJ": {
		Lemma: DeLexemeSconjLemma;
		Surface: DeLexemeSconjSurface;
		Reading: DeLexemeSconjReading;
		Attestation: DeLexemeSconjAttestation;
	};
	"de/Lexeme/SYM": {
		Lemma: DeLexemeSymLemma;
		Surface: DeLexemeSymSurface;
		Reading: DeLexemeSymReading;
		Attestation: DeLexemeSymAttestation;
	};
	"de/Lexeme/VERB": {
		Lemma: DeLexemeVerbLemma;
		Surface: DeLexemeVerbSurface;
		Reading: DeLexemeVerbReading;
		Attestation: DeLexemeVerbAttestation;
	};
	"de/Locution/ADJ": {
		Lemma: DeLocutionAdjLemma;
		Surface: DeLocutionAdjSurface;
		Reading: DeLocutionAdjReading;
		Attestation: DeLocutionAdjAttestation;
	};
	"de/Locution/ADP": {
		Lemma: DeLocutionAdpLemma;
		Surface: DeLocutionAdpSurface;
		Reading: DeLocutionAdpReading;
		Attestation: DeLocutionAdpAttestation;
	};
	"de/Locution/ADV": {
		Lemma: DeLocutionAdvLemma;
		Surface: DeLocutionAdvSurface;
		Reading: DeLocutionAdvReading;
		Attestation: DeLocutionAdvAttestation;
	};
	"de/Locution/CCONJ": {
		Lemma: DeLocutionCconjLemma;
		Surface: DeLocutionCconjSurface;
		Reading: DeLocutionCconjReading;
		Attestation: DeLocutionCconjAttestation;
	};
	"de/Locution/DET": {
		Lemma: DeLocutionDetLemma;
		Surface: DeLocutionDetSurface;
		Reading: DeLocutionDetReading;
		Attestation: DeLocutionDetAttestation;
	};
	"de/Locution/INTJ": {
		Lemma: DeLocutionIntjLemma;
		Surface: DeLocutionIntjSurface;
		Reading: DeLocutionIntjReading;
		Attestation: DeLocutionIntjAttestation;
	};
	"de/Locution/NOUN": {
		Lemma: DeLocutionNounLemma;
		Surface: DeLocutionNounSurface;
		Reading: DeLocutionNounReading;
		Attestation: DeLocutionNounAttestation;
	};
	"de/Locution/NUM": {
		Lemma: DeLocutionNumLemma;
		Surface: DeLocutionNumSurface;
		Reading: DeLocutionNumReading;
		Attestation: DeLocutionNumAttestation;
	};
	"de/Locution/PRON": {
		Lemma: DeLocutionPronLemma;
		Surface: DeLocutionPronSurface;
		Reading: DeLocutionPronReading;
		Attestation: DeLocutionPronAttestation;
	};
	"de/Locution/SCONJ": {
		Lemma: DeLocutionSconjLemma;
		Surface: DeLocutionSconjSurface;
		Reading: DeLocutionSconjReading;
		Attestation: DeLocutionSconjAttestation;
	};
	"de/Locution/VERB": {
		Lemma: DeLocutionVerbLemma;
		Surface: DeLocutionVerbSurface;
		Reading: DeLocutionVerbReading;
		Attestation: DeLocutionVerbAttestation;
	};
	"de/Morpheme/Circumfix": {
		Lemma: DeMorphemeCircumfixLemma;
		Surface: DeMorphemeCircumfixSurface;
		Reading: DeMorphemeCircumfixReading;
		Attestation: DeMorphemeCircumfixAttestation;
	};
	"de/Morpheme/Duplifix": {
		Lemma: DeMorphemeDuplifixLemma;
		Surface: DeMorphemeDuplifixSurface;
		Reading: DeMorphemeDuplifixReading;
		Attestation: DeMorphemeDuplifixAttestation;
	};
	"de/Morpheme/Ending": {
		Lemma: DeMorphemeEndingLemma;
		Surface: DeMorphemeEndingSurface;
		Reading: DeMorphemeEndingReading;
		Attestation: DeMorphemeEndingAttestation;
	};
	"de/Morpheme/Infix": {
		Lemma: DeMorphemeInfixLemma;
		Surface: DeMorphemeInfixSurface;
		Reading: DeMorphemeInfixReading;
		Attestation: DeMorphemeInfixAttestation;
	};
	"de/Morpheme/Interfix": {
		Lemma: DeMorphemeInterfixLemma;
		Surface: DeMorphemeInterfixSurface;
		Reading: DeMorphemeInterfixReading;
		Attestation: DeMorphemeInterfixAttestation;
	};
	"de/Morpheme/Prefix": {
		Lemma: DeMorphemePrefixLemma;
		Surface: DeMorphemePrefixSurface;
		Reading: DeMorphemePrefixReading;
		Attestation: DeMorphemePrefixAttestation;
	};
	"de/Morpheme/Root": {
		Lemma: DeMorphemeRootLemma;
		Surface: DeMorphemeRootSurface;
		Reading: DeMorphemeRootReading;
		Attestation: DeMorphemeRootAttestation;
	};
	"de/Morpheme/Suffix": {
		Lemma: DeMorphemeSuffixLemma;
		Surface: DeMorphemeSuffixSurface;
		Reading: DeMorphemeSuffixReading;
		Attestation: DeMorphemeSuffixAttestation;
	};
	"de/Morpheme/Suffixoid": {
		Lemma: DeMorphemeSuffixoidLemma;
		Surface: DeMorphemeSuffixoidSurface;
		Reading: DeMorphemeSuffixoidReading;
		Attestation: DeMorphemeSuffixoidAttestation;
	};
	"de/Saying/Saying": {
		Lemma: DeSayingSayingLemma;
		Surface: DeSayingSayingSurface;
		Reading: DeSayingSayingReading;
		Attestation: DeSayingSayingAttestation;
	};
}
interface DeRouteKeyForeign extends NonForeignKinds {
	Foreign: "de/Foreign/Foreign";
}
interface DeRouteKeyLexeme extends NonLexemeKinds {
	ADJ: "de/Lexeme/ADJ";
	ADP: "de/Lexeme/ADP";
	ADV: "de/Lexeme/ADV";
	AUX: "de/Lexeme/AUX";
	CCONJ: "de/Lexeme/CCONJ";
	DET: "de/Lexeme/DET";
	INTJ: "de/Lexeme/INTJ";
	NOUN: "de/Lexeme/NOUN";
	NUM: "de/Lexeme/NUM";
	PART: "de/Lexeme/PART";
	PRON: "de/Lexeme/PRON";
	PROPN: "de/Lexeme/PROPN";
	PUNCT: "de/Lexeme/PUNCT";
	SCONJ: "de/Lexeme/SCONJ";
	SYM: "de/Lexeme/SYM";
	VERB: "de/Lexeme/VERB";
}
interface DeRouteKeyLocution extends NonLocutionKinds {
	ADJ: "de/Locution/ADJ";
	ADP: "de/Locution/ADP";
	ADV: "de/Locution/ADV";
	CCONJ: "de/Locution/CCONJ";
	DET: "de/Locution/DET";
	INTJ: "de/Locution/INTJ";
	NOUN: "de/Locution/NOUN";
	NUM: "de/Locution/NUM";
	PRON: "de/Locution/PRON";
	SCONJ: "de/Locution/SCONJ";
	VERB: "de/Locution/VERB";
}
interface DeRouteKeyMorpheme extends NonMorphemeKinds {
	Circumfix: "de/Morpheme/Circumfix";
	Duplifix: "de/Morpheme/Duplifix";
	Ending: "de/Morpheme/Ending";
	Infix: "de/Morpheme/Infix";
	Interfix: "de/Morpheme/Interfix";
	Prefix: "de/Morpheme/Prefix";
	Root: "de/Morpheme/Root";
	Suffix: "de/Morpheme/Suffix";
	Suffixoid: "de/Morpheme/Suffixoid";
	Transfix: never;
}
interface DeRouteKeySaying extends NonSayingKinds {
	Saying: "de/Saying/Saying";
}
export interface RouteKeyGrid {
	Foreign: DeRouteKeyForeign;
	Lexeme: DeRouteKeyLexeme;
	Locution: DeRouteKeyLocution;
	Morpheme: DeRouteKeyMorpheme;
	Saying: DeRouteKeySaying;
}
export type DeLemmaRoute =
	| { language: "de"; family: "Foreign"; kind: "Foreign" }
	| { language: "de"; family: "Lexeme"; kind: "ADJ" }
	| { language: "de"; family: "Lexeme"; kind: "ADP" }
	| { language: "de"; family: "Lexeme"; kind: "ADV" }
	| { language: "de"; family: "Lexeme"; kind: "AUX" }
	| { language: "de"; family: "Lexeme"; kind: "CCONJ" }
	| { language: "de"; family: "Lexeme"; kind: "DET" }
	| { language: "de"; family: "Lexeme"; kind: "INTJ" }
	| { language: "de"; family: "Lexeme"; kind: "NOUN" }
	| { language: "de"; family: "Lexeme"; kind: "NUM" }
	| { language: "de"; family: "Lexeme"; kind: "PART" }
	| { language: "de"; family: "Lexeme"; kind: "PRON" }
	| { language: "de"; family: "Lexeme"; kind: "PROPN" }
	| { language: "de"; family: "Lexeme"; kind: "PUNCT" }
	| { language: "de"; family: "Lexeme"; kind: "SCONJ" }
	| { language: "de"; family: "Lexeme"; kind: "SYM" }
	| { language: "de"; family: "Lexeme"; kind: "VERB" }
	| { language: "de"; family: "Locution"; kind: "ADJ" }
	| { language: "de"; family: "Locution"; kind: "ADP" }
	| { language: "de"; family: "Locution"; kind: "ADV" }
	| { language: "de"; family: "Locution"; kind: "CCONJ" }
	| { language: "de"; family: "Locution"; kind: "DET" }
	| { language: "de"; family: "Locution"; kind: "INTJ" }
	| { language: "de"; family: "Locution"; kind: "NOUN" }
	| { language: "de"; family: "Locution"; kind: "NUM" }
	| { language: "de"; family: "Locution"; kind: "PRON" }
	| { language: "de"; family: "Locution"; kind: "SCONJ" }
	| { language: "de"; family: "Locution"; kind: "VERB" }
	| { language: "de"; family: "Morpheme"; kind: "Circumfix" }
	| { language: "de"; family: "Morpheme"; kind: "Duplifix" }
	| { language: "de"; family: "Morpheme"; kind: "Ending" }
	| { language: "de"; family: "Morpheme"; kind: "Infix" }
	| { language: "de"; family: "Morpheme"; kind: "Interfix" }
	| { language: "de"; family: "Morpheme"; kind: "Prefix" }
	| { language: "de"; family: "Morpheme"; kind: "Root" }
	| { language: "de"; family: "Morpheme"; kind: "Suffix" }
	| { language: "de"; family: "Morpheme"; kind: "Suffixoid" }
	| { language: "de"; family: "Saying"; kind: "Saying" };
export type DeUnitRoute =
	| { language: "de"; family: "Foreign"; kind: "Foreign"; unitKind: UnitKind }
	| { language: "de"; family: "Lexeme"; kind: "ADJ"; unitKind: UnitKind }
	| { language: "de"; family: "Lexeme"; kind: "ADP"; unitKind: UnitKind }
	| { language: "de"; family: "Lexeme"; kind: "ADV"; unitKind: UnitKind }
	| { language: "de"; family: "Lexeme"; kind: "AUX"; unitKind: UnitKind }
	| { language: "de"; family: "Lexeme"; kind: "CCONJ"; unitKind: UnitKind }
	| { language: "de"; family: "Lexeme"; kind: "DET"; unitKind: UnitKind }
	| { language: "de"; family: "Lexeme"; kind: "INTJ"; unitKind: UnitKind }
	| { language: "de"; family: "Lexeme"; kind: "NOUN"; unitKind: UnitKind }
	| { language: "de"; family: "Lexeme"; kind: "NUM"; unitKind: UnitKind }
	| { language: "de"; family: "Lexeme"; kind: "PART"; unitKind: UnitKind }
	| { language: "de"; family: "Lexeme"; kind: "PRON"; unitKind: UnitKind }
	| { language: "de"; family: "Lexeme"; kind: "PROPN"; unitKind: UnitKind }
	| { language: "de"; family: "Lexeme"; kind: "PUNCT"; unitKind: UnitKind }
	| { language: "de"; family: "Lexeme"; kind: "SCONJ"; unitKind: UnitKind }
	| { language: "de"; family: "Lexeme"; kind: "SYM"; unitKind: UnitKind }
	| { language: "de"; family: "Lexeme"; kind: "VERB"; unitKind: UnitKind }
	| { language: "de"; family: "Locution"; kind: "ADJ"; unitKind: UnitKind }
	| { language: "de"; family: "Locution"; kind: "ADP"; unitKind: UnitKind }
	| { language: "de"; family: "Locution"; kind: "ADV"; unitKind: UnitKind }
	| { language: "de"; family: "Locution"; kind: "CCONJ"; unitKind: UnitKind }
	| { language: "de"; family: "Locution"; kind: "DET"; unitKind: UnitKind }
	| { language: "de"; family: "Locution"; kind: "INTJ"; unitKind: UnitKind }
	| { language: "de"; family: "Locution"; kind: "NOUN"; unitKind: UnitKind }
	| { language: "de"; family: "Locution"; kind: "NUM"; unitKind: UnitKind }
	| { language: "de"; family: "Locution"; kind: "PRON"; unitKind: UnitKind }
	| { language: "de"; family: "Locution"; kind: "SCONJ"; unitKind: UnitKind }
	| { language: "de"; family: "Locution"; kind: "VERB"; unitKind: UnitKind }
	| {
			language: "de";
			family: "Morpheme";
			kind: "Circumfix";
			unitKind: UnitKind;
	  }
	| {
			language: "de";
			family: "Morpheme";
			kind: "Duplifix";
			unitKind: UnitKind;
	  }
	| { language: "de"; family: "Morpheme"; kind: "Ending"; unitKind: UnitKind }
	| { language: "de"; family: "Morpheme"; kind: "Infix"; unitKind: UnitKind }
	| {
			language: "de";
			family: "Morpheme";
			kind: "Interfix";
			unitKind: UnitKind;
	  }
	| { language: "de"; family: "Morpheme"; kind: "Prefix"; unitKind: UnitKind }
	| { language: "de"; family: "Morpheme"; kind: "Root"; unitKind: UnitKind }
	| { language: "de"; family: "Morpheme"; kind: "Suffix"; unitKind: UnitKind }
	| {
			language: "de";
			family: "Morpheme";
			kind: "Suffixoid";
			unitKind: UnitKind;
	  }
	| { language: "de"; family: "Saying"; kind: "Saying"; unitKind: UnitKind };
interface DeLemmaSyncretismLexeme extends NonLexemeKinds {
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
	PRON: DeLexemePronLemmaSyncretism;
	PROPN: never;
	PUNCT: never;
	SCONJ: never;
	SYM: never;
	VERB: never;
}
export interface LemmaSyncretismGrid {
	Foreign: NoKind;
	Lexeme: DeLemmaSyncretismLexeme;
	Locution: NoKind;
	Morpheme: NoKind;
	Saying: NoKind;
}
interface DeLemmaSyncretismViewLexeme extends NonLexemeKinds {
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
	PRON: DeLexemePronLemmaSyncretismView;
	PROPN: never;
	PUNCT: never;
	SCONJ: never;
	SYM: never;
	VERB: never;
}
export interface LemmaSyncretismViewGrid {
	Foreign: NoKind;
	Lexeme: DeLemmaSyncretismViewLexeme;
	Locution: NoKind;
	Morpheme: NoKind;
	Saying: NoKind;
}
interface DeSurfaceSyncretismLexeme extends NonLexemeKinds {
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
	PRON: DeLexemePronSurfaceSyncretism;
	PROPN: never;
	PUNCT: never;
	SCONJ: never;
	SYM: never;
	VERB: never;
}
export interface SurfaceSyncretismGrid {
	Foreign: NoKind;
	Lexeme: DeSurfaceSyncretismLexeme;
	Locution: NoKind;
	Morpheme: NoKind;
	Saying: NoKind;
}
interface DeSurfaceSyncretismViewLexeme extends NonLexemeKinds {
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
	PRON: DeLexemePronSurfaceSyncretismView;
	PROPN: never;
	PUNCT: never;
	SCONJ: never;
	SYM: never;
	VERB: never;
}
export interface SurfaceSyncretismViewGrid {
	Foreign: NoKind;
	Lexeme: DeSurfaceSyncretismViewLexeme;
	Locution: NoKind;
	Morpheme: NoKind;
	Saying: NoKind;
}
