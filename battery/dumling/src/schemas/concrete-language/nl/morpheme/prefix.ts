import {
	FeatureBagKind,
	featureBagSchema,
	featureBags,
} from "../../../universal/index.js";
import { NL_FEATURE_SCHEMA } from "../nl-feature-catalog.js";

export const NlPrefixMorphemeFeatureBagsSchema = featureBags({
	[FeatureBagKind.Core]: featureBagSchema({
		hasSepPrefix: NL_FEATURE_SCHEMA.hasSepPrefix,
	}),
});
