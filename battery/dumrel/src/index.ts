export {
	applyKnowledgeChange,
	applyKnowledgeChanges,
	parseKnowledgeChange,
} from "./apply-knowledge-change.js";
export { applyParadigmChanges } from "./apply-paradigm-changes.js";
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
export { projectSemanticRelations } from "./project-semantic-relations.js";
export { projectSources } from "./project-sources.js";
export { propagateMorphemes } from "./propagate-morphemes.js";
export { directRelationsFor } from "./relations.js";
export { selectKnowledge } from "./select-knowledge.js";
export { translationText } from "./translation.js";
export { allowedComplementKinds } from "./valency-policy.js";
export {
	directSemanticRelationValues,
	formulaRoleValues,
	locutionTypeValues,
	sayingTypeValues,
	translationLanguageValues,
	translationPieceKindValues,
} from "./vocabulary.js";
