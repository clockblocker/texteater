import { expect, test } from "bun:test";
import type { DumdictParserInterface } from "../dumdict-parser-interface";

// A pin isn't a caller (#419): `bun run knip` counts a root's export as used
// only when another workspace uses it. So these pins read each root through
// `typeof import()` and a computed specifier, which knip doesn't count as a
// use of any name.
const conformsToParserInterface = (
	root: typeof import("dumdict"),
): DumdictParserInterface => root;
void conformsToParserInterface;

async function rootKeys(specifier: string): Promise<string[]> {
	return Object.keys(await import(specifier)).sort();
}

test("replacement public operations use the settled unit and Knowledge contracts", async () => {
	expect(await rootKeys("dumling")).toEqual([
		"canonicalFormKey",
		"cellBundleOf",
		"cellKeyOf",
		"foldCase",
		"isSyncreticUnit",
		"isSyncretism",
		"lemmaIdentityKey",
		"normalizeForm",
		"parseTableSchemaFor",
		"parseUnit",
		"plainFormKey",
		"readingIdentityKey",
		"routeOf",
		"sameLemma",
		"sameReading",
		"syncretismView",
		"syncretize",
		"zeroEndingCanonicalForm",
	]);
	expect(await rootKeys("dumrel")).toEqual([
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
		"lexicalStratumValues",
		"licenceGroups",
		"licensed",
		"locutionTypeValues",
		"matchesCoreFeaturesFilter",
		"paradigmChangesFor",
		"paradigmDimensions",
		"parseKnowledgeChange",
		"parseLemmaParadigm",
		"parseParadigmChange",
		"parseReadingKnowledge",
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
		"variantIdOf",
		"varietyValues",
	]);
});
