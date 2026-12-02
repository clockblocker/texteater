import {
	FeatureBagKind,
	featureBagSchema,
	featureBags,
} from "../../../universal/index.js";
import { NlVerbalInflectionalFeatureBagSchema } from "../nl-feature-catalog.js";

// AUX is hebben, zijn, worden, zullen, recipient-passive krijgen, and causative
// laten in grammatical function only. Modals, gaan, and posture verbs are VERBs
// (nl/ADR-0002).
export const NlAuxiliaryFeatureBagsSchema = featureBags({
	[FeatureBagKind.Core]: featureBagSchema({}),
	[FeatureBagKind.Inflectional]: NlVerbalInflectionalFeatureBagSchema,
});
