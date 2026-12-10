import type * as Dumling from "dumling/types";
import { type AuthoredMember, textTranslations } from "../member.js";

const reviewedEmptyRelations: Readonly<Record<string, string>> = {
	synonym: "ReviewedEmpty",
	nearSynonym: "ReviewedEmpty",
	antonym: "ReviewedEmpty",
	nearAntonym: "ReviewedEmpty",
};

const reviewedEmptyWithConverse: Readonly<Record<string, string>> = {
	...reviewedEmptyRelations,
	converse: "ReviewedEmpty",
};

type AuthoredNlLemma = Dumling.Lemma<
	"nl",
	Exclude<Dumling.Family<"nl">, "Foreign">
>;

export type NlMemberSpec<L extends AuthoredNlLemma = AuthoredNlLemma> = {
	readonly lemma: L;
	readonly emoji: string;
	readonly ipa: string;
	readonly definition: string;
	readonly en: readonly string[];
	readonly ru: readonly string[];
};

/**
 * Builds one Dutch Authored Inventory member with complete `Authored` /
 * `ReviewedEmpty` coverage so `incompleteKnowledge` and strict Dumling/Dumrel
 * checks pass uniformly.
 */
export function nlMember(spec: NlMemberSpec): AuthoredMember<"nl"> {
	// Sound: `spec.lemma` is a concrete non-Foreign Dutch Lemma, which pairs
	// with `emojiDescription` into a valid Dutch Reading; TS cannot correlate
	// the discriminated union across the generic `AuthoredNlLemma` union.
	const reading = {
		unitKind: "Reading",
		emojiDescription: spec.emoji,
		lemma: spec.lemma,
	} as Dumling.Reading<"nl", Exclude<Dumling.Family<"nl">, "Foreign">>;
	return {
		lemma: spec.lemma,
		reading,
		knowledge: {
			transcription: spec.ipa,
			definition: spec.definition,
			translations: {
				en: textTranslations(spec.en),
				ru: textTranslations(spec.ru),
			},
		},
		coverage: {
			transcription: "Authored",
			definition: "Authored",
			translations: { en: "Authored", ru: "Authored" },
			semanticRelationTargetKind: "lemma",
			semanticRelations:
				spec.lemma.kind === "ADP" || spec.lemma.kind === "ADV"
					? reviewedEmptyWithConverse
					: reviewedEmptyRelations,
		},
	};
}
