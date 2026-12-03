/**
 * German's language module (#772): the Segment and unit stages with
 * production's setting (`productionUnitSettings`), the Breakdown
 * segmenters (`segment/de/breakdown/`), German's sentence target marker
 * and Reading prompts/reflexive policy, the German body of
 * `resolve.grammar`, German's `translate.sentence` and `explain.pronoun`
 * prompts, and German's Knowledge production and accumulation engines.
 */
import { pronounExplanationPrompt } from "../explain/de/prompt.js";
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
import {
	productionUnitSettings,
	segmentGermanUnits,
} from "../segment/de/units.js";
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
	const settings =
		inventory === undefined
			? productionUnitSettings
			: { ...productionUnitSettings, inventory };
	return {
		segment: {
			segments: segmentGermanSentence,
			writtenSegments: writtenGermanSegments,
			units: (segmentation, ask) =>
				segmentGermanUnits(segmentation, ask, settings),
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
		produceKnowledge: produceGermanKnowledge,
		accumulateTranslations: accumulateGermanTranslations,
		accumulateValency: accumulateGermanValency,
	};
}
