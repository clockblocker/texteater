import {
	FeatureBagKind,
	featureBagSchema,
	featureBags,
	nonEmptyFeatureBagSchema,
} from "../../../universal/index.js";
import { NL_FEATURE_SCHEMA } from "../nl-feature-catalog.js";

export const NlProperNounFeatureBagsSchema = featureBags({
	// Names canonically cited with a definite article (de Rijn, de Nederlanden,
	// het Verenigd Koninkrijk) carry article: Definite and Core gender (nl/ADR-0008).
	[FeatureBagKind.Core]: featureBagSchema({
		article: NL_FEATURE_SCHEMA.article,
		gender: NL_FEATURE_SCHEMA.gender,
	}),
	// Names without fixed lexical gender leave Core gender null and may mark
	// singular Surface gender when an owned article shows it.
	[FeatureBagKind.Inflectional]: nonEmptyFeatureBagSchema(
		featureBagSchema({
			gender: NL_FEATURE_SCHEMA.gender,
			number: NL_FEATURE_SCHEMA.number,
		}),
	),
});
