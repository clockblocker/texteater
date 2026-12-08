import { z } from "zod";
import { adpositionLemmaSchemas } from "../../generated/dumling-schemas.js";

/**
 * English complements, marked by position and preposition with no case: the
 * subject, the direct object, the indirect object (the first object of `give
 * him a book`), a governed preposition with the ADP Lemma it selects
 * (`depend on`), or a caseless lexical Reflexive (`pride oneself on`), with
 * the ADP Lemma it follows inside a fixed phrase (`be beside oneself`).
 */
export const englishValencyComplementSchema = z.union([
	z.strictObject({ kind: z.literal("Subject") }),
	z.strictObject({ kind: z.literal("DirectObject") }),
	z.strictObject({ kind: z.literal("IndirectObject") }),
	z.strictObject({
		kind: z.literal("Preposition"),
		preposition: adpositionLemmaSchemas.en,
	}),
	z.strictObject({
		kind: z.literal("Reflexive"),
		preposition: adpositionLemmaSchemas.en.optional(),
	}),
]);
