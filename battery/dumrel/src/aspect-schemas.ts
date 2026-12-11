import { normalizeForm } from "dumling";
import { z } from "zod";
import {
	germanConjugationClassValues,
	germanPluralPatternValues,
} from "./languages/de/vocabulary.js";
import { dimensionIdValues } from "./languages/registry.js";
import {
	attitudeValues,
	directSemanticRelationValues,
	formulaRoleValues,
	keigoLevelValues,
	lexicalStratumValues,
	locutionTypeValues,
	paradigmProvenanceValues,
	participleMeaningValues,
	registerValues,
	sayingTypeValues,
	semanticRelationValues,
	translationLanguageValues,
	translationPieceKindValues,
	varietyValues,
} from "./vocabulary.js";

export const normalizedTextSchema = z.string().overwrite(normalizeForm).min(1);

export const directSemanticRelationSchema = z.enum(
	directSemanticRelationValues,
);
export const nonEndonymDirectRelationSchema = z.enum([
	"synonym",
	"nearSynonym",
	"antonym",
	"nearAntonym",
	"converse",
	"causativeOf",
	"passiveOf",
	"hypernym",
	"holonym",
]);
export const registerSchema = z.enum(registerValues);
export const attitudeSchema = z.enum(attitudeValues);
export const varietySchema = z.enum(varietyValues);
export const lexicalStratumSchema = z.enum(lexicalStratumValues);
export const keigoLevelSchema = z.enum(keigoLevelValues);
/**
 * Optional deterministic Step-2 narrowing filter stored on a
 * `PendingSemanticRelation` (never on `shadows`, ADR 0011, ADR 0059).
 */
export const pendingCoreFeaturesFilterSchema = z.strictObject({
	gender: z.string().min(1).optional(),
	hasSepPrefix: z.union([z.string().min(1), z.boolean()]).optional(),
});

export const translationLanguageSchema = z.enum(translationLanguageValues);
export const translationPieceKindSchema = z.enum(translationPieceKindValues);
/** One piece of a Translation, of a kind the vocabulary names (ADR 0055). */
export const translationPieceSchema = z.strictObject({
	kind: translationPieceKindSchema,
	text: normalizedTextSchema,
});
/**
 * One equivalent of a Reading's meaning, its pieces in reading order:
 * `have to do` `with` `something`. Its text is the pieces joined by a space.
 */
export const translationSchema = z.array(translationPieceSchema).min(1);
export const translationListSchema = z.array(translationSchema).min(1);

export const participleMeaningSchema = z.enum(participleMeaningValues);
export const pluralPatternSchema = z.enum(germanPluralPatternValues);
export const conjugationClassSchema = z.enum(germanConjugationClassValues);

export const dimensionIdSchema = z.enum(dimensionIdValues);
export const paradigmProvenanceSchema = z.enum(paradigmProvenanceValues);
export const paradigmVariantSchema = z.strictObject({
	id: z.string().min(1),
	value: normalizedTextSchema,
	provenance: paradigmProvenanceSchema,
});
export const paradigmDimensionSchema = z.strictObject({
	variants: z.array(paradigmVariantSchema).min(1),
	licences: z.record(z.string().min(1), z.array(z.string().min(1)).min(1)),
});
export const lemmaParadigmSchema = z.strictObject({
	dimensions: z.partialRecord(dimensionIdSchema, paradigmDimensionSchema),
});

export const locutionTypeSchema = z.enum(locutionTypeValues);
export const sayingTypeSchema = z.strictObject({
	type: z.enum(sayingTypeValues),
	attribution: normalizedTextSchema.optional(),
});
export const formulaRoleSchema = z.enum(formulaRoleValues);

export function translationLanguagesObjectSchema<Value extends z.core.$ZodType>(
	value: Value,
) {
	return z.strictObject(
		Object.fromEntries(
			translationLanguageValues.map((language) => [language, value]),
		) as Record<(typeof translationLanguageValues)[number], Value>,
	);
}

export const setKinds = z.enum(["Contribute", "Correct"]);
export const breakdownPartSchema = z.enum(["constituents", "morphemes"]);
export const atomicAspectSchema = z.enum([
	"transcription",
	"displayForm",
	"definition",
]);

export const semanticRelationSchema = z.enum(semanticRelationValues);

function knowledgeAspectsSchema<Leaf extends z.core.$ZodType>(leaf: Leaf) {
	return z.strictObject({
		transcription: leaf,
		displayForm: leaf,
		definition: leaf,
		valency: leaf,
		source: leaf,
		locutionType: leaf,
		sayingType: leaf,
		formulaRole: leaf,
		register: leaf,
		attitude: leaf,
		variety: leaf,
		stratum: leaf,
		keigo: leaf,
		translations: translationLanguagesObjectSchema(leaf).optional(),
		semanticRelations: z
			.strictObject({
				synonym: leaf,
				nearSynonym: leaf,
				antonym: leaf,
				nearAntonym: leaf,
				converse: leaf,
				causativeOf: leaf,
				baseVerbOf: leaf,
				passiveOf: leaf,
				activeOf: leaf,
				hypernym: leaf,
				hyponym: leaf,
				meronym: leaf,
				holonym: leaf,
				endonym: leaf,
				exonym: leaf,
			})
			.optional(),
	});
}
export const knowledgeSettingsSchema = knowledgeAspectsSchema(
	z.boolean().optional(),
);
export const knowledgeRequestMaskSchema = knowledgeAspectsSchema(
	z.null().optional(),
);

export const governmentRelationSchema = z.enum(["governs", "governedBy"]);
