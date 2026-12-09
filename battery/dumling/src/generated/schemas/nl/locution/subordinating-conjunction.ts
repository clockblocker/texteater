// Generated concrete schemas. Run bun run generate.
import type { Assert } from "common-utils";
import type { z } from "zod";
import { NlSubordinatingConjunctionLocutionFeatureBagsSchema as featureBags } from "../../../../schemas/concrete-language/nl/locution/subordinating-conjunction.js";
import { nlRoutePolicy as routePolicy } from "../../../../schemas/concrete-language/nl/route-policy.js";
import { buildUnitSchemas } from "../../../../schemas/units.js";
import type { IsUniversalFeatureBags } from "../../../../schemas/universal/features/catalog.js";
// The route's Feature Bags draw only on the Feature Pool (system ADR 0032).
export type _InFeaturePool = Assert<
	IsUniversalFeatureBags<z.infer<typeof featureBags>>
>;
const schemas = buildUnitSchemas(
	routePolicy,
	{ language: "nl", family: "Locution", kind: "SCONJ" },
	featureBags.shape.core,
	undefined,
);
export const lemmaSchema = schemas.Lemma;
export const surfaceSchema = schemas.Surface;
export const readingSchema = schemas.Reading;
export const attestationSchema = schemas.Attestation;
