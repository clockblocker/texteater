import {
	FeatureBagKind,
	featureBagSchema,
	featureBags,
} from "../../../universal/index.js";
import { NL_FEATURE_SCHEMA } from "../nl-feature-catalog.js";

export const NlInterjectionFeatureBagsSchema = featureBags({
	[FeatureBagKind.Core]: featureBagSchema({
		partType: NL_FEATURE_SCHEMA.partType.extract(["Res"]),
	}),
});
