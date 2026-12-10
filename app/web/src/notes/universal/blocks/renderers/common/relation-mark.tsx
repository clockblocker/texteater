import type * as Dumrel from "dumrel/types";
import { Mark } from "lego";

const RELATION_MARKS: Record<Dumrel.SemanticRelation, string> = {
	synonym: "=",
	nearSynonym: "≈",
	antonym: "≠",
	nearAntonym: "≉",
	converse: "⇄",
	causativeOf: "⇒",
	baseVerbOf: "⇐",
	passiveOf: "⤸",
	activeOf: "⤹",
	hypernym: "↑",
	hyponym: "↓",
	holonym: "⊂",
	meronym: "⊃",
	endonym: "⌂",
	exonym: "↗",
};

/** The glyph a Reading Note uses for one semantic relation. */
export function RelationMark({
	relation,
	className,
}: {
	relation: string;
	className?: string;
}) {
	const mark = Object.hasOwn(RELATION_MARKS, relation)
		? RELATION_MARKS[relation as Dumrel.SemanticRelation]
		: relation;
	return (
		<Mark
			role="img"
			aria-label={relation}
			title={relation}
			className={className}
		>
			{mark}
		</Mark>
	);
}
