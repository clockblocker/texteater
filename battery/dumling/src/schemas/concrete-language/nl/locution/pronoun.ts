import {
	FeatureBagKind,
	featureBagSchema,
	featureBags,
	nonEmptyFeatureBagSchema,
} from "../../../universal/index.js";
import { NL_FEATURE_SCHEMA } from "../nl-feature-catalog.js";

// A Dutch PRON Locution is a stem under the closed-class rule (ADR 0039,
// nl/ADR-0005, nl/ADR-0010).
export const NlPronounLocutionFeatureBagsSchema = featureBags({
	[FeatureBagKind.Core]: featureBagSchema({}),
	[FeatureBagKind.Inflectional]: nonEmptyFeatureBagSchema(
		featureBagSchema({
			case: NL_FEATURE_SCHEMA.pronounCase,
			gender: NL_FEATURE_SCHEMA.pronounGender,
			number: NL_FEATURE_SCHEMA.number,
		}),
	),
});
