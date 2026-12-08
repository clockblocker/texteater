import { z } from "zod";
import { adpositionLemmaSchemas } from "../../generated/dumling-schemas.js";
import { adverbialRoleValues } from "../../vocabulary.js";
import {
	germanClauseFormValues,
	germanComplementCaseValues,
	germanGovernedCaseValues,
	germanPredicativeMarkerValues,
	germanReflexiveCaseValues,
} from "./vocabulary.js";

/**
 * German complements in a realized Valency Pattern (ADR 0034): a bare case
 * (`jemanden`, Acc), the subject's Nom only first in a pattern; a governed
 * preposition with the ADP Lemma it selects and the case it governs in this
 * construction (`warten auf` + Acc, `bestehen auf` + Dat); an Adverbial named
 * by its semantic role (`Place`, `Direction`, `Manner`, `Duration`, `Measure`);
 * a Predicative with its free marker (`jN für dumm halten`); a Clause of one
 * form, with the ADP Lemma of its `da(r)-` correlate when the sentence uses
 * one (`achten` `darauf, dass …`); or a lexical Reflexive with its case, and
 * with the ADP Lemma it follows when it is the object of a fixed phrase's
 * preposition (`außer sich sein`: `außer` + Dat) (ADR 0052).
 */
export const germanValencyComplementSchema = z.union([
	z.strictObject({
		kind: z.literal("Case"),
		governedCase: z.enum(germanComplementCaseValues),
	}),
	z.strictObject({
		kind: z.literal("Preposition"),
		preposition: adpositionLemmaSchemas.de,
		governedCase: z.enum(germanGovernedCaseValues),
	}),
	z.strictObject({
		kind: z.literal("Adverbial"),
		standIn: z.enum(adverbialRoleValues),
	}),
	z.strictObject({
		kind: z.literal("Predicative"),
		marker: z.enum(germanPredicativeMarkerValues),
	}),
	z.strictObject({
		kind: z.literal("Clause"),
		form: z.enum(germanClauseFormValues),
		preposition: adpositionLemmaSchemas.de.optional(),
	}),
	z.strictObject({
		kind: z.literal("Reflexive"),
		governedCase: z.enum(germanReflexiveCaseValues),
		preposition: adpositionLemmaSchemas.de.optional(),
	}),
]);
