import { z } from "zod";
import { FeatureBagKind, featureBags } from "../../../universal/index.js";
import {
	NL_FEATURE_SCHEMA,
	NlVerbalInflectionalFeatureBagSchema,
} from "../nl-feature-catalog.js";

const NlVerbCoreFeatureBagSchema = z.strictObject({
	hasSepPrefix: NL_FEATURE_SCHEMA.hasSepPrefix.nullable(),
});

export const NlVerbFeatureBagsSchema = featureBags({
	[FeatureBagKind.Core]: NlVerbCoreFeatureBagSchema,
	[FeatureBagKind.Inflectional]: NlVerbalInflectionalFeatureBagSchema,
});
