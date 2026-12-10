import type { ParsingError } from "common-utils/validation";
import type * as Dumling from "dumling/types";
import type {
	KnowledgeChange as CanonicalKnowledgeChange,
	ReadingKnowledge as CanonicalReadingKnowledge,
	SemanticRelations as CanonicalSemanticRelations,
	DimensionId,
	DirectSemanticRelation,
	ParadigmProvenance,
	ValencyPattern,
} from "./generated/types.js";

export type {
	Attitude,
	ConjugationClass,
	DimensionId,
	DirectSemanticRelation,
	DutchValencyComplement,
	GermanValencyComplement,
	GovernedCase,
	KeigoLevel,
	LexicalStratum,
	LinkTarget,
	LocutionType,
	ParadigmChange,
	ParadigmProvenance,
	PendingCoreFeaturesFilter,
	PendingSemanticRelation,
	PluralPattern,
	Register,
	SemanticRelation,
	Source,
	Translation,
	TranslationLanguage,
	TranslationPiece,
	TranslationPieceKind,
	UnitShadow,
	ValencyComplement,
	ValencyPattern,
	Variety,
} from "./generated/types.js";
export type { LanguageGovernedCase } from "./languages/registry.js";
export type {
	GovernmentFacet,
	GovernmentFacetEdge,
	GovernmentFacetEntry,
	GovernmentFacetGroup,
	GovernmentFacetKind,
	GovernmentLemmaGroup,
	GovernmentProjectionResult,
} from "./project-government.js";

import type { LanguageGovernedCase } from "./languages/registry.js";

/** Cases German adpositions govern; stays narrow when other languages add governed cases (#1397). */
export type GermanGovernedCase = LanguageGovernedCase<"de">;

export type {
	LookupMorphemeSources,
	MorphemePolicy,
	MorphemeSources,
	ShownMorpheme,
} from "./propagate-morphemes.js";

/** A Reading's governed complements in order; never empty. */
export type ValencyFrame<L extends Dumling.Language = Dumling.Language> = Array<
	ValencyPattern<L>
>;
/**
 * The Families a Semantic Relation from this Family may reach: Lexeme and
 * Locution share one relation space, and every other Family relates only
 * within itself (ADR 0039).
 */
type RelatedLemmaGrid = {
	[L in Dumling.Language]: {
		Foreign: Dumling.Lemma<L, "Foreign">;
		Lexeme: Dumling.Lemma<L, "Lexeme" | "Locution">;
		Locution: Dumling.Lemma<L, "Lexeme" | "Locution">;
		Morpheme: Dumling.Lemma<L, "Morpheme">;
		Saying: Dumling.Lemma<L, "Saying">;
	};
};
type RelatedReadingGrid = {
	[L in Dumling.Language]: {
		Foreign: Dumling.Reading<L, "Foreign">;
		Lexeme: Dumling.Reading<L, "Lexeme" | "Locution">;
		Locution: Dumling.Reading<L, "Lexeme" | "Locution">;
		Morpheme: Dumling.Reading<L, "Morpheme">;
		Saying: Dumling.Reading<L, "Saying">;
	};
};
type EndonymTargetGrid = {
	[L in Dumling.Language]: {
		Foreign: never;
		Lexeme: Dumling.Lemma<L, "Lexeme", "PROPN">;
		Locution: Dumling.Lemma<L, "Lexeme", "PROPN">;
		Morpheme: never;
		Saying: never;
	};
};
type RelatedLemma<R extends Dumling.Reading> =
	RelatedLemmaGrid[R["lemma"]["language"]][R["lemma"]["family"]];
type RelatedReading<R extends Dumling.Reading> =
	RelatedReadingGrid[R["lemma"]["language"]][R["lemma"]["family"]];

type SourceTargets<R extends Dumling.Reading, Target> = Target extends {
	targetKind: "reading";
}
	? RelatedReading<R>[]
	: Target extends { targetKind: "mixed" }
		? (RelatedLemma<R> | RelatedReading<R>)[]
		: RelatedLemma<R>[];

/** An endonym names a PROPN Lemma: `Pressburg` stores `Bratislava`. */
type EndonymTargets<R extends Dumling.Reading> =
	EndonymTargetGrid[R["lemma"]["language"]][R["lemma"]["family"]][];

// Distribute over canonical branches, preserving their keys and discriminants.
type SourceSemanticRelations<
	R extends Dumling.Reading,
	Relations = CanonicalSemanticRelations,
> = Relations extends unknown
	? {
			[Key in keyof Relations]: Key extends "endonym"
				? EndonymTargets<R>
				: Key extends DirectSemanticRelation
					? SourceTargets<R, Relations>
					: Relations[Key];
		}
	: never;

export type SemanticRelations<R extends Dumling.Reading = Dumling.Reading> = [
	Dumling.Reading,
] extends [R]
	? CanonicalSemanticRelations
	: SourceSemanticRelations<R>;

/** Reading Knowledge whose targets, breakdown, source, and valency belong to language `L`. */
export type LanguageReadingKnowledge<L extends Dumling.Language> =
	CanonicalReadingKnowledge<L>;

/** A Knowledge Change whose targets, breakdown, source, and valency belong to language `L`. */
export type LanguageKnowledgeChange<L extends Dumling.Language> =
	CanonicalKnowledgeChange<L>;

type SourceReadingKnowledge<R extends Dumling.Reading> = {
	[Key in keyof CanonicalReadingKnowledge]: Key extends "semanticRelations"
		? SourceSemanticRelations<R> | undefined
		: CanonicalReadingKnowledge<R["lemma"]["language"]>[Key];
};

export type ReadingKnowledge<R extends Dumling.Reading = Dumling.Reading> = [
	Dumling.Reading,
] extends [R]
	? CanonicalReadingKnowledge
	: SourceReadingKnowledge<R>;

/**
 * What `parseReadingKnowledge` and `applyKnowledgeChange` answer: the Reading
 * Knowledge, fresh and checked against its Reading, or why it failed.
 */
export type KnowledgeParse<R extends Dumling.Reading = Dumling.Reading> =
	| { readonly success: true; readonly value: ReadingKnowledge<R> }
	| { readonly success: false; readonly error: ParsingError };

type SourceKnowledgeChange<
	R extends Dumling.Reading,
	Change = CanonicalKnowledgeChange<R["lemma"]["language"]>,
> = Change extends { aspect: "semanticRelations"; value: unknown }
	? {
			[Key in keyof Change]: Key extends "value"
				? SourceTargets<R, Change>
				: Change[Key];
		}
	: Change;

export type KnowledgeChange<R extends Dumling.Reading = Dumling.Reading> = [
	Dumling.Reading,
] extends [R]
	? CanonicalKnowledgeChange
	: SourceKnowledgeChange<R>;

export type {
	KnowledgeRequestMask,
	KnowledgeSelectionInput,
	KnowledgeSettings,
} from "./generated/types.js";
export type {
	KnowledgePolicyUnavailable,
	KnowledgeSelection,
} from "./select-knowledge.js";

export type ReadingWithKnowledge<R extends Dumling.Reading = Dumling.Reading> =
	{
		readonly reading: R;
		readonly knowledge: ReadingKnowledge<R>;
	};

/** A Paradigm Variant's id: the content key of its value (`banken`, `NoPlural`). */
export type VariantId = string;
/** A Reading's key in a Lemma Paradigm: its Dumling `readingIdentityKey`. */
export type ReadingKey = string;

/**
 * One alternative in one Variation Dimension (ADR 0048): one form or one
 * marker, `P` being the pack's value type. German stores one form string or a
 * marker.
 */
export type ParadigmVariant<P = string> = {
	readonly id: VariantId;
	readonly value: P;
	readonly provenance: ParadigmProvenance;
};

/**
 * One dimension of a Lemma Paradigm: one or more variants, sorted by id, and
 * each Licence a Reading states. A Reading absent from `licences` is Unstated
 * and takes every variant.
 */
export type ParadigmDimension<P = string> = {
	readonly variants: readonly ParadigmVariant<P>[];
	readonly licences: {
		readonly [readingKey: ReadingKey]: readonly VariantId[];
	};
};

/**
 * A Lemma's inflectional alternatives and its Readings' Licences (ADR 0048),
 * stored on Dumdict's Lemma Record. It is grammatical, not Knowledge, and no
 * part of the Lemma's identity. A Lemma with no variants has an empty
 * `dimensions` map and derives its forms from the language's rules alone.
 */
export type LemmaParadigm<P = string> = {
	readonly dimensions: {
		readonly [Dimension in DimensionId]?: ParadigmDimension<P>;
	};
};

/**
 * Readings whose Licences agree in every dimension (ADR 0048), with what they
 * license per dimension and that selection's canonical `key`. They share one
 * inflection table.
 */
export type LicenceGroup = {
	readonly readings: readonly ReadingKey[];
	readonly selection: {
		readonly [Dimension in DimensionId]?: readonly VariantId[];
	};
	readonly key: string;
};

/**
 * What `parseLemmaParadigm` and `applyParadigmChanges` answer: the Paradigm,
 * fresh, checked and in canonical order, or why it failed.
 */
export type ParadigmParse =
	| { readonly success: true; readonly value: LemmaParadigm }
	| { readonly success: false; readonly error: ParsingError };
