import type { AuthoredMember } from "../../../../../member.js";
import { referentialEs } from "../../../../pronoun-paradigms.js";

const referential = referentialEs("Acc");

export const member: AuthoredMember<"de"> = {
	lemma: referential.lemma,
	reading: { ...referential.reading, emojiDescription: "👉" },
	knowledge: {
		definition:
			"Das vorausweisende „es“ (Korrelat) steht als Objekt für einen nachgestellten Nebensatz oder Infinitiv und weist auf ihn voraus: „Ich bedaure es, dass du gehst.“ Es entfällt, wenn der Nebensatz selbst vorn steht („Dass du gehst, bedaure ich“).",
		transcription: "ɛs",
		translations: {
			en: [
				[
					{
						kind: "Text",
						text: "it (pointing ahead to a following clause)",
					},
				],
			],
			ru: [
				[
					{
						kind: "Text",
						text: "то (указывает на следующее придаточное; часто не переводится)",
					},
				],
			],
		},
	},
	coverage: referential.coverage,
	usageTip: {
		en: "Points ahead to a delayed object clause ('Ich bedaure es, dass …'); drops when that clause moves to Position 1.",
		ru: "Указывает вперёд на придаточное-дополнение («Ich bedaure es, dass …»); исчезает, если придаточное вынести на 1-е место.",
	},
	seeGuideId: "de/correlates",
};
