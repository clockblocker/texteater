import { z } from "zod";
import { germanValencyComplementSchema } from "./languages/de/schema.js";
import { englishValencyComplementSchema } from "./languages/en/schema.js";
import { hebrewValencyComplementSchema } from "./languages/he/schema.js";
import { dutchValencyComplementSchema } from "./languages/nl/schema.js";
import { governedCaseValues } from "./languages/registry.js";
import { valencyComplementSchemasByLanguage } from "./languages/schema-registry.js";

export {
	dutchValencyComplementSchema,
	englishValencyComplementSchema,
	germanValencyComplementSchema,
	hebrewValencyComplementSchema,
	valencyComplementSchemasByLanguage,
};

export const governedCaseSchema = z.enum(governedCaseValues);

/**
 * The Slot skeleton is shared; each language brings its own complement
 * vocabulary in `languages/<L>/schema.ts` and registers it in
 * `languages/schema-registry.ts`, alongside its runtime pack in
 * `languages/registry.ts`. The source-aware check keeps each Reading to its
 * route's kinds, its own language's payload values, and prepositions of its
 * own language.
 */
export const valencyComplementSchema = z.union([
	...germanValencyComplementSchema.options,
	...hebrewValencyComplementSchema.options,
	...englishValencyComplementSchema.options,
	...dutchValencyComplementSchema.options,
]);

/**
 * One concrete syntactic pattern realized by a Reading in encountered context:
 * its complements in order, with no optionality statuses and no inline
 * alternatives (ADR 0034). A German Nom stands only first in a pattern, the
 * subject's; a pattern without one has no subject (`mir graut vor`). A
 * Preposition, Subject, DirectObject, IndirectObject or Reflexive appears at
 * most once per pattern; a Case, Adverbial, Predicative or Clause may recur
 * (`jemanden etwas fragen`).
 */
export const valencyPatternSchema = z.array(valencyComplementSchema).min(1);

/**
 * The owning Reading's accumulated Valency Patterns: distinct concrete
 * constructions encountered in context, in arrival order (ADR 0034). The
 * governor owns every claim; a preposition's side is a read-time projection.
 * Fixed parts (a separable prefix, a Locution's wording) come from Lemma
 * identity and are never complements.
 */
export const valencyFrameSchema = z.array(valencyPatternSchema).min(1);
