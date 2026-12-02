import {
	FeatureBagKind,
	featureBagSchema,
	featureBags,
} from "../../../universal/index.js";
import { NlVerbalInflectionalFeatureBagSchema } from "../nl-feature-catalog.js";

// A VERB Locution inflects like a verb (ADR 0039, nl/ADR-0010). Its fixed
// words are its wording, so it has no Core Features.
export const NlVerbLocutionFeatureBagsSchema = featureBags({
	[FeatureBagKind.Core]: featureBagSchema({}),
	[FeatureBagKind.Inflectional]: NlVerbalInflectionalFeatureBagSchema,
});
