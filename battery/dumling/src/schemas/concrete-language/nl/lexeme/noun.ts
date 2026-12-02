import { z } from "zod";
import {
	FeatureBagKind,
	featureBagSchema,
	featureBags,
	featureValueTupleSchema,
} from "../../../universal/index.js";
import { NL_FEATURE_SCHEMA } from "../nl-feature-catalog.js";

const gender = NL_FEATURE_SCHEMA.gender;

/**
 * A Dutch noun's Core gender: `Com` (de), `Neut` (het), or `mixed` when the
 * noun takes both articles in the same sense (*de/het matras*, *de/het
 * aanrecht*, *de/het soort*; nl/ADR-0008). Meaning-split gender homonyms (*de
 * punt* vs *het punt*) are separate Lemmas. Pluralia tantum carry `null`.
 */
const NlNounGenderSchema = z.union([
	gender,
	z.strictObject({ mixed: featureValueTupleSchema(gender) }),
]);

export const NlNounFeatureBagsSchema = featureBags({
	[FeatureBagKind.Core]: featureBagSchema({
		gender: NlNounGenderSchema,
	}),
	// Dutch nouns mark number only; their article is an attested member (ADR
	// 0040, nl/ADR-0008).
	[FeatureBagKind.Inflectional]: z.strictObject({
		number: NL_FEATURE_SCHEMA.number.nullable(),
	}),
});
