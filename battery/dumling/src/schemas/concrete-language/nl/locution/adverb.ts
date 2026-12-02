import {
	FeatureBagKind,
	featureBagSchema,
	featureBags,
} from "../../../universal/index.js";
import { NlAdverbFeatureBagsSchema } from "../lexeme/adverb.js";
import { NL_FEATURE_SCHEMA } from "../nl-feature-catalog.js";

// An ADV Locution borrows ADV Degree and records comparability (ADR 0039,
// ADR 0042, nl/ADR-0010). Most (ten slotte, 's morgens) are invariant.
export const NlAdverbLocutionFeatureBagsSchema = featureBags({
	[FeatureBagKind.Core]: featureBagSchema({
		comparable: NL_FEATURE_SCHEMA.comparable,
	}),
	[FeatureBagKind.Inflectional]:
		NlAdverbFeatureBagsSchema.shape[FeatureBagKind.Inflectional],
});
