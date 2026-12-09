import type * as Dumling from "dumling/types";
import type { AuthoredMember } from "../../../../member.js";

const lemma = {
	language: "de",
	family: "Lexeme",
	kind: "AUX",
	canonicalForm: "sein",
	coreFeatures: {},
	unitKind: "Lemma",
} satisfies Dumling.Lemma<"de">;
/** One grammatical use of sein; the serving verb's form selects it (ADR 0026). */
export const member: AuthoredMember<"de"> = {
	lemma,
	reading: { unitKind: "Reading", emojiDescription: "📋", lemma },
	knowledge: {
		transcription: "zaɪn",
		definition:
			"„sein“ als Hilfsverb des Modalpassivs: Mit „zu“ und dem Infinitiv drückt es aus, dass etwas getan werden muss oder kann (ist bis Freitag zu erledigen).",
		translations: {
			en: [[{ kind: "Text", text: "be to (modal passive auxiliary)" }]],
			ru: [
				[
					{
						kind: "Text",
						text: "подлежать (вспомогательный глагол модального пассива)",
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
		en: "Passive modal with 'zu + infinitive': means 'must be done' or 'can be done' depending on context.",
		ru: "Пассивная модальность с «zu + инфинитив»: означает «нужно сделать» или «можно сделать» по контексту.",
	},
	seeGuideId: "de/haben-sein-zu",
};
