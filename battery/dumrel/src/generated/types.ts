// Generated from canonical Dumrel Zod schemas. Run bun run generate.
import type * as Dumling from "dumling/types";
export type KnowledgeSettings = {
	transcription?: boolean | undefined;
	definition?: boolean | undefined;
	valency?: boolean | undefined;
	source?: boolean | undefined;
	locutionType?: boolean | undefined;
	sayingType?: boolean | undefined;
	formulaRole?: boolean | undefined;
	translations?:
		| { en?: boolean | undefined; ru?: boolean | undefined }
		| undefined;
	semanticRelations?:
		| {
				synonym?: boolean | undefined;
				nearSynonym?: boolean | undefined;
				antonym?: boolean | undefined;
				nearAntonym?: boolean | undefined;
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
	definition?: null | undefined;
	valency?: null | undefined;
	source?: null | undefined;
	locutionType?: null | undefined;
	sayingType?: null | undefined;
	formulaRole?: null | undefined;
	translations?: { en?: null | undefined; ru?: null | undefined } | undefined;
	semanticRelations?:
		| {
				synonym?: null | undefined;
				nearSynonym?: null | undefined;
				antonym?: null | undefined;
				nearAntonym?: null | undefined;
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
	| "hypernym"
	| "holonym"
	| "endonym";
export type TranslationLanguage = "en" | "ru";
export type TranslationPieceKind = "Text" | "Preposition" | "Slot";
export type TranslationPiece = { kind: TranslationPieceKind; text: string };
export type Translation = Array<TranslationPiece>;
export type LinkTarget = Dumling.Lemma | UnitShadow;
export type Breakdown = {
	constituents?: Array<BreakdownPiece> | undefined;
	morphemes?: Array<BreakdownPiece> | undefined;
};
export type BreakdownPart = "constituents" | "morphemes";
export type BreakdownPiece = {
	letters: string;
	target?: LinkTarget | undefined;
};
export type PendingSemanticRelation = {
	relation: DirectSemanticRelation;
	target: UnitShadow;
};
export type SemanticRelations =
	| { targetKind: "reading"; synonym?: Array<Dumling.Reading> | undefined }
	| {
			targetKind?: "lemma" | undefined;
			synonym?: Array<Dumling.Lemma> | undefined;
			nearSynonym?: Array<Dumling.Lemma> | undefined;
			antonym?: Array<Dumling.Lemma> | undefined;
			nearAntonym?: Array<Dumling.Lemma> | undefined;
			hypernym?: Array<Dumling.Lemma> | undefined;
			holonym?: Array<Dumling.Lemma> | undefined;
			endonym?: Array<Dumling.Lemma> | undefined;
	  };
export type ReadingKnowledge = {
	transcription?: string | undefined;
	definition?: string | undefined;
	translations?:
		| {
				en?: Array<Translation> | undefined;
				ru?: Array<Translation> | undefined;
		  }
		| undefined;
	breakdown?: Breakdown | undefined;
	semanticRelations?: SemanticRelations | undefined;
	valency?: Array<ValencyPattern> | undefined;
	source?: Source | undefined;
	locutionType?: LocutionType | undefined;
	sayingType?: SayingType | undefined;
	formulaRole?: FormulaRole | undefined;
};
export type KnowledgeChange =
	| {
			kind: "Contribute" | "Correct";
			aspect: "transcription" | "definition";
			value: string;
	  }
	| { kind: "Retract"; aspect: "transcription" | "definition" }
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
			relation: "synonym";
			targetKind: "reading";
			value: Array<Dumling.Reading>;
	  }
	| {
			kind: "Contribute" | "Correct";
			aspect: "semanticRelations";
			relation: DirectSemanticRelation;
			targetKind?: "lemma" | undefined;
			value: Array<Dumling.Lemma>;
	  }
	| {
			kind: "Retract";
			aspect: "semanticRelations";
			relation: "synonym";
			targetKind: "reading";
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
			value: Array<ValencyPattern>;
	  }
	| {
			kind: "Retract";
			aspect: "valency";
			pattern?: ValencyPattern | undefined;
	  }
	| { kind: "Contribute" | "Correct"; aspect: "source"; value: Source }
	| { kind: "Retract"; aspect: "source" }
	| {
			kind: "Contribute" | "Correct";
			aspect: "breakdown";
			part: BreakdownPart;
			value: Array<BreakdownPiece>;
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
	| {
			kind: "Retract";
			aspect: "locutionType" | "sayingType" | "formulaRole";
	  };
export type SemanticRelation =
	| "synonym"
	| "nearSynonym"
	| "antonym"
	| "nearAntonym"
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
			governedCase: GovernedCase;
	  }
	| {
			kind: "Adverbial";
			standIn:
				| "Irgendwo"
				| "Irgendwohin"
				| "Irgendwie"
				| "IrgendwieLange"
				| "IrgendwieViel";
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
			standIn:
				| "Ergens"
				| "ErgensNaartoe"
				| "OpEenManier"
				| "Zolang"
				| "Zoveel";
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
export type ValencyComplement =
	| { kind: "Case"; governedCase: "Nom" | "Acc" | "Dat" | "Gen" }
	| {
			kind: "Preposition";
			preposition: Dumling.Lemma<"de", "Lexeme", "ADP">;
			governedCase: GovernedCase;
	  }
	| {
			kind: "Adverbial";
			standIn:
				| "Irgendwo"
				| "Irgendwohin"
				| "Irgendwie"
				| "IrgendwieLange"
				| "IrgendwieViel";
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
	  }
	| { kind: "Subject" }
	| { kind: "DirectObject" }
	| { kind: "Preposition"; preposition: Dumling.Lemma<"he", "Lexeme", "ADP"> }
	| { kind: "Subject" }
	| { kind: "DirectObject" }
	| { kind: "IndirectObject" }
	| { kind: "Preposition"; preposition: Dumling.Lemma<"en", "Lexeme", "ADP"> }
	| {
			kind: "Reflexive";
			preposition?: Dumling.Lemma<"en", "Lexeme", "ADP"> | undefined;
	  }
	| { kind: "Subject" }
	| { kind: "DirectObject" }
	| { kind: "IndirectObject" }
	| { kind: "Preposition"; preposition: Dumling.Lemma<"nl", "Lexeme", "ADP"> }
	| {
			kind: "Adverbial";
			standIn:
				| "Ergens"
				| "ErgensNaartoe"
				| "OpEenManier"
				| "Zolang"
				| "Zoveel";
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
export type ValencyPattern = Array<ValencyComplement>;
type GovernmentRelation = "governs" | "governedBy";
export type GovernmentProjection = {
	source: Dumling.Reading;
	relation: GovernmentRelation;
	target: Dumling.Lemma | Dumling.Reading;
	governedCase: GovernedCase | null;
	provenance: "direct" | "inferred";
};
type ParticipleMeaning = "Verbal" | "Drifted";
export type Source = {
	target: LinkTarget;
	meaning?: ParticipleMeaning | undefined;
};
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
	| "preteritePlur"
	| "present1"
	| "present2"
	| "present3"
	| "pastParticiple"
	| "subjunctivePast";
export type ParadigmProvenance = "Produced" | "Authored" | "Attested";
export type ParadigmChange =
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
			reading: Dumling.Reading;
			variants: Array<string>;
	  }
	| { kind: "Retract"; dimension: DimensionId; variant: string };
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
