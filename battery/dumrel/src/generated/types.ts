// Generated from canonical Dumrel Zod schemas. Run bun run generate.
import type * as Dumling from "dumling/types";
export type KnowledgeSettings = {
	transcription?: boolean | undefined;
	displayForm?: boolean | undefined;
	definition?: boolean | undefined;
	valency?: boolean | undefined;
	source?: boolean | undefined;
	locutionType?: boolean | undefined;
	sayingType?: boolean | undefined;
	formulaRole?: boolean | undefined;
	register?: boolean | undefined;
	attitude?: boolean | undefined;
	variety?: boolean | undefined;
	stratum?: boolean | undefined;
	keigo?: boolean | undefined;
	translations?:
		| { en?: boolean | undefined; ru?: boolean | undefined }
		| undefined;
	semanticRelations?:
		| {
				synonym?: boolean | undefined;
				nearSynonym?: boolean | undefined;
				antonym?: boolean | undefined;
				nearAntonym?: boolean | undefined;
				converse?: boolean | undefined;
				causativeOf?: boolean | undefined;
				baseVerbOf?: boolean | undefined;
				passiveOf?: boolean | undefined;
				activeOf?: boolean | undefined;
				hypernym?: boolean | undefined;
				hyponym?: boolean | undefined;
				meronym?: boolean | undefined;
				holonym?: boolean | undefined;
				endonym?: boolean | undefined;
				exonym?: boolean | undefined;
		  }
		| undefined;
};
export type KnowledgeRequestMask = {
	transcription?: null | undefined;
	displayForm?: null | undefined;
	definition?: null | undefined;
	valency?: null | undefined;
	source?: null | undefined;
	locutionType?: null | undefined;
	sayingType?: null | undefined;
	formulaRole?: null | undefined;
	register?: null | undefined;
	attitude?: null | undefined;
	variety?: null | undefined;
	stratum?: null | undefined;
	keigo?: null | undefined;
	translations?: { en?: null | undefined; ru?: null | undefined } | undefined;
	semanticRelations?:
		| {
				synonym?: null | undefined;
				nearSynonym?: null | undefined;
				antonym?: null | undefined;
				nearAntonym?: null | undefined;
				converse?: null | undefined;
				causativeOf?: null | undefined;
				baseVerbOf?: null | undefined;
				passiveOf?: null | undefined;
				activeOf?: null | undefined;
				hypernym?: null | undefined;
				hyponym?: null | undefined;
				meronym?: null | undefined;
				holonym?: null | undefined;
				endonym?: null | undefined;
				exonym?: null | undefined;
		  }
		| undefined;
};
export type KnowledgeSelectionInput = {
	route: Dumling.LemmaRoute;
	settings?: KnowledgeSettings | undefined;
};
export type DirectSemanticRelation =
	| "synonym"
	| "nearSynonym"
	| "antonym"
	| "nearAntonym"
	| "converse"
	| "causativeOf"
	| "passiveOf"
	| "hypernym"
	| "holonym"
	| "endonym";
export type TranslationLanguage = "en" | "ru";
export type TranslationPieceKind = "Text" | "Preposition" | "Slot";
export type TranslationPiece = { kind: TranslationPieceKind; text: string };
export type Translation = Array<TranslationPiece>;
export type BreakdownPart = "constituents" | "morphemes";
export type SemanticRelation =
	| "synonym"
	| "nearSynonym"
	| "antonym"
	| "nearAntonym"
	| "converse"
	| "causativeOf"
	| "baseVerbOf"
	| "passiveOf"
	| "activeOf"
	| "hypernym"
	| "hyponym"
	| "meronym"
	| "holonym"
	| "endonym"
	| "exonym";
export type SemanticRelationProjection = {
	source: Dumling.Reading;
	relation: SemanticRelation;
	target: Dumling.Lemma | Dumling.Reading;
	provenance: "direct" | "inferred";
};
export type GovernedCase = "Acc" | "Dat" | "Gen";
export type GermanValencyComplement =
	| { kind: "Case"; governedCase: "Nom" | "Acc" | "Dat" | "Gen" }
	| {
			kind: "Preposition";
			preposition: Dumling.Lemma<"de", "Lexeme", "ADP">;
			governedCase: "Acc" | "Dat" | "Gen";
	  }
	| {
			kind: "Adverbial";
			standIn: "Place" | "Direction" | "Manner" | "Duration" | "Measure";
	  }
	| { kind: "Predicative"; marker: "None" | "Als" | "Für" }
	| {
			kind: "Clause";
			form: "ZuInfinitive" | "BareInfinitive" | "Dass" | "Ob" | "W";
			preposition?: Dumling.Lemma<"de", "Lexeme", "ADP"> | undefined;
	  }
	| {
			kind: "Reflexive";
			governedCase: "Acc" | "Dat";
			preposition?: Dumling.Lemma<"de", "Lexeme", "ADP"> | undefined;
	  };
export type HebrewValencyComplement =
	| { kind: "Subject" }
	| { kind: "DirectObject" }
	| {
			kind: "Preposition";
			preposition: Dumling.Lemma<"he", "Lexeme", "ADP">;
	  };
export type EnglishValencyComplement =
	| { kind: "Subject" }
	| { kind: "DirectObject" }
	| { kind: "IndirectObject" }
	| { kind: "Preposition"; preposition: Dumling.Lemma<"en", "Lexeme", "ADP"> }
	| {
			kind: "Reflexive";
			preposition?: Dumling.Lemma<"en", "Lexeme", "ADP"> | undefined;
	  };
export type DutchValencyComplement =
	| { kind: "Subject" }
	| { kind: "DirectObject" }
	| { kind: "IndirectObject" }
	| { kind: "Preposition"; preposition: Dumling.Lemma<"nl", "Lexeme", "ADP"> }
	| {
			kind: "Adverbial";
			standIn: "Place" | "Direction" | "Manner" | "Duration" | "Measure";
	  }
	| { kind: "Predicative"; marker: "None" | "Als" | "Voor" }
	| {
			kind: "Clause";
			form: "TeInfinitive" | "BareInfinitive" | "Dat" | "Of" | "W";
			preposition?: Dumling.Lemma<"nl", "Lexeme", "ADP"> | undefined;
	  }
	| {
			kind: "Reflexive";
			preposition?: Dumling.Lemma<"nl", "Lexeme", "ADP"> | undefined;
	  };
type GovernmentRelation = "governs" | "governedBy";
export type GovernmentProjection = {
	source: Dumling.Reading;
	relation: GovernmentRelation;
	target: Dumling.Lemma | Dumling.Reading;
	governedCase: GovernedCase | null;
	provenance: "direct" | "inferred";
};
type ParticipleMeaning = "Verbal" | "Drifted";
export type SourceProjection =
	| {
			source: Dumling.Reading;
			relation: "source";
			target: LinkTarget;
			meaning?: ParticipleMeaning | undefined;
			provenance: "direct";
	  }
	| {
			source: Dumling.Lemma;
			relation: "participialAdjective";
			target: Dumling.Reading;
			provenance: "inferred";
	  };
export type PluralPattern =
	| "NoEnding"
	| "UmlautOnly"
	| "E"
	| "UmlautE"
	| "Er"
	| "UmlautEr"
	| "En"
	| "S"
	| "Other";
export type ConjugationClass = "Strong" | "Weak" | "Mixed";
export type DimensionId =
	| "plural"
	| "preterite"
	| "present1"
	| "present2"
	| "present3"
	| "pastParticiple"
	| "subjunctivePast"
	| "preteritePlur";
export type ParadigmProvenance = "Produced" | "Authored" | "Attested";
export type LocutionType = "Idiom" | "Collocation";
type SayingType = {
	type: "Proverb" | "WingedWord";
	attribution?: string | undefined;
};
type FormulaRole =
	| "Greeting"
	| "Farewell"
	| "Thanks"
	| "Apology"
	| "Sympathy"
	| "Request"
	| "Acknowledgment"
	| "Refusal"
	| "Reaction"
	| "Initiation"
	| "Transition";
export type Register =
	| "Vulgar"
	| "Slang"
	| "Colloquial"
	| "Neutral"
	| "Formal"
	| "Literary"
	| "Archaic";
export type Attitude =
	| "Pejorative"
	| "Jocular"
	| "Euphemistic"
	| "Affectionate";
export type Variety =
	| "DE"
	| "AT"
	| "CH"
	| "NL"
	| "BE"
	| "US"
	| "GB"
	| "AU"
	| "MSA"
	| "Classical"
	| "EGY"
	| "LEV"
	| "GLF"
	| "MAG"
	| "Yleiskieli"
	| "Puhekieli"
	| "StadinSlangi"
	| "Tokyo"
	| "Kansai";
export type LexicalStratum = "Wago" | "Kango" | "Gairaigo" | "Hybrid";
export type KeigoLevel =
	| "Plain"
	| "Polite"
	| "Honorific"
	| "Humble"
	| "PoliteHumble";
export type PendingCoreFeaturesFilter = {
	gender?: string | undefined;
	hasSepPrefix?: (string | boolean) | undefined;
};
type DeUnitShadow =
	| {
			language: "de";
			canonicalForm: string;
			family: "Foreign";
			kind: "Foreign";
	  }
	| { language: "de"; canonicalForm: string; family: "Lexeme"; kind: "ADJ" }
	| { language: "de"; canonicalForm: string; family: "Lexeme"; kind: "ADP" }
	| { language: "de"; canonicalForm: string; family: "Lexeme"; kind: "ADV" }
	| { language: "de"; canonicalForm: string; family: "Lexeme"; kind: "AUX" }
	| { language: "de"; canonicalForm: string; family: "Lexeme"; kind: "CCONJ" }
	| { language: "de"; canonicalForm: string; family: "Lexeme"; kind: "DET" }
	| { language: "de"; canonicalForm: string; family: "Lexeme"; kind: "INTJ" }
	| { language: "de"; canonicalForm: string; family: "Lexeme"; kind: "NOUN" }
	| { language: "de"; canonicalForm: string; family: "Lexeme"; kind: "NUM" }
	| { language: "de"; canonicalForm: string; family: "Lexeme"; kind: "PART" }
	| { language: "de"; canonicalForm: string; family: "Lexeme"; kind: "PRON" }
	| { language: "de"; canonicalForm: string; family: "Lexeme"; kind: "PROPN" }
	| { language: "de"; canonicalForm: string; family: "Lexeme"; kind: "PUNCT" }
	| { language: "de"; canonicalForm: string; family: "Lexeme"; kind: "SCONJ" }
	| { language: "de"; canonicalForm: string; family: "Lexeme"; kind: "SYM" }
	| { language: "de"; canonicalForm: string; family: "Lexeme"; kind: "VERB" }
	| { language: "de"; canonicalForm: string; family: "Locution"; kind: "ADJ" }
	| { language: "de"; canonicalForm: string; family: "Locution"; kind: "ADP" }
	| { language: "de"; canonicalForm: string; family: "Locution"; kind: "ADV" }
	| {
			language: "de";
			canonicalForm: string;
			family: "Locution";
			kind: "CCONJ";
	  }
	| { language: "de"; canonicalForm: string; family: "Locution"; kind: "DET" }
	| {
			language: "de";
			canonicalForm: string;
			family: "Locution";
			kind: "INTJ";
	  }
	| {
			language: "de";
			canonicalForm: string;
			family: "Locution";
			kind: "NOUN";
	  }
	| { language: "de"; canonicalForm: string; family: "Locution"; kind: "NUM" }
	| {
			language: "de";
			canonicalForm: string;
			family: "Locution";
			kind: "PRON";
	  }
	| {
			language: "de";
			canonicalForm: string;
			family: "Locution";
			kind: "SCONJ";
	  }
	| {
			language: "de";
			canonicalForm: string;
			family: "Locution";
			kind: "VERB";
	  }
	| {
			language: "de";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Circumfix";
	  }
	| {
			language: "de";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Duplifix";
	  }
	| {
			language: "de";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Ending";
	  }
	| {
			language: "de";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Infix";
	  }
	| {
			language: "de";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Interfix";
	  }
	| {
			language: "de";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Prefix";
	  }
	| {
			language: "de";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Root";
	  }
	| {
			language: "de";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Suffix";
	  }
	| {
			language: "de";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Suffixoid";
	  }
	| {
			language: "de";
			canonicalForm: string;
			family: "Saying";
			kind: "Saying";
	  };
type EnUnitShadow =
	| {
			language: "en";
			canonicalForm: string;
			family: "Foreign";
			kind: "Foreign";
	  }
	| { language: "en"; canonicalForm: string; family: "Lexeme"; kind: "ADJ" }
	| { language: "en"; canonicalForm: string; family: "Lexeme"; kind: "ADP" }
	| { language: "en"; canonicalForm: string; family: "Lexeme"; kind: "ADV" }
	| { language: "en"; canonicalForm: string; family: "Lexeme"; kind: "AUX" }
	| { language: "en"; canonicalForm: string; family: "Lexeme"; kind: "CCONJ" }
	| { language: "en"; canonicalForm: string; family: "Lexeme"; kind: "DET" }
	| { language: "en"; canonicalForm: string; family: "Lexeme"; kind: "INTJ" }
	| { language: "en"; canonicalForm: string; family: "Lexeme"; kind: "NOUN" }
	| { language: "en"; canonicalForm: string; family: "Lexeme"; kind: "NUM" }
	| { language: "en"; canonicalForm: string; family: "Lexeme"; kind: "PART" }
	| { language: "en"; canonicalForm: string; family: "Lexeme"; kind: "PRON" }
	| { language: "en"; canonicalForm: string; family: "Lexeme"; kind: "PROPN" }
	| { language: "en"; canonicalForm: string; family: "Lexeme"; kind: "PUNCT" }
	| { language: "en"; canonicalForm: string; family: "Lexeme"; kind: "SCONJ" }
	| { language: "en"; canonicalForm: string; family: "Lexeme"; kind: "SYM" }
	| { language: "en"; canonicalForm: string; family: "Lexeme"; kind: "VERB" }
	| { language: "en"; canonicalForm: string; family: "Locution"; kind: "ADP" }
	| { language: "en"; canonicalForm: string; family: "Locution"; kind: "ADV" }
	| {
			language: "en";
			canonicalForm: string;
			family: "Locution";
			kind: "INTJ";
	  }
	| {
			language: "en";
			canonicalForm: string;
			family: "Locution";
			kind: "NOUN";
	  }
	| {
			language: "en";
			canonicalForm: string;
			family: "Locution";
			kind: "SCONJ";
	  }
	| {
			language: "en";
			canonicalForm: string;
			family: "Locution";
			kind: "VERB";
	  }
	| {
			language: "en";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Circumfix";
	  }
	| {
			language: "en";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Duplifix";
	  }
	| {
			language: "en";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Infix";
	  }
	| {
			language: "en";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Interfix";
	  }
	| {
			language: "en";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Prefix";
	  }
	| {
			language: "en";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Root";
	  }
	| {
			language: "en";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Suffix";
	  }
	| {
			language: "en";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Suffixoid";
	  }
	| {
			language: "en";
			canonicalForm: string;
			family: "Saying";
			kind: "Saying";
	  };
type HeUnitShadow =
	| {
			language: "he";
			canonicalForm: string;
			family: "Foreign";
			kind: "Foreign";
	  }
	| { language: "he"; canonicalForm: string; family: "Lexeme"; kind: "ADJ" }
	| { language: "he"; canonicalForm: string; family: "Lexeme"; kind: "ADP" }
	| { language: "he"; canonicalForm: string; family: "Lexeme"; kind: "ADV" }
	| { language: "he"; canonicalForm: string; family: "Lexeme"; kind: "AUX" }
	| { language: "he"; canonicalForm: string; family: "Lexeme"; kind: "CCONJ" }
	| { language: "he"; canonicalForm: string; family: "Lexeme"; kind: "DET" }
	| { language: "he"; canonicalForm: string; family: "Lexeme"; kind: "INTJ" }
	| { language: "he"; canonicalForm: string; family: "Lexeme"; kind: "NOUN" }
	| { language: "he"; canonicalForm: string; family: "Lexeme"; kind: "NUM" }
	| { language: "he"; canonicalForm: string; family: "Lexeme"; kind: "PART" }
	| { language: "he"; canonicalForm: string; family: "Lexeme"; kind: "PRON" }
	| { language: "he"; canonicalForm: string; family: "Lexeme"; kind: "PROPN" }
	| { language: "he"; canonicalForm: string; family: "Lexeme"; kind: "PUNCT" }
	| { language: "he"; canonicalForm: string; family: "Lexeme"; kind: "SCONJ" }
	| { language: "he"; canonicalForm: string; family: "Lexeme"; kind: "SYM" }
	| { language: "he"; canonicalForm: string; family: "Lexeme"; kind: "VERB" }
	| { language: "he"; canonicalForm: string; family: "Locution"; kind: "ADV" }
	| {
			language: "he";
			canonicalForm: string;
			family: "Locution";
			kind: "INTJ";
	  }
	| {
			language: "he";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Circumfix";
	  }
	| {
			language: "he";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Duplifix";
	  }
	| {
			language: "he";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Infix";
	  }
	| {
			language: "he";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Interfix";
	  }
	| {
			language: "he";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Prefix";
	  }
	| {
			language: "he";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Root";
	  }
	| {
			language: "he";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Suffix";
	  }
	| {
			language: "he";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Suffixoid";
	  }
	| {
			language: "he";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Transfix";
	  }
	| {
			language: "he";
			canonicalForm: string;
			family: "Saying";
			kind: "Saying";
	  };
type NlUnitShadow =
	| {
			language: "nl";
			canonicalForm: string;
			family: "Foreign";
			kind: "Foreign";
	  }
	| { language: "nl"; canonicalForm: string; family: "Lexeme"; kind: "ADJ" }
	| { language: "nl"; canonicalForm: string; family: "Lexeme"; kind: "ADP" }
	| { language: "nl"; canonicalForm: string; family: "Lexeme"; kind: "ADV" }
	| { language: "nl"; canonicalForm: string; family: "Lexeme"; kind: "AUX" }
	| { language: "nl"; canonicalForm: string; family: "Lexeme"; kind: "CCONJ" }
	| { language: "nl"; canonicalForm: string; family: "Lexeme"; kind: "DET" }
	| { language: "nl"; canonicalForm: string; family: "Lexeme"; kind: "INTJ" }
	| { language: "nl"; canonicalForm: string; family: "Lexeme"; kind: "NOUN" }
	| { language: "nl"; canonicalForm: string; family: "Lexeme"; kind: "NUM" }
	| { language: "nl"; canonicalForm: string; family: "Lexeme"; kind: "PART" }
	| { language: "nl"; canonicalForm: string; family: "Lexeme"; kind: "PRON" }
	| { language: "nl"; canonicalForm: string; family: "Lexeme"; kind: "PROPN" }
	| { language: "nl"; canonicalForm: string; family: "Lexeme"; kind: "PUNCT" }
	| { language: "nl"; canonicalForm: string; family: "Lexeme"; kind: "SCONJ" }
	| { language: "nl"; canonicalForm: string; family: "Lexeme"; kind: "SYM" }
	| { language: "nl"; canonicalForm: string; family: "Lexeme"; kind: "VERB" }
	| { language: "nl"; canonicalForm: string; family: "Locution"; kind: "ADJ" }
	| { language: "nl"; canonicalForm: string; family: "Locution"; kind: "ADP" }
	| { language: "nl"; canonicalForm: string; family: "Locution"; kind: "ADV" }
	| {
			language: "nl";
			canonicalForm: string;
			family: "Locution";
			kind: "CCONJ";
	  }
	| { language: "nl"; canonicalForm: string; family: "Locution"; kind: "DET" }
	| {
			language: "nl";
			canonicalForm: string;
			family: "Locution";
			kind: "INTJ";
	  }
	| {
			language: "nl";
			canonicalForm: string;
			family: "Locution";
			kind: "NOUN";
	  }
	| { language: "nl"; canonicalForm: string; family: "Locution"; kind: "NUM" }
	| {
			language: "nl";
			canonicalForm: string;
			family: "Locution";
			kind: "PRON";
	  }
	| {
			language: "nl";
			canonicalForm: string;
			family: "Locution";
			kind: "SCONJ";
	  }
	| {
			language: "nl";
			canonicalForm: string;
			family: "Locution";
			kind: "VERB";
	  }
	| {
			language: "nl";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Circumfix";
	  }
	| {
			language: "nl";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Duplifix";
	  }
	| {
			language: "nl";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Ending";
	  }
	| {
			language: "nl";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Infix";
	  }
	| {
			language: "nl";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Interfix";
	  }
	| {
			language: "nl";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Prefix";
	  }
	| {
			language: "nl";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Root";
	  }
	| {
			language: "nl";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Suffix";
	  }
	| {
			language: "nl";
			canonicalForm: string;
			family: "Morpheme";
			kind: "Suffixoid";
	  }
	| {
			language: "nl";
			canonicalForm: string;
			family: "Saying";
			kind: "Saying";
	  };
type UnitShadowMap = {
	de: DeUnitShadow;
	en: EnUnitShadow;
	he: HeUnitShadow;
	nl: NlUnitShadow;
};
export type UnitShadow<L extends Dumling.Language = Dumling.Language> = {
	[P in L]: UnitShadowMap[P];
}[L];
type LinkTargetMap = {
	de: Dumling.Lemma<"de"> | UnitShadow<"de">;
	en: Dumling.Lemma<"en"> | UnitShadow<"en">;
	he: Dumling.Lemma<"he"> | UnitShadow<"he">;
	nl: Dumling.Lemma<"nl"> | UnitShadow<"nl">;
};
export type LinkTarget<L extends Dumling.Language = Dumling.Language> = {
	[P in L]: LinkTargetMap[P];
}[L];
type ValencyComplementMap = {
	de: GermanValencyComplement;
	en: EnglishValencyComplement;
	he: HebrewValencyComplement;
	nl: DutchValencyComplement;
};
export type ValencyComplement<L extends Dumling.Language = Dumling.Language> = {
	[P in L]: ValencyComplementMap[P];
}[L];
export type ValencyPattern<L extends Dumling.Language = Dumling.Language> =
	Array<ValencyComplement<L>>;
export type BreakdownPiece<L extends Dumling.Language = Dumling.Language> =
	| { letters: string; target?: LinkTarget<L> | undefined }
	| {
			letters: string;
			parts: [LinkTarget<L>, LinkTarget<L>, ...Array<LinkTarget<L>>];
	  };
export type Breakdown<L extends Dumling.Language = Dumling.Language> = {
	constituents?: Array<BreakdownPiece<L>> | undefined;
	morphemes?: Array<BreakdownPiece<L>> | undefined;
	headPieceIndex?: (number | null) | undefined;
};
export type PendingSemanticRelation<
	L extends Dumling.Language = Dumling.Language,
> = {
	relation: DirectSemanticRelation;
	target: UnitShadow<L>;
	coreFeaturesFilter?: PendingCoreFeaturesFilter | undefined;
	displayFormHint?: string | undefined;
	senseGlossHint?: string | undefined;
	rejectedReadingKeys?: Array<string> | undefined;
};
export type Source<L extends Dumling.Language = Dumling.Language> = {
	target: LinkTarget<L>;
	meaning?: ParticipleMeaning | undefined;
};
export type SemanticRelations<L extends Dumling.Language = Dumling.Language> =
	| {
			targetKind: "reading";
			synonym?: Array<Dumling.Reading<L>> | undefined;
			nearSynonym?: Array<Dumling.Reading<L>> | undefined;
			antonym?: Array<Dumling.Reading<L>> | undefined;
			nearAntonym?: Array<Dumling.Reading<L>> | undefined;
			converse?: Array<Dumling.Reading<L>> | undefined;
			causativeOf?: Array<Dumling.Reading<L>> | undefined;
			passiveOf?: Array<Dumling.Reading<L>> | undefined;
			hypernym?: Array<Dumling.Reading<L>> | undefined;
			holonym?: Array<Dumling.Reading<L>> | undefined;
			endonym?: Array<Dumling.Lemma<L>> | undefined;
	  }
	| {
			targetKind: "mixed";
			synonym?: Array<Dumling.Lemma<L> | Dumling.Reading<L>> | undefined;
			nearSynonym?:
				| Array<Dumling.Lemma<L> | Dumling.Reading<L>>
				| undefined;
			antonym?: Array<Dumling.Lemma<L> | Dumling.Reading<L>> | undefined;
			nearAntonym?:
				| Array<Dumling.Lemma<L> | Dumling.Reading<L>>
				| undefined;
			converse?: Array<Dumling.Lemma<L> | Dumling.Reading<L>> | undefined;
			causativeOf?:
				| Array<Dumling.Lemma<L> | Dumling.Reading<L>>
				| undefined;
			passiveOf?:
				| Array<Dumling.Lemma<L> | Dumling.Reading<L>>
				| undefined;
			hypernym?: Array<Dumling.Lemma<L> | Dumling.Reading<L>> | undefined;
			holonym?: Array<Dumling.Lemma<L> | Dumling.Reading<L>> | undefined;
			endonym?: Array<Dumling.Lemma<L>> | undefined;
	  }
	| {
			targetKind?: "lemma" | undefined;
			synonym?: Array<Dumling.Lemma<L>> | undefined;
			nearSynonym?: Array<Dumling.Lemma<L>> | undefined;
			antonym?: Array<Dumling.Lemma<L>> | undefined;
			nearAntonym?: Array<Dumling.Lemma<L>> | undefined;
			converse?: Array<Dumling.Lemma<L>> | undefined;
			causativeOf?: Array<Dumling.Lemma<L>> | undefined;
			passiveOf?: Array<Dumling.Lemma<L>> | undefined;
			hypernym?: Array<Dumling.Lemma<L>> | undefined;
			holonym?: Array<Dumling.Lemma<L>> | undefined;
			endonym?: Array<Dumling.Lemma<L>> | undefined;
	  };
export type ReadingKnowledge<L extends Dumling.Language = Dumling.Language> = {
	transcription?: string | undefined;
	displayForm?: string | undefined;
	definition?: string | undefined;
	translations?:
		| {
				en?: Array<Translation> | undefined;
				ru?: Array<Translation> | undefined;
		  }
		| undefined;
	breakdown?: Breakdown<L> | undefined;
	semanticRelations?: SemanticRelations<L> | undefined;
	valency?: Array<ValencyPattern<L>> | undefined;
	source?: Source<L> | undefined;
	locutionType?: LocutionType | undefined;
	sayingType?: SayingType | undefined;
	formulaRole?: FormulaRole | undefined;
	register?: Register | undefined;
	attitude?: Attitude | undefined;
	variety?: Array<Variety> | undefined;
	stratum?: LexicalStratum | undefined;
	keigo?: KeigoLevel | undefined;
};
export type KnowledgeChange<L extends Dumling.Language = Dumling.Language> =
	| {
			kind: "Contribute" | "Correct";
			aspect: "transcription" | "displayForm" | "definition";
			value: string;
	  }
	| {
			kind: "Retract";
			aspect: "transcription" | "displayForm" | "definition";
	  }
	| {
			kind: "Contribute" | "Correct";
			aspect: "translations";
			language: TranslationLanguage;
			value: Array<Translation>;
	  }
	| { kind: "Retract"; aspect: "translations"; language: TranslationLanguage }
	| {
			kind: "Contribute" | "Correct";
			aspect: "semanticRelations";
			relation:
				| "synonym"
				| "nearSynonym"
				| "antonym"
				| "nearAntonym"
				| "converse"
				| "causativeOf"
				| "passiveOf"
				| "hypernym"
				| "holonym";
			targetKind: "reading";
			value: Array<Dumling.Reading<L>>;
	  }
	| {
			kind: "Contribute" | "Correct";
			aspect: "semanticRelations";
			relation:
				| "synonym"
				| "nearSynonym"
				| "antonym"
				| "nearAntonym"
				| "converse"
				| "causativeOf"
				| "passiveOf"
				| "hypernym"
				| "holonym";
			targetKind: "mixed";
			value: Array<Dumling.Lemma<L> | Dumling.Reading<L>>;
	  }
	| {
			kind: "Contribute" | "Correct";
			aspect: "semanticRelations";
			relation: DirectSemanticRelation;
			targetKind?: "lemma" | undefined;
			value: Array<Dumling.Lemma<L>>;
	  }
	| {
			kind: "Retract";
			aspect: "semanticRelations";
			relation:
				| "synonym"
				| "nearSynonym"
				| "antonym"
				| "nearAntonym"
				| "converse"
				| "causativeOf"
				| "passiveOf"
				| "hypernym"
				| "holonym";
			targetKind: "reading";
	  }
	| {
			kind: "Retract";
			aspect: "semanticRelations";
			relation:
				| "synonym"
				| "nearSynonym"
				| "antonym"
				| "nearAntonym"
				| "converse"
				| "causativeOf"
				| "passiveOf"
				| "hypernym"
				| "holonym";
			targetKind: "mixed";
	  }
	| {
			kind: "Retract";
			aspect: "semanticRelations";
			relation: DirectSemanticRelation;
			targetKind?: "lemma" | undefined;
	  }
	| {
			kind: "Contribute" | "Correct";
			aspect: "valency";
			value: Array<ValencyPattern<L>>;
	  }
	| {
			kind: "Retract";
			aspect: "valency";
			pattern?: ValencyPattern<L> | undefined;
	  }
	| { kind: "Contribute" | "Correct"; aspect: "source"; value: Source<L> }
	| { kind: "Retract"; aspect: "source" }
	| {
			kind: "Contribute" | "Correct";
			aspect: "breakdown";
			part: BreakdownPart;
			value: Array<BreakdownPiece<L>>;
			headPieceIndex?: (number | null) | undefined;
	  }
	| { kind: "Retract"; aspect: "breakdown"; part: BreakdownPart }
	| {
			kind: "Contribute" | "Correct";
			aspect: "locutionType";
			value: LocutionType;
	  }
	| {
			kind: "Contribute" | "Correct";
			aspect: "sayingType";
			value: SayingType;
	  }
	| {
			kind: "Contribute" | "Correct";
			aspect: "formulaRole";
			value: FormulaRole;
	  }
	| { kind: "Contribute" | "Correct"; aspect: "register"; value: Register }
	| { kind: "Contribute" | "Correct"; aspect: "attitude"; value: Attitude }
	| {
			kind: "Contribute" | "Correct";
			aspect: "variety";
			value: Array<Variety>;
	  }
	| {
			kind: "Contribute" | "Correct";
			aspect: "stratum";
			value: LexicalStratum;
	  }
	| { kind: "Contribute" | "Correct"; aspect: "keigo"; value: KeigoLevel }
	| {
			kind: "Retract";
			aspect:
				| "locutionType"
				| "sayingType"
				| "formulaRole"
				| "register"
				| "attitude"
				| "variety"
				| "stratum"
				| "keigo";
	  };
export type ParadigmChange<L extends Dumling.Language = Dumling.Language> =
	| {
			kind: "Contribute";
			dimension: DimensionId;
			value: string;
			provenance: ParadigmProvenance;
	  }
	| {
			kind: "Correct";
			dimension: DimensionId;
			variant: string;
			value: string;
	  }
	| {
			kind: "License" | "Unlicense";
			dimension: DimensionId;
			reading: Dumling.Reading<L>;
			variants: Array<string>;
	  }
	| { kind: "Retract"; dimension: DimensionId; variant: string };
