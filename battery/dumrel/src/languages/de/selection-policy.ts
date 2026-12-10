import type { KnowledgeRequestMask } from "../../types.js";
import type { KnowledgePolicy } from "../pack.js";

type SemanticRelation = keyof NonNullable<
	KnowledgeRequestMask["semanticRelations"]
>;

const select = (
	...relations: readonly SemanticRelation[]
): readonly SemanticRelation[] => relations;

const framed = { valency: null } as const;
const formed = { ...framed, source: null } as const;
const formula = { formulaRole: null } as const;
const locution = { locutionType: null } as const;

function request(
	relations: readonly SemanticRelation[],
	extra: Pick<
		KnowledgeRequestMask,
		"valency" | "source" | "locutionType" | "sayingType" | "formulaRole"
	> = {},
): KnowledgeRequestMask {
	const base = {
		transcription: null,
		definition: null,
		translations: { en: null, ru: null },
		...extra,
	} as const;
	if (relations.length === 0) return base;
	return {
		...base,
		semanticRelations: Object.fromEntries(
			relations.map((relation) => [relation, null]),
		),
	};
}

/** Fully materialized German Knowledge Policy; no runtime inheritance remains. */
export const germanKnowledgePolicy: KnowledgePolicy<"de"> = {
	Lexeme: {
		ADJ: request(
			select(
				"synonym",
				"nearSynonym",
				"antonym",
				"nearAntonym",
				"converse",
			),
			formed,
		),
		ADP: request(
			select(
				"synonym",
				"nearSynonym",
				"antonym",
				"nearAntonym",
				"converse",
			),
		),
		ADV: request(
			select(
				"synonym",
				"nearSynonym",
				"antonym",
				"nearAntonym",
				"converse",
			),
		),
		AUX: request(
			select("synonym", "nearSynonym", "antonym", "nearAntonym"),
		),
		CCONJ: request(select("synonym", "antonym", "nearAntonym")),
		DET: request(
			select("synonym", "nearSynonym", "antonym", "nearAntonym"),
		),
		INTJ: request(
			select("synonym", "nearSynonym", "antonym", "nearAntonym"),
			formula,
		),
		NOUN: request(
			select(
				"synonym",
				"nearSynonym",
				"antonym",
				"nearAntonym",
				"converse",
				"hypernym",
				"holonym",
			),
			formed,
		),
		NUM: request(select("synonym")),
		PART: request(
			select("synonym", "nearSynonym", "antonym", "nearAntonym"),
		),
		PRON: request(
			select("synonym", "nearSynonym", "antonym", "nearAntonym"),
		),
		PROPN: request(select("synonym", "hypernym", "holonym", "endonym")),
		PUNCT: request(select()),
		SCONJ: request(
			select("synonym", "nearSynonym", "antonym", "nearAntonym"),
		),
		SYM: request(
			select("synonym", "nearSynonym", "antonym", "nearAntonym"),
		),
		VERB: request(
			select(
				"synonym",
				"nearSynonym",
				"antonym",
				"nearAntonym",
				"converse",
				"causativeOf",
				"hypernym",
			),
			formed,
		),
	},
	Locution: {
		ADJ: request(
			select(
				"synonym",
				"nearSynonym",
				"antonym",
				"nearAntonym",
				"converse",
			),
			{ ...framed, ...locution },
		),
		ADP: request(
			select(
				"synonym",
				"nearSynonym",
				"antonym",
				"nearAntonym",
				"converse",
			),
			locution,
		),
		ADV: request(
			select(
				"synonym",
				"nearSynonym",
				"antonym",
				"nearAntonym",
				"converse",
			),
			locution,
		),
		CCONJ: request(select("synonym", "antonym", "nearAntonym"), locution),
		DET: request(
			select("synonym", "nearSynonym", "antonym", "nearAntonym"),
			locution,
		),
		INTJ: request(
			select("synonym", "nearSynonym", "antonym", "nearAntonym"),
			{ ...locution, ...formula },
		),
		NOUN: request(
			select(
				"synonym",
				"nearSynonym",
				"antonym",
				"nearAntonym",
				"converse",
			),
			{ ...framed, ...locution },
		),
		NUM: request(select("synonym"), locution),
		PRON: request(
			select("synonym", "nearSynonym", "antonym", "nearAntonym"),
			locution,
		),
		SCONJ: request(
			select("synonym", "nearSynonym", "antonym", "nearAntonym"),
			locution,
		),
		VERB: request(
			select(
				"synonym",
				"nearSynonym",
				"antonym",
				"nearAntonym",
				"converse",
				"causativeOf",
			),
			{ ...framed, ...locution },
		),
	},
	Saying: {
		Saying: request(
			select("synonym", "nearSynonym", "antonym", "nearAntonym"),
			{ sayingType: null },
		),
	},
	Foreign: {
		Foreign: { translations: { en: null, ru: null } },
	},
	Morpheme: {
		Circumfix: request(select()),
		Duplifix: request(select()),
		Ending: request(select()),
		Infix: request(select()),
		Interfix: request(select()),
		Prefix: request(select()),
		Root: request(select()),
		Suffix: request(select()),
		Suffixoid: request(select()),
	},
};
