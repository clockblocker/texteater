import type * as Dumrel from "dumrel/types";

/**
 * Human-readable learner labels for every universal Semantic Relation
 * (ADR 0011, ADR 0059), replacing raw internal identifiers and bare math glyphs.
 */
export const RELATION_GROUP_HEADINGS: Readonly<
	Record<Dumrel.SemanticRelation, string>
> = {
	synonym: "Synonyms",
	nearSynonym: "Near synonyms",
	antonym: "Antonyms",
	nearAntonym: "Near antonyms",
	converse: "Converses",
	causativeOf: "Causative of",
	baseVerbOf: "Base verb of",
	passiveOf: "Passive of",
	activeOf: "Active of",
	hypernym: "Broader",
	hyponym: "Narrower",
	holonym: "Part of",
	meronym: "Includes",
	endonym: "Native name",
	exonym: "Exonym",
};

/** Singular learner phrase used when a Shadow or badge describes one incoming edge. */
export const RELATION_SINGULAR_LABELS: Readonly<
	Record<Dumrel.SemanticRelation, string>
> = {
	synonym: "Synonym",
	nearSynonym: "Near synonym",
	antonym: "Antonym",
	nearAntonym: "Near antonym",
	converse: "Converse",
	causativeOf: "Causative counterpart",
	baseVerbOf: "Base verb counterpart",
	passiveOf: "Passive counterpart",
	activeOf: "Active counterpart",
	hypernym: "Broader term",
	hyponym: "Narrower term",
	holonym: "Whole",
	meronym: "Part",
	endonym: "Native name",
	exonym: "Exonym",
};

/** Canonical display order of semantic relation groups on Reading Sheets. */
export const RELATION_DISPLAY_ORDER: readonly Dumrel.SemanticRelation[] = [
	"causativeOf",
	"baseVerbOf",
	"passiveOf",
	"activeOf",
	"converse",
	"synonym",
	"nearSynonym",
	"antonym",
	"nearAntonym",
	"hypernym",
	"hyponym",
	"holonym",
	"meronym",
	"endonym",
	"exonym",
];

export function relationGroupHeading(relation: string): string {
	return Object.hasOwn(RELATION_GROUP_HEADINGS, relation)
		? RELATION_GROUP_HEADINGS[relation as Dumrel.SemanticRelation]
		: relation;
}

export function relationSingularLabel(relation: string): string {
	return Object.hasOwn(RELATION_SINGULAR_LABELS, relation)
		? RELATION_SINGULAR_LABELS[relation as Dumrel.SemanticRelation]
		: relation;
}

export function relationOrderIndex(relation: string): number {
	const index = RELATION_DISPLAY_ORDER.indexOf(
		relation as Dumrel.SemanticRelation,
	);
	return index === -1 ? RELATION_DISPLAY_ORDER.length : index;
}
