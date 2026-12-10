/**
 * German's language module (#772, Dumgen ADR 0010): the Segment stage, the
 * unified Syntactic Proposer + Rule-Auditor unit stage (`segmentGermanUnits`),
 * the Breakdown segmenters (`segment/de/breakdown/`), German's sentence target
 * marker and Reading prompts/reflexive policy, the German body of
 * `resolve.grammar`, German's `translate.sentence` and `explain.pronoun`
 * prompts, and German's Knowledge production and accumulation engines.
 */
import {
	contextExplanationPrompt,
	pronounExplanationPrompt,
} from "../explain/de/prompt.js";
import { accumulateGermanTranslations } from "../knowledge/de/accumulate.js";
import { accumulateGermanValency } from "../knowledge/de/accumulate-valency.js";
import { produceGermanKnowledge } from "../knowledge/de/produce.js";
import type { LanguageModule } from "../language-module.js";
import type { LanguageOptions } from "../languages.js";
import { canonicalStage } from "../resolve/de/canonical-form.js";
import {
	germanLunaAhead,
	resolveGermanGrammar,
} from "../resolve/de/grammar.js";
import {
	germanReadingConfig,
	markGermanTarget,
} from "../resolve/de/reading.js";
import { emojiDescriptionStage } from "../resolve/reading-helpers.js";
import { germanConstituents } from "../segment/de/breakdown/constituents.js";
import { germanMorphemes } from "../segment/de/breakdown/morphemes.js";
import {
	segmentGermanSentence,
	writtenGermanSegments,
} from "../segment/de/segments.js";
import { prepareGermanSegmentsBatch } from "../segment/de/segments-batch.js";
import { segmentGermanUnits } from "../segment/de/units.js";
import {
	selectionTranslationPrompt,
	sentenceTranslationPrompt,
} from "../translate/de/prompt.js";

/** Static list of Luna stages `germanLunaAhead` may request ahead of a click. */
export const germanLunaAheadStages = [
	canonicalStage,
	emojiDescriptionStage,
] as const;

export function germanLanguage(options: LanguageOptions): LanguageModule<"de"> {
	const inventory = options.inventories?.de;
	return {
		segment: {
			segments: segmentGermanSentence,
			prepareSegmentsBatch: prepareGermanSegmentsBatch,
			writtenSegments: writtenGermanSegments,
			units: (segmentation, ask, propose) =>
				segmentGermanUnits(segmentation, ask, propose, inventory),
			constituents: germanConstituents,
			morphemes: germanMorphemes,
		},
		markTargetInSentence: markGermanTarget,
		reading: germanReadingConfig,
		resolveGrammar: resolveGermanGrammar,
		lunaAhead: germanLunaAhead,
		lunaAheadStages: germanLunaAheadStages,
		translateSentencePrompt: sentenceTranslationPrompt,
		translateSelectionPrompt: selectionTranslationPrompt,
		explainPronounPrompt: pronounExplanationPrompt,
		explainContextPrompt: contextExplanationPrompt,
		produceKnowledge: produceGermanKnowledge,
		accumulateTranslations: accumulateGermanTranslations,
		accumulateValency: accumulateGermanValency,
	};
}
