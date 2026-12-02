import {
	FeatureBagKind,
	featureBagSchema,
	featureBags,
	nonEmptyFeatureBagSchema,
} from "../../../universal/index.js";
import { NL_FEATURE_SCHEMA } from "../nl-feature-catalog.js";

// A Dutch DET Locution is a caseless stem under the closed-class rule
// (ADR 0039, nl/ADR-0008, nl/ADR-0010).
export const NlDeterminerLocutionFeatureBagsSchema = featureBags({
	[FeatureBagKind.Core]: featureBagSchema({}),
	[FeatureBagKind.Inflectional]: nonEmptyFeatureBagSchema(
		featureBagSchema({
			gender: NL_FEATURE_SCHEMA.gender,
			number: NL_FEATURE_SCHEMA.number,
		}),
	),
});
