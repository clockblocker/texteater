import { z } from "zod";
import {
	FeatureBagKind,
	featureBagSchema,
	featureBags,
} from "../../../universal/index.js";
import { NL_FEATURE_SCHEMA } from "../nl-feature-catalog.js";

// A Dutch NOUN Locution inflects for number like a noun; Core gender lets a
// host show de/het (ADR 0039, nl/ADR-0008, nl/ADR-0010).
export const NlNounLocutionFeatureBagsSchema = featureBags({
	[FeatureBagKind.Core]: featureBagSchema({
		gender: NL_FEATURE_SCHEMA.gender,
	}),
	[FeatureBagKind.Inflectional]: z.strictObject({
		number: NL_FEATURE_SCHEMA.number.nullable(),
	}),
});
