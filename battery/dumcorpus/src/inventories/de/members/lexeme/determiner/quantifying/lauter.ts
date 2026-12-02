import type * as Dumling from "dumling/types";
import type { AuthoredMember } from "../../../../../member.js";

const lemma = {
	language: "de",
	family: "Lexeme",
	kind: "DET",
	canonicalForm: "lauter",
	coreFeatures: {
		case: null,
		gender: null,
		number: null,
		person: null,
		polite: null,
		poss: null,
		pronType: "Ind",
	},
	unitKind: "Lemma",
} satisfies Dumling.Lemma<"de">;
export const member: AuthoredMember<"de"> = {
	lemma,
	reading: { unitKind: "Reading", emojiDescription: "🔢", lemma },
	knowledge: {
		transcription: "ˈlaʊtɐ",
		definition:
			"Der quantifizierende Determinierer „lauter“ grenzt die Menge der bezeichneten Bezüge ein.",
		translations: {
			en: [[{ kind: "Text", text: "nothing but" }]],
			ru: [[{ kind: "Text", text: "одни лишь" }]],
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
};
