import { z } from "zod";
import { adpositionLemmaSchemas } from "../../generated/dumling-schemas.js";

/**
 * Hebrew complements, marked by function and preposition with no case: the
 * subject, the direct object, or a governed preposition with the ADP Lemma it
 * selects (`סמך על`).
 */
export const hebrewValencyComplementSchema = z.union([
	z.strictObject({ kind: z.literal("Subject") }),
	z.strictObject({ kind: z.literal("DirectObject") }),
	z.strictObject({
		kind: z.literal("Preposition"),
		preposition: adpositionLemmaSchemas.he,
	}),
]);
