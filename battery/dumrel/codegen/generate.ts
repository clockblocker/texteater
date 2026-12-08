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
	dumlingRoutes,
	dumlingTypePreservingOperations,
} from "dumling/codegen";
import { encodedValidation as dumlingValidation } from "dumling/validation-artifact";
import {
	knowledgeRouteSchema,
	lemmaSchema,
	readingSchema,
} from "../src/generated/dumling-schemas.js";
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
const dumlingAggregates = compileZodValidationArtifacts({
	schemas: {
		lemma: lemmaSchema,
		reading: readingSchema,
		lemmaRoute: knowledgeRouteSchema,
		unitShadow: unitShadowSchema,
	},
	operations,
});
function emitUnitShadowTypes(): string {
	const languages = [
		...new Set(dumlingRoutes.map((route) => route.language)),
	].toSorted();
	const typeName = (language: string) =>
		`${language[0]?.toUpperCase()}${language.slice(1)}UnitShadow`;
	const perLanguage = languages.map((language) => {
		const members = dumlingRoutes
			.filter((route) => route.language === language)
			.map(
				(route) =>
					`{ language: ${JSON.stringify(route.language)}; canonicalForm: string; family: ${JSON.stringify(route.family)}; kind: ${JSON.stringify(route.kind)}; }`,
			)
			.join(" | ");
		return `type ${typeName(language)} = ${members};`;
	});
	const mapEntries = languages
		.map((language) => `${language}: ${typeName(language)};`)
		.join(" ");
	return [
		...perLanguage,
		`type UnitShadowMap = { ${mapEntries} };`,
		"export type UnitShadow<L extends Dumling.Language = Dumling.Language> = { [P in L]: UnitShadowMap[P]; }[L];",
	].join("\n");
}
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
			external: [
				{
					import: 'import type * as Dumling from "dumling/types";',
					artifact: dumlingAggregates,
					types: {
						lemma: "Dumling.Lemma",
						reading: "Dumling.Reading",
						lemmaRoute: "Dumling.LemmaRoute",
						unitShadow: "UnitShadow",
					},
					typePreservingOperations: dumlingTypePreservingOperations,
				},
				dumlingOutputTypes(),
			],
		},
	)}\n${emitUnitShadowTypes()}\n`,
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
