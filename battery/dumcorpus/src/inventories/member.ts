import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";

/** Discourse axis of a German/Dutch connector in the Konnektoren Lens (ADR 0059). */
export type ConnectorDiscourseRelation =
	| "Causal"
	| "Concessive"
	| "Adversative"
	| "Conditional"
	| "Temporal"
	| "Final"
	| "Consecutive"
	| "Modal"
	| "Additive"
	| "Alternative"
	| "Explanatory";

/** Clause-order rule triggered by a connector (ADR 0059). */
export type ConnectorClauseOrder = "Position0" | "Inversion" | "VerbFinal";

/** Clause types a modal particle occurs in (ADR 0059). */
export type ModalClauseType =
	| "Declarative"
	| "Question"
	| "Imperative"
	| "Exclamation"
	| "Optative"
	| "RhetoricalQuestion";

/** Pragmatic attitude axis for the Modalpartikeln Lens (ADR 0059). */
export type ModalPragmaticTone =
	| "Emphasis"
	| "Softening"
	| "Surprise"
	| "Doubt"
	| "SharedKnowledge"
	| "Resignation"
	| "Warning"
	| "Hope"
	| "Casual"
	| "Assumption"
	| "Irritation"
	| "Confirmation";

/**
 * Prose-free typed enum coordinates co-located on an `AuthoredMember` to power
 * Structural Lenses at `$0` LLM cost (ADR 0059). All L1 prose remains in
 * `usageTip` and ADR 0058 `AuthoredGuide`s.
 */
export type FunctionalFacets =
	| {
			readonly kind: "connector";
			readonly discourseRelation: ConnectorDiscourseRelation;
			readonly clauseOrder: ConnectorClauseOrder;
			readonly wordClass: "CCONJ" | "SCONJ" | "ADV";
	  }
	| {
			readonly kind: "modalParticle";
			readonly clauseTypes: readonly ModalClauseType[];
			readonly pragmaticTone: ModalPragmaticTone;
	  }
	| {
			readonly kind: "pronominalAdverb";
			readonly series: "da" | "hier" | "wo-int" | "wo-rel" | "einander";
			readonly preposition: string;
	  }
	| {
			readonly kind: "whAdverb";
			readonly series:
				| "Int"
				| "Rel"
				| "Ind"
				| "Neg"
				| "Dem"
				| "Dir"
				| "Emph";
	  }
	| {
			readonly kind: "adposition";
			readonly governedCases: readonly string[];
			readonly isTwoWay: boolean;
	  };

/**
 * The languages with an Authored Inventory. Registering a language's
 * inventory in `registry.ts` adds it here.
 */
export type InventoryLanguage = "de" | "nl";

/** An authored unit is closed-class, never Foreign, so its Reading has an Emoji Description. */
type AuthoredFamily<L extends Dumling.Language> = Exclude<
	Dumling.Family<L>,
	"Foreign"
>;

/**
 * An authored member of language `L`'s inventory. dumcorpus's inventory tests
 * check every member with Dumling and Dumrel and against its route's
 * Knowledge policy (ADR 0021).
 */
export type AuthoredMember<L extends InventoryLanguage = InventoryLanguage> =
	L extends InventoryLanguage
		? {
				readonly lemma: Dumling.Lemma<L, AuthoredFamily<L>>;
				readonly reading: Dumling.Reading<L, AuthoredFamily<L>>;
				readonly knowledge: Dumrel.ReadingKnowledge;
				/**
				 * Prose-free typed enum coordinates powering closed-class
				 * Structural Lenses (`Konnektoren`, `Modalpartikeln`,
				 * `da-/wo-`, `WH-adverbs`, `Adpositions`; ADR 0059).
				 */
				readonly functionalFacets?: FunctionalFacets;
				/**
				 * Optional one-line L1 pragmatic hint (<= 140 chars, complete across
				 * supported L1s when present; ADR 0058). Excluded from Dumrel's
				 * Knowledge Policy and superseded when an Authored Guide matches.
				 */
				readonly usageTip?: {
					readonly [K in Dumrel.TranslationLanguage]: string;
				};
				/** Optional Authored Guide slug linked alongside `usageTip` (ADR 0058). */
				readonly seeGuideId?: string;
				readonly coverage: {
					readonly transcription: string;
					readonly definition: string;
					readonly translations: { readonly [key: string]: string };
					readonly semanticRelations: {
						readonly [key: string]: string;
					};
					readonly semanticRelationTargetKind: string;
					/** A Locution's Locution Type: Authored, or ReviewedEmpty when it has none (ADR 0039). */
					readonly locutionType?: string;
				};
			}
		: never;

/**
 * The Translations of a closed-class table's glosses: each gloss one Text
 * piece, since none governs a preposition or takes a Slot (ADR 0055).
 */
export const textTranslations = (
	glosses: readonly string[],
): Dumrel.Translation[] => glosses.map((text) => [{ kind: "Text", text }]);
