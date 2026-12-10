/**
 * Universal Dumrel vocabularies shared across languages. Language-specific
 * vocabularies (German case/predicative/clause/derivation enums, Dutch
 * predicative/clause enums, per-language paradigm dimensions) live under
 * `src/languages/<L>/`.
 */

/**
 * The direct Semantic Relations a Reading's Knowledge may store (ADR 0011,
 * ADR 0012, ADR 0059). Each inverse is projected, never stored: `hyponym` from
 * `hypernym`, `meronym` from `holonym`, `exonym` from `endonym`, `baseVerbOf`
 * from `causativeOf`, and `activeOf` from `passiveOf`.
 */
export const directSemanticRelationValues = [
	"synonym",
	"nearSynonym",
	"antonym",
	"nearAntonym",
	"converse",
	"causativeOf",
	"passiveOf",
	"hypernym",
	"holonym",
	"endonym",
] as const;

/**
 * Every universal direct and projected Semantic Relation in canonical display
 * order (ADR 0012, ADR 0059).
 */
export const semanticRelationValues = [
	"synonym",
	"nearSynonym",
	"antonym",
	"nearAntonym",
	"converse",
	"causativeOf",
	"baseVerbOf",
	"passiveOf",
	"activeOf",
	"hypernym",
	"hyponym",
	"meronym",
	"holonym",
	"endonym",
	"exonym",
] as const;

/**
 * Paired lexical-grammar relations that downgrade back to enriched Pending
 * Semantic Relations (rather than disappearing permanently) on Pure Deletion
 * of a target Reading (ADR 0011, ADR 0059).
 */
export const pairedStructuralRelationValues = [
	"causativeOf",
	"passiveOf",
	"aspectPartner",
	"motionPartner",
	"honorific",
	"humble",
	"mimeticCounterpart",
	"msaEquivalent",
] as const;

/**
 * Reading-intrinsic sociolinguistic register (ADR 0059). Closed 7-value
 * non-identity enum; UI omits `"Neutral"`.
 */
export const registerValues = [
	"Vulgar",
	"Slang",
	"Colloquial",
	"Neutral",
	"Formal",
	"Literary",
	"Archaic",
] as const;

/**
 * Optional pragmatic attitude orthogonal to `register` (ADR 0059), capturing
 * combinations like `Formal + Pejorative` (`Machwerk`) or `Affectionate`
 * diminutives without bloating `register`.
 */
export const attitudeValues = [
	"Pejorative",
	"Jocular",
	"Euphemistic",
	"Affectionate",
] as const;

/**
 * Regional, national, or diglossic variety tags carried as a non-empty set on
 * Reading Knowledge (ADR 0059): DACH German (`DE`/`AT`/`CH`), Dutch (`NL`/`BE`),
 * English (`US`/`GB`/`AU`), Arabic diglossia (`MSA`/`Classical`/`EGY`/`LEV`/`GLF`/`MAG`),
 * Finnish (`Yleiskieli`/`Puhekieli`/`StadinSlangi`), and Japanese (`Tokyo`/`Kansai`).
 */
export const varietyValues = [
	"DE",
	"AT",
	"CH",
	"NL",
	"BE",
	"US",
	"GB",
	"AU",
	"MSA",
	"Classical",
	"EGY",
	"LEV",
	"GLF",
	"MAG",
	"Yleiskieli",
	"Puhekieli",
	"StadinSlangi",
	"Tokyo",
	"Kansai",
] as const;

/**
 * Orthogonal lexical stratum for Japanese Reading Knowledge (ADR 0059).
 */
export const lexicalStratumValues = [
	"Wago",
	"Kango",
	"Gairaigo",
	"Hybrid",
] as const;

/**
 * Orthogonal 5-value Japanese honorific/politeness axis (ADR 0059).
 */
export const keigoLevelValues = [
	"Plain",
	"Polite",
	"Honorific",
	"Humble",
	"PoliteHumble",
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
