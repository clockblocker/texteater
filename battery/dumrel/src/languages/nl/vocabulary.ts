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

/** Dutch Variation Dimensions (nl/ADR-0004, ADR 0048). */
export const dutchDimensionIdValues = [
	"plural",
	"preterite",
	"preteritePlur",
	"pastParticiple",
] as const;
