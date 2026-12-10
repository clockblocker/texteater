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
	dumrelLanguages,
	knowledgeRouteSchema,
	lemmaSchema,
	readingSchema,
} from "../src/generated/dumling-schemas.js";
import {
	attitudeSchema,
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
	keigoLevelSchema,
	knowledgeChangeSchema,
	knowledgeRequestMaskSchema,
	knowledgeSelectionInputSchema,
	knowledgeSettingsSchema,
	lemmaParadigmSchema,
	lexicalStratumSchema,
	linkTargetSchema,
	locutionTypeSchema,
	paradigmChangeSchema,
	paradigmDimensionSchema,
	paradigmProvenanceSchema,
	paradigmVariantSchema,
	participleMeaningSchema,
	pendingCoreFeaturesFilterSchema,
	pendingSemanticRelationSchema,
	pluralPatternSchema,
	readingKnowledgeSchema,
	registerSchema,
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
	varietySchema,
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
	BreakdownPart: "breakdownPart",
	SemanticRelation: "semanticRelation",
	SemanticRelationProjection: "semanticRelationProjection",
	GovernedCase: "governedCase",
	GermanValencyComplement: "germanValencyComplement",
	HebrewValencyComplement: "hebrewValencyComplement",
	EnglishValencyComplement: "englishValencyComplement",
	DutchValencyComplement: "dutchValencyComplement",
	GovernmentRelation: "governmentRelation",
	GovernmentProjection: "governmentProjection",
	ParticipleMeaning: "participleMeaning",
	SourceProjection: "sourceProjection",
	PluralPattern: "pluralPattern",
	ConjugationClass: "conjugationClass",
	DimensionId: "dimensionId",
	ParadigmProvenance: "paradigmProvenance",
	LocutionType: "locutionType",
	SayingType: "sayingType",
	FormulaRole: "formulaRole",
	Register: "register",
	Attitude: "attitude",
	Variety: "variety",
	LexicalStratum: "lexicalStratum",
	KeigoLevel: "keigoLevel",
	PendingCoreFeaturesFilter: "pendingCoreFeaturesFilter",
};
const unexportedOutputTypes = [
	"GovernmentRelation",
	"ParticipleMeaning",
	"SayingType",
	"FormulaRole",
];
const languageScopedTypeExports = {
	BreakdownPiece: "breakdownPiece",
	Breakdown: "breakdown",
	PendingSemanticRelation: "pendingSemanticRelation",
	Source: "source",
	SemanticRelations: "semanticRelations",
	ReadingKnowledge: "readingKnowledge",
	KnowledgeChange: "knowledgeChange",
	ParadigmChange: "paradigmChange",
};

const operations = dumlingOperations;
const pascal = (language: string) =>
	`${language[0]?.toUpperCase()}${language.slice(1)}`;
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
	const typeName = (language: string) => `${pascal(language)}UnitShadow`;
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
		register: registerSchema,
		attitude: attitudeSchema,
		variety: varietySchema,
		lexicalStratum: lexicalStratumSchema,
		keigoLevel: keigoLevelSchema,
		pendingCoreFeaturesFilter: pendingCoreFeaturesFilterSchema,
	},
	operations,
});
function emitLanguageScopedTypes(): string {
	const valencyComplementByLanguage: Record<string, string> = {
		de: "GermanValencyComplement",
		en: "EnglishValencyComplement",
		he: "HebrewValencyComplement",
		nl: "DutchValencyComplement",
	};
	const linkTargetEntries = dumrelLanguages
		.map(
			(language) =>
				`${language}: Dumling.Lemma<${JSON.stringify(language)}> | UnitShadow<${JSON.stringify(language)}>;`,
		)
		.join(" ");
	const valencyEntries = dumrelLanguages
		.map((language) => {
			const name = valencyComplementByLanguage[language];
			if (!name)
				throw Error(`Missing valency complement type for ${language}`);
			return `${language}: ${name};`;
		})
		.join(" ");
	const scopedRaw = emitValidationOutputTypes({
		artifact: compiled,
		exports: languageScopedTypeExports,
		typePreservingOperations: dumlingTypePreservingOperations,
		external: [
			{
				import: "",
				artifact: dumlingAggregates,
				types: {
					lemma: "Dumling.Lemma<L>",
					reading: "Dumling.Reading<L>",
					lemmaRoute: "Dumling.LemmaRoute",
					unitShadow: "UnitShadow<L>",
				},
				typePreservingOperations: dumlingTypePreservingOperations,
			},
			{
				import: "",
				artifact: compiled,
				types: {
					directSemanticRelation: "DirectSemanticRelation",
					translationLanguage: "TranslationLanguage",
					translationPieceKind: "TranslationPieceKind",
					translationPiece: "TranslationPiece",
					translation: "Translation",
					breakdownPart: "BreakdownPart",
					linkTarget: "LinkTarget<L>",
					breakdownPiece: "BreakdownPiece<L>",
					breakdown: "Breakdown<L>",
					source: "Source<L>",
					semanticRelations: "SemanticRelations<L>",
					valencyComplement: "ValencyComplement<L>",
					valencyPattern: "ValencyPattern<L>",
					participleMeaning: "ParticipleMeaning",
					dimensionId: "DimensionId",
					paradigmProvenance: "ParadigmProvenance",
					locutionType: "LocutionType",
					sayingType: "SayingType",
					formulaRole: "FormulaRole",
					register: "Register",
					attitude: "Attitude",
					variety: "Variety",
					lexicalStratum: "LexicalStratum",
					keigoLevel: "KeigoLevel",
					pendingCoreFeaturesFilter: "PendingCoreFeaturesFilter",
				},
				typePreservingOperations: dumlingTypePreservingOperations,
			},
		],
	});
	const scopedNames = new Set(Object.keys(languageScopedTypeExports));
	const scopedRefPattern = new RegExp(
		`\\b(${[...scopedNames].join("|")})\\b(?!<)`,
		"g",
	);
	const scopedParameterized = scopedRaw
		.split("\n")
		.map((line) => {
			const match = /^export type ([A-Z][A-Za-z0-9_]*) = (.*)$/.exec(
				line,
			);
			if (!match) return line;
			const [, name, body] = match;
			if (!name || body === undefined) return line;
			const parameterizedBody = body.replace(scopedRefPattern, "$1<L>");
			return `export type ${name}<L extends Dumling.Language = Dumling.Language> = ${parameterizedBody}`;
		})
		.join("\n");
	return [
		`type LinkTargetMap = { ${linkTargetEntries} };`,
		"export type LinkTarget<L extends Dumling.Language = Dumling.Language> = { [P in L]: LinkTargetMap[P]; }[L];",
		`type ValencyComplementMap = { ${valencyEntries} };`,
		"export type ValencyComplement<L extends Dumling.Language = Dumling.Language> = { [P in L]: ValencyComplementMap[P]; }[L];",
		"export type ValencyPattern<L extends Dumling.Language = Dumling.Language> = Array<ValencyComplement<L>>;",
		scopedParameterized,
	].join("\n");
}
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
				{
					import: "",
					artifact: compiled,
					types: {
						linkTarget: "LinkTarget",
						breakdownPiece: "BreakdownPiece",
						breakdown: "Breakdown",
						source: "Source",
						pendingSemanticRelation: "PendingSemanticRelation",
						valencyComplement: "ValencyComplement",
						valencyPattern: "ValencyPattern",
					},
					typePreservingOperations: dumlingTypePreservingOperations,
				},
				dumlingOutputTypes(),
			],
		},
	)}\n${emitUnitShadowTypes()}\n${emitLanguageScopedTypes()}\n`,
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
