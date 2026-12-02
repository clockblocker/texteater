import { LinkButton, NoteAside, NoteList, NoteSection } from "lego";
import { Fragment, useState } from "react";

import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import type { NoteDataFor } from "../../../note/data";
import { type CitationPresenter, citationText } from "../../citation";

type Formations = NoteDataFor<"Lemma">["formations"];
type FormationGroup = Formations[number];

/** DWDS shows three words per line and folds the rest behind `… N weitere`. */
const FOLDED_AFTER = 3;

function groupLabel({ group, formations }: FormationGroup): string {
	switch (group) {
		case "Prefixed":
			return formations.every(({ kind }) => kind === "VERB")
				? "Prefixed verbs"
				: "Prefixed words";
		case "Compounds":
			return "Compounds";
		case "Derivations":
			return "Derivations";
		case "Sourced":
			// DWDS's `als Grundform`: the words that name this one as their
			// Source, as `Lauf` names `laufen` ("from laufen").
			return "Base of";
		case "Phrases":
			return "Phrases";
	}
}

function FormationLine({
	group,
	ambiguous,
	follow,
	cited,
}: {
	readonly group: FormationGroup;
	readonly ambiguous: ReadonlySet<string>;
	readonly follow: (target: WorkspaceTarget) => void;
	readonly cited: (formation: FormationGroup["formations"][number]) => string;
}) {
	const [open, setOpen] = useState(false);
	const { formations } = group;
	const folded = formations.length - FOLDED_AFTER;
	const shown =
		open || folded <= 0 ? formations : formations.slice(0, FOLDED_AFTER);
	return (
		<p className="text-pretty">
			<NoteAside>{groupLabel(group)}: </NoteAside>
			{shown.map((formation, index) => (
				<Fragment key={formation.readingId}>
					{index > 0 ? (
						<span className="text-ink-muted"> · </span>
					) : null}
					<LinkButton onClick={() => follow(formation.target)}>
						<bdi>{cited(formation)}</bdi>
						{/* Two Readings cited alike tell themselves apart by emoji. */}
						{ambiguous.has(cited(formation)) ? (
							<span aria-hidden="true" className="ms-[0.25em]">
								{formation.emojiDescription}
							</span>
						) : null}
					</LinkButton>
				</Fragment>
			))}
			{folded > 0 ? (
				<button
					type="button"
					aria-expanded={open}
					className="ms-2 cursor-pointer rounded-sm px-1 text-[length:var(--note-aside-size,0.875rem)] tabular-nums text-ink-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
					onClick={() => setOpen(!open)}
				>
					{open ? "Show less" : `Show ${folded} more`}
				</button>
			) : null}
		</p>
	);
}

/**
 * The stored words built on a base (ADR 0050), one line per group as DWDS's
 * word-formation panel sets them: `Prefixed verbs: abkaufen · einkaufen ·
 * verkaufen … 2 more`. The words whose Source is the base show as
 * `Base of: Lauf`, DWDS's `als Grundform`.
 */
export function FormationsSection({
	formations,
	follow,
	cite,
}: {
	readonly formations: Formations;
	readonly follow: (target: WorkspaceTarget) => void;
	/** Prints each formation's Citation (ADR 0052). */
	readonly cite: CitationPresenter;
}) {
	if (formations.length === 0) return null;
	const cited = (formation: FormationGroup["formations"][number]) =>
		citationText(cite({ ...formation, lemma: formation }));
	const counts = new Map<string, number>();
	for (const { formations: members } of formations)
		for (const member of members) {
			const citation = cited(member);
			counts.set(citation, (counts.get(citation) ?? 0) + 1);
		}
	const ambiguous = new Set(
		[...counts].flatMap(([form, count]) => (count > 1 ? [form] : [])),
	);
	return (
		<NoteSection label="Formations">
			<NoteList as="div" gap="tight">
				{formations.map((group) => (
					<FormationLine
						key={group.group}
						group={group}
						ambiguous={ambiguous}
						follow={follow}
						cited={cited}
					/>
				))}
			</NoteList>
		</NoteSection>
	);
}
