import {
	FeatureBagKind,
	featureBagSchema,
	featureBags,
} from "../../../universal/index.js";
import { NlAdjectiveFeatureBagsSchema } from "../lexeme/adjective.js";
import { NL_FEATURE_SCHEMA } from "../nl-feature-catalog.js";

// An ADJ Locution inflects attributively like an adjective and records whether
// it has comparison forms (ADR 0039, ADR 0042, nl/ADR-0010).
export const NlAdjectiveLocutionFeatureBagsSchema = featureBags({
	[FeatureBagKind.Core]: featureBagSchema({
		comparable: NL_FEATURE_SCHEMA.comparable,
	}),
	[FeatureBagKind.Inflectional]:
		NlAdjectiveFeatureBagsSchema.shape[FeatureBagKind.Inflectional],
});
