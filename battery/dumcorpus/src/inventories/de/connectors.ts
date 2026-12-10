import type * as Dumling from "dumling/types";
import type * as Dumrel from "dumrel/types";
import {
	type AuthoredMember,
	type ConnectorClauseOrder,
	type ConnectorDiscourseRelation,
	textTranslations,
} from "../member.js";

/**
 * German single-word connectors (`CCONJ`, `SCONJ`, and `Konjunktionaladverbien`
 * `ADV`): an Open-Route Fixed Population (ADR 0021, ADR 0059) powering the
 * `Konnektoren` Faceted Lens (`discourseRelation × clauseOrder × register`) at
 * `$0` LLM cost. Causal `darum` (in `pronominal-adverbs.ts`) and causal `daher`
 * (in `wh-adverbs.ts`) carry their own connector `functionalFacets` beside this
 * table so no Lemma or Reading is duplicated.
 */

type ConnectorWordClass = "CCONJ" | "SCONJ" | "ADV";

export type ConnectorSpec = {
	readonly text: string;
	readonly wordClass: ConnectorWordClass;
	readonly ipa: string;
	readonly emoji: string;
	readonly discourseRelation: ConnectorDiscourseRelation;
	readonly clauseOrder: ConnectorClauseOrder;
	readonly definition: string;
	readonly en: readonly string[];
	readonly ru: readonly string[];
	readonly register?: Dumrel.Register;
	readonly usageTip?: {
		readonly [K in Dumrel.TranslationLanguage]: string;
	};
};

import { adverbConnectorSpecs } from "./connectors-adverbs.js";
import { conjunctionConnectorSpecs } from "./connectors-conjunctions.js";

const connectorSpecs: readonly ConnectorSpec[] = [
	...conjunctionConnectorSpecs,
	...adverbConnectorSpecs,
];

function connectorMember(spec: ConnectorSpec): AuthoredMember<"de"> {
	if (spec.wordClass === "CCONJ") {
		const lemma = {
			unitKind: "Lemma",
			language: "de",
			family: "Lexeme",
			kind: "CCONJ",
			canonicalForm: spec.text,
			coreFeatures: {},
		} satisfies Dumling.Lemma<"de", "Lexeme", "CCONJ">;
		return {
			lemma,
			reading: {
				unitKind: "Reading",
				emojiDescription: spec.emoji,
				lemma,
			},
			knowledge: {
				transcription: spec.ipa,
				definition: spec.definition,
				translations: {
					en: textTranslations(spec.en),
					ru: textTranslations(spec.ru),
				},
				...(spec.register ? { register: spec.register } : {}),
			},
			functionalFacets: {
				kind: "connector",
				discourseRelation: spec.discourseRelation,
				clauseOrder: spec.clauseOrder,
				wordClass: "CCONJ",
			},
			...(spec.usageTip ? { usageTip: spec.usageTip } : {}),
			coverage: {
				transcription: "Authored",
				definition: "Authored",
				translations: { en: "Authored", ru: "Authored" },
				semanticRelationTargetKind: "lemma",
				semanticRelations: {
					synonym: "ReviewedEmpty",
					antonym: "ReviewedEmpty",
					nearAntonym: "ReviewedEmpty",
				},
			},
		};
	}
	if (spec.wordClass === "SCONJ") {
		const lemma = {
			unitKind: "Lemma",
			language: "de",
			family: "Lexeme",
			kind: "SCONJ",
			canonicalForm: spec.text,
			coreFeatures: {},
		} satisfies Dumling.Lemma<"de", "Lexeme", "SCONJ">;
		return {
			lemma,
			reading: {
				unitKind: "Reading",
				emojiDescription: spec.emoji,
				lemma,
			},
			knowledge: {
				transcription: spec.ipa,
				definition: spec.definition,
				translations: {
					en: textTranslations(spec.en),
					ru: textTranslations(spec.ru),
				},
				...(spec.register ? { register: spec.register } : {}),
			},
			functionalFacets: {
				kind: "connector",
				discourseRelation: spec.discourseRelation,
				clauseOrder: spec.clauseOrder,
				wordClass: "SCONJ",
			},
			...(spec.usageTip ? { usageTip: spec.usageTip } : {}),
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
	}
	const lemma = {
		unitKind: "Lemma",
		language: "de",
		family: "Lexeme",
		kind: "ADV",
		canonicalForm: spec.text,
		coreFeatures: { comparable: null },
	} satisfies Dumling.Lemma<"de", "Lexeme", "ADV">;
	return {
		lemma,
		reading: { unitKind: "Reading", emojiDescription: spec.emoji, lemma },
		knowledge: {
			transcription: spec.ipa,
			definition: spec.definition,
			translations: {
				en: textTranslations(spec.en),
				ru: textTranslations(spec.ru),
			},
			...(spec.register ? { register: spec.register } : {}),
		},
		functionalFacets: {
			kind: "connector",
			discourseRelation: spec.discourseRelation,
			clauseOrder: spec.clauseOrder,
			wordClass: "ADV",
		},
		...(spec.usageTip ? { usageTip: spec.usageTip } : {}),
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
				converse: "ReviewedEmpty",
			},
		},
	};
}

/**
 * Authored German single-word connectors (`CCONJ`, `SCONJ`, `Konjunktionaladverbien`):
 * an Open-Route Fixed Population powering the `Konnektoren` Structural Lens (ADR 0021, ADR 0059).
 */
export const germanConnectors: readonly AuthoredMember<"de">[] =
	connectorSpecs.map(connectorMember);
