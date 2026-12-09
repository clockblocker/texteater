/**
 * Canonical structural authoring surface. Compose these concrete schemas with
 * .shape/.pick/.omit; source-dependent invariants belong to the runtime
 * operations. Use `schemasFor(language)` when authoring or emitting schemas
 * for one target language, and the global composites when multi-language
 * callers genuinely need all languages together. Import domain values from
 * dumling/types and source-correlated Knowledge/Change types from dumrel/types.
 */
import type * as Dumling from "dumling/types";
import type { ZodType } from "zod";
import {
	dumrelLanguages,
	knowledgeRouteSchema,
	knowledgeRouteSchemasByLanguage,
	lemmaSchema,
	lemmaSchemasByLanguage,
	readingSchema,
	readingSchemasByLanguage,
	type UnitShadowSchema,
	unitShadowSchema,
	unitShadowSchemasByLanguage,
} from "./generated/dumling-schemas.js";
import type { ValencyComplement } from "./generated/types.js";
import {
	attitudeSchema,
	breakdownPartSchema,
	buildScopedSchemas,
	conjugationClassSchema,
	type DumrelSchemasFor,
	dimensionIdSchema,
	directSemanticRelationSchema,
	formulaRoleSchema,
	governmentRelationSchema,
	keigoLevelSchema,
	knowledgeRequestMaskSchema,
	knowledgeSettingsSchema,
	lemmaParadigmSchema,
	lexicalStratumSchema,
	locutionTypeSchema,
	paradigmDimensionSchema,
	paradigmProvenanceSchema,
	paradigmVariantSchema,
	participleMeaningSchema,
	pendingCoreFeaturesFilterSchema,
	pluralPatternSchema,
	registerSchema,
	sayingTypeSchema,
	semanticRelationSchema,
	translationLanguageSchema,
	translationPieceKindSchema,
	translationPieceSchema,
	translationSchema,
	varietySchema,
} from "./scoped-schemas.js";
import {
	dutchValencyComplementSchema,
	englishValencyComplementSchema,
	germanValencyComplementSchema,
	governedCaseSchema,
	hebrewValencyComplementSchema,
	valencyComplementSchema,
	valencyComplementSchemasByLanguage,
	valencyFrameSchema,
	valencyPatternSchema,
} from "./valency-schemas.js";

export {
	attitudeSchema,
	breakdownPartSchema,
	conjugationClassSchema,
	dimensionIdSchema,
	directSemanticRelationSchema,
	dutchValencyComplementSchema,
	englishValencyComplementSchema,
	formulaRoleSchema,
	germanValencyComplementSchema,
	governedCaseSchema,
	governmentRelationSchema,
	hebrewValencyComplementSchema,
	keigoLevelSchema,
	knowledgeRequestMaskSchema,
	knowledgeRouteSchema,
	knowledgeSettingsSchema,
	lemmaParadigmSchema,
	lexicalStratumSchema,
	locutionTypeSchema,
	paradigmDimensionSchema,
	paradigmProvenanceSchema,
	paradigmVariantSchema,
	participleMeaningSchema,
	pendingCoreFeaturesFilterSchema,
	pluralPatternSchema,
	registerSchema,
	sayingTypeSchema,
	semanticRelationSchema,
	translationLanguageSchema,
	translationPieceKindSchema,
	translationPieceSchema,
	translationSchema,
	unitShadowSchema,
	valencyComplementSchema,
	valencyFrameSchema,
	valencyPatternSchema,
	varietySchema,
};

function createSchemasFor<L extends Dumling.Language>(
	language: L,
): DumrelSchemasFor<L> {
	// Generic indexing over the per-language schema records widens to the union
	// of all languages' Zod schemas; each key selects `language`'s own.
	const langLemmaSchema = lemmaSchemasByLanguage[
		language
	] as unknown as ZodType<Dumling.Lemma<L>>;
	const langReadingSchema = readingSchemasByLanguage[
		language
	] as unknown as ZodType<Dumling.Reading<L>>;
	const langUnitShadowSchema = unitShadowSchemasByLanguage[
		language
	] as unknown as UnitShadowSchema<L>;
	const langKnowledgeRouteSchema = knowledgeRouteSchemasByLanguage[
		language
	] as unknown as ZodType<Extract<Dumling.LemmaRoute, { language: L }>>;
	const langValencyComplementSchema = valencyComplementSchemasByLanguage[
		language
	] as unknown as ZodType<ValencyComplement<L>>;
	return buildScopedSchemas({
		lemmaSchema: langLemmaSchema,
		readingSchema: langReadingSchema,
		unitShadowSchema: langUnitShadowSchema,
		knowledgeRouteSchema: langKnowledgeRouteSchema,
		valencyComplementSchema: langValencyComplementSchema,
	}) as unknown as DumrelSchemasFor<L>;
}

// Object.fromEntries widens keys to string; dumrelLanguages covers every
// Dumling.Language and pairs each key with createSchemasFor(language).
const schemasByLanguage = Object.fromEntries(
	dumrelLanguages.map((language) => [language, createSchemasFor(language)]),
) as { readonly [L in Dumling.Language]: DumrelSchemasFor<L> };

/**
 * Returns language-scoped Dumrel schemas wired strictly to `language`'s own
 * Dumling Lemma, Reading, Unit Shadow, Route, and Valency Complement schemas.
 */
export function schemasFor<const L extends Dumling.Language>(
	language: L,
): DumrelSchemasFor<L> {
	return schemasByLanguage[language] as unknown as DumrelSchemasFor<L>;
}

const allLanguageSchemas = buildScopedSchemas({
	lemmaSchema,
	readingSchema,
	unitShadowSchema,
	knowledgeRouteSchema,
	valencyComplementSchema,
	valencyPatternSchema,
	valencyFrameSchema,
});

/**
 * Where a Breakdown piece or a Source links (ADR 0050): the part's Unit
 * Shadow while it is pending, its Lemma once resolved, never a Reading.
 */
export const linkTargetSchema = allLanguageSchemas.linkTargetSchema;
/**
 * One piece of a Breakdown (ADR 0050): the letters it shows of the owning
 * Reading's Canonical Form or cited wording, and the part they link to.
 */
export const breakdownPieceSchema = allLanguageSchemas.breakdownPieceSchema;
/** A Breakdown's pieces in order; their letters spell the wording back. */
export const breakdownPiecesSchema = allLanguageSchemas.breakdownPiecesSchema;
/**
 * A Reading's Breakdown (ADR 0050, ADR 0051): its Constituents and its
 * Morphemic Breakdown.
 */
export const breakdownSchema = allLanguageSchemas.breakdownSchema;
/**
 * A Reading's Source (ADR 0050): the immediate base of a formation whose
 * letters can't be cut into pieces, linked as a Breakdown piece is.
 */
export const sourceSchema = allLanguageSchemas.sourceSchema;
/**
 * A Paradigm Change. Contribute adds a variant, Correct replaces a variant's
 * value and re-keys it, License and Unlicense add variants to and take them
 * from one Reading's Licence, and Retract removes a variant.
 */
export const paradigmChangeSchema = allLanguageSchemas.paradigmChangeSchema;
export const semanticRelationsSchema =
	allLanguageSchemas.semanticRelationsSchema;
export const readingKnowledgeSchema = allLanguageSchemas.readingKnowledgeSchema;
export const knowledgeChangeSchema = allLanguageSchemas.knowledgeChangeSchema;
export const pendingSemanticRelationSchema =
	allLanguageSchemas.pendingSemanticRelationSchema;
export const knowledgeSelectionInputSchema =
	allLanguageSchemas.knowledgeSelectionInputSchema;
export const readingWithKnowledgeSchema =
	allLanguageSchemas.readingWithKnowledgeSchema;
export const semanticProjectionInputSchema =
	allLanguageSchemas.semanticProjectionInputSchema;
export const semanticRelationProjectionSchema =
	allLanguageSchemas.semanticRelationProjectionSchema;
/**
 * One edge of Prepositional Government.
 */
export const governmentProjectionSchema =
	allLanguageSchemas.governmentProjectionSchema;
/**
 * One edge of a Source.
 */
export const sourceProjectionSchema = allLanguageSchemas.sourceProjectionSchema;
