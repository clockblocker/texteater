import type { AuthoredGuide } from "../types.js";
import { germanAdjectiveComparisonGuides } from "./adjectives-comparison.js";
import { germanAdjectiveDeclensionGuides } from "./adjectives-declension.js";
import { germanCaseGuidesDatGen } from "./cases-dat-gen-main.js";
import { germanWeakNounGuides } from "./cases-n-deklination.js";
import { germanCaseGuidesCore } from "./cases-nom-acc.js";
import { germanCategoryHubsNominal } from "./categories-nominal.js";
import { germanCategoryHubsVerbal } from "./categories-verbal.js";
import { germanIdiomsAndReflexiveGuides } from "./idioms-and-reflexive.js";
import { germanImpersonalGuides } from "./impersonal.js";
import { germanMoodGuides } from "./mood.js";
import { germanMoodReferenceGuides } from "./mood-ref.js";
import { germanNominalArticleGuides } from "./nominals-articles.js";
import { germanNominalGenderPluralGuides } from "./nominals-gender-plural.js";
import { germanOrthographyGuides } from "./orthography.js";
import { germanPassiveGuides } from "./passive.js";
import { germanPeriphrasticGuides } from "./periphrastic.js";
import { germanPrepositionsAndParticlesGuides } from "./prepositions-and-particles.js";
import { germanPronounGuides } from "./pronouns.js";
import { germanSyntaxGuides } from "./syntax.js";
import { germanTenseCompoundGuides } from "./tense-compound.js";
import { germanTenseCoreGuides } from "./tense-core.js";
import { germanVerbsParticipleGuides } from "./verbs-participles.js";
import { germanVerbsStructureGuides } from "./verbs-structure.js";

/**
 * Complete German Authored Guides catalog (ADR 0058 + ADR 0060):
 * 18 proactive/core ADR 0058 guides (14 with orthogonal taxonomy, 4 pure
 * LexicalUsage traps) + 7 Category Hubs + 26 passive 80/20 reference feature
 * guides (51 total).
 */
export const germanGuides: readonly AuthoredGuide<"de">[] = [
	...germanCategoryHubsNominal,
	...germanCategoryHubsVerbal,
	...germanCaseGuidesCore,
	...germanCaseGuidesDatGen,
	...germanWeakNounGuides,
	...germanNominalGenderPluralGuides,
	...germanNominalArticleGuides,
	...germanAdjectiveDeclensionGuides,
	...germanAdjectiveComparisonGuides,
	...germanTenseCoreGuides,
	...germanTenseCompoundGuides,
	...germanMoodReferenceGuides,
	...germanVerbsStructureGuides,
	...germanVerbsParticipleGuides,
	...germanPronounGuides,
	...germanSyntaxGuides,
	...germanImpersonalGuides,
	...germanIdiomsAndReflexiveGuides,
	...germanPassiveGuides,
	...germanMoodGuides,
	...germanPeriphrasticGuides,
	...germanPrepositionsAndParticlesGuides,
	...germanOrthographyGuides,
];
