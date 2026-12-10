export {
	applyKnowledgeChange,
	applyKnowledgeChanges,
	parseKnowledgeChange,
} from "./apply-knowledge-change.js";
export { applyParadigmChanges } from "./apply-paradigm-changes.js";
export { defaultHeadPieceIndex } from "./breakdown-context.js";
export {
	germanConjugationClass,
	germanPluralPattern,
} from "./languages/de/derivations.js";
export { dimensionIdValues } from "./languages/registry.js";
export {
	isFree,
	licenceGroups,
	licensed,
	paradigmChangesFor,
	parseLemmaParadigm,
	parseParadigmChange,
	pruneParadigm,
} from "./paradigm.js";
export { paradigmDimensions, variantIdOf } from "./paradigm-policy.js";
export { parseReadingKnowledge } from "./parse-reading-knowledge.js";
export {
	extractGovernmentFacets,
	projectGovernment,
} from "./project-government.js";
export { projectPrepositionalGovernment } from "./project-prepositional-government.js";
export { projectSemanticRelations } from "./project-semantic-relations.js";
export { projectSources } from "./project-sources.js";
export { propagateMorphemes } from "./propagate-morphemes.js";
export {
	directRelationsFor,
	isPairedStructuralRelation,
	languagePackRelationPresets,
} from "./relations.js";
export { selectKnowledge } from "./select-knowledge.js";
export {
	defaultHeadednessFor,
	isCoreHomographRisk,
	isDisplayFormCompatible,
	matchesCoreFeaturesFilter,
	rootFamilyModelFor,
	usesUltimateRoot,
} from "./shadow-matching.js";
export { translationText } from "./translation.js";
export { allowedComplementKinds } from "./valency-policy.js";
export {
	attitudeValues,
	directSemanticRelationValues,
	formulaRoleValues,
	keigoLevelValues,
	lexicalStratumValues,
	locutionTypeValues,
	pairedStructuralRelationValues,
	registerValues,
	sayingTypeValues,
	semanticRelationValues,
	translationLanguageValues,
	translationPieceKindValues,
	varietyValues,
} from "./vocabulary.js";
