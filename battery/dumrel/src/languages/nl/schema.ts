import { z } from "zod";
import { adpositionLemmaSchemas } from "../../generated/dumling-schemas.js";
import { adverbialRoleValues } from "../../vocabulary.js";
import {
	dutchClauseFormValues,
	dutchPredicativeMarkerValues,
} from "./vocabulary.js";

/**
 * Dutch complements, caseless (nl/ADR-0009): subject, direct and indirect
 * object, a governed preposition with its Dutch ADP Lemma, an Adverbial
 * semantic role (`Place`, `Direction`, `Manner`, `Duration`, `Measure`), a
 * Predicative marker (`None`, `Als`, `Voor`), a Clause (`te`-infinitive, bare
 * infinitive, `dat`, `of`, or `w`-clause, optionally paired with the ADP Lemma
 * of its `er-`/`daar-` correlate), or a caseless lexical Reflexive (`zich
 * herinneren`, `op zich nemen`).
 */
export const dutchValencyComplementSchema = z.union([
	z.strictObject({ kind: z.literal("Subject") }),
	z.strictObject({ kind: z.literal("DirectObject") }),
	z.strictObject({ kind: z.literal("IndirectObject") }),
	z.strictObject({
		kind: z.literal("Preposition"),
		preposition: adpositionLemmaSchemas.nl,
	}),
	z.strictObject({
		kind: z.literal("Adverbial"),
		standIn: z.enum(adverbialRoleValues),
	}),
	z.strictObject({
		kind: z.literal("Predicative"),
		marker: z.enum(dutchPredicativeMarkerValues),
	}),
	z.strictObject({
		kind: z.literal("Clause"),
		form: z.enum(dutchClauseFormValues),
		preposition: adpositionLemmaSchemas.nl.optional(),
	}),
	z.strictObject({
		kind: z.literal("Reflexive"),
		preposition: adpositionLemmaSchemas.nl.optional(),
	}),
]);
