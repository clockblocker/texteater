import type * as Dumrel from "dumrel/types";

/**
 * German's Morphemic Breakdown policy for `dumrel`'s `propagateMorphemes`
 * (ADR 0051): the Kinds whose citation form, with no overt ending, ends in
 * the zero ending, because their paradigm has a slot for one (`Haus` =
 * `haus · ∅`). An indeclinable word gets no Ending, and a verb's citation
 * form always shows one, its letters linked to their Ending Lemma (`n` to
 * `-en`).
 */
export const germanMorphemePolicy: Dumrel.MorphemePolicy = {
	zeroEndingKinds: new Set(["NOUN", "PROPN", "ADJ", "DET", "PRON"]),
	endings: new Map([
		["en", "-en"],
		["n", "-en"],
		["e", "-e"],
	]),
};

/** Dutch Morphemic Breakdown policy (nl/ADR-0006, ADR 0051). */
export const dutchMorphemePolicy: Dumrel.MorphemePolicy = {
	zeroEndingKinds: new Set(["NOUN", "PROPN", "ADJ", "DET", "PRON"]),
	endings: new Map([
		["en", "-en"],
		["n", "-en"],
	]),
};
