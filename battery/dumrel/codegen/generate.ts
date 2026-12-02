import { fileURLToPath } from "node:url";
import { defineCodegen, formatTypeScript, runCodegenCommand } from "codegen";
import {
	compileZodValidationArtifacts,
	emitLinkedValidationRegistry,
	emitValidationOutputTypes,
} from "common-utils/validation-compiler";
import {
	registrations as dumlingOperations,
	dumlingOutputTypes,
	dumlingTypePreservingOperations,
} from "dumling/codegen";
import { encodedValidation as dumlingValidation } from "dumling/validation-artifact";
import {
	breakdownPartSchema,
	breakdownPieceSchema,
	breakdownSchema,
	conjugationClassSchema,
	dimensionIdSchema,
	directSemanticRelationSchema,
	dutchValencyComplementSchema,
	englishValencyComplementSchema,
	formulaRoleSchema,
	germanValencyComplementSchema,
	governedCaseSchema,
	governmentProjectionSchema,
	governmentRelationSchema,
	hebrewValencyComplementSchema,
	knowledgeChangeSchema,
	knowledgeRequestMaskSchema,
	knowledgeSelectionInputSchema,
	knowledgeSettingsSchema,
	lemmaParadigmSchema,
	linkTargetSchema,
	locutionTypeSchema,
	paradigmChangeSchema,
	paradigmDimensionSchema,
	paradigmProvenanceSchema,
	paradigmVariantSchema,
	participleMeaningSchema,
	pendingSemanticRelationSchema,
	pluralPatternSchema,
	readingKnowledgeSchema,
	sayingTypeSchema,
	semanticProjectionInputSchema,
	semanticRelationProjectionSchema,
	semanticRelationSchema,
	semanticRelationsSchema,
	sourceProjectionSchema,
	sourceSchema,
	translationLanguageSchema,
	translationPieceKindSchema,
	translationPieceSchema,
	translationSchema,
	unitShadowSchema,
	valencyComplementSchema,
	valencyPatternSchema,
} from "../src/schemas.js";

/**
 * Dumrel's named output types, keyed by the compiled root each one names.
 * `src/types.ts` re-exports some and `src/` reads others. The `unexported`
 * ones are only read by name inside other types, so hovers show their Domain
 * names without the module offering them. Every other shape is inlined.
 */
const outputTypeExports = {
	KnowledgeSettings: "knowledgeSettings",
	KnowledgeRequestMask: "knowledgeRequestMask",
	KnowledgeSelectionInput: "knowledgeSelectionInput",
	DirectSemanticRelation: "directSemanticRelation",
	TranslationLanguage: "translationLanguage",
	TranslationPieceKind: "translationPieceKind",
	TranslationPiece: "translationPiece",
	Translation: "translation",
	UnitShadow: "unitShadow",
	LinkTarget: "linkTarget",
	Breakdown: "breakdown",
	BreakdownPart: "breakdownPart",
	BreakdownPiece: "breakdownPiece",
	PendingSemanticRelation: "pendingSemanticRelation",
	SemanticRelations: "semanticRelations",
	ReadingKnowledge: "readingKnowledge",
	KnowledgeChange: "knowledgeChange",
	SemanticRelation: "semanticRelation",
	SemanticRelationProjection: "semanticRelationProjection",
	GovernedCase: "governedCase",
	GermanValencyComplement: "germanValencyComplement",
	HebrewValencyComplement: "hebrewValencyComplement",
	EnglishValencyComplement: "englishValencyComplement",
	DutchValencyComplement: "dutchValencyComplement",
	ValencyComplement: "valencyComplement",
	ValencyPattern: "valencyPattern",
	GovernmentRelation: "governmentRelation",
	GovernmentProjection: "governmentProjection",
	ParticipleMeaning: "participleMeaning",
	Source: "source",
	SourceProjection: "sourceProjection",
	PluralPattern: "pluralPattern",
	ConjugationClass: "conjugationClass",
	DimensionId: "dimensionId",
	ParadigmProvenance: "paradigmProvenance",
	ParadigmChange: "paradigmChange",
	LocutionType: "locutionType",
	SayingType: "sayingType",
	FormulaRole: "formulaRole",
};
const unexportedOutputTypes = [
	"GovernmentRelation",
	"ParticipleMeaning",
	"SayingType",
	"FormulaRole",
];

const operations = dumlingOperations;
const compiled = compileZodValidationArtifacts({
	schemas: {
		knowledgeSettings: knowledgeSettingsSchema,
		knowledgeRequestMask: knowledgeRequestMaskSchema,
		knowledgeSelectionInput: knowledgeSelectionInputSchema,
		knowledgeChange: knowledgeChangeSchema,
		readingKnowledge: readingKnowledgeSchema,
		directSemanticRelation: directSemanticRelationSchema,
		linkTarget: linkTargetSchema,
		breakdown: breakdownSchema,
		breakdownPart: breakdownPartSchema,
		breakdownPiece: breakdownPieceSchema,
		pendingSemanticRelation: pendingSemanticRelationSchema,
		semanticRelations: semanticRelationsSchema,
		translationLanguage: translationLanguageSchema,
		translationPieceKind: translationPieceKindSchema,
		translationPiece: translationPieceSchema,
		translation: translationSchema,
		unitShadow: unitShadowSchema,
		semanticProjectionInput: semanticProjectionInputSchema,
		semanticRelation: semanticRelationSchema,
		semanticRelationProjection: semanticRelationProjectionSchema,
		governedCase: governedCaseSchema,
		germanValencyComplement: germanValencyComplementSchema,
		hebrewValencyComplement: hebrewValencyComplementSchema,
		englishValencyComplement: englishValencyComplementSchema,
		dutchValencyComplement: dutchValencyComplementSchema,
		valencyComplement: valencyComplementSchema,
		valencyPattern: valencyPatternSchema,
		governmentRelation: governmentRelationSchema,
		governmentProjection: governmentProjectionSchema,
		participleMeaning: participleMeaningSchema,
		source: sourceSchema,
		sourceProjection: sourceProjectionSchema,
		pluralPattern: pluralPatternSchema,
		conjugationClass: conjugationClassSchema,
		dimensionId: dimensionIdSchema,
		paradigmProvenance: paradigmProvenanceSchema,
		paradigmVariant: paradigmVariantSchema,
		paradigmDimension: paradigmDimensionSchema,
		lemmaParadigm: lemmaParadigmSchema,
		paradigmChange: paradigmChangeSchema,
		locutionType: locutionTypeSchema,
		sayingType: sayingTypeSchema,
		formulaRole: formulaRoleSchema,
	},
	operations,
});
const outputs = {
	"linked-validation.ts": emitLinkedValidationRegistry([
		{ owner: "dumling", registry: JSON.parse(dumlingValidation) },
		{ owner: "dumrel", registry: compiled },
	]),
	"types.ts": `// Generated from canonical Dumrel Zod schemas. Run bun run generate.\n${emitValidationOutputTypes(
		{
			artifact: compiled,
			exports: outputTypeExports,
			unexported: unexportedOutputTypes,
			typePreservingOperations: dumlingTypePreservingOperations,
			external: [dumlingOutputTypes()],
		},
	)}\n`,
	"validation.ts": `// Generated from canonical Dumrel Zod schemas. Run bun run generate.\nexport const encodedValidation: string = ${JSON.stringify(JSON.stringify(compiled))};\n`,
};
const generated = new URL("../src/generated/", import.meta.url);
const recipe = defineCodegen({
	inputs: {},
	outputs: { generated: { root: fileURLToPath(generated) } },
	build: () =>
		Promise.all(
			Object.entries(outputs).map(async ([name, source]) => ({
				id: name,
				to: { target: "generated" as const, path: name },
				content: await formatTypeScript(
					source,
					new URL(name, generated),
				),
				provenance: [],
				meta: null,
			})),
		),
});
await runCodegenCommand(recipe, {
	label: "Dumrel validation and structural types",
});
