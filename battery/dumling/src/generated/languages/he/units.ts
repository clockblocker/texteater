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

type HeValencyEvidence = Array<{
	member: number | null;
	complement:
		| { kind: "Subject" }
		| { kind: "DirectObject" }
		| {
				kind: "Preposition";
				preposition: {
					unitKind: "Lemma";
					language: "he";
					family: "Lexeme";
					kind: "ADP";
					canonicalForm: string;
					coreFeatures: {
						abbr: "Yes" | null;
						case: ("Acc" | "Gen") | null;
					};
				};
		  };
}>;
type HeForeignForeignLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Foreign";
	kind: "Foreign";
	canonicalForm: string;
	coreFeatures: { sourceLang: string };
};
type HeForeignForeignSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeForeignForeignLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type HeForeignForeignReading = {
	unitKind: "Reading";
	lemma: HeForeignForeignLemma;
};
type HeForeignForeignAttestation = {
	unitKind: "Attestation";
	surface: HeForeignForeignSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type HeLexemeAdjLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Lexeme";
	kind: "ADJ";
	canonicalForm: string;
	coreFeatures: { abbr: "Yes" | null };
};
type HeLexemeAdjSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeLexemeAdjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		definite: ("Cons" | "Def") | null;
		gender:
			| (
					| ("Fem" | "Masc")
					| ["Fem" | "Masc", "Fem" | "Masc", ...Array<"Fem" | "Masc">]
			  )
			| null;
		number: ("Plur" | "Sing") | null;
	} | null;
};
type HeLexemeAdjReading = {
	unitKind: "Reading";
	lemma: HeLexemeAdjLemma;
	emojiDescription: string;
};
type HeLexemeAdjAttestation = {
	unitKind: "Attestation";
	surface: HeLexemeAdjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	articleEvidence: ArticleEvidence | null;
	valencyEvidence?: HeValencyEvidence | undefined;
};
type HeLexemeAdpLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Lexeme";
	kind: "ADP";
	canonicalForm: string;
	coreFeatures: { abbr: "Yes" | null; case: ("Acc" | "Gen") | null };
};
type HeLexemeAdpSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeLexemeAdpLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type HeLexemeAdpReading = {
	unitKind: "Reading";
	lemma: HeLexemeAdpLemma;
	emojiDescription: string;
};
type HeLexemeAdpAttestation = {
	unitKind: "Attestation";
	surface: HeLexemeAdpSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type HeLexemeAdvLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Lexeme";
	kind: "ADV";
	canonicalForm: string;
	coreFeatures: { prefix: "Yes" | null };
};
type HeLexemeAdvSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeLexemeAdvLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type HeLexemeAdvReading = {
	unitKind: "Reading";
	lemma: HeLexemeAdvLemma;
	emojiDescription: string;
};
type HeLexemeAdvAttestation = {
	unitKind: "Attestation";
	surface: HeLexemeAdvSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type HeLexemeAuxLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Lexeme";
	kind: "AUX";
	canonicalForm: string;
	coreFeatures: { verbType: ("Cop" | "Mod") | null };
};
type HeLexemeAuxSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeLexemeAuxLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		gender:
			| (
					| ("Fem" | "Masc")
					| ["Fem" | "Masc", "Fem" | "Masc", ...Array<"Fem" | "Masc">]
			  )
			| null;
		number: ("Plur" | "Sing") | null;
		person:
			| (
					| ("1" | "2" | "3")
					| [
							"1" | "2" | "3",
							"1" | "2" | "3",
							...Array<"1" | "2" | "3">,
					  ]
			  )
			| null;
		polarity: ("Neg" | "Pos") | null;
		tense: ("Fut" | "Past") | null;
		verbForm: ("Inf" | "Part") | null;
	} | null;
};
type HeLexemeAuxReading = {
	unitKind: "Reading";
	lemma: HeLexemeAuxLemma;
	emojiDescription: string;
};
type HeLexemeAuxAttestation = {
	unitKind: "Attestation";
	surface: HeLexemeAuxSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type HeLexemeCconjLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Lexeme";
	kind: "CCONJ";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type HeLexemeCconjSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeLexemeCconjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type HeLexemeCconjReading = {
	unitKind: "Reading";
	lemma: HeLexemeCconjLemma;
	emojiDescription: string;
};
type HeLexemeCconjAttestation = {
	unitKind: "Attestation";
	surface: HeLexemeCconjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type HeLexemeDetLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Lexeme";
	kind: "DET";
	canonicalForm: string;
	coreFeatures: { pronType: ("Art" | "Int") | null };
};
type HeLexemeDetSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeLexemeDetLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		definite: ("Cons" | "Def") | null;
		gender:
			| (
					| ("Fem" | "Masc")
					| ["Fem" | "Masc", "Fem" | "Masc", ...Array<"Fem" | "Masc">]
			  )
			| null;
		number: ("Plur" | "Sing") | null;
	} | null;
};
type HeLexemeDetReading = {
	unitKind: "Reading";
	lemma: HeLexemeDetLemma;
	emojiDescription: string;
};
type HeLexemeDetAttestation = {
	unitKind: "Attestation";
	surface: HeLexemeDetSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type HeLexemeIntjLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Lexeme";
	kind: "INTJ";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type HeLexemeIntjSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeLexemeIntjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type HeLexemeIntjReading = {
	unitKind: "Reading";
	lemma: HeLexemeIntjLemma;
	emojiDescription: string;
};
type HeLexemeIntjAttestation = {
	unitKind: "Attestation";
	surface: HeLexemeIntjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type HeLexemeNounLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Lexeme";
	kind: "NOUN";
	canonicalForm: string;
	coreFeatures: {
		abbr: "Yes" | null;
		gender:
			| (
					| ("Fem" | "Masc")
					| ["Fem" | "Masc", "Fem" | "Masc", ...Array<"Fem" | "Masc">]
			  )
			| null;
	};
};
type HeLexemeNounSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeLexemeNounLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		definite: ("Cons" | "Def" | "Ind") | null;
		number:
			| (
					| ("Dual" | "Plur" | "Sing")
					| [
							"Dual" | "Plur" | "Sing",
							"Dual" | "Plur" | "Sing",
							...Array<"Dual" | "Plur" | "Sing">,
					  ]
			  )
			| null;
	} | null;
};
type HeLexemeNounReading = {
	unitKind: "Reading";
	lemma: HeLexemeNounLemma;
	emojiDescription: string;
};
type HeLexemeNounAttestation = {
	unitKind: "Attestation";
	surface: HeLexemeNounSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	articleEvidence: ArticleEvidence | null;
	valencyEvidence?: HeValencyEvidence | undefined;
};
type HeLexemeNumLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Lexeme";
	kind: "NUM";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type HeLexemeNumSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeLexemeNumLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		definite: ("Cons" | "Def") | null;
		gender:
			| (
					| ("Fem" | "Masc")
					| ["Fem" | "Masc", "Fem" | "Masc", ...Array<"Fem" | "Masc">]
			  )
			| null;
		number:
			| (
					| ("Dual" | "Plur")
					| [
							"Dual" | "Plur",
							"Dual" | "Plur",
							...Array<"Dual" | "Plur">,
					  ]
			  )
			| null;
	} | null;
};
type HeLexemeNumReading = {
	unitKind: "Reading";
	lemma: HeLexemeNumLemma;
	emojiDescription: string;
};
type HeLexemeNumAttestation = {
	unitKind: "Attestation";
	surface: HeLexemeNumSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type HeLexemePartLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Lexeme";
	kind: "PART";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type HeLexemePartSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeLexemePartLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type HeLexemePartReading = {
	unitKind: "Reading";
	lemma: HeLexemePartLemma;
	emojiDescription: string;
};
type HeLexemePartAttestation = {
	unitKind: "Attestation";
	surface: HeLexemePartSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type HeLexemePronLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Lexeme";
	kind: "PRON";
	canonicalForm: string;
	coreFeatures: {
		definite: "Def" | null;
		pronType: ("Dem" | "Ind" | "Int" | "Prs") | null;
		reflex: "Yes" | null;
	};
};
type HeLexemePronSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeLexemePronLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		gender:
			| (
					| ("Fem" | "Masc")
					| ["Fem" | "Masc", "Fem" | "Masc", ...Array<"Fem" | "Masc">]
			  )
			| null;
		number: ("Plur" | "Sing") | null;
		person: ("1" | "2" | "3") | null;
	} | null;
};
type HeLexemePronReading = {
	unitKind: "Reading";
	lemma: HeLexemePronLemma;
	emojiDescription: string;
};
type HeLexemePronAttestation = {
	unitKind: "Attestation";
	surface: HeLexemePronSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type HeLexemePropnLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Lexeme";
	kind: "PROPN";
	canonicalForm: string;
	coreFeatures: {
		abbr: "Yes" | null;
		article: "Definite" | null;
		gender:
			| (
					| ("Fem" | "Masc")
					| ["Fem" | "Masc", "Fem" | "Masc", ...Array<"Fem" | "Masc">]
			  )
			| null;
	};
};
type HeLexemePropnSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeLexemePropnLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: { number: ("Plur" | "Sing") | null } | null;
};
type HeLexemePropnReading = {
	unitKind: "Reading";
	lemma: HeLexemePropnLemma;
	emojiDescription: string;
};
type HeLexemePropnAttestation = {
	unitKind: "Attestation";
	surface: HeLexemePropnSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	articleEvidence: ArticleEvidence | null;
};
type HeLexemePunctLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Lexeme";
	kind: "PUNCT";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type HeLexemePunctSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeLexemePunctLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type HeLexemePunctReading = {
	unitKind: "Reading";
	lemma: HeLexemePunctLemma;
	emojiDescription: string;
};
type HeLexemePunctAttestation = {
	unitKind: "Attestation";
	surface: HeLexemePunctSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type HeLexemeSconjLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Lexeme";
	kind: "SCONJ";
	canonicalForm: string;
	coreFeatures: { case: "Tem" | null };
};
type HeLexemeSconjSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeLexemeSconjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type HeLexemeSconjReading = {
	unitKind: "Reading";
	lemma: HeLexemeSconjLemma;
	emojiDescription: string;
};
type HeLexemeSconjAttestation = {
	unitKind: "Attestation";
	surface: HeLexemeSconjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type HeLexemeSymLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Lexeme";
	kind: "SYM";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type HeLexemeSymSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeLexemeSymLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type HeLexemeSymReading = {
	unitKind: "Reading";
	lemma: HeLexemeSymLemma;
	emojiDescription: string;
};
type HeLexemeSymAttestation = {
	unitKind: "Attestation";
	surface: HeLexemeSymSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type HeLexemeVerbLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Lexeme";
	kind: "VERB";
	canonicalForm: string;
	coreFeatures: {
		hebBinyan:
			| (
					| "HIFIL"
					| "HITPAEL"
					| "HUFAL"
					| "NIFAL"
					| "PAAL"
					| "PIEL"
					| "PUAL"
			  )
			| null;
		hebExistential: "Yes" | null;
	};
};
type HeLexemeVerbSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeLexemeVerbLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
	inflectionalFeatures: {
		definite: ("Cons" | "Def") | null;
		gender:
			| (
					| ("Fem" | "Masc")
					| ["Fem" | "Masc", "Fem" | "Masc", ...Array<"Fem" | "Masc">]
			  )
			| null;
		mood: "Imp" | null;
		number: ("Plur" | "Sing") | null;
		person:
			| (
					| ("1" | "2" | "3")
					| [
							"1" | "2" | "3",
							"1" | "2" | "3",
							...Array<"1" | "2" | "3">,
					  ]
			  )
			| null;
		polarity: ("Neg" | "Pos") | null;
		tense: ("Fut" | "Past") | null;
		verbForm: ("Inf" | "Part") | null;
		voice: ("Act" | "Mid" | "Pass") | null;
	} | null;
};
type HeLexemeVerbReading = {
	unitKind: "Reading";
	lemma: HeLexemeVerbLemma;
	emojiDescription: string;
};
type HeLexemeVerbAttestation = {
	unitKind: "Attestation";
	surface: HeLexemeVerbSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
	valencyEvidence?: HeValencyEvidence | undefined;
};
type HeLocutionAdvLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Locution";
	kind: "ADV";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type HeLocutionAdvSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeLocutionAdvLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type HeLocutionAdvReading = {
	unitKind: "Reading";
	lemma: HeLocutionAdvLemma;
	emojiDescription: string;
};
type HeLocutionAdvAttestation = {
	unitKind: "Attestation";
	surface: HeLocutionAdvSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type HeLocutionIntjLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Locution";
	kind: "INTJ";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type HeLocutionIntjSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeLocutionIntjLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type HeLocutionIntjReading = {
	unitKind: "Reading";
	lemma: HeLocutionIntjLemma;
	emojiDescription: string;
};
type HeLocutionIntjAttestation = {
	unitKind: "Attestation";
	surface: HeLocutionIntjSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type HeMorphemeCircumfixLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Morpheme";
	kind: "Circumfix";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type HeMorphemeCircumfixSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeMorphemeCircumfixLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type HeMorphemeCircumfixReading = {
	unitKind: "Reading";
	lemma: HeMorphemeCircumfixLemma;
	emojiDescription: string;
};
type HeMorphemeCircumfixAttestation = {
	unitKind: "Attestation";
	surface: HeMorphemeCircumfixSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type HeMorphemeDuplifixLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Morpheme";
	kind: "Duplifix";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type HeMorphemeDuplifixSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeMorphemeDuplifixLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type HeMorphemeDuplifixReading = {
	unitKind: "Reading";
	lemma: HeMorphemeDuplifixLemma;
	emojiDescription: string;
};
type HeMorphemeDuplifixAttestation = {
	unitKind: "Attestation";
	surface: HeMorphemeDuplifixSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type HeMorphemeInfixLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Morpheme";
	kind: "Infix";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type HeMorphemeInfixSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeMorphemeInfixLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type HeMorphemeInfixReading = {
	unitKind: "Reading";
	lemma: HeMorphemeInfixLemma;
	emojiDescription: string;
};
type HeMorphemeInfixAttestation = {
	unitKind: "Attestation";
	surface: HeMorphemeInfixSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type HeMorphemeInterfixLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Morpheme";
	kind: "Interfix";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type HeMorphemeInterfixSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeMorphemeInterfixLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type HeMorphemeInterfixReading = {
	unitKind: "Reading";
	lemma: HeMorphemeInterfixLemma;
	emojiDescription: string;
};
type HeMorphemeInterfixAttestation = {
	unitKind: "Attestation";
	surface: HeMorphemeInterfixSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type HeMorphemePrefixLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Morpheme";
	kind: "Prefix";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type HeMorphemePrefixSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeMorphemePrefixLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type HeMorphemePrefixReading = {
	unitKind: "Reading";
	lemma: HeMorphemePrefixLemma;
	emojiDescription: string;
};
type HeMorphemePrefixAttestation = {
	unitKind: "Attestation";
	surface: HeMorphemePrefixSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type HeMorphemeRootLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Morpheme";
	kind: "Root";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type HeMorphemeRootSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeMorphemeRootLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type HeMorphemeRootReading = {
	unitKind: "Reading";
	lemma: HeMorphemeRootLemma;
	emojiDescription: string;
};
type HeMorphemeRootAttestation = {
	unitKind: "Attestation";
	surface: HeMorphemeRootSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type HeMorphemeSuffixLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Morpheme";
	kind: "Suffix";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type HeMorphemeSuffixSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeMorphemeSuffixLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type HeMorphemeSuffixReading = {
	unitKind: "Reading";
	lemma: HeMorphemeSuffixLemma;
	emojiDescription: string;
};
type HeMorphemeSuffixAttestation = {
	unitKind: "Attestation";
	surface: HeMorphemeSuffixSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type HeMorphemeSuffixoidLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Morpheme";
	kind: "Suffixoid";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type HeMorphemeSuffixoidSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeMorphemeSuffixoidLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type HeMorphemeSuffixoidReading = {
	unitKind: "Reading";
	lemma: HeMorphemeSuffixoidLemma;
	emojiDescription: string;
};
type HeMorphemeSuffixoidAttestation = {
	unitKind: "Attestation";
	surface: HeMorphemeSuffixoidSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type HeMorphemeTransfixLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Morpheme";
	kind: "Transfix";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type HeMorphemeTransfixSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeMorphemeTransfixLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type HeMorphemeTransfixReading = {
	unitKind: "Reading";
	lemma: HeMorphemeTransfixLemma;
	emojiDescription: string;
};
type HeMorphemeTransfixAttestation = {
	unitKind: "Attestation";
	surface: HeMorphemeTransfixSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
type HeSayingSayingLemma = {
	unitKind: "Lemma";
	language: "he";
	family: "Saying";
	kind: "Saying";
	canonicalForm: string;
	coreFeatures: Record<string, never>;
};
type HeSayingSayingSurface = {
	unitKind: "Surface";
	language: "he";
	lemma: HeSayingSayingLemma;
	normalizedSurface: string;
	spelling: SurfaceSpelling;
	surfaceFeatures: SurfaceFeatures;
};
type HeSayingSayingReading = {
	unitKind: "Reading";
	lemma: HeSayingSayingLemma;
	emojiDescription: string;
};
type HeSayingSayingAttestation = {
	unitKind: "Attestation";
	surface: HeSayingSayingSurface;
	members: [AttestationMember, ...Array<AttestationMember>];
	realizationCoverage: "Full" | "Partial";
};
export interface UnitMap {
	"he/Foreign/Foreign": {
		Lemma: HeForeignForeignLemma;
		Surface: HeForeignForeignSurface;
		Reading: HeForeignForeignReading;
		Attestation: HeForeignForeignAttestation;
	};
	"he/Lexeme/ADJ": {
		Lemma: HeLexemeAdjLemma;
		Surface: HeLexemeAdjSurface;
		Reading: HeLexemeAdjReading;
		Attestation: HeLexemeAdjAttestation;
	};
	"he/Lexeme/ADP": {
		Lemma: HeLexemeAdpLemma;
		Surface: HeLexemeAdpSurface;
		Reading: HeLexemeAdpReading;
		Attestation: HeLexemeAdpAttestation;
	};
	"he/Lexeme/ADV": {
		Lemma: HeLexemeAdvLemma;
		Surface: HeLexemeAdvSurface;
		Reading: HeLexemeAdvReading;
		Attestation: HeLexemeAdvAttestation;
	};
	"he/Lexeme/AUX": {
		Lemma: HeLexemeAuxLemma;
		Surface: HeLexemeAuxSurface;
		Reading: HeLexemeAuxReading;
		Attestation: HeLexemeAuxAttestation;
	};
	"he/Lexeme/CCONJ": {
		Lemma: HeLexemeCconjLemma;
		Surface: HeLexemeCconjSurface;
		Reading: HeLexemeCconjReading;
		Attestation: HeLexemeCconjAttestation;
	};
	"he/Lexeme/DET": {
		Lemma: HeLexemeDetLemma;
		Surface: HeLexemeDetSurface;
		Reading: HeLexemeDetReading;
		Attestation: HeLexemeDetAttestation;
	};
	"he/Lexeme/INTJ": {
		Lemma: HeLexemeIntjLemma;
		Surface: HeLexemeIntjSurface;
		Reading: HeLexemeIntjReading;
		Attestation: HeLexemeIntjAttestation;
	};
	"he/Lexeme/NOUN": {
		Lemma: HeLexemeNounLemma;
		Surface: HeLexemeNounSurface;
		Reading: HeLexemeNounReading;
		Attestation: HeLexemeNounAttestation;
	};
	"he/Lexeme/NUM": {
		Lemma: HeLexemeNumLemma;
		Surface: HeLexemeNumSurface;
		Reading: HeLexemeNumReading;
		Attestation: HeLexemeNumAttestation;
	};
	"he/Lexeme/PART": {
		Lemma: HeLexemePartLemma;
		Surface: HeLexemePartSurface;
		Reading: HeLexemePartReading;
		Attestation: HeLexemePartAttestation;
	};
	"he/Lexeme/PRON": {
		Lemma: HeLexemePronLemma;
		Surface: HeLexemePronSurface;
		Reading: HeLexemePronReading;
		Attestation: HeLexemePronAttestation;
	};
	"he/Lexeme/PROPN": {
		Lemma: HeLexemePropnLemma;
		Surface: HeLexemePropnSurface;
		Reading: HeLexemePropnReading;
		Attestation: HeLexemePropnAttestation;
	};
	"he/Lexeme/PUNCT": {
		Lemma: HeLexemePunctLemma;
		Surface: HeLexemePunctSurface;
		Reading: HeLexemePunctReading;
		Attestation: HeLexemePunctAttestation;
	};
	"he/Lexeme/SCONJ": {
		Lemma: HeLexemeSconjLemma;
		Surface: HeLexemeSconjSurface;
		Reading: HeLexemeSconjReading;
		Attestation: HeLexemeSconjAttestation;
	};
	"he/Lexeme/SYM": {
		Lemma: HeLexemeSymLemma;
		Surface: HeLexemeSymSurface;
		Reading: HeLexemeSymReading;
		Attestation: HeLexemeSymAttestation;
	};
	"he/Lexeme/VERB": {
		Lemma: HeLexemeVerbLemma;
		Surface: HeLexemeVerbSurface;
		Reading: HeLexemeVerbReading;
		Attestation: HeLexemeVerbAttestation;
	};
	"he/Locution/ADV": {
		Lemma: HeLocutionAdvLemma;
		Surface: HeLocutionAdvSurface;
		Reading: HeLocutionAdvReading;
		Attestation: HeLocutionAdvAttestation;
	};
	"he/Locution/INTJ": {
		Lemma: HeLocutionIntjLemma;
		Surface: HeLocutionIntjSurface;
		Reading: HeLocutionIntjReading;
		Attestation: HeLocutionIntjAttestation;
	};
	"he/Morpheme/Circumfix": {
		Lemma: HeMorphemeCircumfixLemma;
		Surface: HeMorphemeCircumfixSurface;
		Reading: HeMorphemeCircumfixReading;
		Attestation: HeMorphemeCircumfixAttestation;
	};
	"he/Morpheme/Duplifix": {
		Lemma: HeMorphemeDuplifixLemma;
		Surface: HeMorphemeDuplifixSurface;
		Reading: HeMorphemeDuplifixReading;
		Attestation: HeMorphemeDuplifixAttestation;
	};
	"he/Morpheme/Infix": {
		Lemma: HeMorphemeInfixLemma;
		Surface: HeMorphemeInfixSurface;
		Reading: HeMorphemeInfixReading;
		Attestation: HeMorphemeInfixAttestation;
	};
	"he/Morpheme/Interfix": {
		Lemma: HeMorphemeInterfixLemma;
		Surface: HeMorphemeInterfixSurface;
		Reading: HeMorphemeInterfixReading;
		Attestation: HeMorphemeInterfixAttestation;
	};
	"he/Morpheme/Prefix": {
		Lemma: HeMorphemePrefixLemma;
		Surface: HeMorphemePrefixSurface;
		Reading: HeMorphemePrefixReading;
		Attestation: HeMorphemePrefixAttestation;
	};
	"he/Morpheme/Root": {
		Lemma: HeMorphemeRootLemma;
		Surface: HeMorphemeRootSurface;
		Reading: HeMorphemeRootReading;
		Attestation: HeMorphemeRootAttestation;
	};
	"he/Morpheme/Suffix": {
		Lemma: HeMorphemeSuffixLemma;
		Surface: HeMorphemeSuffixSurface;
		Reading: HeMorphemeSuffixReading;
		Attestation: HeMorphemeSuffixAttestation;
	};
	"he/Morpheme/Suffixoid": {
		Lemma: HeMorphemeSuffixoidLemma;
		Surface: HeMorphemeSuffixoidSurface;
		Reading: HeMorphemeSuffixoidReading;
		Attestation: HeMorphemeSuffixoidAttestation;
	};
	"he/Morpheme/Transfix": {
		Lemma: HeMorphemeTransfixLemma;
		Surface: HeMorphemeTransfixSurface;
		Reading: HeMorphemeTransfixReading;
		Attestation: HeMorphemeTransfixAttestation;
	};
	"he/Saying/Saying": {
		Lemma: HeSayingSayingLemma;
		Surface: HeSayingSayingSurface;
		Reading: HeSayingSayingReading;
		Attestation: HeSayingSayingAttestation;
	};
}
interface HeRouteKeyForeign extends NonForeignKinds {
	Foreign: "he/Foreign/Foreign";
}
interface HeRouteKeyLexeme extends NonLexemeKinds {
	ADJ: "he/Lexeme/ADJ";
	ADP: "he/Lexeme/ADP";
	ADV: "he/Lexeme/ADV";
	AUX: "he/Lexeme/AUX";
	CCONJ: "he/Lexeme/CCONJ";
	DET: "he/Lexeme/DET";
	INTJ: "he/Lexeme/INTJ";
	NOUN: "he/Lexeme/NOUN";
	NUM: "he/Lexeme/NUM";
	PART: "he/Lexeme/PART";
	PRON: "he/Lexeme/PRON";
	PROPN: "he/Lexeme/PROPN";
	PUNCT: "he/Lexeme/PUNCT";
	SCONJ: "he/Lexeme/SCONJ";
	SYM: "he/Lexeme/SYM";
	VERB: "he/Lexeme/VERB";
}
interface HeRouteKeyLocution extends NonLocutionKinds {
	ADJ: never;
	ADP: never;
	ADV: "he/Locution/ADV";
	CCONJ: never;
	DET: never;
	INTJ: "he/Locution/INTJ";
	NOUN: never;
	NUM: never;
	PRON: never;
	SCONJ: never;
	VERB: never;
}
interface HeRouteKeyMorpheme extends NonMorphemeKinds {
	Circumfix: "he/Morpheme/Circumfix";
	Duplifix: "he/Morpheme/Duplifix";
	Ending: never;
	Infix: "he/Morpheme/Infix";
	Interfix: "he/Morpheme/Interfix";
	Prefix: "he/Morpheme/Prefix";
	Root: "he/Morpheme/Root";
	Suffix: "he/Morpheme/Suffix";
	Suffixoid: "he/Morpheme/Suffixoid";
	Transfix: "he/Morpheme/Transfix";
}
interface HeRouteKeySaying extends NonSayingKinds {
	Saying: "he/Saying/Saying";
}
export interface RouteKeyGrid {
	Foreign: HeRouteKeyForeign;
	Lexeme: HeRouteKeyLexeme;
	Locution: HeRouteKeyLocution;
	Morpheme: HeRouteKeyMorpheme;
	Saying: HeRouteKeySaying;
}
export type HeLemmaRoute =
	| { language: "he"; family: "Foreign"; kind: "Foreign" }
	| { language: "he"; family: "Lexeme"; kind: "ADJ" }
	| { language: "he"; family: "Lexeme"; kind: "ADP" }
	| { language: "he"; family: "Lexeme"; kind: "ADV" }
	| { language: "he"; family: "Lexeme"; kind: "AUX" }
	| { language: "he"; family: "Lexeme"; kind: "CCONJ" }
	| { language: "he"; family: "Lexeme"; kind: "DET" }
	| { language: "he"; family: "Lexeme"; kind: "INTJ" }
	| { language: "he"; family: "Lexeme"; kind: "NOUN" }
	| { language: "he"; family: "Lexeme"; kind: "NUM" }
	| { language: "he"; family: "Lexeme"; kind: "PART" }
	| { language: "he"; family: "Lexeme"; kind: "PRON" }
	| { language: "he"; family: "Lexeme"; kind: "PROPN" }
	| { language: "he"; family: "Lexeme"; kind: "PUNCT" }
	| { language: "he"; family: "Lexeme"; kind: "SCONJ" }
	| { language: "he"; family: "Lexeme"; kind: "SYM" }
	| { language: "he"; family: "Lexeme"; kind: "VERB" }
	| { language: "he"; family: "Locution"; kind: "ADV" }
	| { language: "he"; family: "Locution"; kind: "INTJ" }
	| { language: "he"; family: "Morpheme"; kind: "Circumfix" }
	| { language: "he"; family: "Morpheme"; kind: "Duplifix" }
	| { language: "he"; family: "Morpheme"; kind: "Infix" }
	| { language: "he"; family: "Morpheme"; kind: "Interfix" }
	| { language: "he"; family: "Morpheme"; kind: "Prefix" }
	| { language: "he"; family: "Morpheme"; kind: "Root" }
	| { language: "he"; family: "Morpheme"; kind: "Suffix" }
	| { language: "he"; family: "Morpheme"; kind: "Suffixoid" }
	| { language: "he"; family: "Morpheme"; kind: "Transfix" }
	| { language: "he"; family: "Saying"; kind: "Saying" };
export type HeUnitRoute =
	| { language: "he"; family: "Foreign"; kind: "Foreign"; unitKind: UnitKind }
	| { language: "he"; family: "Lexeme"; kind: "ADJ"; unitKind: UnitKind }
	| { language: "he"; family: "Lexeme"; kind: "ADP"; unitKind: UnitKind }
	| { language: "he"; family: "Lexeme"; kind: "ADV"; unitKind: UnitKind }
	| { language: "he"; family: "Lexeme"; kind: "AUX"; unitKind: UnitKind }
	| { language: "he"; family: "Lexeme"; kind: "CCONJ"; unitKind: UnitKind }
	| { language: "he"; family: "Lexeme"; kind: "DET"; unitKind: UnitKind }
	| { language: "he"; family: "Lexeme"; kind: "INTJ"; unitKind: UnitKind }
	| { language: "he"; family: "Lexeme"; kind: "NOUN"; unitKind: UnitKind }
	| { language: "he"; family: "Lexeme"; kind: "NUM"; unitKind: UnitKind }
	| { language: "he"; family: "Lexeme"; kind: "PART"; unitKind: UnitKind }
	| { language: "he"; family: "Lexeme"; kind: "PRON"; unitKind: UnitKind }
	| { language: "he"; family: "Lexeme"; kind: "PROPN"; unitKind: UnitKind }
	| { language: "he"; family: "Lexeme"; kind: "PUNCT"; unitKind: UnitKind }
	| { language: "he"; family: "Lexeme"; kind: "SCONJ"; unitKind: UnitKind }
	| { language: "he"; family: "Lexeme"; kind: "SYM"; unitKind: UnitKind }
	| { language: "he"; family: "Lexeme"; kind: "VERB"; unitKind: UnitKind }
	| { language: "he"; family: "Locution"; kind: "ADV"; unitKind: UnitKind }
	| { language: "he"; family: "Locution"; kind: "INTJ"; unitKind: UnitKind }
	| {
			language: "he";
			family: "Morpheme";
			kind: "Circumfix";
			unitKind: UnitKind;
	  }
	| {
			language: "he";
			family: "Morpheme";
			kind: "Duplifix";
			unitKind: UnitKind;
	  }
	| { language: "he"; family: "Morpheme"; kind: "Infix"; unitKind: UnitKind }
	| {
			language: "he";
			family: "Morpheme";
			kind: "Interfix";
			unitKind: UnitKind;
	  }
	| { language: "he"; family: "Morpheme"; kind: "Prefix"; unitKind: UnitKind }
	| { language: "he"; family: "Morpheme"; kind: "Root"; unitKind: UnitKind }
	| { language: "he"; family: "Morpheme"; kind: "Suffix"; unitKind: UnitKind }
	| {
			language: "he";
			family: "Morpheme";
			kind: "Suffixoid";
			unitKind: UnitKind;
	  }
	| {
			language: "he";
			family: "Morpheme";
			kind: "Transfix";
			unitKind: UnitKind;
	  }
	| { language: "he"; family: "Saying"; kind: "Saying"; unitKind: UnitKind };
