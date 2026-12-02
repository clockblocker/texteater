export const GRAMMATICAL_GENDERS = ["Fem", "Masc", "Neut", "Com"] as const;

export type GrammaticalGender = (typeof GRAMMATICAL_GENDERS)[number];

type LemmaFeatures = {
	readonly family: string;
	readonly kind: string;
	readonly coreFeatures: unknown;
};

export const isGrammaticalGender = (
	value: unknown,
): value is GrammaticalGender =>
	value === "Fem" || value === "Masc" || value === "Neut" || value === "Com";

/**
 * The genders a noun's or pronoun's Core names: one, each member of a
 * plain array (`["Fem", "Masc"]` in Hebrew) or a `mixed` object (`{ mixed:
 * ["Masc", "Neut"] }` for German der/das Balg) in catalog order, or none.
 * Agreement supplies none.
 */
export function coreGenders(
	lemma: LemmaFeatures,
): readonly GrammaticalGender[] {
	if (
		lemma.family !== "Lexeme" ||
		(lemma.kind !== "NOUN" &&
			lemma.kind !== "PROPN" &&
			lemma.kind !== "PRON")
	)
		return [];
	const core = lemma.coreFeatures;
	if (!core || typeof core !== "object" || !("gender" in core)) return [];
	const { gender } = core;
	if (isGrammaticalGender(gender)) return [gender];
	if (Array.isArray(gender)) return gender.filter(isGrammaticalGender);
	if (!gender || typeof gender !== "object" || !("mixed" in gender))
		return [];
	const { mixed } = gender;
	return Array.isArray(mixed) ? mixed.filter(isGrammaticalGender) : [];
}

/**
 * Only noun and pronoun Core Features supply gender colour; agreement does
 * not. A multi-gender set has no one colour, so it supplies none.
 */
export function coreGender(
	lemma: LemmaFeatures,
): GrammaticalGender | undefined {
	const genders = coreGenders(lemma);
	return genders.length === 1 ? genders[0] : undefined;
}
