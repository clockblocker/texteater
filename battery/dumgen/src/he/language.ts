/** Hebrew language-owned intake, canonical resolution and Card Knowledge. */

import * as Effect from "effect/Effect";
import { accumulateHebrewTranslations } from "../knowledge/he/accumulate.js";
import { accumulateHebrewValency } from "../knowledge/he/accumulate-valency.js";
import { produceHebrewKnowledge } from "../knowledge/he/produce.js";
import type { LanguageModule } from "../language-module.js";
import { resolveHebrewGrammar } from "../resolve/he/grammar.js";
import {
	hebrewReadingConfig,
	markHebrewTarget,
} from "../resolve/he/reading.js";
import { segmentHebrewUnits } from "../segment/he/learner-units.js";
import {
	segmentHebrewSentence,
	writtenHebrewSegments,
} from "../segment/he/segments.js";

export const hebrewLanguage: LanguageModule<"he"> = {
	segment: {
		segments: segmentHebrewSentence,
		writtenSegments: writtenHebrewSegments,
		constituents: () => Effect.succeed({ kind: "NoConstituents" }),
		morphemes: () => Effect.succeed([]),
		units: (cut, ask) =>
			segmentHebrewUnits(cut, ask).pipe(
				Effect.map((units) => ({
					units: units.map((unit) => ({ ...unit })),
					degraded: [],
				})),
			),
	},
	lunaAhead: () => undefined,
	lunaAheadStages: [],
	markTargetInSentence: markHebrewTarget,
	reading: hebrewReadingConfig,
	translateSentencePrompt:
		"Translate the supplied Hebrew sentence into the requested language. Surrounding sentences are context only. Preserve meaning and return only the requested JSON translation.",
	translateSelectionPrompt:
		"Translate the marked Hebrew selection into the requested language. The surrounding sentence is context only. Preserve meaning and return only the requested JSON translation.",
	explainContextPrompt:
		"Explain the marked Hebrew unit in its supplied sentence and surrounding context. Describe its contextual meaning without inventing context or changing the source.",
	explainPronounPrompt:
		"Identify the antecedents of the marked Hebrew pronoun among the supplied candidates, or none. Do not invent a candidate.",
	accumulateValency: accumulateHebrewValency,
	resolveGrammar: resolveHebrewGrammar,

	produceKnowledge: produceHebrewKnowledge,
	accumulateTranslations: accumulateHebrewTranslations,
};
