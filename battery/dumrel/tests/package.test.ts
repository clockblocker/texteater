import { beforeAll, expect, test } from "bun:test";
import path from "node:path";
import { build } from "esbuild";
import { buildPublishedPackage } from "./published-build.js";

const packageRoot = path.resolve(import.meta.dir, "..");
beforeAll(buildPublishedPackage, 60_000);

test("published operational entrypoint stays independent of Zod", async () => {
	const result = await build({
		entryPoints: [path.join(packageRoot, "dist/index.js")],
		bundle: true,
		write: false,
		format: "esm",
		platform: "node",
		metafile: true,
	});
	const inputs = Object.keys(result.metafile?.inputs ?? {});
	expect(
		inputs.some((input) => /(?:^|\/)zod\/|src\/schemas\.ts/.test(input)),
	).toBe(false);
	const module = await import(path.join(packageRoot, "dist/index.js"));
	expect(Object.keys(module).sort()).toEqual([
		"allowedComplementKinds",
		"applyKnowledgeChange",
		"applyKnowledgeChanges",
		"applyParadigmChanges",
		"attitudeValues",
		"defaultHeadPieceIndex",
		"defaultHeadednessFor",
		"dimensionIdValues",
		"directRelationsFor",
		"directSemanticRelationValues",
		"extractGovernmentFacets",
		"formulaRoleValues",
		"germanConjugationClass",
		"germanPluralPattern",
		"isCoreHomographRisk",
		"isDisplayFormCompatible",
		"isFree",
		"isPairedStructuralRelation",
		"keigoLevelValues",
		"languagePackRelationPresets",
		"lexicalStratumValues",
		"licenceGroups",
		"licensed",
		"locutionTypeValues",
		"matchesCoreFeaturesFilter",
		"pairedStructuralRelationValues",
		"paradigmChangesFor",
		"paradigmDimensions",
		"parseKnowledgeChange",
		"parseLemmaParadigm",
		"parseParadigmChange",
		"parseReadingKnowledge",
		"projectGovernment",
		"projectPrepositionalGovernment",
		"projectSemanticRelations",
		"projectSources",
		"propagateMorphemes",
		"pruneParadigm",
		"registerValues",
		"rootFamilyModelFor",
		"sayingTypeValues",
		"selectKnowledge",
		"semanticRelationValues",
		"translationLanguageValues",
		"translationPieceKindValues",
		"translationText",
		"usesUltimateRoot",
		"variantIdOf",
		"varietyValues",
	]);
});
