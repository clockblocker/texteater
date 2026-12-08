import type * as Dumling from "dumling/types";
import { z } from "zod";
import { adpositionLemmaSchemas } from "./generated/dumling-schemas.js";
import {
	adverbialStandInValues,
	clauseFormValues,
	dutchAdverbialStandInValues,
	dutchClauseFormValues,
	dutchPredicativeMarkerValues,
	germanComplementCaseValues,
	governedCaseValues,
	predicativeMarkerValues,
	reflexiveCaseValues,
} from "./vocabulary.js";

export const governedCaseSchema = z.enum(governedCaseValues);

/**
 * German complements in a realized Valency Pattern (ADR 0034): a bare case
 * (`jemanden`, Acc), the subject's Nom only first in a pattern; a governed
 * preposition with the ADP Lemma it selects and the case it governs in this
 * construction (`warten auf` + Acc, `bestehen auf` + Dat); an Adverbial named
 * by its stand-in (`wohnen` irgendwo); a Predicative with its free marker
 * (`jN für dumm halten`); a Clause of one form, with the ADP Lemma of its
 * `da(r)-` correlate when the sentence uses one (`achten` `darauf, dass …`);
 * or a lexical Reflexive with its case, and with the ADP Lemma it follows when
 * it is the object of a fixed phrase's preposition (`außer sich sein`: `außer`
 * + Dat), the case that preposition governs (ADR 0052).
 */
export const germanValencyComplementSchema = z.union([
	z.strictObject({
		kind: z.literal("Case"),
		governedCase: z.enum(germanComplementCaseValues),
	}),
	z.strictObject({
		kind: z.literal("Preposition"),
		preposition: adpositionLemmaSchemas.de,
		governedCase: governedCaseSchema,
	}),
	z.strictObject({
		kind: z.literal("Adverbial"),
		standIn: z.enum(adverbialStandInValues),
	}),
	z.strictObject({
		kind: z.literal("Predicative"),
		marker: z.enum(predicativeMarkerValues),
	}),
	z.strictObject({
		kind: z.literal("Clause"),
		form: z.enum(clauseFormValues),
		preposition: adpositionLemmaSchemas.de.optional(),
	}),
	z.strictObject({
		kind: z.literal("Reflexive"),
		governedCase: z.enum(reflexiveCaseValues),
		preposition: adpositionLemmaSchemas.de.optional(),
	}),
]);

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

/**
 * Dutch complements, caseless (nl/ADR-0009): subject, direct and indirect
 * object, a governed preposition with its Dutch ADP Lemma, an Adverbial
 * stand-in, a Predicative marker (`None`, `Als`, `Voor`), a Clause (`te`-
 * infinitive, bare infinitive, `dat`, `of`, or `w`-clause, optionally paired
 * with the ADP Lemma of its `er-`/`daar-` correlate), or a caseless lexical
 * Reflexive (`zich herinneren`, `op zich nemen`).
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
		standIn: z.enum(dutchAdverbialStandInValues),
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

/** Per-language Valency Complement schemas keyed by target language. */
export const valencyComplementSchemasByLanguage = {
	de: germanValencyComplementSchema,
	en: englishValencyComplementSchema,
	he: hebrewValencyComplementSchema,
	nl: dutchValencyComplementSchema,
} as const satisfies { readonly [L in Dumling.Language]: z.ZodType };

/**
 * The Slot skeleton is shared; each language brings its own complement
 * vocabulary, and another language joins by registering its schema in
 * `valencyComplementSchemasByLanguage` and keying its routes in
 * `valency-policy.ts`. The source-aware check keeps each Reading to its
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
