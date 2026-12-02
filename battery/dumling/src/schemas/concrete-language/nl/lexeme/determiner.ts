import { z } from "zod";
import {
	dutchDeterminerCoreError,
	isDutchDeterminerCore,
} from "../../../../validation/languages/nl/semantics.js";
import {
	FeatureBagKind,
	featureBags,
	featureValueSetSchema,
	nonEmptyFeatureBagSchema,
} from "../../../universal/index.js";
import { NL_FEATURE_SCHEMA } from "../nl-feature-catalog.js";

// Dutch DET is caseless (nl/ADR-0008): pillars (de, het, een, geen, deze/dit,
// die/dat) set agreement gender and number in Core; stems (possessives,
// quantifiers, welk) leave them null in Core and mark them on their Surfaces.
const NlDeterminerCoreFeatureBagSchema = z
	.strictObject({
		gender: NL_FEATURE_SCHEMA.gender.nullable(),
		number: NL_FEATURE_SCHEMA.number.nullable(),
		person: NL_FEATURE_SCHEMA.person.nullable(),
		polite: NL_FEATURE_SCHEMA.polite.nullable(),
		poss: NL_FEATURE_SCHEMA.poss.nullable(),
		// Rcp is PRON only: elkaar (nl/ADR-0005).
		pronType: NL_FEATURE_SCHEMA.pronType
			.extract(["Art", "Dem", "Ind", "Int", "Neg", "Prs", "Rel", "Tot"])
			.nullable(),
	})
	.refine(isDutchDeterminerCore, { error: dutchDeterminerCoreError });

const NlDeterminerInflectionalFeatureBagSchema = nonEmptyFeatureBagSchema(
	z.strictObject({
		degree: NL_FEATURE_SCHEMA.degree.nullable(),
		gender: NL_FEATURE_SCHEMA.gender.nullable(),
		"gender[psor]": featureValueSetSchema(
			NL_FEATURE_SCHEMA.pronounGender,
		).nullable(),
		number: NL_FEATURE_SCHEMA.number.nullable(),
		"number[psor]": NL_FEATURE_SCHEMA.number.nullable(),
	}),
);

export const NlDeterminerFeatureBagsSchema = featureBags({
	[FeatureBagKind.Core]: NlDeterminerCoreFeatureBagSchema,
	[FeatureBagKind.Inflectional]: NlDeterminerInflectionalFeatureBagSchema,
});
