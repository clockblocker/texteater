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
	reading: { unitKind: "Reading", emojiDescription: "⏳", lemma },
	knowledge: {
		transcription: "zaɪn",
		definition:
			"„sein“ als Hilfsverb der Verlaufsform: Mit „am“ und dem substantivierten Infinitiv beschreibt es eine gerade laufende Handlung (bin gerade am Arbeiten).",
		translations: {
			en: [[{ kind: "Text", text: "be (progressive auxiliary)" }]],
			ru: [
				[
					{
						kind: "Text",
						text: "быть (вспомогательный глагол длительной формы)",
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
		en: "Spoken progressive with 'am' + capitalized infinitive for an action right now: 'ich bin am Kochen'.",
		ru: "Разговорная длительная форма с am + субстантивированный инфинитив: «как раз в процессе» (bin am Arbeiten).",
	},
	seeGuideId: "de/sein-am",
};
