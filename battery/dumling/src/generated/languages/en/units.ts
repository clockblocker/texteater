// Generated from canonical Zod unit schemas. Run bun run generate.
import type {
	ArticleEvidence,
	AttestationMember,
	NonForeignKinds,
	NonLexemeKinds,
	NonLocutionKinds,
	NonMorphemeKinds,
	NonSayingKinds,
	SurfaceFeatures,
	SurfaceSpelling,
	UnitKind,
} from "../../unit-parts.js";

type EnValencyEvidence = Array<{
	member: number | null;
	complement:
		| { kind: "Subject" }
		| { kind: "DirectObject" }
		| { kind: "IndirectObject" }
		| {
				kind: "Preposition";
				preposition: {
					unitKind: "Lemma";
					language: "en";
					family: "Lexeme";
					kind: "ADP";
					canonicalForm: string;
					coreFeatures: {
						abbr: "Yes" | null;
						extPos: ("ADP" | "ADV" | "SCONJ") | null;
					};
				};
		  };
}>;
type EnForeignForeignLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Foreign";
	kind: "Foreign";
	canonicalForm: string;
	coreFeatures: { sourceLang: string };
};
type EnForeignForeignSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnForeignForeignLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type EnForeignForeignReading = {
	unitKind: "Reading";
	lemma: EnForeignForeignLemma;
};
type EnForeignForeignAttestation = {
	unitKind: "Attestation";
	surface: EnForeignForeignSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type EnLexemeAdjLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Lexeme";
	kind: "ADJ";
	canonicalForm: string;
	coreFeatures: {
		abbr: "Yes" | null;
		comparable: "Yes" | null;
		extPos: ("ADP" | "ADV" | "SCONJ") | null;
		numForm: ("Combi" | "Word") | null;
		numType: ("Frac" | "Ord") | null;
	};
};
type EnLexemeAdjSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnLexemeAdjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: { degree: ("Cmp" | "Pos" | "Sup") | null } | null;
};
type EnLexemeAdjReading = {
	unitKind: "Reading";
	lemma: EnLexemeAdjLemma;
	emojiDescription: string;
};
type EnLexemeAdjAttestation = {
	unitKind: "Attestation";
	surface: EnLexemeAdjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	articleEvidence: ArticleEvidence | null;
	valencyEvidence?: EnValencyEvidence | undefined;
};
type EnLexemeAdpLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Lexeme";
	kind: "ADP";
	canonicalForm: string;
	coreFeatures: {
		abbr: "Yes" | null;
		extPos: ("ADP" | "ADV" | "SCONJ") | null;
	};
};
type EnLexemeAdpSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnLexemeAdpLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type EnLexemeAdpReading = {
	unitKind: "Reading";
	lemma: EnLexemeAdpLemma;
	emojiDescription: string;
};
type EnLexemeAdpAttestation = {
	unitKind: "Attestation";
	surface: EnLexemeAdpSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type EnLexemeAdvLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Lexeme";
	kind: "ADV";
	canonicalForm: string;
	coreFeatures: {
		abbr: "Yes" | null;
		comparable: "Yes" | null;
		extPos: ("ADP" | "ADV" | "CCONJ" | "SCONJ") | null;
		numForm: "Word" | null;
		numType: ("Frac" | "Mult" | "Ord") | null;
		pronType:
			| (
					| ("Dem" | "Ind" | "Int" | "Neg" | "Rel" | "Tot")
					| [
							"Dem" | "Ind" | "Int" | "Neg" | "Rel" | "Tot",
							"Dem" | "Ind" | "Int" | "Neg" | "Rel" | "Tot",
							...Array<
								"Dem" | "Ind" | "Int" | "Neg" | "Rel" | "Tot"
							>,
					  ]
			  )
			| null;
	};
};
type EnLexemeAdvSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnLexemeAdvLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: { degree: ("Cmp" | "Pos" | "Sup") | null } | null;
};
type EnLexemeAdvReading = {
	unitKind: "Reading";
	lemma: EnLexemeAdvLemma;
	emojiDescription: string;
};
type EnLexemeAdvAttestation = {
	unitKind: "Attestation";
	surface: EnLexemeAdvSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type EnLexemeAuxLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Lexeme";
	kind: "AUX";
	canonicalForm: string;
	coreFeatures: { abbr: "Yes" | null };
};
type EnLexemeAuxSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnLexemeAuxLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		mood: ("Imp" | "Ind" | "Sub") | null;
		number: ("Plur" | "Sing") | null;
		person: ("1" | "2" | "3") | null;
		tense: ("Past" | "Pres") | null;
		verbForm: ("Fin" | "Inf" | "Part") | null;
	} | null;
};
type EnLexemeAuxReading = {
	unitKind: "Reading";
	lemma: EnLexemeAuxLemma;
	emojiDescription: string;
};
type EnLexemeAuxAttestation = {
	unitKind: "Attestation";
	surface: EnLexemeAuxSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type EnLexemeCconjLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Lexeme";
	kind: "CCONJ";
	canonicalForm: string;
	coreFeatures: { abbr: "Yes" | null; polarity: "Neg" | null };
};
type EnLexemeCconjSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnLexemeCconjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type EnLexemeCconjReading = {
	unitKind: "Reading";
	lemma: EnLexemeCconjLemma;
	emojiDescription: string;
};
type EnLexemeCconjAttestation = {
	unitKind: "Attestation";
	surface: EnLexemeCconjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type EnLexemeDetLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Lexeme";
	kind: "DET";
	canonicalForm: string;
	coreFeatures: {
		abbr: "Yes" | null;
		definite: ("Def" | "Ind") | null;
		extPos: ("ADV" | "PRON") | null;
		numForm: "Word" | null;
		numType: "Frac" | null;
		pronType:
			| (
					| (
							| "Art"
							| "Dem"
							| "Ind"
							| "Int"
							| "Neg"
							| "Rcp"
							| "Rel"
							| "Tot"
					  )
					| [
							(
								| "Art"
								| "Dem"
								| "Ind"
								| "Int"
								| "Neg"
								| "Rcp"
								| "Rel"
								| "Tot"
							),
							(
								| "Art"
								| "Dem"
								| "Ind"
								| "Int"
								| "Neg"
								| "Rcp"
								| "Rel"
								| "Tot"
							),
							...Array<
								| "Art"
								| "Dem"
								| "Ind"
								| "Int"
								| "Neg"
								| "Rcp"
								| "Rel"
								| "Tot"
							>,
					  ]
			  )
			| null;
	};
};
type EnLexemeDetSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnLexemeDetLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: { number: ("Plur" | "Sing") | null } | null;
};
type EnLexemeDetReading = {
	unitKind: "Reading";
	lemma: EnLexemeDetLemma;
	emojiDescription: string;
};
type EnLexemeDetAttestation = {
	unitKind: "Attestation";
	surface: EnLexemeDetSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type EnLexemeIntjLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Lexeme";
	kind: "INTJ";
	canonicalForm: string;
	coreFeatures: { abbr: "Yes" | null; polarity: ("Neg" | "Pos") | null };
};
type EnLexemeIntjSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnLexemeIntjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type EnLexemeIntjReading = {
	unitKind: "Reading";
	lemma: EnLexemeIntjLemma;
	emojiDescription: string;
};
type EnLexemeIntjAttestation = {
	unitKind: "Attestation";
	surface: EnLexemeIntjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type EnLexemeNounLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Lexeme";
	kind: "NOUN";
	canonicalForm: string;
	coreFeatures: {
		abbr: "Yes" | null;
		extPos: ("ADV" | "PROPN") | null;
		numForm: ("Combi" | "Digit" | "Word") | null;
		numType: ("Card" | "Frac" | "Ord") | null;
	};
};
type EnLexemeNounSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnLexemeNounLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: { number: ("Plur" | "Ptan" | "Sing") | null } | null;
};
type EnLexemeNounReading = {
	unitKind: "Reading";
	lemma: EnLexemeNounLemma;
	emojiDescription: string;
};
type EnLexemeNounAttestation = {
	unitKind: "Attestation";
	surface: EnLexemeNounSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	articleEvidence: ArticleEvidence | null;
	valencyEvidence?: EnValencyEvidence | undefined;
};
type EnLexemeNumLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Lexeme";
	kind: "NUM";
	canonicalForm: string;
	coreFeatures: {
		abbr: "Yes" | null;
		extPos: "PROPN" | null;
		numForm: ("Digit" | "Roman" | "Word") | null;
		numType: ("Card" | "Frac") | null;
	};
};
type EnLexemeNumSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnLexemeNumLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type EnLexemeNumReading = {
	unitKind: "Reading";
	lemma: EnLexemeNumLemma;
	emojiDescription: string;
};
type EnLexemeNumAttestation = {
	unitKind: "Attestation";
	surface: EnLexemeNumSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	articleEvidence: ArticleEvidence | null;
};
type EnLexemePartLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Lexeme";
	kind: "PART";
	canonicalForm: string;
	coreFeatures: {
		abbr: "Yes" | null;
		extPos: "CCONJ" | null;
		polarity: "Neg" | null;
	};
};
type EnLexemePartSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnLexemePartLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type EnLexemePartReading = {
	unitKind: "Reading";
	lemma: EnLexemePartLemma;
	emojiDescription: string;
};
type EnLexemePartAttestation = {
	unitKind: "Attestation";
	surface: EnLexemePartSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type EnLexemePronLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Lexeme";
	kind: "PRON";
	canonicalForm: string;
	coreFeatures: {
		abbr: "Yes" | null;
		extPos: ("ADV" | "PRON") | null;
		person: ("1" | "2" | "3") | null;
		poss: "Yes" | null;
		pronType:
			| (
					| (
							| "Dem"
							| "Emp"
							| "Ind"
							| "Int"
							| "Neg"
							| "Prs"
							| "Rcp"
							| "Rel"
							| "Tot"
					  )
					| [
							(
								| "Dem"
								| "Emp"
								| "Ind"
								| "Int"
								| "Neg"
								| "Prs"
								| "Rcp"
								| "Rel"
								| "Tot"
							),
							(
								| "Dem"
								| "Emp"
								| "Ind"
								| "Int"
								| "Neg"
								| "Prs"
								| "Rcp"
								| "Rel"
								| "Tot"
							),
							...Array<
								| "Dem"
								| "Emp"
								| "Ind"
								| "Int"
								| "Neg"
								| "Prs"
								| "Rcp"
								| "Rel"
								| "Tot"
							>,
					  ]
			  )
			| null;
		case: ("Acc" | "Gen" | "Nom") | null;
		gender: ("Fem" | "Masc" | "Neut") | null;
		number: ("Plur" | "Sing") | null;
		reflex: "Yes" | null;
	};
};
type EnLexemePronSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnLexemePronLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type EnLexemePronReading = {
	unitKind: "Reading";
	lemma: EnLexemePronLemma;
	emojiDescription: string;
};
type EnLexemePronAttestation = {
	unitKind: "Attestation";
	surface: EnLexemePronSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	articleEvidence: ArticleEvidence | null;
};
type EnLexemePropnLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Lexeme";
	kind: "PROPN";
	canonicalForm: string;
	coreFeatures: {
		abbr: "Yes" | null;
		article: "Definite" | null;
		extPos: "PROPN" | null;
	};
};
type EnLexemePropnSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnLexemePropnLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: { number: ("Plur" | "Ptan" | "Sing") | null } | null;
};
type EnLexemePropnReading = {
	unitKind: "Reading";
	lemma: EnLexemePropnLemma;
	emojiDescription: string;
};
type EnLexemePropnAttestation = {
	unitKind: "Attestation";
	surface: EnLexemePropnSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	articleEvidence: ArticleEvidence | null;
};
type EnLexemePunctLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Lexeme";
	kind: "PUNCT";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type EnLexemePunctSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnLexemePunctLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type EnLexemePunctReading = {
	unitKind: "Reading";
	lemma: EnLexemePunctLemma;
	emojiDescription: string;
};
type EnLexemePunctAttestation = {
	unitKind: "Attestation";
	surface: EnLexemePunctSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type EnLexemeSconjLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Lexeme";
	kind: "SCONJ";
	canonicalForm: string;
	coreFeatures: { abbr: "Yes" | null; extPos: ("ADP" | "SCONJ") | null };
};
type EnLexemeSconjSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnLexemeSconjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type EnLexemeSconjReading = {
	unitKind: "Reading";
	lemma: EnLexemeSconjLemma;
	emojiDescription: string;
};
type EnLexemeSconjAttestation = {
	unitKind: "Attestation";
	surface: EnLexemeSconjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type EnLexemeSymLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Lexeme";
	kind: "SYM";
	canonicalForm: string;
	coreFeatures: { abbr: "Yes" | null; extPos: ("ADP" | "PROPN") | null };
};
type EnLexemeSymSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnLexemeSymLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: { number: ("Plur" | "Sing") | null } | null;
};
type EnLexemeSymReading = {
	unitKind: "Reading";
	lemma: EnLexemeSymLemma;
	emojiDescription: string;
};
type EnLexemeSymAttestation = {
	unitKind: "Attestation";
	surface: EnLexemeSymSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type EnLexemeVerbLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Lexeme";
	kind: "VERB";
	canonicalForm: string;
	coreFeatures: {
		abbr: "Yes" | null;
		extPos: ("ADP" | "CCONJ" | "PROPN") | null;
		phrasal: "Yes" | null;
	};
};
type EnLexemeVerbSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnLexemeVerbLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		mood: ("Imp" | "Ind" | "Sub") | null;
		number: ("Plur" | "Sing") | null;
		person: ("1" | "2" | "3") | null;
		tense: ("Past" | "Pres") | null;
		verbForm: ("Fin" | "Ger" | "Inf" | "Part") | null;
		voice: "Pass" | null;
	} | null;
};
type EnLexemeVerbReading = {
	unitKind: "Reading";
	lemma: EnLexemeVerbLemma;
	emojiDescription: string;
};
type EnLexemeVerbAttestation = {
	unitKind: "Attestation";
	surface: EnLexemeVerbSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	valencyEvidence?: EnValencyEvidence | undefined;
};
type EnLocutionAdpLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Locution";
	kind: "ADP";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type EnLocutionAdpSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnLocutionAdpLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type EnLocutionAdpReading = {
	unitKind: "Reading";
	lemma: EnLocutionAdpLemma;
	emojiDescription: string;
};
type EnLocutionAdpAttestation = {
	unitKind: "Attestation";
	surface: EnLocutionAdpSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type EnLocutionAdvLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Locution";
	kind: "ADV";
	canonicalForm: string;
	coreFeatures: { comparable: "Yes" | null };
};
type EnLocutionAdvSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnLocutionAdvLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: { degree: ("Cmp" | "Pos" | "Sup") | null } | null;
};
type EnLocutionAdvReading = {
	unitKind: "Reading";
	lemma: EnLocutionAdvLemma;
	emojiDescription: string;
};
type EnLocutionAdvAttestation = {
	unitKind: "Attestation";
	surface: EnLocutionAdvSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type EnLocutionIntjLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Locution";
	kind: "INTJ";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type EnLocutionIntjSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnLocutionIntjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type EnLocutionIntjReading = {
	unitKind: "Reading";
	lemma: EnLocutionIntjLemma;
	emojiDescription: string;
};
type EnLocutionIntjAttestation = {
	unitKind: "Attestation";
	surface: EnLocutionIntjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type EnLocutionNounLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Locution";
	kind: "NOUN";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type EnLocutionNounSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnLocutionNounLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: { number: ("Plur" | "Ptan" | "Sing") | null } | null;
};
type EnLocutionNounReading = {
	unitKind: "Reading";
	lemma: EnLocutionNounLemma;
	emojiDescription: string;
};
type EnLocutionNounAttestation = {
	unitKind: "Attestation";
	surface: EnLocutionNounSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	articleEvidence?: (ArticleEvidence | null) | undefined;
	valencyEvidence?: EnValencyEvidence | undefined;
};
type EnLocutionSconjLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Locution";
	kind: "SCONJ";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type EnLocutionSconjSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnLocutionSconjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type EnLocutionSconjReading = {
	unitKind: "Reading";
	lemma: EnLocutionSconjLemma;
	emojiDescription: string;
};
type EnLocutionSconjAttestation = {
	unitKind: "Attestation";
	surface: EnLocutionSconjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type EnLocutionVerbLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Locution";
	kind: "VERB";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type EnLocutionVerbSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnLocutionVerbLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		mood: ("Imp" | "Ind" | "Sub") | null;
		number: ("Plur" | "Sing") | null;
		person: ("1" | "2" | "3") | null;
		tense: ("Past" | "Pres") | null;
		verbForm: ("Fin" | "Ger" | "Inf" | "Part") | null;
		voice: "Pass" | null;
	} | null;
};
type EnLocutionVerbReading = {
	unitKind: "Reading";
	lemma: EnLocutionVerbLemma;
	emojiDescription: string;
};
type EnLocutionVerbAttestation = {
	unitKind: "Attestation";
	surface: EnLocutionVerbSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	valencyEvidence?: EnValencyEvidence | undefined;
};
type EnMorphemeCircumfixLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Morpheme";
	kind: "Circumfix";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type EnMorphemeCircumfixSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnMorphemeCircumfixLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type EnMorphemeCircumfixReading = {
	unitKind: "Reading";
	lemma: EnMorphemeCircumfixLemma;
	emojiDescription: string;
};
type EnMorphemeCircumfixAttestation = {
	unitKind: "Attestation";
	surface: EnMorphemeCircumfixSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type EnMorphemeDuplifixLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Morpheme";
	kind: "Duplifix";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type EnMorphemeDuplifixSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnMorphemeDuplifixLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type EnMorphemeDuplifixReading = {
	unitKind: "Reading";
	lemma: EnMorphemeDuplifixLemma;
	emojiDescription: string;
};
type EnMorphemeDuplifixAttestation = {
	unitKind: "Attestation";
	surface: EnMorphemeDuplifixSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type EnMorphemeInfixLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Morpheme";
	kind: "Infix";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type EnMorphemeInfixSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnMorphemeInfixLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type EnMorphemeInfixReading = {
	unitKind: "Reading";
	lemma: EnMorphemeInfixLemma;
	emojiDescription: string;
};
type EnMorphemeInfixAttestation = {
	unitKind: "Attestation";
	surface: EnMorphemeInfixSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type EnMorphemeInterfixLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Morpheme";
	kind: "Interfix";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type EnMorphemeInterfixSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnMorphemeInterfixLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type EnMorphemeInterfixReading = {
	unitKind: "Reading";
	lemma: EnMorphemeInterfixLemma;
	emojiDescription: string;
};
type EnMorphemeInterfixAttestation = {
	unitKind: "Attestation";
	surface: EnMorphemeInterfixSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type EnMorphemePrefixLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Morpheme";
	kind: "Prefix";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type EnMorphemePrefixSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnMorphemePrefixLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type EnMorphemePrefixReading = {
	unitKind: "Reading";
	lemma: EnMorphemePrefixLemma;
	emojiDescription: string;
};
type EnMorphemePrefixAttestation = {
	unitKind: "Attestation";
	surface: EnMorphemePrefixSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type EnMorphemeRootLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Morpheme";
	kind: "Root";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type EnMorphemeRootSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnMorphemeRootLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type EnMorphemeRootReading = {
	unitKind: "Reading";
	lemma: EnMorphemeRootLemma;
	emojiDescription: string;
};
type EnMorphemeRootAttestation = {
	unitKind: "Attestation";
	surface: EnMorphemeRootSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type EnMorphemeSuffixLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Morpheme";
	kind: "Suffix";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type EnMorphemeSuffixSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnMorphemeSuffixLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type EnMorphemeSuffixReading = {
	unitKind: "Reading";
	lemma: EnMorphemeSuffixLemma;
	emojiDescription: string;
};
type EnMorphemeSuffixAttestation = {
	unitKind: "Attestation";
	surface: EnMorphemeSuffixSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type EnMorphemeSuffixoidLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Morpheme";
	kind: "Suffixoid";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type EnMorphemeSuffixoidSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnMorphemeSuffixoidLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type EnMorphemeSuffixoidReading = {
	unitKind: "Reading";
	lemma: EnMorphemeSuffixoidLemma;
	emojiDescription: string;
};
type EnMorphemeSuffixoidAttestation = {
	unitKind: "Attestation";
	surface: EnMorphemeSuffixoidSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type EnSayingSayingLemma = {
	unitKind: "Lemma";
	language: "en";
	family: "Saying";
	kind: "Saying";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type EnSayingSayingSurface = {
	unitKind: "Surface";
	language: "en";
	lemma: EnSayingSayingLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type EnSayingSayingReading = {
	unitKind: "Reading";
	lemma: EnSayingSayingLemma;
	emojiDescription: string;
};
type EnSayingSayingAttestation = {
	unitKind: "Attestation";
	surface: EnSayingSayingSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
export interface UnitMap {
	"en/Foreign/Foreign": {
		Lemma: EnForeignForeignLemma;
		Surface: EnForeignForeignSurface;
		Reading: EnForeignForeignReading;
		Attestation: EnForeignForeignAttestation;
	};
	"en/Lexeme/ADJ": {
		Lemma: EnLexemeAdjLemma;
		Surface: EnLexemeAdjSurface;
		Reading: EnLexemeAdjReading;
		Attestation: EnLexemeAdjAttestation;
	};
	"en/Lexeme/ADP": {
		Lemma: EnLexemeAdpLemma;
		Surface: EnLexemeAdpSurface;
		Reading: EnLexemeAdpReading;
		Attestation: EnLexemeAdpAttestation;
	};
	"en/Lexeme/ADV": {
		Lemma: EnLexemeAdvLemma;
		Surface: EnLexemeAdvSurface;
		Reading: EnLexemeAdvReading;
		Attestation: EnLexemeAdvAttestation;
	};
	"en/Lexeme/AUX": {
		Lemma: EnLexemeAuxLemma;
		Surface: EnLexemeAuxSurface;
		Reading: EnLexemeAuxReading;
		Attestation: EnLexemeAuxAttestation;
	};
	"en/Lexeme/CCONJ": {
		Lemma: EnLexemeCconjLemma;
		Surface: EnLexemeCconjSurface;
		Reading: EnLexemeCconjReading;
		Attestation: EnLexemeCconjAttestation;
	};
	"en/Lexeme/DET": {
		Lemma: EnLexemeDetLemma;
		Surface: EnLexemeDetSurface;
		Reading: EnLexemeDetReading;
		Attestation: EnLexemeDetAttestation;
	};
	"en/Lexeme/INTJ": {
		Lemma: EnLexemeIntjLemma;
		Surface: EnLexemeIntjSurface;
		Reading: EnLexemeIntjReading;
		Attestation: EnLexemeIntjAttestation;
	};
	"en/Lexeme/NOUN": {
		Lemma: EnLexemeNounLemma;
		Surface: EnLexemeNounSurface;
		Reading: EnLexemeNounReading;
		Attestation: EnLexemeNounAttestation;
	};
	"en/Lexeme/NUM": {
		Lemma: EnLexemeNumLemma;
		Surface: EnLexemeNumSurface;
		Reading: EnLexemeNumReading;
		Attestation: EnLexemeNumAttestation;
	};
	"en/Lexeme/PART": {
		Lemma: EnLexemePartLemma;
		Surface: EnLexemePartSurface;
		Reading: EnLexemePartReading;
		Attestation: EnLexemePartAttestation;
	};
	"en/Lexeme/PRON": {
		Lemma: EnLexemePronLemma;
		Surface: EnLexemePronSurface;
		Reading: EnLexemePronReading;
		Attestation: EnLexemePronAttestation;
	};
	"en/Lexeme/PROPN": {
		Lemma: EnLexemePropnLemma;
		Surface: EnLexemePropnSurface;
		Reading: EnLexemePropnReading;
		Attestation: EnLexemePropnAttestation;
	};
	"en/Lexeme/PUNCT": {
		Lemma: EnLexemePunctLemma;
		Surface: EnLexemePunctSurface;
		Reading: EnLexemePunctReading;
		Attestation: EnLexemePunctAttestation;
	};
	"en/Lexeme/SCONJ": {
		Lemma: EnLexemeSconjLemma;
		Surface: EnLexemeSconjSurface;
		Reading: EnLexemeSconjReading;
		Attestation: EnLexemeSconjAttestation;
	};
	"en/Lexeme/SYM": {
		Lemma: EnLexemeSymLemma;
		Surface: EnLexemeSymSurface;
		Reading: EnLexemeSymReading;
		Attestation: EnLexemeSymAttestation;
	};
	"en/Lexeme/VERB": {
		Lemma: EnLexemeVerbLemma;
		Surface: EnLexemeVerbSurface;
		Reading: EnLexemeVerbReading;
		Attestation: EnLexemeVerbAttestation;
	};
	"en/Locution/ADP": {
		Lemma: EnLocutionAdpLemma;
		Surface: EnLocutionAdpSurface;
		Reading: EnLocutionAdpReading;
		Attestation: EnLocutionAdpAttestation;
	};
	"en/Locution/ADV": {
		Lemma: EnLocutionAdvLemma;
		Surface: EnLocutionAdvSurface;
		Reading: EnLocutionAdvReading;
		Attestation: EnLocutionAdvAttestation;
	};
	"en/Locution/INTJ": {
		Lemma: EnLocutionIntjLemma;
		Surface: EnLocutionIntjSurface;
		Reading: EnLocutionIntjReading;
		Attestation: EnLocutionIntjAttestation;
	};
	"en/Locution/NOUN": {
		Lemma: EnLocutionNounLemma;
		Surface: EnLocutionNounSurface;
		Reading: EnLocutionNounReading;
		Attestation: EnLocutionNounAttestation;
	};
	"en/Locution/SCONJ": {
		Lemma: EnLocutionSconjLemma;
		Surface: EnLocutionSconjSurface;
		Reading: EnLocutionSconjReading;
		Attestation: EnLocutionSconjAttestation;
	};
	"en/Locution/VERB": {
		Lemma: EnLocutionVerbLemma;
		Surface: EnLocutionVerbSurface;
		Reading: EnLocutionVerbReading;
		Attestation: EnLocutionVerbAttestation;
	};
	"en/Morpheme/Circumfix": {
		Lemma: EnMorphemeCircumfixLemma;
		Surface: EnMorphemeCircumfixSurface;
		Reading: EnMorphemeCircumfixReading;
		Attestation: EnMorphemeCircumfixAttestation;
	};
	"en/Morpheme/Duplifix": {
		Lemma: EnMorphemeDuplifixLemma;
		Surface: EnMorphemeDuplifixSurface;
		Reading: EnMorphemeDuplifixReading;
		Attestation: EnMorphemeDuplifixAttestation;
	};
	"en/Morpheme/Infix": {
		Lemma: EnMorphemeInfixLemma;
		Surface: EnMorphemeInfixSurface;
		Reading: EnMorphemeInfixReading;
		Attestation: EnMorphemeInfixAttestation;
	};
	"en/Morpheme/Interfix": {
		Lemma: EnMorphemeInterfixLemma;
		Surface: EnMorphemeInterfixSurface;
		Reading: EnMorphemeInterfixReading;
		Attestation: EnMorphemeInterfixAttestation;
	};
	"en/Morpheme/Prefix": {
		Lemma: EnMorphemePrefixLemma;
		Surface: EnMorphemePrefixSurface;
		Reading: EnMorphemePrefixReading;
		Attestation: EnMorphemePrefixAttestation;
	};
	"en/Morpheme/Root": {
		Lemma: EnMorphemeRootLemma;
		Surface: EnMorphemeRootSurface;
		Reading: EnMorphemeRootReading;
		Attestation: EnMorphemeRootAttestation;
	};
	"en/Morpheme/Suffix": {
		Lemma: EnMorphemeSuffixLemma;
		Surface: EnMorphemeSuffixSurface;
		Reading: EnMorphemeSuffixReading;
		Attestation: EnMorphemeSuffixAttestation;
	};
	"en/Morpheme/Suffixoid": {
		Lemma: EnMorphemeSuffixoidLemma;
		Surface: EnMorphemeSuffixoidSurface;
		Reading: EnMorphemeSuffixoidReading;
		Attestation: EnMorphemeSuffixoidAttestation;
	};
	"en/Saying/Saying": {
		Lemma: EnSayingSayingLemma;
		Surface: EnSayingSayingSurface;
		Reading: EnSayingSayingReading;
		Attestation: EnSayingSayingAttestation;
	};
}
interface EnRouteKeyForeign extends NonForeignKinds {
	Foreign: "en/Foreign/Foreign";
}
interface EnRouteKeyLexeme extends NonLexemeKinds {
	ADJ: "en/Lexeme/ADJ";
	ADP: "en/Lexeme/ADP";
	ADV: "en/Lexeme/ADV";
	AUX: "en/Lexeme/AUX";
	CCONJ: "en/Lexeme/CCONJ";
	DET: "en/Lexeme/DET";
	INTJ: "en/Lexeme/INTJ";
	NOUN: "en/Lexeme/NOUN";
	NUM: "en/Lexeme/NUM";
	PART: "en/Lexeme/PART";
	PRON: "en/Lexeme/PRON";
	PROPN: "en/Lexeme/PROPN";
	PUNCT: "en/Lexeme/PUNCT";
	SCONJ: "en/Lexeme/SCONJ";
	SYM: "en/Lexeme/SYM";
	VERB: "en/Lexeme/VERB";
}
interface EnRouteKeyLocution extends NonLocutionKinds {
	ADJ: never;
	ADP: "en/Locution/ADP";
	ADV: "en/Locution/ADV";
	CCONJ: never;
	DET: never;
	INTJ: "en/Locution/INTJ";
	NOUN: "en/Locution/NOUN";
	NUM: never;
	PRON: never;
	SCONJ: "en/Locution/SCONJ";
	VERB: "en/Locution/VERB";
}
interface EnRouteKeyMorpheme extends NonMorphemeKinds {
	Circumfix: "en/Morpheme/Circumfix";
	Duplifix: "en/Morpheme/Duplifix";
	Ending: never;
	Infix: "en/Morpheme/Infix";
	Interfix: "en/Morpheme/Interfix";
	Prefix: "en/Morpheme/Prefix";
	Root: "en/Morpheme/Root";
	Suffix: "en/Morpheme/Suffix";
	Suffixoid: "en/Morpheme/Suffixoid";
	Transfix: never;
}
interface EnRouteKeySaying extends NonSayingKinds {
	Saying: "en/Saying/Saying";
}
export interface RouteKeyGrid {
	Foreign: EnRouteKeyForeign;
	Lexeme: EnRouteKeyLexeme;
	Locution: EnRouteKeyLocution;
	Morpheme: EnRouteKeyMorpheme;
	Saying: EnRouteKeySaying;
}
export type EnLemmaRoute =
	| { language: "en"; family: "Foreign"; kind: "Foreign" }
	| { language: "en"; family: "Lexeme"; kind: "ADJ" }
	| { language: "en"; family: "Lexeme"; kind: "ADP" }
	| { language: "en"; family: "Lexeme"; kind: "ADV" }
	| { language: "en"; family: "Lexeme"; kind: "AUX" }
	| { language: "en"; family: "Lexeme"; kind: "CCONJ" }
	| { language: "en"; family: "Lexeme"; kind: "DET" }
	| { language: "en"; family: "Lexeme"; kind: "INTJ" }
	| { language: "en"; family: "Lexeme"; kind: "NOUN" }
	| { language: "en"; family: "Lexeme"; kind: "NUM" }
	| { language: "en"; family: "Lexeme"; kind: "PART" }
	| { language: "en"; family: "Lexeme"; kind: "PRON" }
	| { language: "en"; family: "Lexeme"; kind: "PROPN" }
	| { language: "en"; family: "Lexeme"; kind: "PUNCT" }
	| { language: "en"; family: "Lexeme"; kind: "SCONJ" }
	| { language: "en"; family: "Lexeme"; kind: "SYM" }
	| { language: "en"; family: "Lexeme"; kind: "VERB" }
	| { language: "en"; family: "Locution"; kind: "ADP" }
	| { language: "en"; family: "Locution"; kind: "ADV" }
	| { language: "en"; family: "Locution"; kind: "INTJ" }
	| { language: "en"; family: "Locution"; kind: "NOUN" }
	| { language: "en"; family: "Locution"; kind: "SCONJ" }
	| { language: "en"; family: "Locution"; kind: "VERB" }
	| { language: "en"; family: "Morpheme"; kind: "Circumfix" }
	| { language: "en"; family: "Morpheme"; kind: "Duplifix" }
	| { language: "en"; family: "Morpheme"; kind: "Infix" }
	| { language: "en"; family: "Morpheme"; kind: "Interfix" }
	| { language: "en"; family: "Morpheme"; kind: "Prefix" }
	| { language: "en"; family: "Morpheme"; kind: "Root" }
	| { language: "en"; family: "Morpheme"; kind: "Suffix" }
	| { language: "en"; family: "Morpheme"; kind: "Suffixoid" }
	| { language: "en"; family: "Saying"; kind: "Saying" };
export type EnUnitRoute =
	| { language: "en"; family: "Foreign"; kind: "Foreign"; unitKind: UnitKind }
	| { language: "en"; family: "Lexeme"; kind: "ADJ"; unitKind: UnitKind }
	| { language: "en"; family: "Lexeme"; kind: "ADP"; unitKind: UnitKind }
	| { language: "en"; family: "Lexeme"; kind: "ADV"; unitKind: UnitKind }
	| { language: "en"; family: "Lexeme"; kind: "AUX"; unitKind: UnitKind }
	| { language: "en"; family: "Lexeme"; kind: "CCONJ"; unitKind: UnitKind }
	| { language: "en"; family: "Lexeme"; kind: "DET"; unitKind: UnitKind }
	| { language: "en"; family: "Lexeme"; kind: "INTJ"; unitKind: UnitKind }
	| { language: "en"; family: "Lexeme"; kind: "NOUN"; unitKind: UnitKind }
	| { language: "en"; family: "Lexeme"; kind: "NUM"; unitKind: UnitKind }
	| { language: "en"; family: "Lexeme"; kind: "PART"; unitKind: UnitKind }
	| { language: "en"; family: "Lexeme"; kind: "PRON"; unitKind: UnitKind }
	| { language: "en"; family: "Lexeme"; kind: "PROPN"; unitKind: UnitKind }
	| { language: "en"; family: "Lexeme"; kind: "PUNCT"; unitKind: UnitKind }
	| { language: "en"; family: "Lexeme"; kind: "SCONJ"; unitKind: UnitKind }
	| { language: "en"; family: "Lexeme"; kind: "SYM"; unitKind: UnitKind }
	| { language: "en"; family: "Lexeme"; kind: "VERB"; unitKind: UnitKind }
	| { language: "en"; family: "Locution"; kind: "ADP"; unitKind: UnitKind }
	| { language: "en"; family: "Locution"; kind: "ADV"; unitKind: UnitKind }
	| { language: "en"; family: "Locution"; kind: "INTJ"; unitKind: UnitKind }
	| { language: "en"; family: "Locution"; kind: "NOUN"; unitKind: UnitKind }
	| { language: "en"; family: "Locution"; kind: "SCONJ"; unitKind: UnitKind }
	| { language: "en"; family: "Locution"; kind: "VERB"; unitKind: UnitKind }
	| {
			language: "en";
			family: "Morpheme";
			kind: "Circumfix";
			unitKind: UnitKind;
	  }
	| {
			language: "en";
			family: "Morpheme";
			kind: "Duplifix";
			unitKind: UnitKind;
	  }
	| { language: "en"; family: "Morpheme"; kind: "Infix"; unitKind: UnitKind }
	| {
			language: "en";
			family: "Morpheme";
			kind: "Interfix";
			unitKind: UnitKind;
	  }
	| { language: "en"; family: "Morpheme"; kind: "Prefix"; unitKind: UnitKind }
	| { language: "en"; family: "Morpheme"; kind: "Root"; unitKind: UnitKind }
	| { language: "en"; family: "Morpheme"; kind: "Suffix"; unitKind: UnitKind }
	| {
			language: "en";
			family: "Morpheme";
			kind: "Suffixoid";
			unitKind: UnitKind;
	  }
	| { language: "en"; family: "Saying"; kind: "Saying"; unitKind: UnitKind };
