import {
	dutchPronounCoreError,
	isDutchPronounCore,
} from "../../../../validation/languages/nl/semantics.js";
import {
	FeatureBagKind,
	featureBagSchema,
	featureBags,
	featureValueSetSchema,
	nonEmptyFeatureBagSchema,
} from "../../../universal/index.js";
import { NL_FEATURE_SCHEMA } from "../nl-feature-catalog.js";

// Dutch PRON pillars (personal, demonstrative, relative) set case, number,
// gender, and weak-form variant ("Short" for je/me/we/ze/ie) in Core; stems
// (wie/wat, possessives, indefinites) mark inflected coordinates on Surfaces.
// Forms resolved only by referent (zij, ze, die, deze) form Lemma Syncretisms
// (nl/ADR-0005, system ADR 0046).
export const NlPronounFeatureBagsSchema = featureBags({
	[FeatureBagKind.Core]: featureBagSchema({
		case: NL_FEATURE_SCHEMA.pronounCase,
		gender: NL_FEATURE_SCHEMA.pronounGender,
		number: NL_FEATURE_SCHEMA.number,
		person: NL_FEATURE_SCHEMA.person,
		polite: NL_FEATURE_SCHEMA.polite,
		poss: NL_FEATURE_SCHEMA.poss,
		// Art is DET only (nl/ADR-0008).
		pronType: NL_FEATURE_SCHEMA.pronType.extract([
			"Dem",
			"Ind",
			"Int",
			"Neg",
			"Prs",
			"Rcp",
			"Rel",
			"Tot",
		]),
		variant: NL_FEATURE_SCHEMA.variant,
	}).refine(isDutchPronounCore, { error: dutchPronounCoreError }),
	[FeatureBagKind.Inflectional]: nonEmptyFeatureBagSchema(
		featureBagSchema({
			case: NL_FEATURE_SCHEMA.pronounCase,
			gender: NL_FEATURE_SCHEMA.pronounGender,
			number: NL_FEATURE_SCHEMA.number,
			"gender[psor]": featureValueSetSchema(
				NL_FEATURE_SCHEMA.pronounGender,
			),
			"number[psor]": NL_FEATURE_SCHEMA.number,
		}),
	),
});
