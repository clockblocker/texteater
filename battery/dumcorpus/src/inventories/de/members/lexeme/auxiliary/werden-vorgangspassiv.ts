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
	reading: { unitKind: "Reading", emojiDescription: "🔄", lemma },
	knowledge: {
		transcription: "ˈveːɐ̯dn̩",
		definition:
			"„werden“ als Hilfsverb des Vorgangspassivs: Mit dem Partizip II beschreibt es eine Handlung aus Sicht des Betroffenen (wird repariert, ist genehmigt worden).",
		translations: {
			en: [[{ kind: "Text", text: "be (processual passive auxiliary)" }]],
			ru: [
				[
					{
						kind: "Text",
						text: "вспомогательный глагол пассива действия",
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
		en: "Marks a passive action in progress (unlike static 'sein'). Drops 'ge-' in Perfekt: 'ist gebaut worden'.",
		ru: "Образует пассив действия (в отличие от состояния с sein). В Perfekt всегда теряет ge-: ist gebaut worden.",
	},
	seeGuideId: "de/vorgangspassiv",
};
