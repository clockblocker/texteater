import type * as Dumling from "dumling/types";
import type { AuthoredMember } from "../../../../member.js";

const lemma = {
	language: "de",
	family: "Lexeme",
	kind: "AUX",
	canonicalForm: "werden",
	coreFeatures: {},
	unitKind: "Lemma",
} satisfies Dumling.Lemma<"de">;
/** One grammatical use of werden; the serving verb's form selects it (ADR 0026). */
export const member: AuthoredMember<"de"> = {
	lemma,
	reading: { unitKind: "Reading", emojiDescription: "💭", lemma },
	knowledge: {
		transcription: "ˈveːɐ̯dn̩",
		definition:
			"„würde“ als Hilfsverb des Konjunktivs II: Mit dem Infinitiv drückt es Hypothetisches, Irreales oder Höfliches aus (würde kommen, würden Sie bitte warten).",
		translations: {
			en: [[{ kind: "Text", text: "would (subjunctive auxiliary)" }]],
			ru: [
				[
					{
						kind: "Text",
						text: "бы (вспомогательный глагол конъюнктива II)",
					},
				],
			],
		},
	},
	coverage: {
		transcription: "Authored",
		definition: "Authored",
		translations: { en: "Authored", ru: "Authored" },
		semanticRelationTargetKind: "lemma",
		semanticRelations: {
			synonym: "ReviewedEmpty",
			nearSynonym: "ReviewedEmpty",
			antonym: "ReviewedEmpty",
			nearAntonym: "ReviewedEmpty",
		},
	},
	usageTip: {
		en: "Pairs with an infinitive for polite or hypothetical 'would'; prefer 'wäre / hätte / könnte' over 'würde'.",
		ru: "С инфинитивом даёт сослагательное «бы» для вежливости и гипотез; для sein, haben и модальных лучше wäre/hätte.",
	},
	seeGuideId: "de/wuerde-konjunktiv",
};
