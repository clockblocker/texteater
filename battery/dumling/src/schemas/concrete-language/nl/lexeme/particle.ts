import {
	dutchParticleCoreError,
	isDutchParticleCore,
} from "../../../../validation/languages/nl/semantics.js";
import {
	FeatureBagKind,
	featureBagSchema,
	featureBags,
} from "../../../universal/index.js";
import { NL_FEATURE_SCHEMA } from "../nl-feature-catalog.js";

// Dutch PART is closed (nl/ADR-0008): niet (polarity Neg), infinitive te
// (partType Inf), and authored modal/discourse particles (partType Mod).
// Answer words (ja, nee, jawel) are INTJ partType Res.
export const NlParticleFeatureBagsSchema = featureBags({
	[FeatureBagKind.Core]: featureBagSchema({
		partType: NL_FEATURE_SCHEMA.partType.extract(["Inf", "Mod"]),
		polarity: NL_FEATURE_SCHEMA.polarity,
	}).refine(isDutchParticleCore, { error: dutchParticleCoreError }),
});
