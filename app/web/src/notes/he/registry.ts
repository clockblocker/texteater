import type { LanguageRendererOverrides } from "../universal/blocks/renderer-registry";
import { renderHebrewAttestationHeading } from "./blocks/attestation-heading";
import { renderHebrewLemmaHeading } from "./blocks/lemma-heading";
import { renderHebrewParadigm } from "./blocks/paradigm";
import { renderHebrewReadingHeading } from "./blocks/reading-heading";
import { renderHebrewSurfaceHeading } from "./blocks/surface-heading";
import { renderHebrewValency } from "./blocks/valency";

const READING = {
	Heading: renderHebrewReadingHeading,
};
const INFLECTED_READING = { ...READING, Paradigm: renderHebrewParadigm };
const LEMMA = {
	Heading: renderHebrewLemmaHeading,
};
/** Hebrew owns its supported routes; universal blocks own no Hebrew rules. */
export const HE_RENDERER_OVERRIDES = {
	readingValency: renderHebrewValency,
	attestationHeading: renderHebrewAttestationHeading,
	Reading: {
		Lexeme: {
			ADJ: INFLECTED_READING,
			ADP: READING,
			ADV: READING,
			AUX: INFLECTED_READING,
			CCONJ: READING,
			DET: INFLECTED_READING,
			INTJ: READING,
			NOUN: INFLECTED_READING,
			NUM: INFLECTED_READING,
			PART: READING,
			PRON: INFLECTED_READING,
			PROPN: INFLECTED_READING,
			PUNCT: READING,
			SCONJ: READING,
			SYM: READING,
			VERB: INFLECTED_READING,
		},
		Locution: { ADV: READING, INTJ: READING },
		Saying: { Saying: READING },
		Morpheme: {
			Circumfix: READING,
			Duplifix: READING,
			Infix: READING,
			Interfix: READING,
			Prefix: READING,
			Root: READING,
			Suffix: READING,
			Suffixoid: READING,
			Transfix: READING,
		},
	},
	Lemma: {
		Lexeme: {
			ADJ: LEMMA,
			ADP: LEMMA,
			ADV: LEMMA,
			AUX: LEMMA,
			CCONJ: LEMMA,
			DET: LEMMA,
			INTJ: LEMMA,
			NOUN: LEMMA,
			NUM: LEMMA,
			PART: LEMMA,
			PRON: LEMMA,
			PROPN: LEMMA,
			PUNCT: LEMMA,
			SCONJ: LEMMA,
			SYM: LEMMA,
			VERB: LEMMA,
		},
		Locution: { ADV: LEMMA, INTJ: LEMMA },
		Saying: { Saying: LEMMA },
		Morpheme: {
			Circumfix: LEMMA,
			Duplifix: LEMMA,
			Infix: LEMMA,
			Interfix: LEMMA,
			Prefix: LEMMA,
			Root: LEMMA,
			Suffix: LEMMA,
			Suffixoid: LEMMA,
			Transfix: LEMMA,
		},
	},
	Surface: {
		Heading: renderHebrewSurfaceHeading,
	},
} satisfies LanguageRendererOverrides<"he">;
