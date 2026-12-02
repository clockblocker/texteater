import {
	FeatureBagKind,
	featureBagSchema,
	featureBags,
	nonEmptyFeatureBagSchema,
} from "../../../universal/index.js";
import { NL_FEATURE_SCHEMA } from "../nl-feature-catalog.js";

// Dutch ADJ Surfaces distinguish bare (`groot`), inflected `-e` (`grote`), and
// partitive `-s` (`moois`) using universal degree, definite, gender, number,
// and partitive case (nl/ADR-0008).
export const NlAdjectiveFeatureBagsSchema = featureBags({
	[FeatureBagKind.Core]: featureBagSchema({
		comparable: NL_FEATURE_SCHEMA.comparable,
	}),
	[FeatureBagKind.Inflectional]: nonEmptyFeatureBagSchema(
		featureBagSchema({
			case: NL_FEATURE_SCHEMA.partitiveCase,
			definite: NL_FEATURE_SCHEMA.definite,
			degree: NL_FEATURE_SCHEMA.degree,
			gender: NL_FEATURE_SCHEMA.gender,
			number: NL_FEATURE_SCHEMA.number,
		}),
	),
});
