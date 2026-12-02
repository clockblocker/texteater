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

/** Cases a German bare case complement takes, the subject's Nom included. */
export const germanComplementCaseValues = ["Nom", "Acc", "Dat", "Gen"] as const;

/**
 * Cases a German lexical reflexive takes, fixed per Reading: `erinnern` 🪞🧠
 * Acc (*ich erinnere mich*), `vorstellen` 'imagine' Dat (*ich stelle mir
 * etwas vor*) (ADR 0052).
 */
export const reflexiveCaseValues = ["Acc", "Dat"] as const;

/**
 * The adverb that stands in for a German Adverbial complement, as E-VALBU
 * substitutes it (ADR 0034): a place (`wohnen` irgendwo), a direction
 * (`legen` irgendwohin), a manner (`sich benehmen` irgendwie), a duration
 * (`dauern` irgendwie lange) or a measure (`kosten` irgendwie viel).
 */
export const adverbialStandInValues = [
	"Irgendwo",
	"Irgendwohin",
	"Irgendwie",
	"IrgendwieLange",
	"IrgendwieViel",
] as const;

/**
 * The free word that marks a German Predicative: none (`aussehen`), `als`
 * (`sich zeigen`) or `für` (`halten`). It is never a member and never a
 * Preposition complement (ADR 0034).
 */
export const predicativeMarkerValues = ["None", "Als", "Für"] as const;

/**
 * The forms a German Clause complement takes, one complement per form: a
 * zu-infinitive (`versuchen`), a bare infinitive (a modal), or a clause with
 * `dass`, `ob` or a w-word (`wissen`).
 */
export const clauseFormValues = [
	"ZuInfinitive",
	"BareInfinitive",
	"Dass",
	"Ob",
	"W",
] as const;

/**
 * Stand-ins for a Dutch Adverbial complement (nl/ADR-0009): place (`wonen`
 * ergens), direction (`leggen` ergens naartoe), manner (`zich gedragen` op een
 * manier), duration (`duren` zolang), or measure (`kosten` zoveel).
 */
export const dutchAdverbialStandInValues = [
	"Ergens",
	"ErgensNaartoe",
	"OpEenManier",
	"Zolang",
	"Zoveel",
] as const;

/**
 * The free word marking a Dutch Predicative (nl/ADR-0009): none (`eruitzien`),
 * `als` (`beschouwen als`), or `voor` (`houden voor`).
 */
export const dutchPredicativeMarkerValues = ["None", "Als", "Voor"] as const;

/**
 * The forms a Dutch Clause complement takes (nl/ADR-0009): a te-infinitive
 * (`proberen`), a bare infinitive (modals, perception verbs), or a clause with
 * `dat`, `of`, or a w-word (`weten`).
 */
export const dutchClauseFormValues = [
	"TeInfinitive",
	"BareInfinitive",
	"Dat",
	"Of",
	"W",
] as const;

/**
 * How a German noun forms its plural from its singular: no ending
 * (`Lehrer`), umlaut only (`Mutter` → `Mütter`), `-e` (`Tag`), umlaut + `-e`
 * (`Bank` → `Bänke`), `-er` (`Kind`), umlaut + `-er` (`Haus` → `Häuser`),
 * `-(e)n` (`Muttern`, `Banken`, `Pizzen`), `-s` (`Pizzas`), or another way.
 */
export const pluralPatternValues = [
	"NoEnding",
	"UmlautOnly",
	"E",
	"UmlautE",
	"Er",
	"UmlautEr",
	"En",
	"S",
	"Other",
] as const;

/**
 * The markers a German noun's `plural` dimension may hold instead of a form:
 * no plural (`Milch`) or no singular (`Leute`).
 */
export const pluralMarkerValues = ["NoPlural", "PluralOnly"] as const;

/**
 * The Variation Dimensions a Paradigm Policy may name (ADR 0048): a noun's
 * `plural`, a German verb's Präteritum, singular Präsens forms, Partizip II
 * and Konjunktiv II (ADR 0038), and a Dutch verb's `preterite`,
 * `preteritePlur` (singular/plural vowel shifts such as `nam`/`namen`) and
 * `pastParticiple` (nl/ADR-0004).
 */
export const dimensionIdValues = [
	"plural",
	"preterite",
	"preteritePlur",
	"present1",
	"present2",
	"present3",
	"pastParticiple",
	"subjunctivePast",
] as const;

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
 * How a German verb forms its Präteritum, judged on the stem: Strong changes
 * the stem and adds no `-te` (`wiegen` → `wog`), Weak adds `-te` or `-ete` to
 * the unchanged stem (`wiegte`, `arbeitete`), and Mixed adds `-te` to a
 * changed stem (`bringen` → `brachte`).
 */
export const conjugationClassValues = ["Strong", "Weak", "Mixed"] as const;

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
