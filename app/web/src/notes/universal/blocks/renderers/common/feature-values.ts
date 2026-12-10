import type { LinkTone } from "lego";
import { featureValueText } from "../../../../../../shared/feature-values";
import {
	coreGender,
	type GrammaticalGender,
} from "../../../../../../shared/grammatical-gender";

/**
 * A presented feature value as `featureValueText` reads it: a value, a set,
 * a noun's `mixed` gender, a yes/no flag, or none.
 */
type PresentedFeatureValue =
	| string
	| boolean
	| readonly string[]
	| { readonly mixed: readonly string[] }
	| null
	| undefined;

type PresentedFeatures = Readonly<Record<string, PresentedFeatureValue>>;

export const GENDER_TONES = {
	Fem: "feminine",
	Masc: "masculine",
	Neut: "neuter",
	Com: "common",
} as const satisfies Record<GrammaticalGender, LinkTone>;

type GenderTone = (typeof GENDER_TONES)[GrammaticalGender];

/** The headword tone for a Lemma's grammatical gender, when it has one. */
export function genderTone(lemma: {
	family: string;
	kind: string;
	coreFeatures: unknown;
}): GenderTone | undefined {
	const gender = coreGender(lemma);
	return gender ? GENDER_TONES[gender] : undefined;
}

/** Non-null feature values as short readable pairs, e.g. `case Dat`. */
function featurePairs(
	features: PresentedFeatures,
): readonly { readonly name: string; readonly value: string }[] {
	return Object.entries(features).flatMap(([name, feature]) => {
		const value = featureValueText(feature);
		return value === undefined ? [] : [{ name, value }];
	});
}

/** Feature values alone, for a one-line summary such as `Dat · Sg`. */
export function featureSummary(features: PresentedFeatures): string {
	return featurePairs(features)
		.map(({ name, value }) =>
			(name === "perfect" || name === "future") && value === "Yes"
				? name
				: name === "passive"
					? `${value.toLowerCase()} passive`
					: value,
		)
		.join(" · ");
}
