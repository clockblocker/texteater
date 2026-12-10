import { LinkButton, NoteAside, NoteList, NoteSection } from "lego";
import { Fragment, useState } from "react";
import { genderToLinkTone } from "@/views/lenses/lens-badges";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import type { NoteDataFor } from "../../../note/data";
import { type CitationPresenter, citationText } from "../../citation";

type Formations = NoteDataFor<"Lemma">["formations"];
type FormationGroup = Formations[number];
type FormationMember = FormationGroup["formations"][number];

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

function FormationMembersList({
	label,
	members,
	ambiguous,
	follow,
	cited,
}: {
	readonly label: string;
	readonly members: readonly FormationMember[];
	readonly ambiguous: ReadonlySet<string>;
	readonly follow: (target: WorkspaceTarget) => void;
	readonly cited: (formation: FormationMember) => string;
}) {
	const [open, setOpen] = useState(false);
	const folded = members.length - FOLDED_AFTER;
	const shown =
		open || folded <= 0 ? members : members.slice(0, FOLDED_AFTER);
	return (
		<p className="text-pretty">
			<NoteAside>{label}: </NoteAside>
			{shown.map((formation, index) => (
				<Fragment key={formation.readingId}>
					{index > 0 ? (
						<span className="text-ink-muted"> · </span>
					) : null}
					<LinkButton
						tone={genderToLinkTone(formation.gender)}
						title={formation.gloss}
						onClick={() => follow(formation.target)}
					>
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

function FormationLine({
	group,
	ambiguous,
	follow,
	cited,
}: {
	readonly group: FormationGroup;
	readonly ambiguous: ReadonlySet<string>;
	readonly follow: (target: WorkspaceTarget) => void;
	readonly cited: (formation: FormationMember) => string;
}) {
	const baseLabel = groupLabel(group);
	const asHead = group.formations.filter(
		(member) => member.headRole === "head",
	);
	const asModifier = group.formations.filter(
		(member) => member.headRole === "modifier",
	);
	// ADR 0059: when a compound/formation group contains both head and modifier
	// uses of the base, split into clear "As head" vs "As modifier" lines.
	if (asHead.length > 0 && asModifier.length > 0) {
		const untagged = group.formations.filter(
			(member) =>
				member.headRole !== "head" && member.headRole !== "modifier",
		);
		return (
			<div className="flex flex-col gap-1">
				<FormationMembersList
					label={`${baseLabel} (as head)`}
					members={asHead}
					ambiguous={ambiguous}
					follow={follow}
					cited={cited}
				/>
				<FormationMembersList
					label={`${baseLabel} (as modifier)`}
					members={asModifier}
					ambiguous={ambiguous}
					follow={follow}
					cited={cited}
				/>
				{untagged.length > 0 ? (
					<FormationMembersList
						label={baseLabel}
						members={untagged}
						ambiguous={ambiguous}
						follow={follow}
						cited={cited}
					/>
				) : null}
			</div>
		);
	}

	return (
		<FormationMembersList
			label={baseLabel}
			members={group.formations}
			ambiguous={ambiguous}
			follow={follow}
			cited={cited}
		/>
	);
}

/**
 * The stored words built on a base (ADR 0050, ADR 0059), one line per group
 * as DWDS's word-formation panel sets them: `Prefixed verbs: abkaufen ·
 * einkaufen · verkaufen … 2 more`, splitting `As head` vs `As modifier` when
 * both roles occur and offering a one-click jump into the Hub-Spoke Lens.
 */
export function FormationsSection({
	formations,
	follow,
	cite,
	onOpenHubLens,
	inline = false,
}: {
	readonly formations: Formations;
	readonly follow: (target: WorkspaceTarget) => void;
	/** Prints each formation's Citation (ADR 0052). */
	readonly cite: CitationPresenter;
	readonly onOpenHubLens?: () => void;
	/** When rendered inside a Reading's Breakdown section rather than as its own top-level NoteSection. */
	readonly inline?: boolean;
}) {
	if (formations.length === 0) return null;
	const cited = (formation: FormationMember) =>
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

	const content = (
		<div data-slot="formations-list" className="flex flex-col gap-1.5">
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
			{onOpenHubLens ? (
				<div className="pt-0.5">
					<button
						type="button"
						data-slot="open-family-lens"
						onClick={onOpenHubLens}
						className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-hairline bg-raised/45 px-2.5 py-0.5 text-xs font-medium text-ink-muted transition-colors hover:border-line-strong hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50"
					>
						<span>Open family lens</span>
						<span aria-hidden="true">→</span>
					</button>
				</div>
			) : null}
		</div>
	);

	if (inline) {
		return (
			<div
				data-slot="reading-formations"
				className="mt-2 flex flex-col gap-1 border-t border-hairline/70 pt-2"
			>
				<h3 className="text-[0.6875rem] font-medium tracking-[0.04em] text-ink-faint uppercase">
					Formations
				</h3>
				{content}
			</div>
		);
	}

	return <NoteSection label="Formations">{content}</NoteSection>;
}
