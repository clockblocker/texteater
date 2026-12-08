import type { LanguageRendererOverrides } from "../universal/blocks/renderer-registry";
import {
	renderHeadingNlAttestation,
	renderHeadingNlLexemeNoun,
	renderHeadingNlLexemeVerb,
	renderHeadingNlSurface,
} from "./block-renderer-overrides/headings";
import { renderNlReadingValency } from "./valency-block";

/**
 * Sparse Dutch block renderer overrides merged onto universal capability-
 * derived defaults in `resolveLanguageBlockMap` (#1386).
 */
export const NL_RENDERER_OVERRIDES = {
	readingValency: renderNlReadingValency,
	attestationHeading: renderHeadingNlAttestation,
	Surface: {
		Heading: renderHeadingNlSurface,
	},
	Reading: {
		Lexeme: {
			NOUN: { Heading: renderHeadingNlLexemeNoun },
			VERB: { Heading: renderHeadingNlLexemeVerb },
		},
	},
} satisfies LanguageRendererOverrides<"nl">;
