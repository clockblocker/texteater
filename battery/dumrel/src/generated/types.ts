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
	route:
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
		| { language: "de"; family: "Saying"; kind: "Saying" }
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
		| { language: "en"; family: "Saying"; kind: "Saying" }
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
		| { language: "he"; family: "Saying"; kind: "Saying" }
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
export type UnitShadow =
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
	  }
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
	  }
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
	  }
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
export type LinkTarget =
	| (
			| Dumling.Lemma<"de", "Foreign", "Foreign">
			| Dumling.Lemma<"de", "Lexeme", "ADJ">
			| Dumling.Lemma<"de", "Lexeme", "ADP">
			| Dumling.Lemma<"de", "Lexeme", "ADV">
			| Dumling.Lemma<"de", "Lexeme", "AUX">
			| Dumling.Lemma<"de", "Lexeme", "CCONJ">
			| Dumling.Lemma<"de", "Lexeme", "DET">
			| Dumling.Lemma<"de", "Lexeme", "INTJ">
			| Dumling.Lemma<"de", "Lexeme", "NOUN">
			| Dumling.Lemma<"de", "Lexeme", "NUM">
			| Dumling.Lemma<"de", "Lexeme", "PART">
			| Dumling.Lemma<"de", "Lexeme", "PRON">
			| Dumling.Lemma<"de", "Lexeme", "PROPN">
			| Dumling.Lemma<"de", "Lexeme", "PUNCT">
			| Dumling.Lemma<"de", "Lexeme", "SCONJ">
			| Dumling.Lemma<"de", "Lexeme", "SYM">
			| Dumling.Lemma<"de", "Lexeme", "VERB">
			| Dumling.Lemma<"de", "Locution", "ADJ">
			| Dumling.Lemma<"de", "Locution", "ADP">
			| Dumling.Lemma<"de", "Locution", "ADV">
			| Dumling.Lemma<"de", "Locution", "CCONJ">
			| Dumling.Lemma<"de", "Locution", "DET">
			| Dumling.Lemma<"de", "Locution", "INTJ">
			| Dumling.Lemma<"de", "Locution", "NOUN">
			| Dumling.Lemma<"de", "Locution", "NUM">
			| Dumling.Lemma<"de", "Locution", "PRON">
			| Dumling.Lemma<"de", "Locution", "SCONJ">
			| Dumling.Lemma<"de", "Locution", "VERB">
			| Dumling.Lemma<"de", "Morpheme", "Circumfix">
			| Dumling.Lemma<"de", "Morpheme", "Duplifix">
			| Dumling.Lemma<"de", "Morpheme", "Ending">
			| Dumling.Lemma<"de", "Morpheme", "Infix">
			| Dumling.Lemma<"de", "Morpheme", "Interfix">
			| Dumling.Lemma<"de", "Morpheme", "Prefix">
			| Dumling.Lemma<"de", "Morpheme", "Root">
			| Dumling.Lemma<"de", "Morpheme", "Suffix">
			| Dumling.Lemma<"de", "Morpheme", "Suffixoid">
			| Dumling.Lemma<"de", "Saying", "Saying">
			| Dumling.Lemma<"en", "Foreign", "Foreign">
			| Dumling.Lemma<"en", "Lexeme", "ADJ">
			| Dumling.Lemma<"en", "Lexeme", "ADP">
			| Dumling.Lemma<"en", "Lexeme", "ADV">
			| Dumling.Lemma<"en", "Lexeme", "AUX">
			| Dumling.Lemma<"en", "Lexeme", "CCONJ">
			| Dumling.Lemma<"en", "Lexeme", "DET">
			| Dumling.Lemma<"en", "Lexeme", "INTJ">
			| Dumling.Lemma<"en", "Lexeme", "NOUN">
			| Dumling.Lemma<"en", "Lexeme", "NUM">
			| Dumling.Lemma<"en", "Lexeme", "PART">
			| Dumling.Lemma<"en", "Lexeme", "PRON">
			| Dumling.Lemma<"en", "Lexeme", "PROPN">
			| Dumling.Lemma<"en", "Lexeme", "PUNCT">
			| Dumling.Lemma<"en", "Lexeme", "SCONJ">
			| Dumling.Lemma<"en", "Lexeme", "SYM">
			| Dumling.Lemma<"en", "Lexeme", "VERB">
			| Dumling.Lemma<"en", "Locution", "ADP">
			| Dumling.Lemma<"en", "Locution", "ADV">
			| Dumling.Lemma<"en", "Locution", "INTJ">
			| Dumling.Lemma<"en", "Locution", "NOUN">
			| Dumling.Lemma<"en", "Locution", "SCONJ">
			| Dumling.Lemma<"en", "Locution", "VERB">
			| Dumling.Lemma<"en", "Morpheme", "Circumfix">
			| Dumling.Lemma<"en", "Morpheme", "Duplifix">
			| Dumling.Lemma<"en", "Morpheme", "Infix">
			| Dumling.Lemma<"en", "Morpheme", "Interfix">
			| Dumling.Lemma<"en", "Morpheme", "Prefix">
			| Dumling.Lemma<"en", "Morpheme", "Root">
			| Dumling.Lemma<"en", "Morpheme", "Suffix">
			| Dumling.Lemma<"en", "Morpheme", "Suffixoid">
			| Dumling.Lemma<"en", "Saying", "Saying">
			| Dumling.Lemma<"he", "Foreign", "Foreign">
			| Dumling.Lemma<"he", "Lexeme", "ADJ">
			| Dumling.Lemma<"he", "Lexeme", "ADP">
			| Dumling.Lemma<"he", "Lexeme", "ADV">
			| Dumling.Lemma<"he", "Lexeme", "AUX">
			| Dumling.Lemma<"he", "Lexeme", "CCONJ">
			| Dumling.Lemma<"he", "Lexeme", "DET">
			| Dumling.Lemma<"he", "Lexeme", "INTJ">
			| Dumling.Lemma<"he", "Lexeme", "NOUN">
			| Dumling.Lemma<"he", "Lexeme", "NUM">
			| Dumling.Lemma<"he", "Lexeme", "PART">
			| Dumling.Lemma<"he", "Lexeme", "PRON">
			| Dumling.Lemma<"he", "Lexeme", "PROPN">
			| Dumling.Lemma<"he", "Lexeme", "PUNCT">
			| Dumling.Lemma<"he", "Lexeme", "SCONJ">
			| Dumling.Lemma<"he", "Lexeme", "SYM">
			| Dumling.Lemma<"he", "Lexeme", "VERB">
			| Dumling.Lemma<"he", "Locution", "ADV">
			| Dumling.Lemma<"he", "Locution", "INTJ">
			| Dumling.Lemma<"he", "Morpheme", "Circumfix">
			| Dumling.Lemma<"he", "Morpheme", "Duplifix">
			| Dumling.Lemma<"he", "Morpheme", "Infix">
			| Dumling.Lemma<"he", "Morpheme", "Interfix">
			| Dumling.Lemma<"he", "Morpheme", "Prefix">
			| Dumling.Lemma<"he", "Morpheme", "Root">
			| Dumling.Lemma<"he", "Morpheme", "Suffix">
			| Dumling.Lemma<"he", "Morpheme", "Suffixoid">
			| Dumling.Lemma<"he", "Morpheme", "Transfix">
			| Dumling.Lemma<"he", "Saying", "Saying">
			| Dumling.Lemma<"nl", "Foreign", "Foreign">
			| Dumling.Lemma<"nl", "Lexeme", "ADJ">
			| Dumling.Lemma<"nl", "Lexeme", "ADP">
			| Dumling.Lemma<"nl", "Lexeme", "ADV">
			| Dumling.Lemma<"nl", "Lexeme", "AUX">
			| Dumling.Lemma<"nl", "Lexeme", "CCONJ">
			| Dumling.Lemma<"nl", "Lexeme", "DET">
			| Dumling.Lemma<"nl", "Lexeme", "INTJ">
			| Dumling.Lemma<"nl", "Lexeme", "NOUN">
			| Dumling.Lemma<"nl", "Lexeme", "NUM">
			| Dumling.Lemma<"nl", "Lexeme", "PART">
			| Dumling.Lemma<"nl", "Lexeme", "PRON">
			| Dumling.Lemma<"nl", "Lexeme", "PROPN">
			| Dumling.Lemma<"nl", "Lexeme", "PUNCT">
			| Dumling.Lemma<"nl", "Lexeme", "SCONJ">
			| Dumling.Lemma<"nl", "Lexeme", "SYM">
			| Dumling.Lemma<"nl", "Lexeme", "VERB">
			| Dumling.Lemma<"nl", "Locution", "ADJ">
			| Dumling.Lemma<"nl", "Locution", "ADP">
			| Dumling.Lemma<"nl", "Locution", "ADV">
			| Dumling.Lemma<"nl", "Locution", "CCONJ">
			| Dumling.Lemma<"nl", "Locution", "DET">
			| Dumling.Lemma<"nl", "Locution", "INTJ">
			| Dumling.Lemma<"nl", "Locution", "NOUN">
			| Dumling.Lemma<"nl", "Locution", "NUM">
			| Dumling.Lemma<"nl", "Locution", "PRON">
			| Dumling.Lemma<"nl", "Locution", "SCONJ">
			| Dumling.Lemma<"nl", "Locution", "VERB">
			| Dumling.Lemma<"nl", "Morpheme", "Circumfix">
			| Dumling.Lemma<"nl", "Morpheme", "Duplifix">
			| Dumling.Lemma<"nl", "Morpheme", "Ending">
			| Dumling.Lemma<"nl", "Morpheme", "Infix">
			| Dumling.Lemma<"nl", "Morpheme", "Interfix">
			| Dumling.Lemma<"nl", "Morpheme", "Prefix">
			| Dumling.Lemma<"nl", "Morpheme", "Root">
			| Dumling.Lemma<"nl", "Morpheme", "Suffix">
			| Dumling.Lemma<"nl", "Morpheme", "Suffixoid">
			| Dumling.Lemma<"nl", "Saying", "Saying">
	  )
	| UnitShadow;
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
	| {
			targetKind: "reading";
			synonym?:
				| Array<
						| Dumling.Reading<"de", "Foreign", "Foreign">
						| Dumling.Reading<"de", "Lexeme", "ADJ">
						| Dumling.Reading<"de", "Lexeme", "ADP">
						| Dumling.Reading<"de", "Lexeme", "ADV">
						| Dumling.Reading<"de", "Lexeme", "AUX">
						| Dumling.Reading<"de", "Lexeme", "CCONJ">
						| Dumling.Reading<"de", "Lexeme", "DET">
						| Dumling.Reading<"de", "Lexeme", "INTJ">
						| Dumling.Reading<"de", "Lexeme", "NOUN">
						| Dumling.Reading<"de", "Lexeme", "NUM">
						| Dumling.Reading<"de", "Lexeme", "PART">
						| Dumling.Reading<"de", "Lexeme", "PRON">
						| Dumling.Reading<"de", "Lexeme", "PROPN">
						| Dumling.Reading<"de", "Lexeme", "PUNCT">
						| Dumling.Reading<"de", "Lexeme", "SCONJ">
						| Dumling.Reading<"de", "Lexeme", "SYM">
						| Dumling.Reading<"de", "Lexeme", "VERB">
						| Dumling.Reading<"de", "Locution", "ADJ">
						| Dumling.Reading<"de", "Locution", "ADP">
						| Dumling.Reading<"de", "Locution", "ADV">
						| Dumling.Reading<"de", "Locution", "CCONJ">
						| Dumling.Reading<"de", "Locution", "DET">
						| Dumling.Reading<"de", "Locution", "INTJ">
						| Dumling.Reading<"de", "Locution", "NOUN">
						| Dumling.Reading<"de", "Locution", "NUM">
						| Dumling.Reading<"de", "Locution", "PRON">
						| Dumling.Reading<"de", "Locution", "SCONJ">
						| Dumling.Reading<"de", "Locution", "VERB">
						| Dumling.Reading<"de", "Morpheme", "Circumfix">
						| Dumling.Reading<"de", "Morpheme", "Duplifix">
						| Dumling.Reading<"de", "Morpheme", "Ending">
						| Dumling.Reading<"de", "Morpheme", "Infix">
						| Dumling.Reading<"de", "Morpheme", "Interfix">
						| Dumling.Reading<"de", "Morpheme", "Prefix">
						| Dumling.Reading<"de", "Morpheme", "Root">
						| Dumling.Reading<"de", "Morpheme", "Suffix">
						| Dumling.Reading<"de", "Morpheme", "Suffixoid">
						| Dumling.Reading<"de", "Saying", "Saying">
						| Dumling.Reading<"en", "Foreign", "Foreign">
						| Dumling.Reading<"en", "Lexeme", "ADJ">
						| Dumling.Reading<"en", "Lexeme", "ADP">
						| Dumling.Reading<"en", "Lexeme", "ADV">
						| Dumling.Reading<"en", "Lexeme", "AUX">
						| Dumling.Reading<"en", "Lexeme", "CCONJ">
						| Dumling.Reading<"en", "Lexeme", "DET">
						| Dumling.Reading<"en", "Lexeme", "INTJ">
						| Dumling.Reading<"en", "Lexeme", "NOUN">
						| Dumling.Reading<"en", "Lexeme", "NUM">
						| Dumling.Reading<"en", "Lexeme", "PART">
						| Dumling.Reading<"en", "Lexeme", "PRON">
						| Dumling.Reading<"en", "Lexeme", "PROPN">
						| Dumling.Reading<"en", "Lexeme", "PUNCT">
						| Dumling.Reading<"en", "Lexeme", "SCONJ">
						| Dumling.Reading<"en", "Lexeme", "SYM">
						| Dumling.Reading<"en", "Lexeme", "VERB">
						| Dumling.Reading<"en", "Locution", "ADP">
						| Dumling.Reading<"en", "Locution", "ADV">
						| Dumling.Reading<"en", "Locution", "INTJ">
						| Dumling.Reading<"en", "Locution", "NOUN">
						| Dumling.Reading<"en", "Locution", "SCONJ">
						| Dumling.Reading<"en", "Locution", "VERB">
						| Dumling.Reading<"en", "Morpheme", "Circumfix">
						| Dumling.Reading<"en", "Morpheme", "Duplifix">
						| Dumling.Reading<"en", "Morpheme", "Infix">
						| Dumling.Reading<"en", "Morpheme", "Interfix">
						| Dumling.Reading<"en", "Morpheme", "Prefix">
						| Dumling.Reading<"en", "Morpheme", "Root">
						| Dumling.Reading<"en", "Morpheme", "Suffix">
						| Dumling.Reading<"en", "Morpheme", "Suffixoid">
						| Dumling.Reading<"en", "Saying", "Saying">
						| Dumling.Reading<"he", "Foreign", "Foreign">
						| Dumling.Reading<"he", "Lexeme", "ADJ">
						| Dumling.Reading<"he", "Lexeme", "ADP">
						| Dumling.Reading<"he", "Lexeme", "ADV">
						| Dumling.Reading<"he", "Lexeme", "AUX">
						| Dumling.Reading<"he", "Lexeme", "CCONJ">
						| Dumling.Reading<"he", "Lexeme", "DET">
						| Dumling.Reading<"he", "Lexeme", "INTJ">
						| Dumling.Reading<"he", "Lexeme", "NOUN">
						| Dumling.Reading<"he", "Lexeme", "NUM">
						| Dumling.Reading<"he", "Lexeme", "PART">
						| Dumling.Reading<"he", "Lexeme", "PRON">
						| Dumling.Reading<"he", "Lexeme", "PROPN">
						| Dumling.Reading<"he", "Lexeme", "PUNCT">
						| Dumling.Reading<"he", "Lexeme", "SCONJ">
						| Dumling.Reading<"he", "Lexeme", "SYM">
						| Dumling.Reading<"he", "Lexeme", "VERB">
						| Dumling.Reading<"he", "Locution", "ADV">
						| Dumling.Reading<"he", "Locution", "INTJ">
						| Dumling.Reading<"he", "Morpheme", "Circumfix">
						| Dumling.Reading<"he", "Morpheme", "Duplifix">
						| Dumling.Reading<"he", "Morpheme", "Infix">
						| Dumling.Reading<"he", "Morpheme", "Interfix">
						| Dumling.Reading<"he", "Morpheme", "Prefix">
						| Dumling.Reading<"he", "Morpheme", "Root">
						| Dumling.Reading<"he", "Morpheme", "Suffix">
						| Dumling.Reading<"he", "Morpheme", "Suffixoid">
						| Dumling.Reading<"he", "Morpheme", "Transfix">
						| Dumling.Reading<"he", "Saying", "Saying">
						| Dumling.Reading<"nl", "Foreign", "Foreign">
						| Dumling.Reading<"nl", "Lexeme", "ADJ">
						| Dumling.Reading<"nl", "Lexeme", "ADP">
						| Dumling.Reading<"nl", "Lexeme", "ADV">
						| Dumling.Reading<"nl", "Lexeme", "AUX">
						| Dumling.Reading<"nl", "Lexeme", "CCONJ">
						| Dumling.Reading<"nl", "Lexeme", "DET">
						| Dumling.Reading<"nl", "Lexeme", "INTJ">
						| Dumling.Reading<"nl", "Lexeme", "NOUN">
						| Dumling.Reading<"nl", "Lexeme", "NUM">
						| Dumling.Reading<"nl", "Lexeme", "PART">
						| Dumling.Reading<"nl", "Lexeme", "PRON">
						| Dumling.Reading<"nl", "Lexeme", "PROPN">
						| Dumling.Reading<"nl", "Lexeme", "PUNCT">
						| Dumling.Reading<"nl", "Lexeme", "SCONJ">
						| Dumling.Reading<"nl", "Lexeme", "SYM">
						| Dumling.Reading<"nl", "Lexeme", "VERB">
						| Dumling.Reading<"nl", "Locution", "ADJ">
						| Dumling.Reading<"nl", "Locution", "ADP">
						| Dumling.Reading<"nl", "Locution", "ADV">
						| Dumling.Reading<"nl", "Locution", "CCONJ">
						| Dumling.Reading<"nl", "Locution", "DET">
						| Dumling.Reading<"nl", "Locution", "INTJ">
						| Dumling.Reading<"nl", "Locution", "NOUN">
						| Dumling.Reading<"nl", "Locution", "NUM">
						| Dumling.Reading<"nl", "Locution", "PRON">
						| Dumling.Reading<"nl", "Locution", "SCONJ">
						| Dumling.Reading<"nl", "Locution", "VERB">
						| Dumling.Reading<"nl", "Morpheme", "Circumfix">
						| Dumling.Reading<"nl", "Morpheme", "Duplifix">
						| Dumling.Reading<"nl", "Morpheme", "Ending">
						| Dumling.Reading<"nl", "Morpheme", "Infix">
						| Dumling.Reading<"nl", "Morpheme", "Interfix">
						| Dumling.Reading<"nl", "Morpheme", "Prefix">
						| Dumling.Reading<"nl", "Morpheme", "Root">
						| Dumling.Reading<"nl", "Morpheme", "Suffix">
						| Dumling.Reading<"nl", "Morpheme", "Suffixoid">
						| Dumling.Reading<"nl", "Saying", "Saying">
				  >
				| undefined;
	  }
	| {
			targetKind?: "lemma" | undefined;
			synonym?:
				| Array<
						| Dumling.Lemma<"de", "Foreign", "Foreign">
						| Dumling.Lemma<"de", "Lexeme", "ADJ">
						| Dumling.Lemma<"de", "Lexeme", "ADP">
						| Dumling.Lemma<"de", "Lexeme", "ADV">
						| Dumling.Lemma<"de", "Lexeme", "AUX">
						| Dumling.Lemma<"de", "Lexeme", "CCONJ">
						| Dumling.Lemma<"de", "Lexeme", "DET">
						| Dumling.Lemma<"de", "Lexeme", "INTJ">
						| Dumling.Lemma<"de", "Lexeme", "NOUN">
						| Dumling.Lemma<"de", "Lexeme", "NUM">
						| Dumling.Lemma<"de", "Lexeme", "PART">
						| Dumling.Lemma<"de", "Lexeme", "PRON">
						| Dumling.Lemma<"de", "Lexeme", "PROPN">
						| Dumling.Lemma<"de", "Lexeme", "PUNCT">
						| Dumling.Lemma<"de", "Lexeme", "SCONJ">
						| Dumling.Lemma<"de", "Lexeme", "SYM">
						| Dumling.Lemma<"de", "Lexeme", "VERB">
						| Dumling.Lemma<"de", "Locution", "ADJ">
						| Dumling.Lemma<"de", "Locution", "ADP">
						| Dumling.Lemma<"de", "Locution", "ADV">
						| Dumling.Lemma<"de", "Locution", "CCONJ">
						| Dumling.Lemma<"de", "Locution", "DET">
						| Dumling.Lemma<"de", "Locution", "INTJ">
						| Dumling.Lemma<"de", "Locution", "NOUN">
						| Dumling.Lemma<"de", "Locution", "NUM">
						| Dumling.Lemma<"de", "Locution", "PRON">
						| Dumling.Lemma<"de", "Locution", "SCONJ">
						| Dumling.Lemma<"de", "Locution", "VERB">
						| Dumling.Lemma<"de", "Morpheme", "Circumfix">
						| Dumling.Lemma<"de", "Morpheme", "Duplifix">
						| Dumling.Lemma<"de", "Morpheme", "Ending">
						| Dumling.Lemma<"de", "Morpheme", "Infix">
						| Dumling.Lemma<"de", "Morpheme", "Interfix">
						| Dumling.Lemma<"de", "Morpheme", "Prefix">
						| Dumling.Lemma<"de", "Morpheme", "Root">
						| Dumling.Lemma<"de", "Morpheme", "Suffix">
						| Dumling.Lemma<"de", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"de", "Saying", "Saying">
						| Dumling.Lemma<"en", "Foreign", "Foreign">
						| Dumling.Lemma<"en", "Lexeme", "ADJ">
						| Dumling.Lemma<"en", "Lexeme", "ADP">
						| Dumling.Lemma<"en", "Lexeme", "ADV">
						| Dumling.Lemma<"en", "Lexeme", "AUX">
						| Dumling.Lemma<"en", "Lexeme", "CCONJ">
						| Dumling.Lemma<"en", "Lexeme", "DET">
						| Dumling.Lemma<"en", "Lexeme", "INTJ">
						| Dumling.Lemma<"en", "Lexeme", "NOUN">
						| Dumling.Lemma<"en", "Lexeme", "NUM">
						| Dumling.Lemma<"en", "Lexeme", "PART">
						| Dumling.Lemma<"en", "Lexeme", "PRON">
						| Dumling.Lemma<"en", "Lexeme", "PROPN">
						| Dumling.Lemma<"en", "Lexeme", "PUNCT">
						| Dumling.Lemma<"en", "Lexeme", "SCONJ">
						| Dumling.Lemma<"en", "Lexeme", "SYM">
						| Dumling.Lemma<"en", "Lexeme", "VERB">
						| Dumling.Lemma<"en", "Locution", "ADP">
						| Dumling.Lemma<"en", "Locution", "ADV">
						| Dumling.Lemma<"en", "Locution", "INTJ">
						| Dumling.Lemma<"en", "Locution", "NOUN">
						| Dumling.Lemma<"en", "Locution", "SCONJ">
						| Dumling.Lemma<"en", "Locution", "VERB">
						| Dumling.Lemma<"en", "Morpheme", "Circumfix">
						| Dumling.Lemma<"en", "Morpheme", "Duplifix">
						| Dumling.Lemma<"en", "Morpheme", "Infix">
						| Dumling.Lemma<"en", "Morpheme", "Interfix">
						| Dumling.Lemma<"en", "Morpheme", "Prefix">
						| Dumling.Lemma<"en", "Morpheme", "Root">
						| Dumling.Lemma<"en", "Morpheme", "Suffix">
						| Dumling.Lemma<"en", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"en", "Saying", "Saying">
						| Dumling.Lemma<"he", "Foreign", "Foreign">
						| Dumling.Lemma<"he", "Lexeme", "ADJ">
						| Dumling.Lemma<"he", "Lexeme", "ADP">
						| Dumling.Lemma<"he", "Lexeme", "ADV">
						| Dumling.Lemma<"he", "Lexeme", "AUX">
						| Dumling.Lemma<"he", "Lexeme", "CCONJ">
						| Dumling.Lemma<"he", "Lexeme", "DET">
						| Dumling.Lemma<"he", "Lexeme", "INTJ">
						| Dumling.Lemma<"he", "Lexeme", "NOUN">
						| Dumling.Lemma<"he", "Lexeme", "NUM">
						| Dumling.Lemma<"he", "Lexeme", "PART">
						| Dumling.Lemma<"he", "Lexeme", "PRON">
						| Dumling.Lemma<"he", "Lexeme", "PROPN">
						| Dumling.Lemma<"he", "Lexeme", "PUNCT">
						| Dumling.Lemma<"he", "Lexeme", "SCONJ">
						| Dumling.Lemma<"he", "Lexeme", "SYM">
						| Dumling.Lemma<"he", "Lexeme", "VERB">
						| Dumling.Lemma<"he", "Locution", "ADV">
						| Dumling.Lemma<"he", "Locution", "INTJ">
						| Dumling.Lemma<"he", "Morpheme", "Circumfix">
						| Dumling.Lemma<"he", "Morpheme", "Duplifix">
						| Dumling.Lemma<"he", "Morpheme", "Infix">
						| Dumling.Lemma<"he", "Morpheme", "Interfix">
						| Dumling.Lemma<"he", "Morpheme", "Prefix">
						| Dumling.Lemma<"he", "Morpheme", "Root">
						| Dumling.Lemma<"he", "Morpheme", "Suffix">
						| Dumling.Lemma<"he", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"he", "Morpheme", "Transfix">
						| Dumling.Lemma<"he", "Saying", "Saying">
						| Dumling.Lemma<"nl", "Foreign", "Foreign">
						| Dumling.Lemma<"nl", "Lexeme", "ADJ">
						| Dumling.Lemma<"nl", "Lexeme", "ADP">
						| Dumling.Lemma<"nl", "Lexeme", "ADV">
						| Dumling.Lemma<"nl", "Lexeme", "AUX">
						| Dumling.Lemma<"nl", "Lexeme", "CCONJ">
						| Dumling.Lemma<"nl", "Lexeme", "DET">
						| Dumling.Lemma<"nl", "Lexeme", "INTJ">
						| Dumling.Lemma<"nl", "Lexeme", "NOUN">
						| Dumling.Lemma<"nl", "Lexeme", "NUM">
						| Dumling.Lemma<"nl", "Lexeme", "PART">
						| Dumling.Lemma<"nl", "Lexeme", "PRON">
						| Dumling.Lemma<"nl", "Lexeme", "PROPN">
						| Dumling.Lemma<"nl", "Lexeme", "PUNCT">
						| Dumling.Lemma<"nl", "Lexeme", "SCONJ">
						| Dumling.Lemma<"nl", "Lexeme", "SYM">
						| Dumling.Lemma<"nl", "Lexeme", "VERB">
						| Dumling.Lemma<"nl", "Locution", "ADJ">
						| Dumling.Lemma<"nl", "Locution", "ADP">
						| Dumling.Lemma<"nl", "Locution", "ADV">
						| Dumling.Lemma<"nl", "Locution", "CCONJ">
						| Dumling.Lemma<"nl", "Locution", "DET">
						| Dumling.Lemma<"nl", "Locution", "INTJ">
						| Dumling.Lemma<"nl", "Locution", "NOUN">
						| Dumling.Lemma<"nl", "Locution", "NUM">
						| Dumling.Lemma<"nl", "Locution", "PRON">
						| Dumling.Lemma<"nl", "Locution", "SCONJ">
						| Dumling.Lemma<"nl", "Locution", "VERB">
						| Dumling.Lemma<"nl", "Morpheme", "Circumfix">
						| Dumling.Lemma<"nl", "Morpheme", "Duplifix">
						| Dumling.Lemma<"nl", "Morpheme", "Ending">
						| Dumling.Lemma<"nl", "Morpheme", "Infix">
						| Dumling.Lemma<"nl", "Morpheme", "Interfix">
						| Dumling.Lemma<"nl", "Morpheme", "Prefix">
						| Dumling.Lemma<"nl", "Morpheme", "Root">
						| Dumling.Lemma<"nl", "Morpheme", "Suffix">
						| Dumling.Lemma<"nl", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"nl", "Saying", "Saying">
				  >
				| undefined;
			nearSynonym?:
				| Array<
						| Dumling.Lemma<"de", "Foreign", "Foreign">
						| Dumling.Lemma<"de", "Lexeme", "ADJ">
						| Dumling.Lemma<"de", "Lexeme", "ADP">
						| Dumling.Lemma<"de", "Lexeme", "ADV">
						| Dumling.Lemma<"de", "Lexeme", "AUX">
						| Dumling.Lemma<"de", "Lexeme", "CCONJ">
						| Dumling.Lemma<"de", "Lexeme", "DET">
						| Dumling.Lemma<"de", "Lexeme", "INTJ">
						| Dumling.Lemma<"de", "Lexeme", "NOUN">
						| Dumling.Lemma<"de", "Lexeme", "NUM">
						| Dumling.Lemma<"de", "Lexeme", "PART">
						| Dumling.Lemma<"de", "Lexeme", "PRON">
						| Dumling.Lemma<"de", "Lexeme", "PROPN">
						| Dumling.Lemma<"de", "Lexeme", "PUNCT">
						| Dumling.Lemma<"de", "Lexeme", "SCONJ">
						| Dumling.Lemma<"de", "Lexeme", "SYM">
						| Dumling.Lemma<"de", "Lexeme", "VERB">
						| Dumling.Lemma<"de", "Locution", "ADJ">
						| Dumling.Lemma<"de", "Locution", "ADP">
						| Dumling.Lemma<"de", "Locution", "ADV">
						| Dumling.Lemma<"de", "Locution", "CCONJ">
						| Dumling.Lemma<"de", "Locution", "DET">
						| Dumling.Lemma<"de", "Locution", "INTJ">
						| Dumling.Lemma<"de", "Locution", "NOUN">
						| Dumling.Lemma<"de", "Locution", "NUM">
						| Dumling.Lemma<"de", "Locution", "PRON">
						| Dumling.Lemma<"de", "Locution", "SCONJ">
						| Dumling.Lemma<"de", "Locution", "VERB">
						| Dumling.Lemma<"de", "Morpheme", "Circumfix">
						| Dumling.Lemma<"de", "Morpheme", "Duplifix">
						| Dumling.Lemma<"de", "Morpheme", "Ending">
						| Dumling.Lemma<"de", "Morpheme", "Infix">
						| Dumling.Lemma<"de", "Morpheme", "Interfix">
						| Dumling.Lemma<"de", "Morpheme", "Prefix">
						| Dumling.Lemma<"de", "Morpheme", "Root">
						| Dumling.Lemma<"de", "Morpheme", "Suffix">
						| Dumling.Lemma<"de", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"de", "Saying", "Saying">
						| Dumling.Lemma<"en", "Foreign", "Foreign">
						| Dumling.Lemma<"en", "Lexeme", "ADJ">
						| Dumling.Lemma<"en", "Lexeme", "ADP">
						| Dumling.Lemma<"en", "Lexeme", "ADV">
						| Dumling.Lemma<"en", "Lexeme", "AUX">
						| Dumling.Lemma<"en", "Lexeme", "CCONJ">
						| Dumling.Lemma<"en", "Lexeme", "DET">
						| Dumling.Lemma<"en", "Lexeme", "INTJ">
						| Dumling.Lemma<"en", "Lexeme", "NOUN">
						| Dumling.Lemma<"en", "Lexeme", "NUM">
						| Dumling.Lemma<"en", "Lexeme", "PART">
						| Dumling.Lemma<"en", "Lexeme", "PRON">
						| Dumling.Lemma<"en", "Lexeme", "PROPN">
						| Dumling.Lemma<"en", "Lexeme", "PUNCT">
						| Dumling.Lemma<"en", "Lexeme", "SCONJ">
						| Dumling.Lemma<"en", "Lexeme", "SYM">
						| Dumling.Lemma<"en", "Lexeme", "VERB">
						| Dumling.Lemma<"en", "Locution", "ADP">
						| Dumling.Lemma<"en", "Locution", "ADV">
						| Dumling.Lemma<"en", "Locution", "INTJ">
						| Dumling.Lemma<"en", "Locution", "NOUN">
						| Dumling.Lemma<"en", "Locution", "SCONJ">
						| Dumling.Lemma<"en", "Locution", "VERB">
						| Dumling.Lemma<"en", "Morpheme", "Circumfix">
						| Dumling.Lemma<"en", "Morpheme", "Duplifix">
						| Dumling.Lemma<"en", "Morpheme", "Infix">
						| Dumling.Lemma<"en", "Morpheme", "Interfix">
						| Dumling.Lemma<"en", "Morpheme", "Prefix">
						| Dumling.Lemma<"en", "Morpheme", "Root">
						| Dumling.Lemma<"en", "Morpheme", "Suffix">
						| Dumling.Lemma<"en", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"en", "Saying", "Saying">
						| Dumling.Lemma<"he", "Foreign", "Foreign">
						| Dumling.Lemma<"he", "Lexeme", "ADJ">
						| Dumling.Lemma<"he", "Lexeme", "ADP">
						| Dumling.Lemma<"he", "Lexeme", "ADV">
						| Dumling.Lemma<"he", "Lexeme", "AUX">
						| Dumling.Lemma<"he", "Lexeme", "CCONJ">
						| Dumling.Lemma<"he", "Lexeme", "DET">
						| Dumling.Lemma<"he", "Lexeme", "INTJ">
						| Dumling.Lemma<"he", "Lexeme", "NOUN">
						| Dumling.Lemma<"he", "Lexeme", "NUM">
						| Dumling.Lemma<"he", "Lexeme", "PART">
						| Dumling.Lemma<"he", "Lexeme", "PRON">
						| Dumling.Lemma<"he", "Lexeme", "PROPN">
						| Dumling.Lemma<"he", "Lexeme", "PUNCT">
						| Dumling.Lemma<"he", "Lexeme", "SCONJ">
						| Dumling.Lemma<"he", "Lexeme", "SYM">
						| Dumling.Lemma<"he", "Lexeme", "VERB">
						| Dumling.Lemma<"he", "Locution", "ADV">
						| Dumling.Lemma<"he", "Locution", "INTJ">
						| Dumling.Lemma<"he", "Morpheme", "Circumfix">
						| Dumling.Lemma<"he", "Morpheme", "Duplifix">
						| Dumling.Lemma<"he", "Morpheme", "Infix">
						| Dumling.Lemma<"he", "Morpheme", "Interfix">
						| Dumling.Lemma<"he", "Morpheme", "Prefix">
						| Dumling.Lemma<"he", "Morpheme", "Root">
						| Dumling.Lemma<"he", "Morpheme", "Suffix">
						| Dumling.Lemma<"he", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"he", "Morpheme", "Transfix">
						| Dumling.Lemma<"he", "Saying", "Saying">
						| Dumling.Lemma<"nl", "Foreign", "Foreign">
						| Dumling.Lemma<"nl", "Lexeme", "ADJ">
						| Dumling.Lemma<"nl", "Lexeme", "ADP">
						| Dumling.Lemma<"nl", "Lexeme", "ADV">
						| Dumling.Lemma<"nl", "Lexeme", "AUX">
						| Dumling.Lemma<"nl", "Lexeme", "CCONJ">
						| Dumling.Lemma<"nl", "Lexeme", "DET">
						| Dumling.Lemma<"nl", "Lexeme", "INTJ">
						| Dumling.Lemma<"nl", "Lexeme", "NOUN">
						| Dumling.Lemma<"nl", "Lexeme", "NUM">
						| Dumling.Lemma<"nl", "Lexeme", "PART">
						| Dumling.Lemma<"nl", "Lexeme", "PRON">
						| Dumling.Lemma<"nl", "Lexeme", "PROPN">
						| Dumling.Lemma<"nl", "Lexeme", "PUNCT">
						| Dumling.Lemma<"nl", "Lexeme", "SCONJ">
						| Dumling.Lemma<"nl", "Lexeme", "SYM">
						| Dumling.Lemma<"nl", "Lexeme", "VERB">
						| Dumling.Lemma<"nl", "Locution", "ADJ">
						| Dumling.Lemma<"nl", "Locution", "ADP">
						| Dumling.Lemma<"nl", "Locution", "ADV">
						| Dumling.Lemma<"nl", "Locution", "CCONJ">
						| Dumling.Lemma<"nl", "Locution", "DET">
						| Dumling.Lemma<"nl", "Locution", "INTJ">
						| Dumling.Lemma<"nl", "Locution", "NOUN">
						| Dumling.Lemma<"nl", "Locution", "NUM">
						| Dumling.Lemma<"nl", "Locution", "PRON">
						| Dumling.Lemma<"nl", "Locution", "SCONJ">
						| Dumling.Lemma<"nl", "Locution", "VERB">
						| Dumling.Lemma<"nl", "Morpheme", "Circumfix">
						| Dumling.Lemma<"nl", "Morpheme", "Duplifix">
						| Dumling.Lemma<"nl", "Morpheme", "Ending">
						| Dumling.Lemma<"nl", "Morpheme", "Infix">
						| Dumling.Lemma<"nl", "Morpheme", "Interfix">
						| Dumling.Lemma<"nl", "Morpheme", "Prefix">
						| Dumling.Lemma<"nl", "Morpheme", "Root">
						| Dumling.Lemma<"nl", "Morpheme", "Suffix">
						| Dumling.Lemma<"nl", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"nl", "Saying", "Saying">
				  >
				| undefined;
			antonym?:
				| Array<
						| Dumling.Lemma<"de", "Foreign", "Foreign">
						| Dumling.Lemma<"de", "Lexeme", "ADJ">
						| Dumling.Lemma<"de", "Lexeme", "ADP">
						| Dumling.Lemma<"de", "Lexeme", "ADV">
						| Dumling.Lemma<"de", "Lexeme", "AUX">
						| Dumling.Lemma<"de", "Lexeme", "CCONJ">
						| Dumling.Lemma<"de", "Lexeme", "DET">
						| Dumling.Lemma<"de", "Lexeme", "INTJ">
						| Dumling.Lemma<"de", "Lexeme", "NOUN">
						| Dumling.Lemma<"de", "Lexeme", "NUM">
						| Dumling.Lemma<"de", "Lexeme", "PART">
						| Dumling.Lemma<"de", "Lexeme", "PRON">
						| Dumling.Lemma<"de", "Lexeme", "PROPN">
						| Dumling.Lemma<"de", "Lexeme", "PUNCT">
						| Dumling.Lemma<"de", "Lexeme", "SCONJ">
						| Dumling.Lemma<"de", "Lexeme", "SYM">
						| Dumling.Lemma<"de", "Lexeme", "VERB">
						| Dumling.Lemma<"de", "Locution", "ADJ">
						| Dumling.Lemma<"de", "Locution", "ADP">
						| Dumling.Lemma<"de", "Locution", "ADV">
						| Dumling.Lemma<"de", "Locution", "CCONJ">
						| Dumling.Lemma<"de", "Locution", "DET">
						| Dumling.Lemma<"de", "Locution", "INTJ">
						| Dumling.Lemma<"de", "Locution", "NOUN">
						| Dumling.Lemma<"de", "Locution", "NUM">
						| Dumling.Lemma<"de", "Locution", "PRON">
						| Dumling.Lemma<"de", "Locution", "SCONJ">
						| Dumling.Lemma<"de", "Locution", "VERB">
						| Dumling.Lemma<"de", "Morpheme", "Circumfix">
						| Dumling.Lemma<"de", "Morpheme", "Duplifix">
						| Dumling.Lemma<"de", "Morpheme", "Ending">
						| Dumling.Lemma<"de", "Morpheme", "Infix">
						| Dumling.Lemma<"de", "Morpheme", "Interfix">
						| Dumling.Lemma<"de", "Morpheme", "Prefix">
						| Dumling.Lemma<"de", "Morpheme", "Root">
						| Dumling.Lemma<"de", "Morpheme", "Suffix">
						| Dumling.Lemma<"de", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"de", "Saying", "Saying">
						| Dumling.Lemma<"en", "Foreign", "Foreign">
						| Dumling.Lemma<"en", "Lexeme", "ADJ">
						| Dumling.Lemma<"en", "Lexeme", "ADP">
						| Dumling.Lemma<"en", "Lexeme", "ADV">
						| Dumling.Lemma<"en", "Lexeme", "AUX">
						| Dumling.Lemma<"en", "Lexeme", "CCONJ">
						| Dumling.Lemma<"en", "Lexeme", "DET">
						| Dumling.Lemma<"en", "Lexeme", "INTJ">
						| Dumling.Lemma<"en", "Lexeme", "NOUN">
						| Dumling.Lemma<"en", "Lexeme", "NUM">
						| Dumling.Lemma<"en", "Lexeme", "PART">
						| Dumling.Lemma<"en", "Lexeme", "PRON">
						| Dumling.Lemma<"en", "Lexeme", "PROPN">
						| Dumling.Lemma<"en", "Lexeme", "PUNCT">
						| Dumling.Lemma<"en", "Lexeme", "SCONJ">
						| Dumling.Lemma<"en", "Lexeme", "SYM">
						| Dumling.Lemma<"en", "Lexeme", "VERB">
						| Dumling.Lemma<"en", "Locution", "ADP">
						| Dumling.Lemma<"en", "Locution", "ADV">
						| Dumling.Lemma<"en", "Locution", "INTJ">
						| Dumling.Lemma<"en", "Locution", "NOUN">
						| Dumling.Lemma<"en", "Locution", "SCONJ">
						| Dumling.Lemma<"en", "Locution", "VERB">
						| Dumling.Lemma<"en", "Morpheme", "Circumfix">
						| Dumling.Lemma<"en", "Morpheme", "Duplifix">
						| Dumling.Lemma<"en", "Morpheme", "Infix">
						| Dumling.Lemma<"en", "Morpheme", "Interfix">
						| Dumling.Lemma<"en", "Morpheme", "Prefix">
						| Dumling.Lemma<"en", "Morpheme", "Root">
						| Dumling.Lemma<"en", "Morpheme", "Suffix">
						| Dumling.Lemma<"en", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"en", "Saying", "Saying">
						| Dumling.Lemma<"he", "Foreign", "Foreign">
						| Dumling.Lemma<"he", "Lexeme", "ADJ">
						| Dumling.Lemma<"he", "Lexeme", "ADP">
						| Dumling.Lemma<"he", "Lexeme", "ADV">
						| Dumling.Lemma<"he", "Lexeme", "AUX">
						| Dumling.Lemma<"he", "Lexeme", "CCONJ">
						| Dumling.Lemma<"he", "Lexeme", "DET">
						| Dumling.Lemma<"he", "Lexeme", "INTJ">
						| Dumling.Lemma<"he", "Lexeme", "NOUN">
						| Dumling.Lemma<"he", "Lexeme", "NUM">
						| Dumling.Lemma<"he", "Lexeme", "PART">
						| Dumling.Lemma<"he", "Lexeme", "PRON">
						| Dumling.Lemma<"he", "Lexeme", "PROPN">
						| Dumling.Lemma<"he", "Lexeme", "PUNCT">
						| Dumling.Lemma<"he", "Lexeme", "SCONJ">
						| Dumling.Lemma<"he", "Lexeme", "SYM">
						| Dumling.Lemma<"he", "Lexeme", "VERB">
						| Dumling.Lemma<"he", "Locution", "ADV">
						| Dumling.Lemma<"he", "Locution", "INTJ">
						| Dumling.Lemma<"he", "Morpheme", "Circumfix">
						| Dumling.Lemma<"he", "Morpheme", "Duplifix">
						| Dumling.Lemma<"he", "Morpheme", "Infix">
						| Dumling.Lemma<"he", "Morpheme", "Interfix">
						| Dumling.Lemma<"he", "Morpheme", "Prefix">
						| Dumling.Lemma<"he", "Morpheme", "Root">
						| Dumling.Lemma<"he", "Morpheme", "Suffix">
						| Dumling.Lemma<"he", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"he", "Morpheme", "Transfix">
						| Dumling.Lemma<"he", "Saying", "Saying">
						| Dumling.Lemma<"nl", "Foreign", "Foreign">
						| Dumling.Lemma<"nl", "Lexeme", "ADJ">
						| Dumling.Lemma<"nl", "Lexeme", "ADP">
						| Dumling.Lemma<"nl", "Lexeme", "ADV">
						| Dumling.Lemma<"nl", "Lexeme", "AUX">
						| Dumling.Lemma<"nl", "Lexeme", "CCONJ">
						| Dumling.Lemma<"nl", "Lexeme", "DET">
						| Dumling.Lemma<"nl", "Lexeme", "INTJ">
						| Dumling.Lemma<"nl", "Lexeme", "NOUN">
						| Dumling.Lemma<"nl", "Lexeme", "NUM">
						| Dumling.Lemma<"nl", "Lexeme", "PART">
						| Dumling.Lemma<"nl", "Lexeme", "PRON">
						| Dumling.Lemma<"nl", "Lexeme", "PROPN">
						| Dumling.Lemma<"nl", "Lexeme", "PUNCT">
						| Dumling.Lemma<"nl", "Lexeme", "SCONJ">
						| Dumling.Lemma<"nl", "Lexeme", "SYM">
						| Dumling.Lemma<"nl", "Lexeme", "VERB">
						| Dumling.Lemma<"nl", "Locution", "ADJ">
						| Dumling.Lemma<"nl", "Locution", "ADP">
						| Dumling.Lemma<"nl", "Locution", "ADV">
						| Dumling.Lemma<"nl", "Locution", "CCONJ">
						| Dumling.Lemma<"nl", "Locution", "DET">
						| Dumling.Lemma<"nl", "Locution", "INTJ">
						| Dumling.Lemma<"nl", "Locution", "NOUN">
						| Dumling.Lemma<"nl", "Locution", "NUM">
						| Dumling.Lemma<"nl", "Locution", "PRON">
						| Dumling.Lemma<"nl", "Locution", "SCONJ">
						| Dumling.Lemma<"nl", "Locution", "VERB">
						| Dumling.Lemma<"nl", "Morpheme", "Circumfix">
						| Dumling.Lemma<"nl", "Morpheme", "Duplifix">
						| Dumling.Lemma<"nl", "Morpheme", "Ending">
						| Dumling.Lemma<"nl", "Morpheme", "Infix">
						| Dumling.Lemma<"nl", "Morpheme", "Interfix">
						| Dumling.Lemma<"nl", "Morpheme", "Prefix">
						| Dumling.Lemma<"nl", "Morpheme", "Root">
						| Dumling.Lemma<"nl", "Morpheme", "Suffix">
						| Dumling.Lemma<"nl", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"nl", "Saying", "Saying">
				  >
				| undefined;
			nearAntonym?:
				| Array<
						| Dumling.Lemma<"de", "Foreign", "Foreign">
						| Dumling.Lemma<"de", "Lexeme", "ADJ">
						| Dumling.Lemma<"de", "Lexeme", "ADP">
						| Dumling.Lemma<"de", "Lexeme", "ADV">
						| Dumling.Lemma<"de", "Lexeme", "AUX">
						| Dumling.Lemma<"de", "Lexeme", "CCONJ">
						| Dumling.Lemma<"de", "Lexeme", "DET">
						| Dumling.Lemma<"de", "Lexeme", "INTJ">
						| Dumling.Lemma<"de", "Lexeme", "NOUN">
						| Dumling.Lemma<"de", "Lexeme", "NUM">
						| Dumling.Lemma<"de", "Lexeme", "PART">
						| Dumling.Lemma<"de", "Lexeme", "PRON">
						| Dumling.Lemma<"de", "Lexeme", "PROPN">
						| Dumling.Lemma<"de", "Lexeme", "PUNCT">
						| Dumling.Lemma<"de", "Lexeme", "SCONJ">
						| Dumling.Lemma<"de", "Lexeme", "SYM">
						| Dumling.Lemma<"de", "Lexeme", "VERB">
						| Dumling.Lemma<"de", "Locution", "ADJ">
						| Dumling.Lemma<"de", "Locution", "ADP">
						| Dumling.Lemma<"de", "Locution", "ADV">
						| Dumling.Lemma<"de", "Locution", "CCONJ">
						| Dumling.Lemma<"de", "Locution", "DET">
						| Dumling.Lemma<"de", "Locution", "INTJ">
						| Dumling.Lemma<"de", "Locution", "NOUN">
						| Dumling.Lemma<"de", "Locution", "NUM">
						| Dumling.Lemma<"de", "Locution", "PRON">
						| Dumling.Lemma<"de", "Locution", "SCONJ">
						| Dumling.Lemma<"de", "Locution", "VERB">
						| Dumling.Lemma<"de", "Morpheme", "Circumfix">
						| Dumling.Lemma<"de", "Morpheme", "Duplifix">
						| Dumling.Lemma<"de", "Morpheme", "Ending">
						| Dumling.Lemma<"de", "Morpheme", "Infix">
						| Dumling.Lemma<"de", "Morpheme", "Interfix">
						| Dumling.Lemma<"de", "Morpheme", "Prefix">
						| Dumling.Lemma<"de", "Morpheme", "Root">
						| Dumling.Lemma<"de", "Morpheme", "Suffix">
						| Dumling.Lemma<"de", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"de", "Saying", "Saying">
						| Dumling.Lemma<"en", "Foreign", "Foreign">
						| Dumling.Lemma<"en", "Lexeme", "ADJ">
						| Dumling.Lemma<"en", "Lexeme", "ADP">
						| Dumling.Lemma<"en", "Lexeme", "ADV">
						| Dumling.Lemma<"en", "Lexeme", "AUX">
						| Dumling.Lemma<"en", "Lexeme", "CCONJ">
						| Dumling.Lemma<"en", "Lexeme", "DET">
						| Dumling.Lemma<"en", "Lexeme", "INTJ">
						| Dumling.Lemma<"en", "Lexeme", "NOUN">
						| Dumling.Lemma<"en", "Lexeme", "NUM">
						| Dumling.Lemma<"en", "Lexeme", "PART">
						| Dumling.Lemma<"en", "Lexeme", "PRON">
						| Dumling.Lemma<"en", "Lexeme", "PROPN">
						| Dumling.Lemma<"en", "Lexeme", "PUNCT">
						| Dumling.Lemma<"en", "Lexeme", "SCONJ">
						| Dumling.Lemma<"en", "Lexeme", "SYM">
						| Dumling.Lemma<"en", "Lexeme", "VERB">
						| Dumling.Lemma<"en", "Locution", "ADP">
						| Dumling.Lemma<"en", "Locution", "ADV">
						| Dumling.Lemma<"en", "Locution", "INTJ">
						| Dumling.Lemma<"en", "Locution", "NOUN">
						| Dumling.Lemma<"en", "Locution", "SCONJ">
						| Dumling.Lemma<"en", "Locution", "VERB">
						| Dumling.Lemma<"en", "Morpheme", "Circumfix">
						| Dumling.Lemma<"en", "Morpheme", "Duplifix">
						| Dumling.Lemma<"en", "Morpheme", "Infix">
						| Dumling.Lemma<"en", "Morpheme", "Interfix">
						| Dumling.Lemma<"en", "Morpheme", "Prefix">
						| Dumling.Lemma<"en", "Morpheme", "Root">
						| Dumling.Lemma<"en", "Morpheme", "Suffix">
						| Dumling.Lemma<"en", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"en", "Saying", "Saying">
						| Dumling.Lemma<"he", "Foreign", "Foreign">
						| Dumling.Lemma<"he", "Lexeme", "ADJ">
						| Dumling.Lemma<"he", "Lexeme", "ADP">
						| Dumling.Lemma<"he", "Lexeme", "ADV">
						| Dumling.Lemma<"he", "Lexeme", "AUX">
						| Dumling.Lemma<"he", "Lexeme", "CCONJ">
						| Dumling.Lemma<"he", "Lexeme", "DET">
						| Dumling.Lemma<"he", "Lexeme", "INTJ">
						| Dumling.Lemma<"he", "Lexeme", "NOUN">
						| Dumling.Lemma<"he", "Lexeme", "NUM">
						| Dumling.Lemma<"he", "Lexeme", "PART">
						| Dumling.Lemma<"he", "Lexeme", "PRON">
						| Dumling.Lemma<"he", "Lexeme", "PROPN">
						| Dumling.Lemma<"he", "Lexeme", "PUNCT">
						| Dumling.Lemma<"he", "Lexeme", "SCONJ">
						| Dumling.Lemma<"he", "Lexeme", "SYM">
						| Dumling.Lemma<"he", "Lexeme", "VERB">
						| Dumling.Lemma<"he", "Locution", "ADV">
						| Dumling.Lemma<"he", "Locution", "INTJ">
						| Dumling.Lemma<"he", "Morpheme", "Circumfix">
						| Dumling.Lemma<"he", "Morpheme", "Duplifix">
						| Dumling.Lemma<"he", "Morpheme", "Infix">
						| Dumling.Lemma<"he", "Morpheme", "Interfix">
						| Dumling.Lemma<"he", "Morpheme", "Prefix">
						| Dumling.Lemma<"he", "Morpheme", "Root">
						| Dumling.Lemma<"he", "Morpheme", "Suffix">
						| Dumling.Lemma<"he", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"he", "Morpheme", "Transfix">
						| Dumling.Lemma<"he", "Saying", "Saying">
						| Dumling.Lemma<"nl", "Foreign", "Foreign">
						| Dumling.Lemma<"nl", "Lexeme", "ADJ">
						| Dumling.Lemma<"nl", "Lexeme", "ADP">
						| Dumling.Lemma<"nl", "Lexeme", "ADV">
						| Dumling.Lemma<"nl", "Lexeme", "AUX">
						| Dumling.Lemma<"nl", "Lexeme", "CCONJ">
						| Dumling.Lemma<"nl", "Lexeme", "DET">
						| Dumling.Lemma<"nl", "Lexeme", "INTJ">
						| Dumling.Lemma<"nl", "Lexeme", "NOUN">
						| Dumling.Lemma<"nl", "Lexeme", "NUM">
						| Dumling.Lemma<"nl", "Lexeme", "PART">
						| Dumling.Lemma<"nl", "Lexeme", "PRON">
						| Dumling.Lemma<"nl", "Lexeme", "PROPN">
						| Dumling.Lemma<"nl", "Lexeme", "PUNCT">
						| Dumling.Lemma<"nl", "Lexeme", "SCONJ">
						| Dumling.Lemma<"nl", "Lexeme", "SYM">
						| Dumling.Lemma<"nl", "Lexeme", "VERB">
						| Dumling.Lemma<"nl", "Locution", "ADJ">
						| Dumling.Lemma<"nl", "Locution", "ADP">
						| Dumling.Lemma<"nl", "Locution", "ADV">
						| Dumling.Lemma<"nl", "Locution", "CCONJ">
						| Dumling.Lemma<"nl", "Locution", "DET">
						| Dumling.Lemma<"nl", "Locution", "INTJ">
						| Dumling.Lemma<"nl", "Locution", "NOUN">
						| Dumling.Lemma<"nl", "Locution", "NUM">
						| Dumling.Lemma<"nl", "Locution", "PRON">
						| Dumling.Lemma<"nl", "Locution", "SCONJ">
						| Dumling.Lemma<"nl", "Locution", "VERB">
						| Dumling.Lemma<"nl", "Morpheme", "Circumfix">
						| Dumling.Lemma<"nl", "Morpheme", "Duplifix">
						| Dumling.Lemma<"nl", "Morpheme", "Ending">
						| Dumling.Lemma<"nl", "Morpheme", "Infix">
						| Dumling.Lemma<"nl", "Morpheme", "Interfix">
						| Dumling.Lemma<"nl", "Morpheme", "Prefix">
						| Dumling.Lemma<"nl", "Morpheme", "Root">
						| Dumling.Lemma<"nl", "Morpheme", "Suffix">
						| Dumling.Lemma<"nl", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"nl", "Saying", "Saying">
				  >
				| undefined;
			hypernym?:
				| Array<
						| Dumling.Lemma<"de", "Foreign", "Foreign">
						| Dumling.Lemma<"de", "Lexeme", "ADJ">
						| Dumling.Lemma<"de", "Lexeme", "ADP">
						| Dumling.Lemma<"de", "Lexeme", "ADV">
						| Dumling.Lemma<"de", "Lexeme", "AUX">
						| Dumling.Lemma<"de", "Lexeme", "CCONJ">
						| Dumling.Lemma<"de", "Lexeme", "DET">
						| Dumling.Lemma<"de", "Lexeme", "INTJ">
						| Dumling.Lemma<"de", "Lexeme", "NOUN">
						| Dumling.Lemma<"de", "Lexeme", "NUM">
						| Dumling.Lemma<"de", "Lexeme", "PART">
						| Dumling.Lemma<"de", "Lexeme", "PRON">
						| Dumling.Lemma<"de", "Lexeme", "PROPN">
						| Dumling.Lemma<"de", "Lexeme", "PUNCT">
						| Dumling.Lemma<"de", "Lexeme", "SCONJ">
						| Dumling.Lemma<"de", "Lexeme", "SYM">
						| Dumling.Lemma<"de", "Lexeme", "VERB">
						| Dumling.Lemma<"de", "Locution", "ADJ">
						| Dumling.Lemma<"de", "Locution", "ADP">
						| Dumling.Lemma<"de", "Locution", "ADV">
						| Dumling.Lemma<"de", "Locution", "CCONJ">
						| Dumling.Lemma<"de", "Locution", "DET">
						| Dumling.Lemma<"de", "Locution", "INTJ">
						| Dumling.Lemma<"de", "Locution", "NOUN">
						| Dumling.Lemma<"de", "Locution", "NUM">
						| Dumling.Lemma<"de", "Locution", "PRON">
						| Dumling.Lemma<"de", "Locution", "SCONJ">
						| Dumling.Lemma<"de", "Locution", "VERB">
						| Dumling.Lemma<"de", "Morpheme", "Circumfix">
						| Dumling.Lemma<"de", "Morpheme", "Duplifix">
						| Dumling.Lemma<"de", "Morpheme", "Ending">
						| Dumling.Lemma<"de", "Morpheme", "Infix">
						| Dumling.Lemma<"de", "Morpheme", "Interfix">
						| Dumling.Lemma<"de", "Morpheme", "Prefix">
						| Dumling.Lemma<"de", "Morpheme", "Root">
						| Dumling.Lemma<"de", "Morpheme", "Suffix">
						| Dumling.Lemma<"de", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"de", "Saying", "Saying">
						| Dumling.Lemma<"en", "Foreign", "Foreign">
						| Dumling.Lemma<"en", "Lexeme", "ADJ">
						| Dumling.Lemma<"en", "Lexeme", "ADP">
						| Dumling.Lemma<"en", "Lexeme", "ADV">
						| Dumling.Lemma<"en", "Lexeme", "AUX">
						| Dumling.Lemma<"en", "Lexeme", "CCONJ">
						| Dumling.Lemma<"en", "Lexeme", "DET">
						| Dumling.Lemma<"en", "Lexeme", "INTJ">
						| Dumling.Lemma<"en", "Lexeme", "NOUN">
						| Dumling.Lemma<"en", "Lexeme", "NUM">
						| Dumling.Lemma<"en", "Lexeme", "PART">
						| Dumling.Lemma<"en", "Lexeme", "PRON">
						| Dumling.Lemma<"en", "Lexeme", "PROPN">
						| Dumling.Lemma<"en", "Lexeme", "PUNCT">
						| Dumling.Lemma<"en", "Lexeme", "SCONJ">
						| Dumling.Lemma<"en", "Lexeme", "SYM">
						| Dumling.Lemma<"en", "Lexeme", "VERB">
						| Dumling.Lemma<"en", "Locution", "ADP">
						| Dumling.Lemma<"en", "Locution", "ADV">
						| Dumling.Lemma<"en", "Locution", "INTJ">
						| Dumling.Lemma<"en", "Locution", "NOUN">
						| Dumling.Lemma<"en", "Locution", "SCONJ">
						| Dumling.Lemma<"en", "Locution", "VERB">
						| Dumling.Lemma<"en", "Morpheme", "Circumfix">
						| Dumling.Lemma<"en", "Morpheme", "Duplifix">
						| Dumling.Lemma<"en", "Morpheme", "Infix">
						| Dumling.Lemma<"en", "Morpheme", "Interfix">
						| Dumling.Lemma<"en", "Morpheme", "Prefix">
						| Dumling.Lemma<"en", "Morpheme", "Root">
						| Dumling.Lemma<"en", "Morpheme", "Suffix">
						| Dumling.Lemma<"en", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"en", "Saying", "Saying">
						| Dumling.Lemma<"he", "Foreign", "Foreign">
						| Dumling.Lemma<"he", "Lexeme", "ADJ">
						| Dumling.Lemma<"he", "Lexeme", "ADP">
						| Dumling.Lemma<"he", "Lexeme", "ADV">
						| Dumling.Lemma<"he", "Lexeme", "AUX">
						| Dumling.Lemma<"he", "Lexeme", "CCONJ">
						| Dumling.Lemma<"he", "Lexeme", "DET">
						| Dumling.Lemma<"he", "Lexeme", "INTJ">
						| Dumling.Lemma<"he", "Lexeme", "NOUN">
						| Dumling.Lemma<"he", "Lexeme", "NUM">
						| Dumling.Lemma<"he", "Lexeme", "PART">
						| Dumling.Lemma<"he", "Lexeme", "PRON">
						| Dumling.Lemma<"he", "Lexeme", "PROPN">
						| Dumling.Lemma<"he", "Lexeme", "PUNCT">
						| Dumling.Lemma<"he", "Lexeme", "SCONJ">
						| Dumling.Lemma<"he", "Lexeme", "SYM">
						| Dumling.Lemma<"he", "Lexeme", "VERB">
						| Dumling.Lemma<"he", "Locution", "ADV">
						| Dumling.Lemma<"he", "Locution", "INTJ">
						| Dumling.Lemma<"he", "Morpheme", "Circumfix">
						| Dumling.Lemma<"he", "Morpheme", "Duplifix">
						| Dumling.Lemma<"he", "Morpheme", "Infix">
						| Dumling.Lemma<"he", "Morpheme", "Interfix">
						| Dumling.Lemma<"he", "Morpheme", "Prefix">
						| Dumling.Lemma<"he", "Morpheme", "Root">
						| Dumling.Lemma<"he", "Morpheme", "Suffix">
						| Dumling.Lemma<"he", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"he", "Morpheme", "Transfix">
						| Dumling.Lemma<"he", "Saying", "Saying">
						| Dumling.Lemma<"nl", "Foreign", "Foreign">
						| Dumling.Lemma<"nl", "Lexeme", "ADJ">
						| Dumling.Lemma<"nl", "Lexeme", "ADP">
						| Dumling.Lemma<"nl", "Lexeme", "ADV">
						| Dumling.Lemma<"nl", "Lexeme", "AUX">
						| Dumling.Lemma<"nl", "Lexeme", "CCONJ">
						| Dumling.Lemma<"nl", "Lexeme", "DET">
						| Dumling.Lemma<"nl", "Lexeme", "INTJ">
						| Dumling.Lemma<"nl", "Lexeme", "NOUN">
						| Dumling.Lemma<"nl", "Lexeme", "NUM">
						| Dumling.Lemma<"nl", "Lexeme", "PART">
						| Dumling.Lemma<"nl", "Lexeme", "PRON">
						| Dumling.Lemma<"nl", "Lexeme", "PROPN">
						| Dumling.Lemma<"nl", "Lexeme", "PUNCT">
						| Dumling.Lemma<"nl", "Lexeme", "SCONJ">
						| Dumling.Lemma<"nl", "Lexeme", "SYM">
						| Dumling.Lemma<"nl", "Lexeme", "VERB">
						| Dumling.Lemma<"nl", "Locution", "ADJ">
						| Dumling.Lemma<"nl", "Locution", "ADP">
						| Dumling.Lemma<"nl", "Locution", "ADV">
						| Dumling.Lemma<"nl", "Locution", "CCONJ">
						| Dumling.Lemma<"nl", "Locution", "DET">
						| Dumling.Lemma<"nl", "Locution", "INTJ">
						| Dumling.Lemma<"nl", "Locution", "NOUN">
						| Dumling.Lemma<"nl", "Locution", "NUM">
						| Dumling.Lemma<"nl", "Locution", "PRON">
						| Dumling.Lemma<"nl", "Locution", "SCONJ">
						| Dumling.Lemma<"nl", "Locution", "VERB">
						| Dumling.Lemma<"nl", "Morpheme", "Circumfix">
						| Dumling.Lemma<"nl", "Morpheme", "Duplifix">
						| Dumling.Lemma<"nl", "Morpheme", "Ending">
						| Dumling.Lemma<"nl", "Morpheme", "Infix">
						| Dumling.Lemma<"nl", "Morpheme", "Interfix">
						| Dumling.Lemma<"nl", "Morpheme", "Prefix">
						| Dumling.Lemma<"nl", "Morpheme", "Root">
						| Dumling.Lemma<"nl", "Morpheme", "Suffix">
						| Dumling.Lemma<"nl", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"nl", "Saying", "Saying">
				  >
				| undefined;
			holonym?:
				| Array<
						| Dumling.Lemma<"de", "Foreign", "Foreign">
						| Dumling.Lemma<"de", "Lexeme", "ADJ">
						| Dumling.Lemma<"de", "Lexeme", "ADP">
						| Dumling.Lemma<"de", "Lexeme", "ADV">
						| Dumling.Lemma<"de", "Lexeme", "AUX">
						| Dumling.Lemma<"de", "Lexeme", "CCONJ">
						| Dumling.Lemma<"de", "Lexeme", "DET">
						| Dumling.Lemma<"de", "Lexeme", "INTJ">
						| Dumling.Lemma<"de", "Lexeme", "NOUN">
						| Dumling.Lemma<"de", "Lexeme", "NUM">
						| Dumling.Lemma<"de", "Lexeme", "PART">
						| Dumling.Lemma<"de", "Lexeme", "PRON">
						| Dumling.Lemma<"de", "Lexeme", "PROPN">
						| Dumling.Lemma<"de", "Lexeme", "PUNCT">
						| Dumling.Lemma<"de", "Lexeme", "SCONJ">
						| Dumling.Lemma<"de", "Lexeme", "SYM">
						| Dumling.Lemma<"de", "Lexeme", "VERB">
						| Dumling.Lemma<"de", "Locution", "ADJ">
						| Dumling.Lemma<"de", "Locution", "ADP">
						| Dumling.Lemma<"de", "Locution", "ADV">
						| Dumling.Lemma<"de", "Locution", "CCONJ">
						| Dumling.Lemma<"de", "Locution", "DET">
						| Dumling.Lemma<"de", "Locution", "INTJ">
						| Dumling.Lemma<"de", "Locution", "NOUN">
						| Dumling.Lemma<"de", "Locution", "NUM">
						| Dumling.Lemma<"de", "Locution", "PRON">
						| Dumling.Lemma<"de", "Locution", "SCONJ">
						| Dumling.Lemma<"de", "Locution", "VERB">
						| Dumling.Lemma<"de", "Morpheme", "Circumfix">
						| Dumling.Lemma<"de", "Morpheme", "Duplifix">
						| Dumling.Lemma<"de", "Morpheme", "Ending">
						| Dumling.Lemma<"de", "Morpheme", "Infix">
						| Dumling.Lemma<"de", "Morpheme", "Interfix">
						| Dumling.Lemma<"de", "Morpheme", "Prefix">
						| Dumling.Lemma<"de", "Morpheme", "Root">
						| Dumling.Lemma<"de", "Morpheme", "Suffix">
						| Dumling.Lemma<"de", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"de", "Saying", "Saying">
						| Dumling.Lemma<"en", "Foreign", "Foreign">
						| Dumling.Lemma<"en", "Lexeme", "ADJ">
						| Dumling.Lemma<"en", "Lexeme", "ADP">
						| Dumling.Lemma<"en", "Lexeme", "ADV">
						| Dumling.Lemma<"en", "Lexeme", "AUX">
						| Dumling.Lemma<"en", "Lexeme", "CCONJ">
						| Dumling.Lemma<"en", "Lexeme", "DET">
						| Dumling.Lemma<"en", "Lexeme", "INTJ">
						| Dumling.Lemma<"en", "Lexeme", "NOUN">
						| Dumling.Lemma<"en", "Lexeme", "NUM">
						| Dumling.Lemma<"en", "Lexeme", "PART">
						| Dumling.Lemma<"en", "Lexeme", "PRON">
						| Dumling.Lemma<"en", "Lexeme", "PROPN">
						| Dumling.Lemma<"en", "Lexeme", "PUNCT">
						| Dumling.Lemma<"en", "Lexeme", "SCONJ">
						| Dumling.Lemma<"en", "Lexeme", "SYM">
						| Dumling.Lemma<"en", "Lexeme", "VERB">
						| Dumling.Lemma<"en", "Locution", "ADP">
						| Dumling.Lemma<"en", "Locution", "ADV">
						| Dumling.Lemma<"en", "Locution", "INTJ">
						| Dumling.Lemma<"en", "Locution", "NOUN">
						| Dumling.Lemma<"en", "Locution", "SCONJ">
						| Dumling.Lemma<"en", "Locution", "VERB">
						| Dumling.Lemma<"en", "Morpheme", "Circumfix">
						| Dumling.Lemma<"en", "Morpheme", "Duplifix">
						| Dumling.Lemma<"en", "Morpheme", "Infix">
						| Dumling.Lemma<"en", "Morpheme", "Interfix">
						| Dumling.Lemma<"en", "Morpheme", "Prefix">
						| Dumling.Lemma<"en", "Morpheme", "Root">
						| Dumling.Lemma<"en", "Morpheme", "Suffix">
						| Dumling.Lemma<"en", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"en", "Saying", "Saying">
						| Dumling.Lemma<"he", "Foreign", "Foreign">
						| Dumling.Lemma<"he", "Lexeme", "ADJ">
						| Dumling.Lemma<"he", "Lexeme", "ADP">
						| Dumling.Lemma<"he", "Lexeme", "ADV">
						| Dumling.Lemma<"he", "Lexeme", "AUX">
						| Dumling.Lemma<"he", "Lexeme", "CCONJ">
						| Dumling.Lemma<"he", "Lexeme", "DET">
						| Dumling.Lemma<"he", "Lexeme", "INTJ">
						| Dumling.Lemma<"he", "Lexeme", "NOUN">
						| Dumling.Lemma<"he", "Lexeme", "NUM">
						| Dumling.Lemma<"he", "Lexeme", "PART">
						| Dumling.Lemma<"he", "Lexeme", "PRON">
						| Dumling.Lemma<"he", "Lexeme", "PROPN">
						| Dumling.Lemma<"he", "Lexeme", "PUNCT">
						| Dumling.Lemma<"he", "Lexeme", "SCONJ">
						| Dumling.Lemma<"he", "Lexeme", "SYM">
						| Dumling.Lemma<"he", "Lexeme", "VERB">
						| Dumling.Lemma<"he", "Locution", "ADV">
						| Dumling.Lemma<"he", "Locution", "INTJ">
						| Dumling.Lemma<"he", "Morpheme", "Circumfix">
						| Dumling.Lemma<"he", "Morpheme", "Duplifix">
						| Dumling.Lemma<"he", "Morpheme", "Infix">
						| Dumling.Lemma<"he", "Morpheme", "Interfix">
						| Dumling.Lemma<"he", "Morpheme", "Prefix">
						| Dumling.Lemma<"he", "Morpheme", "Root">
						| Dumling.Lemma<"he", "Morpheme", "Suffix">
						| Dumling.Lemma<"he", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"he", "Morpheme", "Transfix">
						| Dumling.Lemma<"he", "Saying", "Saying">
						| Dumling.Lemma<"nl", "Foreign", "Foreign">
						| Dumling.Lemma<"nl", "Lexeme", "ADJ">
						| Dumling.Lemma<"nl", "Lexeme", "ADP">
						| Dumling.Lemma<"nl", "Lexeme", "ADV">
						| Dumling.Lemma<"nl", "Lexeme", "AUX">
						| Dumling.Lemma<"nl", "Lexeme", "CCONJ">
						| Dumling.Lemma<"nl", "Lexeme", "DET">
						| Dumling.Lemma<"nl", "Lexeme", "INTJ">
						| Dumling.Lemma<"nl", "Lexeme", "NOUN">
						| Dumling.Lemma<"nl", "Lexeme", "NUM">
						| Dumling.Lemma<"nl", "Lexeme", "PART">
						| Dumling.Lemma<"nl", "Lexeme", "PRON">
						| Dumling.Lemma<"nl", "Lexeme", "PROPN">
						| Dumling.Lemma<"nl", "Lexeme", "PUNCT">
						| Dumling.Lemma<"nl", "Lexeme", "SCONJ">
						| Dumling.Lemma<"nl", "Lexeme", "SYM">
						| Dumling.Lemma<"nl", "Lexeme", "VERB">
						| Dumling.Lemma<"nl", "Locution", "ADJ">
						| Dumling.Lemma<"nl", "Locution", "ADP">
						| Dumling.Lemma<"nl", "Locution", "ADV">
						| Dumling.Lemma<"nl", "Locution", "CCONJ">
						| Dumling.Lemma<"nl", "Locution", "DET">
						| Dumling.Lemma<"nl", "Locution", "INTJ">
						| Dumling.Lemma<"nl", "Locution", "NOUN">
						| Dumling.Lemma<"nl", "Locution", "NUM">
						| Dumling.Lemma<"nl", "Locution", "PRON">
						| Dumling.Lemma<"nl", "Locution", "SCONJ">
						| Dumling.Lemma<"nl", "Locution", "VERB">
						| Dumling.Lemma<"nl", "Morpheme", "Circumfix">
						| Dumling.Lemma<"nl", "Morpheme", "Duplifix">
						| Dumling.Lemma<"nl", "Morpheme", "Ending">
						| Dumling.Lemma<"nl", "Morpheme", "Infix">
						| Dumling.Lemma<"nl", "Morpheme", "Interfix">
						| Dumling.Lemma<"nl", "Morpheme", "Prefix">
						| Dumling.Lemma<"nl", "Morpheme", "Root">
						| Dumling.Lemma<"nl", "Morpheme", "Suffix">
						| Dumling.Lemma<"nl", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"nl", "Saying", "Saying">
				  >
				| undefined;
			endonym?:
				| Array<
						| Dumling.Lemma<"de", "Foreign", "Foreign">
						| Dumling.Lemma<"de", "Lexeme", "ADJ">
						| Dumling.Lemma<"de", "Lexeme", "ADP">
						| Dumling.Lemma<"de", "Lexeme", "ADV">
						| Dumling.Lemma<"de", "Lexeme", "AUX">
						| Dumling.Lemma<"de", "Lexeme", "CCONJ">
						| Dumling.Lemma<"de", "Lexeme", "DET">
						| Dumling.Lemma<"de", "Lexeme", "INTJ">
						| Dumling.Lemma<"de", "Lexeme", "NOUN">
						| Dumling.Lemma<"de", "Lexeme", "NUM">
						| Dumling.Lemma<"de", "Lexeme", "PART">
						| Dumling.Lemma<"de", "Lexeme", "PRON">
						| Dumling.Lemma<"de", "Lexeme", "PROPN">
						| Dumling.Lemma<"de", "Lexeme", "PUNCT">
						| Dumling.Lemma<"de", "Lexeme", "SCONJ">
						| Dumling.Lemma<"de", "Lexeme", "SYM">
						| Dumling.Lemma<"de", "Lexeme", "VERB">
						| Dumling.Lemma<"de", "Locution", "ADJ">
						| Dumling.Lemma<"de", "Locution", "ADP">
						| Dumling.Lemma<"de", "Locution", "ADV">
						| Dumling.Lemma<"de", "Locution", "CCONJ">
						| Dumling.Lemma<"de", "Locution", "DET">
						| Dumling.Lemma<"de", "Locution", "INTJ">
						| Dumling.Lemma<"de", "Locution", "NOUN">
						| Dumling.Lemma<"de", "Locution", "NUM">
						| Dumling.Lemma<"de", "Locution", "PRON">
						| Dumling.Lemma<"de", "Locution", "SCONJ">
						| Dumling.Lemma<"de", "Locution", "VERB">
						| Dumling.Lemma<"de", "Morpheme", "Circumfix">
						| Dumling.Lemma<"de", "Morpheme", "Duplifix">
						| Dumling.Lemma<"de", "Morpheme", "Ending">
						| Dumling.Lemma<"de", "Morpheme", "Infix">
						| Dumling.Lemma<"de", "Morpheme", "Interfix">
						| Dumling.Lemma<"de", "Morpheme", "Prefix">
						| Dumling.Lemma<"de", "Morpheme", "Root">
						| Dumling.Lemma<"de", "Morpheme", "Suffix">
						| Dumling.Lemma<"de", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"de", "Saying", "Saying">
						| Dumling.Lemma<"en", "Foreign", "Foreign">
						| Dumling.Lemma<"en", "Lexeme", "ADJ">
						| Dumling.Lemma<"en", "Lexeme", "ADP">
						| Dumling.Lemma<"en", "Lexeme", "ADV">
						| Dumling.Lemma<"en", "Lexeme", "AUX">
						| Dumling.Lemma<"en", "Lexeme", "CCONJ">
						| Dumling.Lemma<"en", "Lexeme", "DET">
						| Dumling.Lemma<"en", "Lexeme", "INTJ">
						| Dumling.Lemma<"en", "Lexeme", "NOUN">
						| Dumling.Lemma<"en", "Lexeme", "NUM">
						| Dumling.Lemma<"en", "Lexeme", "PART">
						| Dumling.Lemma<"en", "Lexeme", "PRON">
						| Dumling.Lemma<"en", "Lexeme", "PROPN">
						| Dumling.Lemma<"en", "Lexeme", "PUNCT">
						| Dumling.Lemma<"en", "Lexeme", "SCONJ">
						| Dumling.Lemma<"en", "Lexeme", "SYM">
						| Dumling.Lemma<"en", "Lexeme", "VERB">
						| Dumling.Lemma<"en", "Locution", "ADP">
						| Dumling.Lemma<"en", "Locution", "ADV">
						| Dumling.Lemma<"en", "Locution", "INTJ">
						| Dumling.Lemma<"en", "Locution", "NOUN">
						| Dumling.Lemma<"en", "Locution", "SCONJ">
						| Dumling.Lemma<"en", "Locution", "VERB">
						| Dumling.Lemma<"en", "Morpheme", "Circumfix">
						| Dumling.Lemma<"en", "Morpheme", "Duplifix">
						| Dumling.Lemma<"en", "Morpheme", "Infix">
						| Dumling.Lemma<"en", "Morpheme", "Interfix">
						| Dumling.Lemma<"en", "Morpheme", "Prefix">
						| Dumling.Lemma<"en", "Morpheme", "Root">
						| Dumling.Lemma<"en", "Morpheme", "Suffix">
						| Dumling.Lemma<"en", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"en", "Saying", "Saying">
						| Dumling.Lemma<"he", "Foreign", "Foreign">
						| Dumling.Lemma<"he", "Lexeme", "ADJ">
						| Dumling.Lemma<"he", "Lexeme", "ADP">
						| Dumling.Lemma<"he", "Lexeme", "ADV">
						| Dumling.Lemma<"he", "Lexeme", "AUX">
						| Dumling.Lemma<"he", "Lexeme", "CCONJ">
						| Dumling.Lemma<"he", "Lexeme", "DET">
						| Dumling.Lemma<"he", "Lexeme", "INTJ">
						| Dumling.Lemma<"he", "Lexeme", "NOUN">
						| Dumling.Lemma<"he", "Lexeme", "NUM">
						| Dumling.Lemma<"he", "Lexeme", "PART">
						| Dumling.Lemma<"he", "Lexeme", "PRON">
						| Dumling.Lemma<"he", "Lexeme", "PROPN">
						| Dumling.Lemma<"he", "Lexeme", "PUNCT">
						| Dumling.Lemma<"he", "Lexeme", "SCONJ">
						| Dumling.Lemma<"he", "Lexeme", "SYM">
						| Dumling.Lemma<"he", "Lexeme", "VERB">
						| Dumling.Lemma<"he", "Locution", "ADV">
						| Dumling.Lemma<"he", "Locution", "INTJ">
						| Dumling.Lemma<"he", "Morpheme", "Circumfix">
						| Dumling.Lemma<"he", "Morpheme", "Duplifix">
						| Dumling.Lemma<"he", "Morpheme", "Infix">
						| Dumling.Lemma<"he", "Morpheme", "Interfix">
						| Dumling.Lemma<"he", "Morpheme", "Prefix">
						| Dumling.Lemma<"he", "Morpheme", "Root">
						| Dumling.Lemma<"he", "Morpheme", "Suffix">
						| Dumling.Lemma<"he", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"he", "Morpheme", "Transfix">
						| Dumling.Lemma<"he", "Saying", "Saying">
						| Dumling.Lemma<"nl", "Foreign", "Foreign">
						| Dumling.Lemma<"nl", "Lexeme", "ADJ">
						| Dumling.Lemma<"nl", "Lexeme", "ADP">
						| Dumling.Lemma<"nl", "Lexeme", "ADV">
						| Dumling.Lemma<"nl", "Lexeme", "AUX">
						| Dumling.Lemma<"nl", "Lexeme", "CCONJ">
						| Dumling.Lemma<"nl", "Lexeme", "DET">
						| Dumling.Lemma<"nl", "Lexeme", "INTJ">
						| Dumling.Lemma<"nl", "Lexeme", "NOUN">
						| Dumling.Lemma<"nl", "Lexeme", "NUM">
						| Dumling.Lemma<"nl", "Lexeme", "PART">
						| Dumling.Lemma<"nl", "Lexeme", "PRON">
						| Dumling.Lemma<"nl", "Lexeme", "PROPN">
						| Dumling.Lemma<"nl", "Lexeme", "PUNCT">
						| Dumling.Lemma<"nl", "Lexeme", "SCONJ">
						| Dumling.Lemma<"nl", "Lexeme", "SYM">
						| Dumling.Lemma<"nl", "Lexeme", "VERB">
						| Dumling.Lemma<"nl", "Locution", "ADJ">
						| Dumling.Lemma<"nl", "Locution", "ADP">
						| Dumling.Lemma<"nl", "Locution", "ADV">
						| Dumling.Lemma<"nl", "Locution", "CCONJ">
						| Dumling.Lemma<"nl", "Locution", "DET">
						| Dumling.Lemma<"nl", "Locution", "INTJ">
						| Dumling.Lemma<"nl", "Locution", "NOUN">
						| Dumling.Lemma<"nl", "Locution", "NUM">
						| Dumling.Lemma<"nl", "Locution", "PRON">
						| Dumling.Lemma<"nl", "Locution", "SCONJ">
						| Dumling.Lemma<"nl", "Locution", "VERB">
						| Dumling.Lemma<"nl", "Morpheme", "Circumfix">
						| Dumling.Lemma<"nl", "Morpheme", "Duplifix">
						| Dumling.Lemma<"nl", "Morpheme", "Ending">
						| Dumling.Lemma<"nl", "Morpheme", "Infix">
						| Dumling.Lemma<"nl", "Morpheme", "Interfix">
						| Dumling.Lemma<"nl", "Morpheme", "Prefix">
						| Dumling.Lemma<"nl", "Morpheme", "Root">
						| Dumling.Lemma<"nl", "Morpheme", "Suffix">
						| Dumling.Lemma<"nl", "Morpheme", "Suffixoid">
						| Dumling.Lemma<"nl", "Saying", "Saying">
				  >
				| undefined;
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
			value: Array<
				| Dumling.Reading<"de", "Foreign", "Foreign">
				| Dumling.Reading<"de", "Lexeme", "ADJ">
				| Dumling.Reading<"de", "Lexeme", "ADP">
				| Dumling.Reading<"de", "Lexeme", "ADV">
				| Dumling.Reading<"de", "Lexeme", "AUX">
				| Dumling.Reading<"de", "Lexeme", "CCONJ">
				| Dumling.Reading<"de", "Lexeme", "DET">
				| Dumling.Reading<"de", "Lexeme", "INTJ">
				| Dumling.Reading<"de", "Lexeme", "NOUN">
				| Dumling.Reading<"de", "Lexeme", "NUM">
				| Dumling.Reading<"de", "Lexeme", "PART">
				| Dumling.Reading<"de", "Lexeme", "PRON">
				| Dumling.Reading<"de", "Lexeme", "PROPN">
				| Dumling.Reading<"de", "Lexeme", "PUNCT">
				| Dumling.Reading<"de", "Lexeme", "SCONJ">
				| Dumling.Reading<"de", "Lexeme", "SYM">
				| Dumling.Reading<"de", "Lexeme", "VERB">
				| Dumling.Reading<"de", "Locution", "ADJ">
				| Dumling.Reading<"de", "Locution", "ADP">
				| Dumling.Reading<"de", "Locution", "ADV">
				| Dumling.Reading<"de", "Locution", "CCONJ">
				| Dumling.Reading<"de", "Locution", "DET">
				| Dumling.Reading<"de", "Locution", "INTJ">
				| Dumling.Reading<"de", "Locution", "NOUN">
				| Dumling.Reading<"de", "Locution", "NUM">
				| Dumling.Reading<"de", "Locution", "PRON">
				| Dumling.Reading<"de", "Locution", "SCONJ">
				| Dumling.Reading<"de", "Locution", "VERB">
				| Dumling.Reading<"de", "Morpheme", "Circumfix">
				| Dumling.Reading<"de", "Morpheme", "Duplifix">
				| Dumling.Reading<"de", "Morpheme", "Ending">
				| Dumling.Reading<"de", "Morpheme", "Infix">
				| Dumling.Reading<"de", "Morpheme", "Interfix">
				| Dumling.Reading<"de", "Morpheme", "Prefix">
				| Dumling.Reading<"de", "Morpheme", "Root">
				| Dumling.Reading<"de", "Morpheme", "Suffix">
				| Dumling.Reading<"de", "Morpheme", "Suffixoid">
				| Dumling.Reading<"de", "Saying", "Saying">
				| Dumling.Reading<"en", "Foreign", "Foreign">
				| Dumling.Reading<"en", "Lexeme", "ADJ">
				| Dumling.Reading<"en", "Lexeme", "ADP">
				| Dumling.Reading<"en", "Lexeme", "ADV">
				| Dumling.Reading<"en", "Lexeme", "AUX">
				| Dumling.Reading<"en", "Lexeme", "CCONJ">
				| Dumling.Reading<"en", "Lexeme", "DET">
				| Dumling.Reading<"en", "Lexeme", "INTJ">
				| Dumling.Reading<"en", "Lexeme", "NOUN">
				| Dumling.Reading<"en", "Lexeme", "NUM">
				| Dumling.Reading<"en", "Lexeme", "PART">
				| Dumling.Reading<"en", "Lexeme", "PRON">
				| Dumling.Reading<"en", "Lexeme", "PROPN">
				| Dumling.Reading<"en", "Lexeme", "PUNCT">
				| Dumling.Reading<"en", "Lexeme", "SCONJ">
				| Dumling.Reading<"en", "Lexeme", "SYM">
				| Dumling.Reading<"en", "Lexeme", "VERB">
				| Dumling.Reading<"en", "Locution", "ADP">
				| Dumling.Reading<"en", "Locution", "ADV">
				| Dumling.Reading<"en", "Locution", "INTJ">
				| Dumling.Reading<"en", "Locution", "NOUN">
				| Dumling.Reading<"en", "Locution", "SCONJ">
				| Dumling.Reading<"en", "Locution", "VERB">
				| Dumling.Reading<"en", "Morpheme", "Circumfix">
				| Dumling.Reading<"en", "Morpheme", "Duplifix">
				| Dumling.Reading<"en", "Morpheme", "Infix">
				| Dumling.Reading<"en", "Morpheme", "Interfix">
				| Dumling.Reading<"en", "Morpheme", "Prefix">
				| Dumling.Reading<"en", "Morpheme", "Root">
				| Dumling.Reading<"en", "Morpheme", "Suffix">
				| Dumling.Reading<"en", "Morpheme", "Suffixoid">
				| Dumling.Reading<"en", "Saying", "Saying">
				| Dumling.Reading<"he", "Foreign", "Foreign">
				| Dumling.Reading<"he", "Lexeme", "ADJ">
				| Dumling.Reading<"he", "Lexeme", "ADP">
				| Dumling.Reading<"he", "Lexeme", "ADV">
				| Dumling.Reading<"he", "Lexeme", "AUX">
				| Dumling.Reading<"he", "Lexeme", "CCONJ">
				| Dumling.Reading<"he", "Lexeme", "DET">
				| Dumling.Reading<"he", "Lexeme", "INTJ">
				| Dumling.Reading<"he", "Lexeme", "NOUN">
				| Dumling.Reading<"he", "Lexeme", "NUM">
				| Dumling.Reading<"he", "Lexeme", "PART">
				| Dumling.Reading<"he", "Lexeme", "PRON">
				| Dumling.Reading<"he", "Lexeme", "PROPN">
				| Dumling.Reading<"he", "Lexeme", "PUNCT">
				| Dumling.Reading<"he", "Lexeme", "SCONJ">
				| Dumling.Reading<"he", "Lexeme", "SYM">
				| Dumling.Reading<"he", "Lexeme", "VERB">
				| Dumling.Reading<"he", "Locution", "ADV">
				| Dumling.Reading<"he", "Locution", "INTJ">
				| Dumling.Reading<"he", "Morpheme", "Circumfix">
				| Dumling.Reading<"he", "Morpheme", "Duplifix">
				| Dumling.Reading<"he", "Morpheme", "Infix">
				| Dumling.Reading<"he", "Morpheme", "Interfix">
				| Dumling.Reading<"he", "Morpheme", "Prefix">
				| Dumling.Reading<"he", "Morpheme", "Root">
				| Dumling.Reading<"he", "Morpheme", "Suffix">
				| Dumling.Reading<"he", "Morpheme", "Suffixoid">
				| Dumling.Reading<"he", "Morpheme", "Transfix">
				| Dumling.Reading<"he", "Saying", "Saying">
				| Dumling.Reading<"nl", "Foreign", "Foreign">
				| Dumling.Reading<"nl", "Lexeme", "ADJ">
				| Dumling.Reading<"nl", "Lexeme", "ADP">
				| Dumling.Reading<"nl", "Lexeme", "ADV">
				| Dumling.Reading<"nl", "Lexeme", "AUX">
				| Dumling.Reading<"nl", "Lexeme", "CCONJ">
				| Dumling.Reading<"nl", "Lexeme", "DET">
				| Dumling.Reading<"nl", "Lexeme", "INTJ">
				| Dumling.Reading<"nl", "Lexeme", "NOUN">
				| Dumling.Reading<"nl", "Lexeme", "NUM">
				| Dumling.Reading<"nl", "Lexeme", "PART">
				| Dumling.Reading<"nl", "Lexeme", "PRON">
				| Dumling.Reading<"nl", "Lexeme", "PROPN">
				| Dumling.Reading<"nl", "Lexeme", "PUNCT">
				| Dumling.Reading<"nl", "Lexeme", "SCONJ">
				| Dumling.Reading<"nl", "Lexeme", "SYM">
				| Dumling.Reading<"nl", "Lexeme", "VERB">
				| Dumling.Reading<"nl", "Locution", "ADJ">
				| Dumling.Reading<"nl", "Locution", "ADP">
				| Dumling.Reading<"nl", "Locution", "ADV">
				| Dumling.Reading<"nl", "Locution", "CCONJ">
				| Dumling.Reading<"nl", "Locution", "DET">
				| Dumling.Reading<"nl", "Locution", "INTJ">
				| Dumling.Reading<"nl", "Locution", "NOUN">
				| Dumling.Reading<"nl", "Locution", "NUM">
				| Dumling.Reading<"nl", "Locution", "PRON">
				| Dumling.Reading<"nl", "Locution", "SCONJ">
				| Dumling.Reading<"nl", "Locution", "VERB">
				| Dumling.Reading<"nl", "Morpheme", "Circumfix">
				| Dumling.Reading<"nl", "Morpheme", "Duplifix">
				| Dumling.Reading<"nl", "Morpheme", "Ending">
				| Dumling.Reading<"nl", "Morpheme", "Infix">
				| Dumling.Reading<"nl", "Morpheme", "Interfix">
				| Dumling.Reading<"nl", "Morpheme", "Prefix">
				| Dumling.Reading<"nl", "Morpheme", "Root">
				| Dumling.Reading<"nl", "Morpheme", "Suffix">
				| Dumling.Reading<"nl", "Morpheme", "Suffixoid">
				| Dumling.Reading<"nl", "Saying", "Saying">
			>;
	  }
	| {
			kind: "Contribute" | "Correct";
			aspect: "semanticRelations";
			relation: DirectSemanticRelation;
			targetKind?: "lemma" | undefined;
			value: Array<
				| Dumling.Lemma<"de", "Foreign", "Foreign">
				| Dumling.Lemma<"de", "Lexeme", "ADJ">
				| Dumling.Lemma<"de", "Lexeme", "ADP">
				| Dumling.Lemma<"de", "Lexeme", "ADV">
				| Dumling.Lemma<"de", "Lexeme", "AUX">
				| Dumling.Lemma<"de", "Lexeme", "CCONJ">
				| Dumling.Lemma<"de", "Lexeme", "DET">
				| Dumling.Lemma<"de", "Lexeme", "INTJ">
				| Dumling.Lemma<"de", "Lexeme", "NOUN">
				| Dumling.Lemma<"de", "Lexeme", "NUM">
				| Dumling.Lemma<"de", "Lexeme", "PART">
				| Dumling.Lemma<"de", "Lexeme", "PRON">
				| Dumling.Lemma<"de", "Lexeme", "PROPN">
				| Dumling.Lemma<"de", "Lexeme", "PUNCT">
				| Dumling.Lemma<"de", "Lexeme", "SCONJ">
				| Dumling.Lemma<"de", "Lexeme", "SYM">
				| Dumling.Lemma<"de", "Lexeme", "VERB">
				| Dumling.Lemma<"de", "Locution", "ADJ">
				| Dumling.Lemma<"de", "Locution", "ADP">
				| Dumling.Lemma<"de", "Locution", "ADV">
				| Dumling.Lemma<"de", "Locution", "CCONJ">
				| Dumling.Lemma<"de", "Locution", "DET">
				| Dumling.Lemma<"de", "Locution", "INTJ">
				| Dumling.Lemma<"de", "Locution", "NOUN">
				| Dumling.Lemma<"de", "Locution", "NUM">
				| Dumling.Lemma<"de", "Locution", "PRON">
				| Dumling.Lemma<"de", "Locution", "SCONJ">
				| Dumling.Lemma<"de", "Locution", "VERB">
				| Dumling.Lemma<"de", "Morpheme", "Circumfix">
				| Dumling.Lemma<"de", "Morpheme", "Duplifix">
				| Dumling.Lemma<"de", "Morpheme", "Ending">
				| Dumling.Lemma<"de", "Morpheme", "Infix">
				| Dumling.Lemma<"de", "Morpheme", "Interfix">
				| Dumling.Lemma<"de", "Morpheme", "Prefix">
				| Dumling.Lemma<"de", "Morpheme", "Root">
				| Dumling.Lemma<"de", "Morpheme", "Suffix">
				| Dumling.Lemma<"de", "Morpheme", "Suffixoid">
				| Dumling.Lemma<"de", "Saying", "Saying">
				| Dumling.Lemma<"en", "Foreign", "Foreign">
				| Dumling.Lemma<"en", "Lexeme", "ADJ">
				| Dumling.Lemma<"en", "Lexeme", "ADP">
				| Dumling.Lemma<"en", "Lexeme", "ADV">
				| Dumling.Lemma<"en", "Lexeme", "AUX">
				| Dumling.Lemma<"en", "Lexeme", "CCONJ">
				| Dumling.Lemma<"en", "Lexeme", "DET">
				| Dumling.Lemma<"en", "Lexeme", "INTJ">
				| Dumling.Lemma<"en", "Lexeme", "NOUN">
				| Dumling.Lemma<"en", "Lexeme", "NUM">
				| Dumling.Lemma<"en", "Lexeme", "PART">
				| Dumling.Lemma<"en", "Lexeme", "PRON">
				| Dumling.Lemma<"en", "Lexeme", "PROPN">
				| Dumling.Lemma<"en", "Lexeme", "PUNCT">
				| Dumling.Lemma<"en", "Lexeme", "SCONJ">
				| Dumling.Lemma<"en", "Lexeme", "SYM">
				| Dumling.Lemma<"en", "Lexeme", "VERB">
				| Dumling.Lemma<"en", "Locution", "ADP">
				| Dumling.Lemma<"en", "Locution", "ADV">
				| Dumling.Lemma<"en", "Locution", "INTJ">
				| Dumling.Lemma<"en", "Locution", "NOUN">
				| Dumling.Lemma<"en", "Locution", "SCONJ">
				| Dumling.Lemma<"en", "Locution", "VERB">
				| Dumling.Lemma<"en", "Morpheme", "Circumfix">
				| Dumling.Lemma<"en", "Morpheme", "Duplifix">
				| Dumling.Lemma<"en", "Morpheme", "Infix">
				| Dumling.Lemma<"en", "Morpheme", "Interfix">
				| Dumling.Lemma<"en", "Morpheme", "Prefix">
				| Dumling.Lemma<"en", "Morpheme", "Root">
				| Dumling.Lemma<"en", "Morpheme", "Suffix">
				| Dumling.Lemma<"en", "Morpheme", "Suffixoid">
				| Dumling.Lemma<"en", "Saying", "Saying">
				| Dumling.Lemma<"he", "Foreign", "Foreign">
				| Dumling.Lemma<"he", "Lexeme", "ADJ">
				| Dumling.Lemma<"he", "Lexeme", "ADP">
				| Dumling.Lemma<"he", "Lexeme", "ADV">
				| Dumling.Lemma<"he", "Lexeme", "AUX">
				| Dumling.Lemma<"he", "Lexeme", "CCONJ">
				| Dumling.Lemma<"he", "Lexeme", "DET">
				| Dumling.Lemma<"he", "Lexeme", "INTJ">
				| Dumling.Lemma<"he", "Lexeme", "NOUN">
				| Dumling.Lemma<"he", "Lexeme", "NUM">
				| Dumling.Lemma<"he", "Lexeme", "PART">
				| Dumling.Lemma<"he", "Lexeme", "PRON">
				| Dumling.Lemma<"he", "Lexeme", "PROPN">
				| Dumling.Lemma<"he", "Lexeme", "PUNCT">
				| Dumling.Lemma<"he", "Lexeme", "SCONJ">
				| Dumling.Lemma<"he", "Lexeme", "SYM">
				| Dumling.Lemma<"he", "Lexeme", "VERB">
				| Dumling.Lemma<"he", "Locution", "ADV">
				| Dumling.Lemma<"he", "Locution", "INTJ">
				| Dumling.Lemma<"he", "Morpheme", "Circumfix">
				| Dumling.Lemma<"he", "Morpheme", "Duplifix">
				| Dumling.Lemma<"he", "Morpheme", "Infix">
				| Dumling.Lemma<"he", "Morpheme", "Interfix">
				| Dumling.Lemma<"he", "Morpheme", "Prefix">
				| Dumling.Lemma<"he", "Morpheme", "Root">
				| Dumling.Lemma<"he", "Morpheme", "Suffix">
				| Dumling.Lemma<"he", "Morpheme", "Suffixoid">
				| Dumling.Lemma<"he", "Morpheme", "Transfix">
				| Dumling.Lemma<"he", "Saying", "Saying">
				| Dumling.Lemma<"nl", "Foreign", "Foreign">
				| Dumling.Lemma<"nl", "Lexeme", "ADJ">
				| Dumling.Lemma<"nl", "Lexeme", "ADP">
				| Dumling.Lemma<"nl", "Lexeme", "ADV">
				| Dumling.Lemma<"nl", "Lexeme", "AUX">
				| Dumling.Lemma<"nl", "Lexeme", "CCONJ">
				| Dumling.Lemma<"nl", "Lexeme", "DET">
				| Dumling.Lemma<"nl", "Lexeme", "INTJ">
				| Dumling.Lemma<"nl", "Lexeme", "NOUN">
				| Dumling.Lemma<"nl", "Lexeme", "NUM">
				| Dumling.Lemma<"nl", "Lexeme", "PART">
				| Dumling.Lemma<"nl", "Lexeme", "PRON">
				| Dumling.Lemma<"nl", "Lexeme", "PROPN">
				| Dumling.Lemma<"nl", "Lexeme", "PUNCT">
				| Dumling.Lemma<"nl", "Lexeme", "SCONJ">
				| Dumling.Lemma<"nl", "Lexeme", "SYM">
				| Dumling.Lemma<"nl", "Lexeme", "VERB">
				| Dumling.Lemma<"nl", "Locution", "ADJ">
				| Dumling.Lemma<"nl", "Locution", "ADP">
				| Dumling.Lemma<"nl", "Locution", "ADV">
				| Dumling.Lemma<"nl", "Locution", "CCONJ">
				| Dumling.Lemma<"nl", "Locution", "DET">
				| Dumling.Lemma<"nl", "Locution", "INTJ">
				| Dumling.Lemma<"nl", "Locution", "NOUN">
				| Dumling.Lemma<"nl", "Locution", "NUM">
				| Dumling.Lemma<"nl", "Locution", "PRON">
				| Dumling.Lemma<"nl", "Locution", "SCONJ">
				| Dumling.Lemma<"nl", "Locution", "VERB">
				| Dumling.Lemma<"nl", "Morpheme", "Circumfix">
				| Dumling.Lemma<"nl", "Morpheme", "Duplifix">
				| Dumling.Lemma<"nl", "Morpheme", "Ending">
				| Dumling.Lemma<"nl", "Morpheme", "Infix">
				| Dumling.Lemma<"nl", "Morpheme", "Interfix">
				| Dumling.Lemma<"nl", "Morpheme", "Prefix">
				| Dumling.Lemma<"nl", "Morpheme", "Root">
				| Dumling.Lemma<"nl", "Morpheme", "Suffix">
				| Dumling.Lemma<"nl", "Morpheme", "Suffixoid">
				| Dumling.Lemma<"nl", "Saying", "Saying">
			>;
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
	source:
		| Dumling.Reading<"de", "Foreign", "Foreign">
		| Dumling.Reading<"de", "Lexeme", "ADJ">
		| Dumling.Reading<"de", "Lexeme", "ADP">
		| Dumling.Reading<"de", "Lexeme", "ADV">
		| Dumling.Reading<"de", "Lexeme", "AUX">
		| Dumling.Reading<"de", "Lexeme", "CCONJ">
		| Dumling.Reading<"de", "Lexeme", "DET">
		| Dumling.Reading<"de", "Lexeme", "INTJ">
		| Dumling.Reading<"de", "Lexeme", "NOUN">
		| Dumling.Reading<"de", "Lexeme", "NUM">
		| Dumling.Reading<"de", "Lexeme", "PART">
		| Dumling.Reading<"de", "Lexeme", "PRON">
		| Dumling.Reading<"de", "Lexeme", "PROPN">
		| Dumling.Reading<"de", "Lexeme", "PUNCT">
		| Dumling.Reading<"de", "Lexeme", "SCONJ">
		| Dumling.Reading<"de", "Lexeme", "SYM">
		| Dumling.Reading<"de", "Lexeme", "VERB">
		| Dumling.Reading<"de", "Locution", "ADJ">
		| Dumling.Reading<"de", "Locution", "ADP">
		| Dumling.Reading<"de", "Locution", "ADV">
		| Dumling.Reading<"de", "Locution", "CCONJ">
		| Dumling.Reading<"de", "Locution", "DET">
		| Dumling.Reading<"de", "Locution", "INTJ">
		| Dumling.Reading<"de", "Locution", "NOUN">
		| Dumling.Reading<"de", "Locution", "NUM">
		| Dumling.Reading<"de", "Locution", "PRON">
		| Dumling.Reading<"de", "Locution", "SCONJ">
		| Dumling.Reading<"de", "Locution", "VERB">
		| Dumling.Reading<"de", "Morpheme", "Circumfix">
		| Dumling.Reading<"de", "Morpheme", "Duplifix">
		| Dumling.Reading<"de", "Morpheme", "Ending">
		| Dumling.Reading<"de", "Morpheme", "Infix">
		| Dumling.Reading<"de", "Morpheme", "Interfix">
		| Dumling.Reading<"de", "Morpheme", "Prefix">
		| Dumling.Reading<"de", "Morpheme", "Root">
		| Dumling.Reading<"de", "Morpheme", "Suffix">
		| Dumling.Reading<"de", "Morpheme", "Suffixoid">
		| Dumling.Reading<"de", "Saying", "Saying">
		| Dumling.Reading<"en", "Foreign", "Foreign">
		| Dumling.Reading<"en", "Lexeme", "ADJ">
		| Dumling.Reading<"en", "Lexeme", "ADP">
		| Dumling.Reading<"en", "Lexeme", "ADV">
		| Dumling.Reading<"en", "Lexeme", "AUX">
		| Dumling.Reading<"en", "Lexeme", "CCONJ">
		| Dumling.Reading<"en", "Lexeme", "DET">
		| Dumling.Reading<"en", "Lexeme", "INTJ">
		| Dumling.Reading<"en", "Lexeme", "NOUN">
		| Dumling.Reading<"en", "Lexeme", "NUM">
		| Dumling.Reading<"en", "Lexeme", "PART">
		| Dumling.Reading<"en", "Lexeme", "PRON">
		| Dumling.Reading<"en", "Lexeme", "PROPN">
		| Dumling.Reading<"en", "Lexeme", "PUNCT">
		| Dumling.Reading<"en", "Lexeme", "SCONJ">
		| Dumling.Reading<"en", "Lexeme", "SYM">
		| Dumling.Reading<"en", "Lexeme", "VERB">
		| Dumling.Reading<"en", "Locution", "ADP">
		| Dumling.Reading<"en", "Locution", "ADV">
		| Dumling.Reading<"en", "Locution", "INTJ">
		| Dumling.Reading<"en", "Locution", "NOUN">
		| Dumling.Reading<"en", "Locution", "SCONJ">
		| Dumling.Reading<"en", "Locution", "VERB">
		| Dumling.Reading<"en", "Morpheme", "Circumfix">
		| Dumling.Reading<"en", "Morpheme", "Duplifix">
		| Dumling.Reading<"en", "Morpheme", "Infix">
		| Dumling.Reading<"en", "Morpheme", "Interfix">
		| Dumling.Reading<"en", "Morpheme", "Prefix">
		| Dumling.Reading<"en", "Morpheme", "Root">
		| Dumling.Reading<"en", "Morpheme", "Suffix">
		| Dumling.Reading<"en", "Morpheme", "Suffixoid">
		| Dumling.Reading<"en", "Saying", "Saying">
		| Dumling.Reading<"he", "Foreign", "Foreign">
		| Dumling.Reading<"he", "Lexeme", "ADJ">
		| Dumling.Reading<"he", "Lexeme", "ADP">
		| Dumling.Reading<"he", "Lexeme", "ADV">
		| Dumling.Reading<"he", "Lexeme", "AUX">
		| Dumling.Reading<"he", "Lexeme", "CCONJ">
		| Dumling.Reading<"he", "Lexeme", "DET">
		| Dumling.Reading<"he", "Lexeme", "INTJ">
		| Dumling.Reading<"he", "Lexeme", "NOUN">
		| Dumling.Reading<"he", "Lexeme", "NUM">
		| Dumling.Reading<"he", "Lexeme", "PART">
		| Dumling.Reading<"he", "Lexeme", "PRON">
		| Dumling.Reading<"he", "Lexeme", "PROPN">
		| Dumling.Reading<"he", "Lexeme", "PUNCT">
		| Dumling.Reading<"he", "Lexeme", "SCONJ">
		| Dumling.Reading<"he", "Lexeme", "SYM">
		| Dumling.Reading<"he", "Lexeme", "VERB">
		| Dumling.Reading<"he", "Locution", "ADV">
		| Dumling.Reading<"he", "Locution", "INTJ">
		| Dumling.Reading<"he", "Morpheme", "Circumfix">
		| Dumling.Reading<"he", "Morpheme", "Duplifix">
		| Dumling.Reading<"he", "Morpheme", "Infix">
		| Dumling.Reading<"he", "Morpheme", "Interfix">
		| Dumling.Reading<"he", "Morpheme", "Prefix">
		| Dumling.Reading<"he", "Morpheme", "Root">
		| Dumling.Reading<"he", "Morpheme", "Suffix">
		| Dumling.Reading<"he", "Morpheme", "Suffixoid">
		| Dumling.Reading<"he", "Morpheme", "Transfix">
		| Dumling.Reading<"he", "Saying", "Saying">
		| Dumling.Reading<"nl", "Foreign", "Foreign">
		| Dumling.Reading<"nl", "Lexeme", "ADJ">
		| Dumling.Reading<"nl", "Lexeme", "ADP">
		| Dumling.Reading<"nl", "Lexeme", "ADV">
		| Dumling.Reading<"nl", "Lexeme", "AUX">
		| Dumling.Reading<"nl", "Lexeme", "CCONJ">
		| Dumling.Reading<"nl", "Lexeme", "DET">
		| Dumling.Reading<"nl", "Lexeme", "INTJ">
		| Dumling.Reading<"nl", "Lexeme", "NOUN">
		| Dumling.Reading<"nl", "Lexeme", "NUM">
		| Dumling.Reading<"nl", "Lexeme", "PART">
		| Dumling.Reading<"nl", "Lexeme", "PRON">
		| Dumling.Reading<"nl", "Lexeme", "PROPN">
		| Dumling.Reading<"nl", "Lexeme", "PUNCT">
		| Dumling.Reading<"nl", "Lexeme", "SCONJ">
		| Dumling.Reading<"nl", "Lexeme", "SYM">
		| Dumling.Reading<"nl", "Lexeme", "VERB">
		| Dumling.Reading<"nl", "Locution", "ADJ">
		| Dumling.Reading<"nl", "Locution", "ADP">
		| Dumling.Reading<"nl", "Locution", "ADV">
		| Dumling.Reading<"nl", "Locution", "CCONJ">
		| Dumling.Reading<"nl", "Locution", "DET">
		| Dumling.Reading<"nl", "Locution", "INTJ">
		| Dumling.Reading<"nl", "Locution", "NOUN">
		| Dumling.Reading<"nl", "Locution", "NUM">
		| Dumling.Reading<"nl", "Locution", "PRON">
		| Dumling.Reading<"nl", "Locution", "SCONJ">
		| Dumling.Reading<"nl", "Locution", "VERB">
		| Dumling.Reading<"nl", "Morpheme", "Circumfix">
		| Dumling.Reading<"nl", "Morpheme", "Duplifix">
		| Dumling.Reading<"nl", "Morpheme", "Ending">
		| Dumling.Reading<"nl", "Morpheme", "Infix">
		| Dumling.Reading<"nl", "Morpheme", "Interfix">
		| Dumling.Reading<"nl", "Morpheme", "Prefix">
		| Dumling.Reading<"nl", "Morpheme", "Root">
		| Dumling.Reading<"nl", "Morpheme", "Suffix">
		| Dumling.Reading<"nl", "Morpheme", "Suffixoid">
		| Dumling.Reading<"nl", "Saying", "Saying">;
	relation: SemanticRelation;
	target:
		| (
				| Dumling.Lemma<"de", "Foreign", "Foreign">
				| Dumling.Lemma<"de", "Lexeme", "ADJ">
				| Dumling.Lemma<"de", "Lexeme", "ADP">
				| Dumling.Lemma<"de", "Lexeme", "ADV">
				| Dumling.Lemma<"de", "Lexeme", "AUX">
				| Dumling.Lemma<"de", "Lexeme", "CCONJ">
				| Dumling.Lemma<"de", "Lexeme", "DET">
				| Dumling.Lemma<"de", "Lexeme", "INTJ">
				| Dumling.Lemma<"de", "Lexeme", "NOUN">
				| Dumling.Lemma<"de", "Lexeme", "NUM">
				| Dumling.Lemma<"de", "Lexeme", "PART">
				| Dumling.Lemma<"de", "Lexeme", "PRON">
				| Dumling.Lemma<"de", "Lexeme", "PROPN">
				| Dumling.Lemma<"de", "Lexeme", "PUNCT">
				| Dumling.Lemma<"de", "Lexeme", "SCONJ">
				| Dumling.Lemma<"de", "Lexeme", "SYM">
				| Dumling.Lemma<"de", "Lexeme", "VERB">
				| Dumling.Lemma<"de", "Locution", "ADJ">
				| Dumling.Lemma<"de", "Locution", "ADP">
				| Dumling.Lemma<"de", "Locution", "ADV">
				| Dumling.Lemma<"de", "Locution", "CCONJ">
				| Dumling.Lemma<"de", "Locution", "DET">
				| Dumling.Lemma<"de", "Locution", "INTJ">
				| Dumling.Lemma<"de", "Locution", "NOUN">
				| Dumling.Lemma<"de", "Locution", "NUM">
				| Dumling.Lemma<"de", "Locution", "PRON">
				| Dumling.Lemma<"de", "Locution", "SCONJ">
				| Dumling.Lemma<"de", "Locution", "VERB">
				| Dumling.Lemma<"de", "Morpheme", "Circumfix">
				| Dumling.Lemma<"de", "Morpheme", "Duplifix">
				| Dumling.Lemma<"de", "Morpheme", "Ending">
				| Dumling.Lemma<"de", "Morpheme", "Infix">
				| Dumling.Lemma<"de", "Morpheme", "Interfix">
				| Dumling.Lemma<"de", "Morpheme", "Prefix">
				| Dumling.Lemma<"de", "Morpheme", "Root">
				| Dumling.Lemma<"de", "Morpheme", "Suffix">
				| Dumling.Lemma<"de", "Morpheme", "Suffixoid">
				| Dumling.Lemma<"de", "Saying", "Saying">
				| Dumling.Lemma<"en", "Foreign", "Foreign">
				| Dumling.Lemma<"en", "Lexeme", "ADJ">
				| Dumling.Lemma<"en", "Lexeme", "ADP">
				| Dumling.Lemma<"en", "Lexeme", "ADV">
				| Dumling.Lemma<"en", "Lexeme", "AUX">
				| Dumling.Lemma<"en", "Lexeme", "CCONJ">
				| Dumling.Lemma<"en", "Lexeme", "DET">
				| Dumling.Lemma<"en", "Lexeme", "INTJ">
				| Dumling.Lemma<"en", "Lexeme", "NOUN">
				| Dumling.Lemma<"en", "Lexeme", "NUM">
				| Dumling.Lemma<"en", "Lexeme", "PART">
				| Dumling.Lemma<"en", "Lexeme", "PRON">
				| Dumling.Lemma<"en", "Lexeme", "PROPN">
				| Dumling.Lemma<"en", "Lexeme", "PUNCT">
				| Dumling.Lemma<"en", "Lexeme", "SCONJ">
				| Dumling.Lemma<"en", "Lexeme", "SYM">
				| Dumling.Lemma<"en", "Lexeme", "VERB">
				| Dumling.Lemma<"en", "Locution", "ADP">
				| Dumling.Lemma<"en", "Locution", "ADV">
				| Dumling.Lemma<"en", "Locution", "INTJ">
				| Dumling.Lemma<"en", "Locution", "NOUN">
				| Dumling.Lemma<"en", "Locution", "SCONJ">
				| Dumling.Lemma<"en", "Locution", "VERB">
				| Dumling.Lemma<"en", "Morpheme", "Circumfix">
				| Dumling.Lemma<"en", "Morpheme", "Duplifix">
				| Dumling.Lemma<"en", "Morpheme", "Infix">
				| Dumling.Lemma<"en", "Morpheme", "Interfix">
				| Dumling.Lemma<"en", "Morpheme", "Prefix">
				| Dumling.Lemma<"en", "Morpheme", "Root">
				| Dumling.Lemma<"en", "Morpheme", "Suffix">
				| Dumling.Lemma<"en", "Morpheme", "Suffixoid">
				| Dumling.Lemma<"en", "Saying", "Saying">
				| Dumling.Lemma<"he", "Foreign", "Foreign">
				| Dumling.Lemma<"he", "Lexeme", "ADJ">
				| Dumling.Lemma<"he", "Lexeme", "ADP">
				| Dumling.Lemma<"he", "Lexeme", "ADV">
				| Dumling.Lemma<"he", "Lexeme", "AUX">
				| Dumling.Lemma<"he", "Lexeme", "CCONJ">
				| Dumling.Lemma<"he", "Lexeme", "DET">
				| Dumling.Lemma<"he", "Lexeme", "INTJ">
				| Dumling.Lemma<"he", "Lexeme", "NOUN">
				| Dumling.Lemma<"he", "Lexeme", "NUM">
				| Dumling.Lemma<"he", "Lexeme", "PART">
				| Dumling.Lemma<"he", "Lexeme", "PRON">
				| Dumling.Lemma<"he", "Lexeme", "PROPN">
				| Dumling.Lemma<"he", "Lexeme", "PUNCT">
				| Dumling.Lemma<"he", "Lexeme", "SCONJ">
				| Dumling.Lemma<"he", "Lexeme", "SYM">
				| Dumling.Lemma<"he", "Lexeme", "VERB">
				| Dumling.Lemma<"he", "Locution", "ADV">
				| Dumling.Lemma<"he", "Locution", "INTJ">
				| Dumling.Lemma<"he", "Morpheme", "Circumfix">
				| Dumling.Lemma<"he", "Morpheme", "Duplifix">
				| Dumling.Lemma<"he", "Morpheme", "Infix">
				| Dumling.Lemma<"he", "Morpheme", "Interfix">
				| Dumling.Lemma<"he", "Morpheme", "Prefix">
				| Dumling.Lemma<"he", "Morpheme", "Root">
				| Dumling.Lemma<"he", "Morpheme", "Suffix">
				| Dumling.Lemma<"he", "Morpheme", "Suffixoid">
				| Dumling.Lemma<"he", "Morpheme", "Transfix">
				| Dumling.Lemma<"he", "Saying", "Saying">
				| Dumling.Lemma<"nl", "Foreign", "Foreign">
				| Dumling.Lemma<"nl", "Lexeme", "ADJ">
				| Dumling.Lemma<"nl", "Lexeme", "ADP">
				| Dumling.Lemma<"nl", "Lexeme", "ADV">
				| Dumling.Lemma<"nl", "Lexeme", "AUX">
				| Dumling.Lemma<"nl", "Lexeme", "CCONJ">
				| Dumling.Lemma<"nl", "Lexeme", "DET">
				| Dumling.Lemma<"nl", "Lexeme", "INTJ">
				| Dumling.Lemma<"nl", "Lexeme", "NOUN">
				| Dumling.Lemma<"nl", "Lexeme", "NUM">
				| Dumling.Lemma<"nl", "Lexeme", "PART">
				| Dumling.Lemma<"nl", "Lexeme", "PRON">
				| Dumling.Lemma<"nl", "Lexeme", "PROPN">
				| Dumling.Lemma<"nl", "Lexeme", "PUNCT">
				| Dumling.Lemma<"nl", "Lexeme", "SCONJ">
				| Dumling.Lemma<"nl", "Lexeme", "SYM">
				| Dumling.Lemma<"nl", "Lexeme", "VERB">
				| Dumling.Lemma<"nl", "Locution", "ADJ">
				| Dumling.Lemma<"nl", "Locution", "ADP">
				| Dumling.Lemma<"nl", "Locution", "ADV">
				| Dumling.Lemma<"nl", "Locution", "CCONJ">
				| Dumling.Lemma<"nl", "Locution", "DET">
				| Dumling.Lemma<"nl", "Locution", "INTJ">
				| Dumling.Lemma<"nl", "Locution", "NOUN">
				| Dumling.Lemma<"nl", "Locution", "NUM">
				| Dumling.Lemma<"nl", "Locution", "PRON">
				| Dumling.Lemma<"nl", "Locution", "SCONJ">
				| Dumling.Lemma<"nl", "Locution", "VERB">
				| Dumling.Lemma<"nl", "Morpheme", "Circumfix">
				| Dumling.Lemma<"nl", "Morpheme", "Duplifix">
				| Dumling.Lemma<"nl", "Morpheme", "Ending">
				| Dumling.Lemma<"nl", "Morpheme", "Infix">
				| Dumling.Lemma<"nl", "Morpheme", "Interfix">
				| Dumling.Lemma<"nl", "Morpheme", "Prefix">
				| Dumling.Lemma<"nl", "Morpheme", "Root">
				| Dumling.Lemma<"nl", "Morpheme", "Suffix">
				| Dumling.Lemma<"nl", "Morpheme", "Suffixoid">
				| Dumling.Lemma<"nl", "Saying", "Saying">
		  )
		| (
				| Dumling.Reading<"de", "Foreign", "Foreign">
				| Dumling.Reading<"de", "Lexeme", "ADJ">
				| Dumling.Reading<"de", "Lexeme", "ADP">
				| Dumling.Reading<"de", "Lexeme", "ADV">
				| Dumling.Reading<"de", "Lexeme", "AUX">
				| Dumling.Reading<"de", "Lexeme", "CCONJ">
				| Dumling.Reading<"de", "Lexeme", "DET">
				| Dumling.Reading<"de", "Lexeme", "INTJ">
				| Dumling.Reading<"de", "Lexeme", "NOUN">
				| Dumling.Reading<"de", "Lexeme", "NUM">
				| Dumling.Reading<"de", "Lexeme", "PART">
				| Dumling.Reading<"de", "Lexeme", "PRON">
				| Dumling.Reading<"de", "Lexeme", "PROPN">
				| Dumling.Reading<"de", "Lexeme", "PUNCT">
				| Dumling.Reading<"de", "Lexeme", "SCONJ">
				| Dumling.Reading<"de", "Lexeme", "SYM">
				| Dumling.Reading<"de", "Lexeme", "VERB">
				| Dumling.Reading<"de", "Locution", "ADJ">
				| Dumling.Reading<"de", "Locution", "ADP">
				| Dumling.Reading<"de", "Locution", "ADV">
				| Dumling.Reading<"de", "Locution", "CCONJ">
				| Dumling.Reading<"de", "Locution", "DET">
				| Dumling.Reading<"de", "Locution", "INTJ">
				| Dumling.Reading<"de", "Locution", "NOUN">
				| Dumling.Reading<"de", "Locution", "NUM">
				| Dumling.Reading<"de", "Locution", "PRON">
				| Dumling.Reading<"de", "Locution", "SCONJ">
				| Dumling.Reading<"de", "Locution", "VERB">
				| Dumling.Reading<"de", "Morpheme", "Circumfix">
				| Dumling.Reading<"de", "Morpheme", "Duplifix">
				| Dumling.Reading<"de", "Morpheme", "Ending">
				| Dumling.Reading<"de", "Morpheme", "Infix">
				| Dumling.Reading<"de", "Morpheme", "Interfix">
				| Dumling.Reading<"de", "Morpheme", "Prefix">
				| Dumling.Reading<"de", "Morpheme", "Root">
				| Dumling.Reading<"de", "Morpheme", "Suffix">
				| Dumling.Reading<"de", "Morpheme", "Suffixoid">
				| Dumling.Reading<"de", "Saying", "Saying">
				| Dumling.Reading<"en", "Foreign", "Foreign">
				| Dumling.Reading<"en", "Lexeme", "ADJ">
				| Dumling.Reading<"en", "Lexeme", "ADP">
				| Dumling.Reading<"en", "Lexeme", "ADV">
				| Dumling.Reading<"en", "Lexeme", "AUX">
				| Dumling.Reading<"en", "Lexeme", "CCONJ">
				| Dumling.Reading<"en", "Lexeme", "DET">
				| Dumling.Reading<"en", "Lexeme", "INTJ">
				| Dumling.Reading<"en", "Lexeme", "NOUN">
				| Dumling.Reading<"en", "Lexeme", "NUM">
				| Dumling.Reading<"en", "Lexeme", "PART">
				| Dumling.Reading<"en", "Lexeme", "PRON">
				| Dumling.Reading<"en", "Lexeme", "PROPN">
				| Dumling.Reading<"en", "Lexeme", "PUNCT">
				| Dumling.Reading<"en", "Lexeme", "SCONJ">
				| Dumling.Reading<"en", "Lexeme", "SYM">
				| Dumling.Reading<"en", "Lexeme", "VERB">
				| Dumling.Reading<"en", "Locution", "ADP">
				| Dumling.Reading<"en", "Locution", "ADV">
				| Dumling.Reading<"en", "Locution", "INTJ">
				| Dumling.Reading<"en", "Locution", "NOUN">
				| Dumling.Reading<"en", "Locution", "SCONJ">
				| Dumling.Reading<"en", "Locution", "VERB">
				| Dumling.Reading<"en", "Morpheme", "Circumfix">
				| Dumling.Reading<"en", "Morpheme", "Duplifix">
				| Dumling.Reading<"en", "Morpheme", "Infix">
				| Dumling.Reading<"en", "Morpheme", "Interfix">
				| Dumling.Reading<"en", "Morpheme", "Prefix">
				| Dumling.Reading<"en", "Morpheme", "Root">
				| Dumling.Reading<"en", "Morpheme", "Suffix">
				| Dumling.Reading<"en", "Morpheme", "Suffixoid">
				| Dumling.Reading<"en", "Saying", "Saying">
				| Dumling.Reading<"he", "Foreign", "Foreign">
				| Dumling.Reading<"he", "Lexeme", "ADJ">
				| Dumling.Reading<"he", "Lexeme", "ADP">
				| Dumling.Reading<"he", "Lexeme", "ADV">
				| Dumling.Reading<"he", "Lexeme", "AUX">
				| Dumling.Reading<"he", "Lexeme", "CCONJ">
				| Dumling.Reading<"he", "Lexeme", "DET">
				| Dumling.Reading<"he", "Lexeme", "INTJ">
				| Dumling.Reading<"he", "Lexeme", "NOUN">
				| Dumling.Reading<"he", "Lexeme", "NUM">
				| Dumling.Reading<"he", "Lexeme", "PART">
				| Dumling.Reading<"he", "Lexeme", "PRON">
				| Dumling.Reading<"he", "Lexeme", "PROPN">
				| Dumling.Reading<"he", "Lexeme", "PUNCT">
				| Dumling.Reading<"he", "Lexeme", "SCONJ">
				| Dumling.Reading<"he", "Lexeme", "SYM">
				| Dumling.Reading<"he", "Lexeme", "VERB">
				| Dumling.Reading<"he", "Locution", "ADV">
				| Dumling.Reading<"he", "Locution", "INTJ">
				| Dumling.Reading<"he", "Morpheme", "Circumfix">
				| Dumling.Reading<"he", "Morpheme", "Duplifix">
				| Dumling.Reading<"he", "Morpheme", "Infix">
				| Dumling.Reading<"he", "Morpheme", "Interfix">
				| Dumling.Reading<"he", "Morpheme", "Prefix">
				| Dumling.Reading<"he", "Morpheme", "Root">
				| Dumling.Reading<"he", "Morpheme", "Suffix">
				| Dumling.Reading<"he", "Morpheme", "Suffixoid">
				| Dumling.Reading<"he", "Morpheme", "Transfix">
				| Dumling.Reading<"he", "Saying", "Saying">
				| Dumling.Reading<"nl", "Foreign", "Foreign">
				| Dumling.Reading<"nl", "Lexeme", "ADJ">
				| Dumling.Reading<"nl", "Lexeme", "ADP">
				| Dumling.Reading<"nl", "Lexeme", "ADV">
				| Dumling.Reading<"nl", "Lexeme", "AUX">
				| Dumling.Reading<"nl", "Lexeme", "CCONJ">
				| Dumling.Reading<"nl", "Lexeme", "DET">
				| Dumling.Reading<"nl", "Lexeme", "INTJ">
				| Dumling.Reading<"nl", "Lexeme", "NOUN">
				| Dumling.Reading<"nl", "Lexeme", "NUM">
				| Dumling.Reading<"nl", "Lexeme", "PART">
				| Dumling.Reading<"nl", "Lexeme", "PRON">
				| Dumling.Reading<"nl", "Lexeme", "PROPN">
				| Dumling.Reading<"nl", "Lexeme", "PUNCT">
				| Dumling.Reading<"nl", "Lexeme", "SCONJ">
				| Dumling.Reading<"nl", "Lexeme", "SYM">
				| Dumling.Reading<"nl", "Lexeme", "VERB">
				| Dumling.Reading<"nl", "Locution", "ADJ">
				| Dumling.Reading<"nl", "Locution", "ADP">
				| Dumling.Reading<"nl", "Locution", "ADV">
				| Dumling.Reading<"nl", "Locution", "CCONJ">
				| Dumling.Reading<"nl", "Locution", "DET">
				| Dumling.Reading<"nl", "Locution", "INTJ">
				| Dumling.Reading<"nl", "Locution", "NOUN">
				| Dumling.Reading<"nl", "Locution", "NUM">
				| Dumling.Reading<"nl", "Locution", "PRON">
				| Dumling.Reading<"nl", "Locution", "SCONJ">
				| Dumling.Reading<"nl", "Locution", "VERB">
				| Dumling.Reading<"nl", "Morpheme", "Circumfix">
				| Dumling.Reading<"nl", "Morpheme", "Duplifix">
				| Dumling.Reading<"nl", "Morpheme", "Ending">
				| Dumling.Reading<"nl", "Morpheme", "Infix">
				| Dumling.Reading<"nl", "Morpheme", "Interfix">
				| Dumling.Reading<"nl", "Morpheme", "Prefix">
				| Dumling.Reading<"nl", "Morpheme", "Root">
				| Dumling.Reading<"nl", "Morpheme", "Suffix">
				| Dumling.Reading<"nl", "Morpheme", "Suffixoid">
				| Dumling.Reading<"nl", "Saying", "Saying">
		  );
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
	source:
		| Dumling.Reading<"de", "Foreign", "Foreign">
		| Dumling.Reading<"de", "Lexeme", "ADJ">
		| Dumling.Reading<"de", "Lexeme", "ADP">
		| Dumling.Reading<"de", "Lexeme", "ADV">
		| Dumling.Reading<"de", "Lexeme", "AUX">
		| Dumling.Reading<"de", "Lexeme", "CCONJ">
		| Dumling.Reading<"de", "Lexeme", "DET">
		| Dumling.Reading<"de", "Lexeme", "INTJ">
		| Dumling.Reading<"de", "Lexeme", "NOUN">
		| Dumling.Reading<"de", "Lexeme", "NUM">
		| Dumling.Reading<"de", "Lexeme", "PART">
		| Dumling.Reading<"de", "Lexeme", "PRON">
		| Dumling.Reading<"de", "Lexeme", "PROPN">
		| Dumling.Reading<"de", "Lexeme", "PUNCT">
		| Dumling.Reading<"de", "Lexeme", "SCONJ">
		| Dumling.Reading<"de", "Lexeme", "SYM">
		| Dumling.Reading<"de", "Lexeme", "VERB">
		| Dumling.Reading<"de", "Locution", "ADJ">
		| Dumling.Reading<"de", "Locution", "ADP">
		| Dumling.Reading<"de", "Locution", "ADV">
		| Dumling.Reading<"de", "Locution", "CCONJ">
		| Dumling.Reading<"de", "Locution", "DET">
		| Dumling.Reading<"de", "Locution", "INTJ">
		| Dumling.Reading<"de", "Locution", "NOUN">
		| Dumling.Reading<"de", "Locution", "NUM">
		| Dumling.Reading<"de", "Locution", "PRON">
		| Dumling.Reading<"de", "Locution", "SCONJ">
		| Dumling.Reading<"de", "Locution", "VERB">
		| Dumling.Reading<"de", "Morpheme", "Circumfix">
		| Dumling.Reading<"de", "Morpheme", "Duplifix">
		| Dumling.Reading<"de", "Morpheme", "Ending">
		| Dumling.Reading<"de", "Morpheme", "Infix">
		| Dumling.Reading<"de", "Morpheme", "Interfix">
		| Dumling.Reading<"de", "Morpheme", "Prefix">
		| Dumling.Reading<"de", "Morpheme", "Root">
		| Dumling.Reading<"de", "Morpheme", "Suffix">
		| Dumling.Reading<"de", "Morpheme", "Suffixoid">
		| Dumling.Reading<"de", "Saying", "Saying">
		| Dumling.Reading<"en", "Foreign", "Foreign">
		| Dumling.Reading<"en", "Lexeme", "ADJ">
		| Dumling.Reading<"en", "Lexeme", "ADP">
		| Dumling.Reading<"en", "Lexeme", "ADV">
		| Dumling.Reading<"en", "Lexeme", "AUX">
		| Dumling.Reading<"en", "Lexeme", "CCONJ">
		| Dumling.Reading<"en", "Lexeme", "DET">
		| Dumling.Reading<"en", "Lexeme", "INTJ">
		| Dumling.Reading<"en", "Lexeme", "NOUN">
		| Dumling.Reading<"en", "Lexeme", "NUM">
		| Dumling.Reading<"en", "Lexeme", "PART">
		| Dumling.Reading<"en", "Lexeme", "PRON">
		| Dumling.Reading<"en", "Lexeme", "PROPN">
		| Dumling.Reading<"en", "Lexeme", "PUNCT">
		| Dumling.Reading<"en", "Lexeme", "SCONJ">
		| Dumling.Reading<"en", "Lexeme", "SYM">
		| Dumling.Reading<"en", "Lexeme", "VERB">
		| Dumling.Reading<"en", "Locution", "ADP">
		| Dumling.Reading<"en", "Locution", "ADV">
		| Dumling.Reading<"en", "Locution", "INTJ">
		| Dumling.Reading<"en", "Locution", "NOUN">
		| Dumling.Reading<"en", "Locution", "SCONJ">
		| Dumling.Reading<"en", "Locution", "VERB">
		| Dumling.Reading<"en", "Morpheme", "Circumfix">
		| Dumling.Reading<"en", "Morpheme", "Duplifix">
		| Dumling.Reading<"en", "Morpheme", "Infix">
		| Dumling.Reading<"en", "Morpheme", "Interfix">
		| Dumling.Reading<"en", "Morpheme", "Prefix">
		| Dumling.Reading<"en", "Morpheme", "Root">
		| Dumling.Reading<"en", "Morpheme", "Suffix">
		| Dumling.Reading<"en", "Morpheme", "Suffixoid">
		| Dumling.Reading<"en", "Saying", "Saying">
		| Dumling.Reading<"he", "Foreign", "Foreign">
		| Dumling.Reading<"he", "Lexeme", "ADJ">
		| Dumling.Reading<"he", "Lexeme", "ADP">
		| Dumling.Reading<"he", "Lexeme", "ADV">
		| Dumling.Reading<"he", "Lexeme", "AUX">
		| Dumling.Reading<"he", "Lexeme", "CCONJ">
		| Dumling.Reading<"he", "Lexeme", "DET">
		| Dumling.Reading<"he", "Lexeme", "INTJ">
		| Dumling.Reading<"he", "Lexeme", "NOUN">
		| Dumling.Reading<"he", "Lexeme", "NUM">
		| Dumling.Reading<"he", "Lexeme", "PART">
		| Dumling.Reading<"he", "Lexeme", "PRON">
		| Dumling.Reading<"he", "Lexeme", "PROPN">
		| Dumling.Reading<"he", "Lexeme", "PUNCT">
		| Dumling.Reading<"he", "Lexeme", "SCONJ">
		| Dumling.Reading<"he", "Lexeme", "SYM">
		| Dumling.Reading<"he", "Lexeme", "VERB">
		| Dumling.Reading<"he", "Locution", "ADV">
		| Dumling.Reading<"he", "Locution", "INTJ">
		| Dumling.Reading<"he", "Morpheme", "Circumfix">
		| Dumling.Reading<"he", "Morpheme", "Duplifix">
		| Dumling.Reading<"he", "Morpheme", "Infix">
		| Dumling.Reading<"he", "Morpheme", "Interfix">
		| Dumling.Reading<"he", "Morpheme", "Prefix">
		| Dumling.Reading<"he", "Morpheme", "Root">
		| Dumling.Reading<"he", "Morpheme", "Suffix">
		| Dumling.Reading<"he", "Morpheme", "Suffixoid">
		| Dumling.Reading<"he", "Morpheme", "Transfix">
		| Dumling.Reading<"he", "Saying", "Saying">
		| Dumling.Reading<"nl", "Foreign", "Foreign">
		| Dumling.Reading<"nl", "Lexeme", "ADJ">
		| Dumling.Reading<"nl", "Lexeme", "ADP">
		| Dumling.Reading<"nl", "Lexeme", "ADV">
		| Dumling.Reading<"nl", "Lexeme", "AUX">
		| Dumling.Reading<"nl", "Lexeme", "CCONJ">
		| Dumling.Reading<"nl", "Lexeme", "DET">
		| Dumling.Reading<"nl", "Lexeme", "INTJ">
		| Dumling.Reading<"nl", "Lexeme", "NOUN">
		| Dumling.Reading<"nl", "Lexeme", "NUM">
		| Dumling.Reading<"nl", "Lexeme", "PART">
		| Dumling.Reading<"nl", "Lexeme", "PRON">
		| Dumling.Reading<"nl", "Lexeme", "PROPN">
		| Dumling.Reading<"nl", "Lexeme", "PUNCT">
		| Dumling.Reading<"nl", "Lexeme", "SCONJ">
		| Dumling.Reading<"nl", "Lexeme", "SYM">
		| Dumling.Reading<"nl", "Lexeme", "VERB">
		| Dumling.Reading<"nl", "Locution", "ADJ">
		| Dumling.Reading<"nl", "Locution", "ADP">
		| Dumling.Reading<"nl", "Locution", "ADV">
		| Dumling.Reading<"nl", "Locution", "CCONJ">
		| Dumling.Reading<"nl", "Locution", "DET">
		| Dumling.Reading<"nl", "Locution", "INTJ">
		| Dumling.Reading<"nl", "Locution", "NOUN">
		| Dumling.Reading<"nl", "Locution", "NUM">
		| Dumling.Reading<"nl", "Locution", "PRON">
		| Dumling.Reading<"nl", "Locution", "SCONJ">
		| Dumling.Reading<"nl", "Locution", "VERB">
		| Dumling.Reading<"nl", "Morpheme", "Circumfix">
		| Dumling.Reading<"nl", "Morpheme", "Duplifix">
		| Dumling.Reading<"nl", "Morpheme", "Ending">
		| Dumling.Reading<"nl", "Morpheme", "Infix">
		| Dumling.Reading<"nl", "Morpheme", "Interfix">
		| Dumling.Reading<"nl", "Morpheme", "Prefix">
		| Dumling.Reading<"nl", "Morpheme", "Root">
		| Dumling.Reading<"nl", "Morpheme", "Suffix">
		| Dumling.Reading<"nl", "Morpheme", "Suffixoid">
		| Dumling.Reading<"nl", "Saying", "Saying">;
	relation: GovernmentRelation;
	target:
		| (
				| Dumling.Lemma<"de", "Foreign", "Foreign">
				| Dumling.Lemma<"de", "Lexeme", "ADJ">
				| Dumling.Lemma<"de", "Lexeme", "ADP">
				| Dumling.Lemma<"de", "Lexeme", "ADV">
				| Dumling.Lemma<"de", "Lexeme", "AUX">
				| Dumling.Lemma<"de", "Lexeme", "CCONJ">
				| Dumling.Lemma<"de", "Lexeme", "DET">
				| Dumling.Lemma<"de", "Lexeme", "INTJ">
				| Dumling.Lemma<"de", "Lexeme", "NOUN">
				| Dumling.Lemma<"de", "Lexeme", "NUM">
				| Dumling.Lemma<"de", "Lexeme", "PART">
				| Dumling.Lemma<"de", "Lexeme", "PRON">
				| Dumling.Lemma<"de", "Lexeme", "PROPN">
				| Dumling.Lemma<"de", "Lexeme", "PUNCT">
				| Dumling.Lemma<"de", "Lexeme", "SCONJ">
				| Dumling.Lemma<"de", "Lexeme", "SYM">
				| Dumling.Lemma<"de", "Lexeme", "VERB">
				| Dumling.Lemma<"de", "Locution", "ADJ">
				| Dumling.Lemma<"de", "Locution", "ADP">
				| Dumling.Lemma<"de", "Locution", "ADV">
				| Dumling.Lemma<"de", "Locution", "CCONJ">
				| Dumling.Lemma<"de", "Locution", "DET">
				| Dumling.Lemma<"de", "Locution", "INTJ">
				| Dumling.Lemma<"de", "Locution", "NOUN">
				| Dumling.Lemma<"de", "Locution", "NUM">
				| Dumling.Lemma<"de", "Locution", "PRON">
				| Dumling.Lemma<"de", "Locution", "SCONJ">
				| Dumling.Lemma<"de", "Locution", "VERB">
				| Dumling.Lemma<"de", "Morpheme", "Circumfix">
				| Dumling.Lemma<"de", "Morpheme", "Duplifix">
				| Dumling.Lemma<"de", "Morpheme", "Ending">
				| Dumling.Lemma<"de", "Morpheme", "Infix">
				| Dumling.Lemma<"de", "Morpheme", "Interfix">
				| Dumling.Lemma<"de", "Morpheme", "Prefix">
				| Dumling.Lemma<"de", "Morpheme", "Root">
				| Dumling.Lemma<"de", "Morpheme", "Suffix">
				| Dumling.Lemma<"de", "Morpheme", "Suffixoid">
				| Dumling.Lemma<"de", "Saying", "Saying">
				| Dumling.Lemma<"en", "Foreign", "Foreign">
				| Dumling.Lemma<"en", "Lexeme", "ADJ">
				| Dumling.Lemma<"en", "Lexeme", "ADP">
				| Dumling.Lemma<"en", "Lexeme", "ADV">
				| Dumling.Lemma<"en", "Lexeme", "AUX">
				| Dumling.Lemma<"en", "Lexeme", "CCONJ">
				| Dumling.Lemma<"en", "Lexeme", "DET">
				| Dumling.Lemma<"en", "Lexeme", "INTJ">
				| Dumling.Lemma<"en", "Lexeme", "NOUN">
				| Dumling.Lemma<"en", "Lexeme", "NUM">
				| Dumling.Lemma<"en", "Lexeme", "PART">
				| Dumling.Lemma<"en", "Lexeme", "PRON">
				| Dumling.Lemma<"en", "Lexeme", "PROPN">
				| Dumling.Lemma<"en", "Lexeme", "PUNCT">
				| Dumling.Lemma<"en", "Lexeme", "SCONJ">
				| Dumling.Lemma<"en", "Lexeme", "SYM">
				| Dumling.Lemma<"en", "Lexeme", "VERB">
				| Dumling.Lemma<"en", "Locution", "ADP">
				| Dumling.Lemma<"en", "Locution", "ADV">
				| Dumling.Lemma<"en", "Locution", "INTJ">
				| Dumling.Lemma<"en", "Locution", "NOUN">
				| Dumling.Lemma<"en", "Locution", "SCONJ">
				| Dumling.Lemma<"en", "Locution", "VERB">
				| Dumling.Lemma<"en", "Morpheme", "Circumfix">
				| Dumling.Lemma<"en", "Morpheme", "Duplifix">
				| Dumling.Lemma<"en", "Morpheme", "Infix">
				| Dumling.Lemma<"en", "Morpheme", "Interfix">
				| Dumling.Lemma<"en", "Morpheme", "Prefix">
				| Dumling.Lemma<"en", "Morpheme", "Root">
				| Dumling.Lemma<"en", "Morpheme", "Suffix">
				| Dumling.Lemma<"en", "Morpheme", "Suffixoid">
				| Dumling.Lemma<"en", "Saying", "Saying">
				| Dumling.Lemma<"he", "Foreign", "Foreign">
				| Dumling.Lemma<"he", "Lexeme", "ADJ">
				| Dumling.Lemma<"he", "Lexeme", "ADP">
				| Dumling.Lemma<"he", "Lexeme", "ADV">
				| Dumling.Lemma<"he", "Lexeme", "AUX">
				| Dumling.Lemma<"he", "Lexeme", "CCONJ">
				| Dumling.Lemma<"he", "Lexeme", "DET">
				| Dumling.Lemma<"he", "Lexeme", "INTJ">
				| Dumling.Lemma<"he", "Lexeme", "NOUN">
				| Dumling.Lemma<"he", "Lexeme", "NUM">
				| Dumling.Lemma<"he", "Lexeme", "PART">
				| Dumling.Lemma<"he", "Lexeme", "PRON">
				| Dumling.Lemma<"he", "Lexeme", "PROPN">
				| Dumling.Lemma<"he", "Lexeme", "PUNCT">
				| Dumling.Lemma<"he", "Lexeme", "SCONJ">
				| Dumling.Lemma<"he", "Lexeme", "SYM">
				| Dumling.Lemma<"he", "Lexeme", "VERB">
				| Dumling.Lemma<"he", "Locution", "ADV">
				| Dumling.Lemma<"he", "Locution", "INTJ">
				| Dumling.Lemma<"he", "Morpheme", "Circumfix">
				| Dumling.Lemma<"he", "Morpheme", "Duplifix">
				| Dumling.Lemma<"he", "Morpheme", "Infix">
				| Dumling.Lemma<"he", "Morpheme", "Interfix">
				| Dumling.Lemma<"he", "Morpheme", "Prefix">
				| Dumling.Lemma<"he", "Morpheme", "Root">
				| Dumling.Lemma<"he", "Morpheme", "Suffix">
				| Dumling.Lemma<"he", "Morpheme", "Suffixoid">
				| Dumling.Lemma<"he", "Morpheme", "Transfix">
				| Dumling.Lemma<"he", "Saying", "Saying">
				| Dumling.Lemma<"nl", "Foreign", "Foreign">
				| Dumling.Lemma<"nl", "Lexeme", "ADJ">
				| Dumling.Lemma<"nl", "Lexeme", "ADP">
				| Dumling.Lemma<"nl", "Lexeme", "ADV">
				| Dumling.Lemma<"nl", "Lexeme", "AUX">
				| Dumling.Lemma<"nl", "Lexeme", "CCONJ">
				| Dumling.Lemma<"nl", "Lexeme", "DET">
				| Dumling.Lemma<"nl", "Lexeme", "INTJ">
				| Dumling.Lemma<"nl", "Lexeme", "NOUN">
				| Dumling.Lemma<"nl", "Lexeme", "NUM">
				| Dumling.Lemma<"nl", "Lexeme", "PART">
				| Dumling.Lemma<"nl", "Lexeme", "PRON">
				| Dumling.Lemma<"nl", "Lexeme", "PROPN">
				| Dumling.Lemma<"nl", "Lexeme", "PUNCT">
				| Dumling.Lemma<"nl", "Lexeme", "SCONJ">
				| Dumling.Lemma<"nl", "Lexeme", "SYM">
				| Dumling.Lemma<"nl", "Lexeme", "VERB">
				| Dumling.Lemma<"nl", "Locution", "ADJ">
				| Dumling.Lemma<"nl", "Locution", "ADP">
				| Dumling.Lemma<"nl", "Locution", "ADV">
				| Dumling.Lemma<"nl", "Locution", "CCONJ">
				| Dumling.Lemma<"nl", "Locution", "DET">
				| Dumling.Lemma<"nl", "Locution", "INTJ">
				| Dumling.Lemma<"nl", "Locution", "NOUN">
				| Dumling.Lemma<"nl", "Locution", "NUM">
				| Dumling.Lemma<"nl", "Locution", "PRON">
				| Dumling.Lemma<"nl", "Locution", "SCONJ">
				| Dumling.Lemma<"nl", "Locution", "VERB">
				| Dumling.Lemma<"nl", "Morpheme", "Circumfix">
				| Dumling.Lemma<"nl", "Morpheme", "Duplifix">
				| Dumling.Lemma<"nl", "Morpheme", "Ending">
				| Dumling.Lemma<"nl", "Morpheme", "Infix">
				| Dumling.Lemma<"nl", "Morpheme", "Interfix">
				| Dumling.Lemma<"nl", "Morpheme", "Prefix">
				| Dumling.Lemma<"nl", "Morpheme", "Root">
				| Dumling.Lemma<"nl", "Morpheme", "Suffix">
				| Dumling.Lemma<"nl", "Morpheme", "Suffixoid">
				| Dumling.Lemma<"nl", "Saying", "Saying">
		  )
		| (
				| Dumling.Reading<"de", "Foreign", "Foreign">
				| Dumling.Reading<"de", "Lexeme", "ADJ">
				| Dumling.Reading<"de", "Lexeme", "ADP">
				| Dumling.Reading<"de", "Lexeme", "ADV">
				| Dumling.Reading<"de", "Lexeme", "AUX">
				| Dumling.Reading<"de", "Lexeme", "CCONJ">
				| Dumling.Reading<"de", "Lexeme", "DET">
				| Dumling.Reading<"de", "Lexeme", "INTJ">
				| Dumling.Reading<"de", "Lexeme", "NOUN">
				| Dumling.Reading<"de", "Lexeme", "NUM">
				| Dumling.Reading<"de", "Lexeme", "PART">
				| Dumling.Reading<"de", "Lexeme", "PRON">
				| Dumling.Reading<"de", "Lexeme", "PROPN">
				| Dumling.Reading<"de", "Lexeme", "PUNCT">
				| Dumling.Reading<"de", "Lexeme", "SCONJ">
				| Dumling.Reading<"de", "Lexeme", "SYM">
				| Dumling.Reading<"de", "Lexeme", "VERB">
				| Dumling.Reading<"de", "Locution", "ADJ">
				| Dumling.Reading<"de", "Locution", "ADP">
				| Dumling.Reading<"de", "Locution", "ADV">
				| Dumling.Reading<"de", "Locution", "CCONJ">
				| Dumling.Reading<"de", "Locution", "DET">
				| Dumling.Reading<"de", "Locution", "INTJ">
				| Dumling.Reading<"de", "Locution", "NOUN">
				| Dumling.Reading<"de", "Locution", "NUM">
				| Dumling.Reading<"de", "Locution", "PRON">
				| Dumling.Reading<"de", "Locution", "SCONJ">
				| Dumling.Reading<"de", "Locution", "VERB">
				| Dumling.Reading<"de", "Morpheme", "Circumfix">
				| Dumling.Reading<"de", "Morpheme", "Duplifix">
				| Dumling.Reading<"de", "Morpheme", "Ending">
				| Dumling.Reading<"de", "Morpheme", "Infix">
				| Dumling.Reading<"de", "Morpheme", "Interfix">
				| Dumling.Reading<"de", "Morpheme", "Prefix">
				| Dumling.Reading<"de", "Morpheme", "Root">
				| Dumling.Reading<"de", "Morpheme", "Suffix">
				| Dumling.Reading<"de", "Morpheme", "Suffixoid">
				| Dumling.Reading<"de", "Saying", "Saying">
				| Dumling.Reading<"en", "Foreign", "Foreign">
				| Dumling.Reading<"en", "Lexeme", "ADJ">
				| Dumling.Reading<"en", "Lexeme", "ADP">
				| Dumling.Reading<"en", "Lexeme", "ADV">
				| Dumling.Reading<"en", "Lexeme", "AUX">
				| Dumling.Reading<"en", "Lexeme", "CCONJ">
				| Dumling.Reading<"en", "Lexeme", "DET">
				| Dumling.Reading<"en", "Lexeme", "INTJ">
				| Dumling.Reading<"en", "Lexeme", "NOUN">
				| Dumling.Reading<"en", "Lexeme", "NUM">
				| Dumling.Reading<"en", "Lexeme", "PART">
				| Dumling.Reading<"en", "Lexeme", "PRON">
				| Dumling.Reading<"en", "Lexeme", "PROPN">
				| Dumling.Reading<"en", "Lexeme", "PUNCT">
				| Dumling.Reading<"en", "Lexeme", "SCONJ">
				| Dumling.Reading<"en", "Lexeme", "SYM">
				| Dumling.Reading<"en", "Lexeme", "VERB">
				| Dumling.Reading<"en", "Locution", "ADP">
				| Dumling.Reading<"en", "Locution", "ADV">
				| Dumling.Reading<"en", "Locution", "INTJ">
				| Dumling.Reading<"en", "Locution", "NOUN">
				| Dumling.Reading<"en", "Locution", "SCONJ">
				| Dumling.Reading<"en", "Locution", "VERB">
				| Dumling.Reading<"en", "Morpheme", "Circumfix">
				| Dumling.Reading<"en", "Morpheme", "Duplifix">
				| Dumling.Reading<"en", "Morpheme", "Infix">
				| Dumling.Reading<"en", "Morpheme", "Interfix">
				| Dumling.Reading<"en", "Morpheme", "Prefix">
				| Dumling.Reading<"en", "Morpheme", "Root">
				| Dumling.Reading<"en", "Morpheme", "Suffix">
				| Dumling.Reading<"en", "Morpheme", "Suffixoid">
				| Dumling.Reading<"en", "Saying", "Saying">
				| Dumling.Reading<"he", "Foreign", "Foreign">
				| Dumling.Reading<"he", "Lexeme", "ADJ">
				| Dumling.Reading<"he", "Lexeme", "ADP">
				| Dumling.Reading<"he", "Lexeme", "ADV">
				| Dumling.Reading<"he", "Lexeme", "AUX">
				| Dumling.Reading<"he", "Lexeme", "CCONJ">
				| Dumling.Reading<"he", "Lexeme", "DET">
				| Dumling.Reading<"he", "Lexeme", "INTJ">
				| Dumling.Reading<"he", "Lexeme", "NOUN">
				| Dumling.Reading<"he", "Lexeme", "NUM">
				| Dumling.Reading<"he", "Lexeme", "PART">
				| Dumling.Reading<"he", "Lexeme", "PRON">
				| Dumling.Reading<"he", "Lexeme", "PROPN">
				| Dumling.Reading<"he", "Lexeme", "PUNCT">
				| Dumling.Reading<"he", "Lexeme", "SCONJ">
				| Dumling.Reading<"he", "Lexeme", "SYM">
				| Dumling.Reading<"he", "Lexeme", "VERB">
				| Dumling.Reading<"he", "Locution", "ADV">
				| Dumling.Reading<"he", "Locution", "INTJ">
				| Dumling.Reading<"he", "Morpheme", "Circumfix">
				| Dumling.Reading<"he", "Morpheme", "Duplifix">
				| Dumling.Reading<"he", "Morpheme", "Infix">
				| Dumling.Reading<"he", "Morpheme", "Interfix">
				| Dumling.Reading<"he", "Morpheme", "Prefix">
				| Dumling.Reading<"he", "Morpheme", "Root">
				| Dumling.Reading<"he", "Morpheme", "Suffix">
				| Dumling.Reading<"he", "Morpheme", "Suffixoid">
				| Dumling.Reading<"he", "Morpheme", "Transfix">
				| Dumling.Reading<"he", "Saying", "Saying">
				| Dumling.Reading<"nl", "Foreign", "Foreign">
				| Dumling.Reading<"nl", "Lexeme", "ADJ">
				| Dumling.Reading<"nl", "Lexeme", "ADP">
				| Dumling.Reading<"nl", "Lexeme", "ADV">
				| Dumling.Reading<"nl", "Lexeme", "AUX">
				| Dumling.Reading<"nl", "Lexeme", "CCONJ">
				| Dumling.Reading<"nl", "Lexeme", "DET">
				| Dumling.Reading<"nl", "Lexeme", "INTJ">
				| Dumling.Reading<"nl", "Lexeme", "NOUN">
				| Dumling.Reading<"nl", "Lexeme", "NUM">
				| Dumling.Reading<"nl", "Lexeme", "PART">
				| Dumling.Reading<"nl", "Lexeme", "PRON">
				| Dumling.Reading<"nl", "Lexeme", "PROPN">
				| Dumling.Reading<"nl", "Lexeme", "PUNCT">
				| Dumling.Reading<"nl", "Lexeme", "SCONJ">
				| Dumling.Reading<"nl", "Lexeme", "SYM">
				| Dumling.Reading<"nl", "Lexeme", "VERB">
				| Dumling.Reading<"nl", "Locution", "ADJ">
				| Dumling.Reading<"nl", "Locution", "ADP">
				| Dumling.Reading<"nl", "Locution", "ADV">
				| Dumling.Reading<"nl", "Locution", "CCONJ">
				| Dumling.Reading<"nl", "Locution", "DET">
				| Dumling.Reading<"nl", "Locution", "INTJ">
				| Dumling.Reading<"nl", "Locution", "NOUN">
				| Dumling.Reading<"nl", "Locution", "NUM">
				| Dumling.Reading<"nl", "Locution", "PRON">
				| Dumling.Reading<"nl", "Locution", "SCONJ">
				| Dumling.Reading<"nl", "Locution", "VERB">
				| Dumling.Reading<"nl", "Morpheme", "Circumfix">
				| Dumling.Reading<"nl", "Morpheme", "Duplifix">
				| Dumling.Reading<"nl", "Morpheme", "Ending">
				| Dumling.Reading<"nl", "Morpheme", "Infix">
				| Dumling.Reading<"nl", "Morpheme", "Interfix">
				| Dumling.Reading<"nl", "Morpheme", "Prefix">
				| Dumling.Reading<"nl", "Morpheme", "Root">
				| Dumling.Reading<"nl", "Morpheme", "Suffix">
				| Dumling.Reading<"nl", "Morpheme", "Suffixoid">
				| Dumling.Reading<"nl", "Saying", "Saying">
		  );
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
			source:
				| Dumling.Reading<"de", "Foreign", "Foreign">
				| Dumling.Reading<"de", "Lexeme", "ADJ">
				| Dumling.Reading<"de", "Lexeme", "ADP">
				| Dumling.Reading<"de", "Lexeme", "ADV">
				| Dumling.Reading<"de", "Lexeme", "AUX">
				| Dumling.Reading<"de", "Lexeme", "CCONJ">
				| Dumling.Reading<"de", "Lexeme", "DET">
				| Dumling.Reading<"de", "Lexeme", "INTJ">
				| Dumling.Reading<"de", "Lexeme", "NOUN">
				| Dumling.Reading<"de", "Lexeme", "NUM">
				| Dumling.Reading<"de", "Lexeme", "PART">
				| Dumling.Reading<"de", "Lexeme", "PRON">
				| Dumling.Reading<"de", "Lexeme", "PROPN">
				| Dumling.Reading<"de", "Lexeme", "PUNCT">
				| Dumling.Reading<"de", "Lexeme", "SCONJ">
				| Dumling.Reading<"de", "Lexeme", "SYM">
				| Dumling.Reading<"de", "Lexeme", "VERB">
				| Dumling.Reading<"de", "Locution", "ADJ">
				| Dumling.Reading<"de", "Locution", "ADP">
				| Dumling.Reading<"de", "Locution", "ADV">
				| Dumling.Reading<"de", "Locution", "CCONJ">
				| Dumling.Reading<"de", "Locution", "DET">
				| Dumling.Reading<"de", "Locution", "INTJ">
				| Dumling.Reading<"de", "Locution", "NOUN">
				| Dumling.Reading<"de", "Locution", "NUM">
				| Dumling.Reading<"de", "Locution", "PRON">
				| Dumling.Reading<"de", "Locution", "SCONJ">
				| Dumling.Reading<"de", "Locution", "VERB">
				| Dumling.Reading<"de", "Morpheme", "Circumfix">
				| Dumling.Reading<"de", "Morpheme", "Duplifix">
				| Dumling.Reading<"de", "Morpheme", "Ending">
				| Dumling.Reading<"de", "Morpheme", "Infix">
				| Dumling.Reading<"de", "Morpheme", "Interfix">
				| Dumling.Reading<"de", "Morpheme", "Prefix">
				| Dumling.Reading<"de", "Morpheme", "Root">
				| Dumling.Reading<"de", "Morpheme", "Suffix">
				| Dumling.Reading<"de", "Morpheme", "Suffixoid">
				| Dumling.Reading<"de", "Saying", "Saying">
				| Dumling.Reading<"en", "Foreign", "Foreign">
				| Dumling.Reading<"en", "Lexeme", "ADJ">
				| Dumling.Reading<"en", "Lexeme", "ADP">
				| Dumling.Reading<"en", "Lexeme", "ADV">
				| Dumling.Reading<"en", "Lexeme", "AUX">
				| Dumling.Reading<"en", "Lexeme", "CCONJ">
				| Dumling.Reading<"en", "Lexeme", "DET">
				| Dumling.Reading<"en", "Lexeme", "INTJ">
				| Dumling.Reading<"en", "Lexeme", "NOUN">
				| Dumling.Reading<"en", "Lexeme", "NUM">
				| Dumling.Reading<"en", "Lexeme", "PART">
				| Dumling.Reading<"en", "Lexeme", "PRON">
				| Dumling.Reading<"en", "Lexeme", "PROPN">
				| Dumling.Reading<"en", "Lexeme", "PUNCT">
				| Dumling.Reading<"en", "Lexeme", "SCONJ">
				| Dumling.Reading<"en", "Lexeme", "SYM">
				| Dumling.Reading<"en", "Lexeme", "VERB">
				| Dumling.Reading<"en", "Locution", "ADP">
				| Dumling.Reading<"en", "Locution", "ADV">
				| Dumling.Reading<"en", "Locution", "INTJ">
				| Dumling.Reading<"en", "Locution", "NOUN">
				| Dumling.Reading<"en", "Locution", "SCONJ">
				| Dumling.Reading<"en", "Locution", "VERB">
				| Dumling.Reading<"en", "Morpheme", "Circumfix">
				| Dumling.Reading<"en", "Morpheme", "Duplifix">
				| Dumling.Reading<"en", "Morpheme", "Infix">
				| Dumling.Reading<"en", "Morpheme", "Interfix">
				| Dumling.Reading<"en", "Morpheme", "Prefix">
				| Dumling.Reading<"en", "Morpheme", "Root">
				| Dumling.Reading<"en", "Morpheme", "Suffix">
				| Dumling.Reading<"en", "Morpheme", "Suffixoid">
				| Dumling.Reading<"en", "Saying", "Saying">
				| Dumling.Reading<"he", "Foreign", "Foreign">
				| Dumling.Reading<"he", "Lexeme", "ADJ">
				| Dumling.Reading<"he", "Lexeme", "ADP">
				| Dumling.Reading<"he", "Lexeme", "ADV">
				| Dumling.Reading<"he", "Lexeme", "AUX">
				| Dumling.Reading<"he", "Lexeme", "CCONJ">
				| Dumling.Reading<"he", "Lexeme", "DET">
				| Dumling.Reading<"he", "Lexeme", "INTJ">
				| Dumling.Reading<"he", "Lexeme", "NOUN">
				| Dumling.Reading<"he", "Lexeme", "NUM">
				| Dumling.Reading<"he", "Lexeme", "PART">
				| Dumling.Reading<"he", "Lexeme", "PRON">
				| Dumling.Reading<"he", "Lexeme", "PROPN">
				| Dumling.Reading<"he", "Lexeme", "PUNCT">
				| Dumling.Reading<"he", "Lexeme", "SCONJ">
				| Dumling.Reading<"he", "Lexeme", "SYM">
				| Dumling.Reading<"he", "Lexeme", "VERB">
				| Dumling.Reading<"he", "Locution", "ADV">
				| Dumling.Reading<"he", "Locution", "INTJ">
				| Dumling.Reading<"he", "Morpheme", "Circumfix">
				| Dumling.Reading<"he", "Morpheme", "Duplifix">
				| Dumling.Reading<"he", "Morpheme", "Infix">
				| Dumling.Reading<"he", "Morpheme", "Interfix">
				| Dumling.Reading<"he", "Morpheme", "Prefix">
				| Dumling.Reading<"he", "Morpheme", "Root">
				| Dumling.Reading<"he", "Morpheme", "Suffix">
				| Dumling.Reading<"he", "Morpheme", "Suffixoid">
				| Dumling.Reading<"he", "Morpheme", "Transfix">
				| Dumling.Reading<"he", "Saying", "Saying">
				| Dumling.Reading<"nl", "Foreign", "Foreign">
				| Dumling.Reading<"nl", "Lexeme", "ADJ">
				| Dumling.Reading<"nl", "Lexeme", "ADP">
				| Dumling.Reading<"nl", "Lexeme", "ADV">
				| Dumling.Reading<"nl", "Lexeme", "AUX">
				| Dumling.Reading<"nl", "Lexeme", "CCONJ">
				| Dumling.Reading<"nl", "Lexeme", "DET">
				| Dumling.Reading<"nl", "Lexeme", "INTJ">
				| Dumling.Reading<"nl", "Lexeme", "NOUN">
				| Dumling.Reading<"nl", "Lexeme", "NUM">
				| Dumling.Reading<"nl", "Lexeme", "PART">
				| Dumling.Reading<"nl", "Lexeme", "PRON">
				| Dumling.Reading<"nl", "Lexeme", "PROPN">
				| Dumling.Reading<"nl", "Lexeme", "PUNCT">
				| Dumling.Reading<"nl", "Lexeme", "SCONJ">
				| Dumling.Reading<"nl", "Lexeme", "SYM">
				| Dumling.Reading<"nl", "Lexeme", "VERB">
				| Dumling.Reading<"nl", "Locution", "ADJ">
				| Dumling.Reading<"nl", "Locution", "ADP">
				| Dumling.Reading<"nl", "Locution", "ADV">
				| Dumling.Reading<"nl", "Locution", "CCONJ">
				| Dumling.Reading<"nl", "Locution", "DET">
				| Dumling.Reading<"nl", "Locution", "INTJ">
				| Dumling.Reading<"nl", "Locution", "NOUN">
				| Dumling.Reading<"nl", "Locution", "NUM">
				| Dumling.Reading<"nl", "Locution", "PRON">
				| Dumling.Reading<"nl", "Locution", "SCONJ">
				| Dumling.Reading<"nl", "Locution", "VERB">
				| Dumling.Reading<"nl", "Morpheme", "Circumfix">
				| Dumling.Reading<"nl", "Morpheme", "Duplifix">
				| Dumling.Reading<"nl", "Morpheme", "Ending">
				| Dumling.Reading<"nl", "Morpheme", "Infix">
				| Dumling.Reading<"nl", "Morpheme", "Interfix">
				| Dumling.Reading<"nl", "Morpheme", "Prefix">
				| Dumling.Reading<"nl", "Morpheme", "Root">
				| Dumling.Reading<"nl", "Morpheme", "Suffix">
				| Dumling.Reading<"nl", "Morpheme", "Suffixoid">
				| Dumling.Reading<"nl", "Saying", "Saying">;
			relation: "source";
			target: LinkTarget;
			meaning?: ParticipleMeaning | undefined;
			provenance: "direct";
	  }
	| {
			source:
				| Dumling.Lemma<"de", "Foreign", "Foreign">
				| Dumling.Lemma<"de", "Lexeme", "ADJ">
				| Dumling.Lemma<"de", "Lexeme", "ADP">
				| Dumling.Lemma<"de", "Lexeme", "ADV">
				| Dumling.Lemma<"de", "Lexeme", "AUX">
				| Dumling.Lemma<"de", "Lexeme", "CCONJ">
				| Dumling.Lemma<"de", "Lexeme", "DET">
				| Dumling.Lemma<"de", "Lexeme", "INTJ">
				| Dumling.Lemma<"de", "Lexeme", "NOUN">
				| Dumling.Lemma<"de", "Lexeme", "NUM">
				| Dumling.Lemma<"de", "Lexeme", "PART">
				| Dumling.Lemma<"de", "Lexeme", "PRON">
				| Dumling.Lemma<"de", "Lexeme", "PROPN">
				| Dumling.Lemma<"de", "Lexeme", "PUNCT">
				| Dumling.Lemma<"de", "Lexeme", "SCONJ">
				| Dumling.Lemma<"de", "Lexeme", "SYM">
				| Dumling.Lemma<"de", "Lexeme", "VERB">
				| Dumling.Lemma<"de", "Locution", "ADJ">
				| Dumling.Lemma<"de", "Locution", "ADP">
				| Dumling.Lemma<"de", "Locution", "ADV">
				| Dumling.Lemma<"de", "Locution", "CCONJ">
				| Dumling.Lemma<"de", "Locution", "DET">
				| Dumling.Lemma<"de", "Locution", "INTJ">
				| Dumling.Lemma<"de", "Locution", "NOUN">
				| Dumling.Lemma<"de", "Locution", "NUM">
				| Dumling.Lemma<"de", "Locution", "PRON">
				| Dumling.Lemma<"de", "Locution", "SCONJ">
				| Dumling.Lemma<"de", "Locution", "VERB">
				| Dumling.Lemma<"de", "Morpheme", "Circumfix">
				| Dumling.Lemma<"de", "Morpheme", "Duplifix">
				| Dumling.Lemma<"de", "Morpheme", "Ending">
				| Dumling.Lemma<"de", "Morpheme", "Infix">
				| Dumling.Lemma<"de", "Morpheme", "Interfix">
				| Dumling.Lemma<"de", "Morpheme", "Prefix">
				| Dumling.Lemma<"de", "Morpheme", "Root">
				| Dumling.Lemma<"de", "Morpheme", "Suffix">
				| Dumling.Lemma<"de", "Morpheme", "Suffixoid">
				| Dumling.Lemma<"de", "Saying", "Saying">
				| Dumling.Lemma<"en", "Foreign", "Foreign">
				| Dumling.Lemma<"en", "Lexeme", "ADJ">
				| Dumling.Lemma<"en", "Lexeme", "ADP">
				| Dumling.Lemma<"en", "Lexeme", "ADV">
				| Dumling.Lemma<"en", "Lexeme", "AUX">
				| Dumling.Lemma<"en", "Lexeme", "CCONJ">
				| Dumling.Lemma<"en", "Lexeme", "DET">
				| Dumling.Lemma<"en", "Lexeme", "INTJ">
				| Dumling.Lemma<"en", "Lexeme", "NOUN">
				| Dumling.Lemma<"en", "Lexeme", "NUM">
				| Dumling.Lemma<"en", "Lexeme", "PART">
				| Dumling.Lemma<"en", "Lexeme", "PRON">
				| Dumling.Lemma<"en", "Lexeme", "PROPN">
				| Dumling.Lemma<"en", "Lexeme", "PUNCT">
				| Dumling.Lemma<"en", "Lexeme", "SCONJ">
				| Dumling.Lemma<"en", "Lexeme", "SYM">
				| Dumling.Lemma<"en", "Lexeme", "VERB">
				| Dumling.Lemma<"en", "Locution", "ADP">
				| Dumling.Lemma<"en", "Locution", "ADV">
				| Dumling.Lemma<"en", "Locution", "INTJ">
				| Dumling.Lemma<"en", "Locution", "NOUN">
				| Dumling.Lemma<"en", "Locution", "SCONJ">
				| Dumling.Lemma<"en", "Locution", "VERB">
				| Dumling.Lemma<"en", "Morpheme", "Circumfix">
				| Dumling.Lemma<"en", "Morpheme", "Duplifix">
				| Dumling.Lemma<"en", "Morpheme", "Infix">
				| Dumling.Lemma<"en", "Morpheme", "Interfix">
				| Dumling.Lemma<"en", "Morpheme", "Prefix">
				| Dumling.Lemma<"en", "Morpheme", "Root">
				| Dumling.Lemma<"en", "Morpheme", "Suffix">
				| Dumling.Lemma<"en", "Morpheme", "Suffixoid">
				| Dumling.Lemma<"en", "Saying", "Saying">
				| Dumling.Lemma<"he", "Foreign", "Foreign">
				| Dumling.Lemma<"he", "Lexeme", "ADJ">
				| Dumling.Lemma<"he", "Lexeme", "ADP">
				| Dumling.Lemma<"he", "Lexeme", "ADV">
				| Dumling.Lemma<"he", "Lexeme", "AUX">
				| Dumling.Lemma<"he", "Lexeme", "CCONJ">
				| Dumling.Lemma<"he", "Lexeme", "DET">
				| Dumling.Lemma<"he", "Lexeme", "INTJ">
				| Dumling.Lemma<"he", "Lexeme", "NOUN">
				| Dumling.Lemma<"he", "Lexeme", "NUM">
				| Dumling.Lemma<"he", "Lexeme", "PART">
				| Dumling.Lemma<"he", "Lexeme", "PRON">
				| Dumling.Lemma<"he", "Lexeme", "PROPN">
				| Dumling.Lemma<"he", "Lexeme", "PUNCT">
				| Dumling.Lemma<"he", "Lexeme", "SCONJ">
				| Dumling.Lemma<"he", "Lexeme", "SYM">
				| Dumling.Lemma<"he", "Lexeme", "VERB">
				| Dumling.Lemma<"he", "Locution", "ADV">
				| Dumling.Lemma<"he", "Locution", "INTJ">
				| Dumling.Lemma<"he", "Morpheme", "Circumfix">
				| Dumling.Lemma<"he", "Morpheme", "Duplifix">
				| Dumling.Lemma<"he", "Morpheme", "Infix">
				| Dumling.Lemma<"he", "Morpheme", "Interfix">
				| Dumling.Lemma<"he", "Morpheme", "Prefix">
				| Dumling.Lemma<"he", "Morpheme", "Root">
				| Dumling.Lemma<"he", "Morpheme", "Suffix">
				| Dumling.Lemma<"he", "Morpheme", "Suffixoid">
				| Dumling.Lemma<"he", "Morpheme", "Transfix">
				| Dumling.Lemma<"he", "Saying", "Saying">
				| Dumling.Lemma<"nl", "Foreign", "Foreign">
				| Dumling.Lemma<"nl", "Lexeme", "ADJ">
				| Dumling.Lemma<"nl", "Lexeme", "ADP">
				| Dumling.Lemma<"nl", "Lexeme", "ADV">
				| Dumling.Lemma<"nl", "Lexeme", "AUX">
				| Dumling.Lemma<"nl", "Lexeme", "CCONJ">
				| Dumling.Lemma<"nl", "Lexeme", "DET">
				| Dumling.Lemma<"nl", "Lexeme", "INTJ">
				| Dumling.Lemma<"nl", "Lexeme", "NOUN">
				| Dumling.Lemma<"nl", "Lexeme", "NUM">
				| Dumling.Lemma<"nl", "Lexeme", "PART">
				| Dumling.Lemma<"nl", "Lexeme", "PRON">
				| Dumling.Lemma<"nl", "Lexeme", "PROPN">
				| Dumling.Lemma<"nl", "Lexeme", "PUNCT">
				| Dumling.Lemma<"nl", "Lexeme", "SCONJ">
				| Dumling.Lemma<"nl", "Lexeme", "SYM">
				| Dumling.Lemma<"nl", "Lexeme", "VERB">
				| Dumling.Lemma<"nl", "Locution", "ADJ">
				| Dumling.Lemma<"nl", "Locution", "ADP">
				| Dumling.Lemma<"nl", "Locution", "ADV">
				| Dumling.Lemma<"nl", "Locution", "CCONJ">
				| Dumling.Lemma<"nl", "Locution", "DET">
				| Dumling.Lemma<"nl", "Locution", "INTJ">
				| Dumling.Lemma<"nl", "Locution", "NOUN">
				| Dumling.Lemma<"nl", "Locution", "NUM">
				| Dumling.Lemma<"nl", "Locution", "PRON">
				| Dumling.Lemma<"nl", "Locution", "SCONJ">
				| Dumling.Lemma<"nl", "Locution", "VERB">
				| Dumling.Lemma<"nl", "Morpheme", "Circumfix">
				| Dumling.Lemma<"nl", "Morpheme", "Duplifix">
				| Dumling.Lemma<"nl", "Morpheme", "Ending">
				| Dumling.Lemma<"nl", "Morpheme", "Infix">
				| Dumling.Lemma<"nl", "Morpheme", "Interfix">
				| Dumling.Lemma<"nl", "Morpheme", "Prefix">
				| Dumling.Lemma<"nl", "Morpheme", "Root">
				| Dumling.Lemma<"nl", "Morpheme", "Suffix">
				| Dumling.Lemma<"nl", "Morpheme", "Suffixoid">
				| Dumling.Lemma<"nl", "Saying", "Saying">;
			relation: "participialAdjective";
			target:
				| Dumling.Reading<"de", "Foreign", "Foreign">
				| Dumling.Reading<"de", "Lexeme", "ADJ">
				| Dumling.Reading<"de", "Lexeme", "ADP">
				| Dumling.Reading<"de", "Lexeme", "ADV">
				| Dumling.Reading<"de", "Lexeme", "AUX">
				| Dumling.Reading<"de", "Lexeme", "CCONJ">
				| Dumling.Reading<"de", "Lexeme", "DET">
				| Dumling.Reading<"de", "Lexeme", "INTJ">
				| Dumling.Reading<"de", "Lexeme", "NOUN">
				| Dumling.Reading<"de", "Lexeme", "NUM">
				| Dumling.Reading<"de", "Lexeme", "PART">
				| Dumling.Reading<"de", "Lexeme", "PRON">
				| Dumling.Reading<"de", "Lexeme", "PROPN">
				| Dumling.Reading<"de", "Lexeme", "PUNCT">
				| Dumling.Reading<"de", "Lexeme", "SCONJ">
				| Dumling.Reading<"de", "Lexeme", "SYM">
				| Dumling.Reading<"de", "Lexeme", "VERB">
				| Dumling.Reading<"de", "Locution", "ADJ">
				| Dumling.Reading<"de", "Locution", "ADP">
				| Dumling.Reading<"de", "Locution", "ADV">
				| Dumling.Reading<"de", "Locution", "CCONJ">
				| Dumling.Reading<"de", "Locution", "DET">
				| Dumling.Reading<"de", "Locution", "INTJ">
				| Dumling.Reading<"de", "Locution", "NOUN">
				| Dumling.Reading<"de", "Locution", "NUM">
				| Dumling.Reading<"de", "Locution", "PRON">
				| Dumling.Reading<"de", "Locution", "SCONJ">
				| Dumling.Reading<"de", "Locution", "VERB">
				| Dumling.Reading<"de", "Morpheme", "Circumfix">
				| Dumling.Reading<"de", "Morpheme", "Duplifix">
				| Dumling.Reading<"de", "Morpheme", "Ending">
				| Dumling.Reading<"de", "Morpheme", "Infix">
				| Dumling.Reading<"de", "Morpheme", "Interfix">
				| Dumling.Reading<"de", "Morpheme", "Prefix">
				| Dumling.Reading<"de", "Morpheme", "Root">
				| Dumling.Reading<"de", "Morpheme", "Suffix">
				| Dumling.Reading<"de", "Morpheme", "Suffixoid">
				| Dumling.Reading<"de", "Saying", "Saying">
				| Dumling.Reading<"en", "Foreign", "Foreign">
				| Dumling.Reading<"en", "Lexeme", "ADJ">
				| Dumling.Reading<"en", "Lexeme", "ADP">
				| Dumling.Reading<"en", "Lexeme", "ADV">
				| Dumling.Reading<"en", "Lexeme", "AUX">
				| Dumling.Reading<"en", "Lexeme", "CCONJ">
				| Dumling.Reading<"en", "Lexeme", "DET">
				| Dumling.Reading<"en", "Lexeme", "INTJ">
				| Dumling.Reading<"en", "Lexeme", "NOUN">
				| Dumling.Reading<"en", "Lexeme", "NUM">
				| Dumling.Reading<"en", "Lexeme", "PART">
				| Dumling.Reading<"en", "Lexeme", "PRON">
				| Dumling.Reading<"en", "Lexeme", "PROPN">
				| Dumling.Reading<"en", "Lexeme", "PUNCT">
				| Dumling.Reading<"en", "Lexeme", "SCONJ">
				| Dumling.Reading<"en", "Lexeme", "SYM">
				| Dumling.Reading<"en", "Lexeme", "VERB">
				| Dumling.Reading<"en", "Locution", "ADP">
				| Dumling.Reading<"en", "Locution", "ADV">
				| Dumling.Reading<"en", "Locution", "INTJ">
				| Dumling.Reading<"en", "Locution", "NOUN">
				| Dumling.Reading<"en", "Locution", "SCONJ">
				| Dumling.Reading<"en", "Locution", "VERB">
				| Dumling.Reading<"en", "Morpheme", "Circumfix">
				| Dumling.Reading<"en", "Morpheme", "Duplifix">
				| Dumling.Reading<"en", "Morpheme", "Infix">
				| Dumling.Reading<"en", "Morpheme", "Interfix">
				| Dumling.Reading<"en", "Morpheme", "Prefix">
				| Dumling.Reading<"en", "Morpheme", "Root">
				| Dumling.Reading<"en", "Morpheme", "Suffix">
				| Dumling.Reading<"en", "Morpheme", "Suffixoid">
				| Dumling.Reading<"en", "Saying", "Saying">
				| Dumling.Reading<"he", "Foreign", "Foreign">
				| Dumling.Reading<"he", "Lexeme", "ADJ">
				| Dumling.Reading<"he", "Lexeme", "ADP">
				| Dumling.Reading<"he", "Lexeme", "ADV">
				| Dumling.Reading<"he", "Lexeme", "AUX">
				| Dumling.Reading<"he", "Lexeme", "CCONJ">
				| Dumling.Reading<"he", "Lexeme", "DET">
				| Dumling.Reading<"he", "Lexeme", "INTJ">
				| Dumling.Reading<"he", "Lexeme", "NOUN">
				| Dumling.Reading<"he", "Lexeme", "NUM">
				| Dumling.Reading<"he", "Lexeme", "PART">
				| Dumling.Reading<"he", "Lexeme", "PRON">
				| Dumling.Reading<"he", "Lexeme", "PROPN">
				| Dumling.Reading<"he", "Lexeme", "PUNCT">
				| Dumling.Reading<"he", "Lexeme", "SCONJ">
				| Dumling.Reading<"he", "Lexeme", "SYM">
				| Dumling.Reading<"he", "Lexeme", "VERB">
				| Dumling.Reading<"he", "Locution", "ADV">
				| Dumling.Reading<"he", "Locution", "INTJ">
				| Dumling.Reading<"he", "Morpheme", "Circumfix">
				| Dumling.Reading<"he", "Morpheme", "Duplifix">
				| Dumling.Reading<"he", "Morpheme", "Infix">
				| Dumling.Reading<"he", "Morpheme", "Interfix">
				| Dumling.Reading<"he", "Morpheme", "Prefix">
				| Dumling.Reading<"he", "Morpheme", "Root">
				| Dumling.Reading<"he", "Morpheme", "Suffix">
				| Dumling.Reading<"he", "Morpheme", "Suffixoid">
				| Dumling.Reading<"he", "Morpheme", "Transfix">
				| Dumling.Reading<"he", "Saying", "Saying">
				| Dumling.Reading<"nl", "Foreign", "Foreign">
				| Dumling.Reading<"nl", "Lexeme", "ADJ">
				| Dumling.Reading<"nl", "Lexeme", "ADP">
				| Dumling.Reading<"nl", "Lexeme", "ADV">
				| Dumling.Reading<"nl", "Lexeme", "AUX">
				| Dumling.Reading<"nl", "Lexeme", "CCONJ">
				| Dumling.Reading<"nl", "Lexeme", "DET">
				| Dumling.Reading<"nl", "Lexeme", "INTJ">
				| Dumling.Reading<"nl", "Lexeme", "NOUN">
				| Dumling.Reading<"nl", "Lexeme", "NUM">
				| Dumling.Reading<"nl", "Lexeme", "PART">
				| Dumling.Reading<"nl", "Lexeme", "PRON">
				| Dumling.Reading<"nl", "Lexeme", "PROPN">
				| Dumling.Reading<"nl", "Lexeme", "PUNCT">
				| Dumling.Reading<"nl", "Lexeme", "SCONJ">
				| Dumling.Reading<"nl", "Lexeme", "SYM">
				| Dumling.Reading<"nl", "Lexeme", "VERB">
				| Dumling.Reading<"nl", "Locution", "ADJ">
				| Dumling.Reading<"nl", "Locution", "ADP">
				| Dumling.Reading<"nl", "Locution", "ADV">
				| Dumling.Reading<"nl", "Locution", "CCONJ">
				| Dumling.Reading<"nl", "Locution", "DET">
				| Dumling.Reading<"nl", "Locution", "INTJ">
				| Dumling.Reading<"nl", "Locution", "NOUN">
				| Dumling.Reading<"nl", "Locution", "NUM">
				| Dumling.Reading<"nl", "Locution", "PRON">
				| Dumling.Reading<"nl", "Locution", "SCONJ">
				| Dumling.Reading<"nl", "Locution", "VERB">
				| Dumling.Reading<"nl", "Morpheme", "Circumfix">
				| Dumling.Reading<"nl", "Morpheme", "Duplifix">
				| Dumling.Reading<"nl", "Morpheme", "Ending">
				| Dumling.Reading<"nl", "Morpheme", "Infix">
				| Dumling.Reading<"nl", "Morpheme", "Interfix">
				| Dumling.Reading<"nl", "Morpheme", "Prefix">
				| Dumling.Reading<"nl", "Morpheme", "Root">
				| Dumling.Reading<"nl", "Morpheme", "Suffix">
				| Dumling.Reading<"nl", "Morpheme", "Suffixoid">
				| Dumling.Reading<"nl", "Saying", "Saying">;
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
			reading:
				| Dumling.Reading<"de", "Foreign", "Foreign">
				| Dumling.Reading<"de", "Lexeme", "ADJ">
				| Dumling.Reading<"de", "Lexeme", "ADP">
				| Dumling.Reading<"de", "Lexeme", "ADV">
				| Dumling.Reading<"de", "Lexeme", "AUX">
				| Dumling.Reading<"de", "Lexeme", "CCONJ">
				| Dumling.Reading<"de", "Lexeme", "DET">
				| Dumling.Reading<"de", "Lexeme", "INTJ">
				| Dumling.Reading<"de", "Lexeme", "NOUN">
				| Dumling.Reading<"de", "Lexeme", "NUM">
				| Dumling.Reading<"de", "Lexeme", "PART">
				| Dumling.Reading<"de", "Lexeme", "PRON">
				| Dumling.Reading<"de", "Lexeme", "PROPN">
				| Dumling.Reading<"de", "Lexeme", "PUNCT">
				| Dumling.Reading<"de", "Lexeme", "SCONJ">
				| Dumling.Reading<"de", "Lexeme", "SYM">
				| Dumling.Reading<"de", "Lexeme", "VERB">
				| Dumling.Reading<"de", "Locution", "ADJ">
				| Dumling.Reading<"de", "Locution", "ADP">
				| Dumling.Reading<"de", "Locution", "ADV">
				| Dumling.Reading<"de", "Locution", "CCONJ">
				| Dumling.Reading<"de", "Locution", "DET">
				| Dumling.Reading<"de", "Locution", "INTJ">
				| Dumling.Reading<"de", "Locution", "NOUN">
				| Dumling.Reading<"de", "Locution", "NUM">
				| Dumling.Reading<"de", "Locution", "PRON">
				| Dumling.Reading<"de", "Locution", "SCONJ">
				| Dumling.Reading<"de", "Locution", "VERB">
				| Dumling.Reading<"de", "Morpheme", "Circumfix">
				| Dumling.Reading<"de", "Morpheme", "Duplifix">
				| Dumling.Reading<"de", "Morpheme", "Ending">
				| Dumling.Reading<"de", "Morpheme", "Infix">
				| Dumling.Reading<"de", "Morpheme", "Interfix">
				| Dumling.Reading<"de", "Morpheme", "Prefix">
				| Dumling.Reading<"de", "Morpheme", "Root">
				| Dumling.Reading<"de", "Morpheme", "Suffix">
				| Dumling.Reading<"de", "Morpheme", "Suffixoid">
				| Dumling.Reading<"de", "Saying", "Saying">
				| Dumling.Reading<"en", "Foreign", "Foreign">
				| Dumling.Reading<"en", "Lexeme", "ADJ">
				| Dumling.Reading<"en", "Lexeme", "ADP">
				| Dumling.Reading<"en", "Lexeme", "ADV">
				| Dumling.Reading<"en", "Lexeme", "AUX">
				| Dumling.Reading<"en", "Lexeme", "CCONJ">
				| Dumling.Reading<"en", "Lexeme", "DET">
				| Dumling.Reading<"en", "Lexeme", "INTJ">
				| Dumling.Reading<"en", "Lexeme", "NOUN">
				| Dumling.Reading<"en", "Lexeme", "NUM">
				| Dumling.Reading<"en", "Lexeme", "PART">
				| Dumling.Reading<"en", "Lexeme", "PRON">
				| Dumling.Reading<"en", "Lexeme", "PROPN">
				| Dumling.Reading<"en", "Lexeme", "PUNCT">
				| Dumling.Reading<"en", "Lexeme", "SCONJ">
				| Dumling.Reading<"en", "Lexeme", "SYM">
				| Dumling.Reading<"en", "Lexeme", "VERB">
				| Dumling.Reading<"en", "Locution", "ADP">
				| Dumling.Reading<"en", "Locution", "ADV">
				| Dumling.Reading<"en", "Locution", "INTJ">
				| Dumling.Reading<"en", "Locution", "NOUN">
				| Dumling.Reading<"en", "Locution", "SCONJ">
				| Dumling.Reading<"en", "Locution", "VERB">
				| Dumling.Reading<"en", "Morpheme", "Circumfix">
				| Dumling.Reading<"en", "Morpheme", "Duplifix">
				| Dumling.Reading<"en", "Morpheme", "Infix">
				| Dumling.Reading<"en", "Morpheme", "Interfix">
				| Dumling.Reading<"en", "Morpheme", "Prefix">
				| Dumling.Reading<"en", "Morpheme", "Root">
				| Dumling.Reading<"en", "Morpheme", "Suffix">
				| Dumling.Reading<"en", "Morpheme", "Suffixoid">
				| Dumling.Reading<"en", "Saying", "Saying">
				| Dumling.Reading<"he", "Foreign", "Foreign">
				| Dumling.Reading<"he", "Lexeme", "ADJ">
				| Dumling.Reading<"he", "Lexeme", "ADP">
				| Dumling.Reading<"he", "Lexeme", "ADV">
				| Dumling.Reading<"he", "Lexeme", "AUX">
				| Dumling.Reading<"he", "Lexeme", "CCONJ">
				| Dumling.Reading<"he", "Lexeme", "DET">
				| Dumling.Reading<"he", "Lexeme", "INTJ">
				| Dumling.Reading<"he", "Lexeme", "NOUN">
				| Dumling.Reading<"he", "Lexeme", "NUM">
				| Dumling.Reading<"he", "Lexeme", "PART">
				| Dumling.Reading<"he", "Lexeme", "PRON">
				| Dumling.Reading<"he", "Lexeme", "PROPN">
				| Dumling.Reading<"he", "Lexeme", "PUNCT">
				| Dumling.Reading<"he", "Lexeme", "SCONJ">
				| Dumling.Reading<"he", "Lexeme", "SYM">
				| Dumling.Reading<"he", "Lexeme", "VERB">
				| Dumling.Reading<"he", "Locution", "ADV">
				| Dumling.Reading<"he", "Locution", "INTJ">
				| Dumling.Reading<"he", "Morpheme", "Circumfix">
				| Dumling.Reading<"he", "Morpheme", "Duplifix">
				| Dumling.Reading<"he", "Morpheme", "Infix">
				| Dumling.Reading<"he", "Morpheme", "Interfix">
				| Dumling.Reading<"he", "Morpheme", "Prefix">
				| Dumling.Reading<"he", "Morpheme", "Root">
				| Dumling.Reading<"he", "Morpheme", "Suffix">
				| Dumling.Reading<"he", "Morpheme", "Suffixoid">
				| Dumling.Reading<"he", "Morpheme", "Transfix">
				| Dumling.Reading<"he", "Saying", "Saying">
				| Dumling.Reading<"nl", "Foreign", "Foreign">
				| Dumling.Reading<"nl", "Lexeme", "ADJ">
				| Dumling.Reading<"nl", "Lexeme", "ADP">
				| Dumling.Reading<"nl", "Lexeme", "ADV">
				| Dumling.Reading<"nl", "Lexeme", "AUX">
				| Dumling.Reading<"nl", "Lexeme", "CCONJ">
				| Dumling.Reading<"nl", "Lexeme", "DET">
				| Dumling.Reading<"nl", "Lexeme", "INTJ">
				| Dumling.Reading<"nl", "Lexeme", "NOUN">
				| Dumling.Reading<"nl", "Lexeme", "NUM">
				| Dumling.Reading<"nl", "Lexeme", "PART">
				| Dumling.Reading<"nl", "Lexeme", "PRON">
				| Dumling.Reading<"nl", "Lexeme", "PROPN">
				| Dumling.Reading<"nl", "Lexeme", "PUNCT">
				| Dumling.Reading<"nl", "Lexeme", "SCONJ">
				| Dumling.Reading<"nl", "Lexeme", "SYM">
				| Dumling.Reading<"nl", "Lexeme", "VERB">
				| Dumling.Reading<"nl", "Locution", "ADJ">
				| Dumling.Reading<"nl", "Locution", "ADP">
				| Dumling.Reading<"nl", "Locution", "ADV">
				| Dumling.Reading<"nl", "Locution", "CCONJ">
				| Dumling.Reading<"nl", "Locution", "DET">
				| Dumling.Reading<"nl", "Locution", "INTJ">
				| Dumling.Reading<"nl", "Locution", "NOUN">
				| Dumling.Reading<"nl", "Locution", "NUM">
				| Dumling.Reading<"nl", "Locution", "PRON">
				| Dumling.Reading<"nl", "Locution", "SCONJ">
				| Dumling.Reading<"nl", "Locution", "VERB">
				| Dumling.Reading<"nl", "Morpheme", "Circumfix">
				| Dumling.Reading<"nl", "Morpheme", "Duplifix">
				| Dumling.Reading<"nl", "Morpheme", "Ending">
				| Dumling.Reading<"nl", "Morpheme", "Infix">
				| Dumling.Reading<"nl", "Morpheme", "Interfix">
				| Dumling.Reading<"nl", "Morpheme", "Prefix">
				| Dumling.Reading<"nl", "Morpheme", "Root">
				| Dumling.Reading<"nl", "Morpheme", "Suffix">
				| Dumling.Reading<"nl", "Morpheme", "Suffixoid">
				| Dumling.Reading<"nl", "Saying", "Saying">;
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
