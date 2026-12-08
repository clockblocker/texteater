import type { LanguageRendererOverrides } from "../universal/blocks/renderer-registry";
import { renderHeadingDeAttestation } from "./block-renderer-overrides/attestation/heading";
import { renderHeadingDeLexemeNoun } from "./block-renderer-overrides/reading/heading/lexeme-noun";
import { renderHeadingDeLexemeVerb } from "./block-renderer-overrides/reading/heading/lexeme-verb";
import { renderHeadingDeSurface } from "./block-renderer-overrides/surface/heading";
import {
	renderDeAdpositionSourceContexts,
	renderDeAdpositionValency,
} from "./block-renderers/reading/valency/adposition";
import { renderDeReadingValency } from "./block-renderers/reading/valency/valency-block";

/** An ADP renders its cases from dumcorpus's ADP Case Table instead of a frame. */
const READING_ADPOSITION_OVERRIDES = {
	SourceContexts: renderDeAdpositionSourceContexts,
	Valency: renderDeAdpositionValency,
};

/**
 * Sparse German block renderer overrides merged onto universal capability-
 * derived defaults in `resolveLanguageBlockMap` (#1386).
 */
export const DE_RENDERER_OVERRIDES = {
	readingValency: renderDeReadingValency,
	attestationHeading: renderHeadingDeAttestation,
	Surface: {
		Heading: renderHeadingDeSurface,
	},
	Reading: {
		Lexeme: {
			ADP: READING_ADPOSITION_OVERRIDES,
			NOUN: { Heading: renderHeadingDeLexemeNoun },
			VERB: { Heading: renderHeadingDeLexemeVerb },
		},
		Locution: {
			ADP: READING_ADPOSITION_OVERRIDES,
		},
	},
} satisfies LanguageRendererOverrides<"de">;
