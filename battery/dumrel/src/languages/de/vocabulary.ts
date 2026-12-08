/** Cases a German bare case complement takes, the subject's Nom included. */
export const germanComplementCaseValues = ["Nom", "Acc", "Dat", "Gen"] as const;

/** Cases a lexically governed German preposition assigns to its complement (#1397). */
export const germanGovernedCaseValues = ["Acc", "Dat", "Gen"] as const;

/**
 * Cases a German lexical reflexive takes, fixed per Reading: `erinnern` 🪞🧠
 * Acc (*ich erinnere mich*), `vorstellen` 'imagine' Dat (*ich stelle mir
 * etwas vor*) (ADR 0052).
 */
export const germanReflexiveCaseValues = ["Acc", "Dat"] as const;

/**
 * The free word that marks a German Predicative: none (`aussehen`), `als`
 * (`sich zeigen`) or `für` (`halten`). It is never a member and never a
 * Preposition complement (ADR 0034).
 */
export const germanPredicativeMarkerValues = ["None", "Als", "Für"] as const;

/**
 * The forms a German Clause complement takes, one complement per form: a
 * zu-infinitive (`versuchen`), a bare infinitive (a modal), or a clause with
 * `dass`, `ob` or a w-word (`wissen`).
 */
export const germanClauseFormValues = [
	"ZuInfinitive",
	"BareInfinitive",
	"Dass",
	"Ob",
	"W",
] as const;

/**
 * How a German noun forms its plural from its singular: no ending
 * (`Lehrer`), umlaut only (`Mutter` → `Mütter`), `-e` (`Tag`), umlaut + `-e`
 * (`Bank` → `Bänke`), `-er` (`Kind`), umlaut + `-er` (`Haus` → `Häuser`),
 * `-(e)n` (`Muttern`, `Banken`, `Pizzen`), `-s` (`Pizzas`), or another way.
 */
export const germanPluralPatternValues = [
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
 * How a German verb forms its Präteritum, judged on the stem: Strong changes
 * the stem and adds no `-te` (`wiegen` → `wog`), Weak adds `-te` or `-ete` to
 * the unchanged stem (`wiegte`, `arbeitete`), and Mixed adds `-te` to a
 * changed stem (`bringen` → `brachte`).
 */
export const germanConjugationClassValues = [
	"Strong",
	"Weak",
	"Mixed",
] as const;

/** German Variation Dimensions (ADR 0038, ADR 0048). */
export const germanDimensionIdValues = [
	"plural",
	"preterite",
	"present1",
	"present2",
	"present3",
	"pastParticiple",
	"subjunctivePast",
] as const;
