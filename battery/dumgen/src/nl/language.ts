/**
 * Dutch's language module: Segment & unit stages, Breakdown segmenters,
 * sentence target marker, Reading prompts/reflexive policy, grammatical
 * resolution, sentence translation & pronoun explanation prompts, and
 * Dutch Knowledge production & accumulation engines.
 */
import {
	contextExplanationPrompt as dutchContextExplanationPrompt,
	pronounExplanationPrompt as dutchPronounExplanationPrompt,
} from "../explain/nl/prompt.js";
import { accumulateDutchTranslations } from "../knowledge/nl/accumulate.js";
import { accumulateDutchValency } from "../knowledge/nl/accumulate-valency.js";
import { produceDutchKnowledge } from "../knowledge/nl/produce.js";
import type { LanguageModule } from "../language-module.js";
import { dutchLunaAhead, resolveDutchGrammar } from "../resolve/nl/grammar.js";
import { dutchCanonicalStage } from "../resolve/nl/open-route.js";
import { dutchReadingConfig, markDutchTarget } from "../resolve/nl/reading.js";
import { dutchConstituents, dutchMorphemes } from "../segment/nl/breakdown.js";
import {
	segmentDutchSentence,
	writtenDutchSegments,
} from "../segment/nl/segments.js";
import { segmentDutchUnits } from "../segment/nl/units.js";
import {
	selectionTranslationPrompt as dutchSelectionTranslationPrompt,
	sentenceTranslationPrompt as dutchSentenceTranslationPrompt,
} from "../translate/nl/prompt.js";

/** Static list of Luna stages `dutchLunaAhead` may request ahead of a click. */
export const dutchLunaAheadStages = [dutchCanonicalStage] as const;

export function dutchLanguage(): LanguageModule<"nl"> {
	return {
		segment: {
			segments: segmentDutchSentence,
			writtenSegments: writtenDutchSegments,
			units: segmentDutchUnits,
			constituents: dutchConstituents,
			morphemes: dutchMorphemes,
		},
		markTargetInSentence: markDutchTarget,
		reading: dutchReadingConfig,
		resolveGrammar: resolveDutchGrammar,
		lunaAhead: dutchLunaAhead,
		lunaAheadStages: dutchLunaAheadStages,
		translateSentencePrompt: dutchSentenceTranslationPrompt,
		translateSelectionPrompt: dutchSelectionTranslationPrompt,
		explainPronounPrompt: dutchPronounExplanationPrompt,
		explainContextPrompt: dutchContextExplanationPrompt,
		produceKnowledge: produceDutchKnowledge,
		accumulateTranslations: accumulateDutchTranslations,
		accumulateValency: accumulateDutchValency,
	};
}
