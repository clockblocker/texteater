/**
 * Universal Dumrel vocabularies shared across languages. Language-specific
 * vocabularies (German case/predicative/clause/derivation enums, Dutch
 * predicative/clause enums, per-language paradigm dimensions) live under
 * `src/languages/<L>/`.
 */

/**
 * The relations a Reading's Knowledge stores. Each inverse is projected, never
 * stored: `hyponym` from `hypernym`, `meronym` from `holonym`, and `exonym`
 * from `endonym`, which only a PROPN Reading stores (`Pressburg`: `Bratislava`).
 */
export const directSemanticRelationValues = [
	"synonym",
	"nearSynonym",
	"antonym",
	"nearAntonym",
	"hypernym",
	"holonym",
	"endonym",
] as const;

export const translationLanguageValues = ["en", "ru"] as const;

/**
 * What a Translation Piece is (ADR 0055): plain Text, a Preposition the
 * equivalent governs (`with`, `к`), or a Slot, the placeholder its object
 * fills (`something`, `чему-то`).
 */
export const translationPieceKindValues = [
	"Text",
	"Preposition",
	"Slot",
] as const;

/** Cases a lexically governed preposition can assign to its complement. */
export const governedCaseValues = ["Acc", "Dat", "Gen"] as const;

/**
 * Whether a Participial Adjective's Reading means a sense of its source verb
 * (`gekocht`: `kochen`) or has drifted from all of them (`gelassen` 😌:
 * `lassen`). Form alone names the verb; this records the meaning.
 */
export const participleMeaningValues = ["Verbal", "Drifted"] as const;

/**
 * Universal semantic roles for an Adverbial complement (ADR 0034): a place
 * (`wohnen` / `wonen`), a direction (`legen` / `leggen`), a manner
 * (`sich benehmen` / `zich gedragen`), a duration (`dauern` / `duren`), or a
 * measure (`kosten`). Language presentation adapters supply surface wording
 * (`irgendwo` vs `ergens`, etc.).
 */
export const adverbialRoleValues = [
	"Place",
	"Direction",
	"Manner",
	"Duration",
	"Measure",
] as const;

/**
 * Universal number-defectivity markers a noun's `plural` dimension may hold
 * instead of a form: no plural (`Milch` / `melk`) or no singular (`Leute`).
 */
export const pluralMarkerValues = ["NoPlural", "PluralOnly"] as const;

/**
 * Where a Paradigm Variant came from: Knowledge Production, an Authored
 * Inventory, or a later occurrence that met it (ADR 0048).
 */
export const paradigmProvenanceValues = [
	"Produced",
	"Authored",
	"Attested",
] as const;

/**
 * Whether a Locution's Reading means more than its words (Idiom: `ins Gras
 * beißen`) or has a verb that only supports its predicate (Collocation: `eine
 * Entscheidung treffen`). A Locution with neither (`zum Teil`) stores none
 * (ADR 0039).
 */
export const locutionTypeValues = ["Idiom", "Collocation"] as const;

/**
 * Whether a Saying's Reading is a Proverb (`Morgenstund hat Gold im Mund`) or
 * a Winged Word, a line from a known source (`Sein oder Nichtsein`) (ADR
 * 0039).
 */
export const sayingTypeValues = ["Proverb", "WingedWord"] as const;

/**
 * What a routine formula does in conversation (ADR 0039). An INTJ Reading
 * stores one, so a role never splits a Lemma.
 */
export const formulaRoleValues = [
	"Greeting",
	"Farewell",
	"Thanks",
	"Apology",
	"Sympathy",
	"Request",
	"Acknowledgment",
	"Refusal",
	"Reaction",
	"Initiation",
	"Transition",
] as const;
