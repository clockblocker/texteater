import type * as Dumling from "dumling/types";
import type { AuthoredMember } from "../../../../member.js";

const lemma = {
	language: "de",
	family: "Lexeme",
	kind: "AUX",
	canonicalForm: "bekommen",
	coreFeatures: {},
	unitKind: "Lemma",
} satisfies Dumling.Lemma<"de">;
/** One grammatical use of bekommen; the serving verb's form selects it (ADR 0026). */
export const member: AuthoredMember<"de"> = {
	lemma,
	reading: { unitKind: "Reading", emojiDescription: "🎁", lemma },
	knowledge: {
		transcription: "bəˈkɔmən",
		definition:
			"„bekommen“, „kriegen“ oder „erhalten“ als Hilfsverb des Rezipientenpassivs: Mit dem Partizip II rückt es den Empfänger einer Handlung ins Subjekt (bekommt das Paket geliefert, kriegt alles erklärt).",
		translations: {
			en: [[{ kind: "Text", text: "get (recipient passive auxiliary)" }]],
			ru: [
				[
					{
						kind: "Text",
						text: "получать (вспомогательный глагол пассива адресата)",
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
		en: "Not literal 'receive': with Partizip II, turns a Dative recipient into the subject ('sie bekommt es erklärt').",
		ru: "Не буквально «получать»: с Partizip II делает адресата подлежащим (sie bekommt alles erklärt = ей объясняют).",
	},
	seeGuideId: "de/rezipientenpassiv",
};
