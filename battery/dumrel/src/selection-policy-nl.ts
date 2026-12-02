import type { KnowledgePolicy } from "./knowledge-policies.js";
import type { KnowledgeRequestMask } from "./types.js";

type SemanticRelation = keyof NonNullable<
	KnowledgeRequestMask["semanticRelations"]
>;

const select = (
	...relations: readonly SemanticRelation[]
): readonly SemanticRelation[] => relations;

/** Routes whose Readings own a Valency Frame (`valency-policy.ts`): `wachten op`, `trots op`, `angst voor`, `rekening houden met`. */
const framed = { valency: null } as const;
/** Single-word open routes that may carry a Source link (ADR 0050, nl/ADR-0003). */
const formed = { ...framed, source: null } as const;
/** A routine formula records what it does in conversation (ADR 0039). */
const formula = { formulaRole: null } as const;
/** A Locution records whether it is an Idiom or a Collocation, if either (ADR 0039). */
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

const makeNlRelMap = () =>
	({
		Lexeme: {
			ADJ: request(
				select("synonym", "nearSynonym", "antonym", "nearAntonym"),
				formed,
			),
			ADP: request(
				select("synonym", "nearSynonym", "antonym", "nearAntonym"),
			),
			ADV: request(
				select("synonym", "nearSynonym", "antonym", "nearAntonym"),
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
					"hypernym",
				),
				formed,
			),
		},
		Locution: {
			ADJ: request(
				select("synonym", "nearSynonym", "antonym", "nearAntonym"),
				{
					...framed,
					...locution,
				},
			),
			ADP: request(
				select("synonym", "nearSynonym", "antonym", "nearAntonym"),
				locution,
			),
			ADV: request(
				select("synonym", "nearSynonym", "antonym", "nearAntonym"),
				locution,
			),
			CCONJ: request(
				select("synonym", "antonym", "nearAntonym"),
				locution,
			),
			DET: request(
				select("synonym", "nearSynonym", "antonym", "nearAntonym"),
				locution,
			),
			INTJ: request(
				select("synonym", "nearSynonym", "antonym", "nearAntonym"),
				{
					...locution,
					...formula,
				},
			),
			NOUN: request(
				select("synonym", "nearSynonym", "antonym", "nearAntonym"),
				{
					...framed,
					...locution,
				},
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
				select("synonym", "nearSynonym", "antonym", "nearAntonym"),
				{
					...framed,
					...locution,
				},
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
	}) satisfies KnowledgePolicy<"nl">;

/** Fully materialized Dutch policy; no runtime inheritance remains. */
export const NL_REL_MAP = makeNlRelMap();
