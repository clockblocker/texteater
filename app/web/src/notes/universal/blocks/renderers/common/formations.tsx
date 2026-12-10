import {
	GrammarChip,
	LinkButton,
	NoteAside,
	NoteList,
	NoteSection,
} from "lego";
import { ChevronRightIcon } from "lucide-react";
import { Fragment, useState } from "react";
import { genderToLinkTone } from "@/views/lenses/lens-badges";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import type { HeadednessDirection } from "../../../../../../shared/languages/morpheme-script";
import type { NoteDataFor } from "../../../note/data";
import { type CitationPresenter, citationText } from "../../citation";

type Formations = NoteDataFor<"Lemma">["formations"];
type FormationGroup = Formations[number];
type FormationMember = FormationGroup["formations"][number];

/** DWDS shows three words per line and folds the rest behind `Show N more`. */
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
			return "Base of";
		case "Phrases":
			return "Phrases";
	}
}

function splitRoleLabels(
	group: FormationGroup,
	baseCanonicalForm: string | undefined,
	defaultHeadedness: HeadednessDirection,
): { readonly head: string; readonly modifier: string } {
	const base = groupLabel(group);
	// Positional compound labels (`…Haus` / `Haus…`) ONLY on rightmost-headed Compounds.
	if (
		group.group === "Compounds" &&
		defaultHeadedness === "rightmost" &&
		baseCanonicalForm
	) {
		return {
			head: `${base} (…${baseCanonicalForm})`,
			modifier: `${base} (${baseCanonicalForm}…)`,
		};
	}
	if (defaultHeadedness === "leftmost") {
		return {
			head: `${base} (main part)`,
			modifier: `${base} (modifier)`,
		};
	}
	return {
		head: `${base} (as head)`,
		modifier: `${base} (as modifier)`,
	};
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
					className="ms-2 cursor-pointer rounded-sm px-1 text-[length:var(--note-aside-size,0.875rem)] tabular-nums text-ink-muted hover-fine:hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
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
	baseCanonicalForm,
	defaultHeadedness,
}: {
	readonly group: FormationGroup;
	readonly ambiguous: ReadonlySet<string>;
	readonly follow: (target: WorkspaceTarget) => void;
	readonly cited: (formation: FormationMember) => string;
	readonly baseCanonicalForm?: string;
	readonly defaultHeadedness: HeadednessDirection;
}) {
	const baseLabel = groupLabel(group);
	const asHead = group.formations.filter(
		(member) => member.headRole === "head",
	);
	const asModifier = group.formations.filter(
		(member) => member.headRole === "modifier",
	);
	if (asHead.length > 0 && asModifier.length > 0) {
		const roleLabels = splitRoleLabels(
			group,
			baseCanonicalForm,
			defaultHeadedness,
		);
		const untagged = group.formations.filter(
			(member) =>
				member.headRole !== "head" && member.headRole !== "modifier",
		);
		return (
			<div className="flex flex-col gap-1">
				<FormationMembersList
					label={roleLabels.head}
					members={asHead}
					ambiguous={ambiguous}
					follow={follow}
					cited={cited}
				/>
				<FormationMembersList
					label={roleLabels.modifier}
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

export type WordFamilyRootChip = {
	readonly canonicalForm: string;
	readonly gloss?: string;
	readonly link: WorkspaceTarget;
};

/**
 * The stored words built on a base (`Word family`, ADR 0050, ADR 0059),
 * rendered as a top-level Sheet `NoteSection` with positional compound labels
 * (`…Haus` / `Haus…`) for rightmost-headed compounds, an optional `Root` hub
 * chip for simplex words, and a one-click jump into the Hub-Spoke Family Lens.
 */
export function FormationsSection({
	formations,
	follow,
	cite,
	onOpenHubLens,
	baseCanonicalForm,
	defaultHeadedness = "rightmost",
	rootChip,
	inline = false,
}: {
	readonly formations: Formations;
	readonly follow: (target: WorkspaceTarget) => void;
	/** Prints each formation's Citation (ADR 0052). */
	readonly cite: CitationPresenter;
	readonly onOpenHubLens?: () => void;
	readonly baseCanonicalForm?: string;
	readonly defaultHeadedness?: HeadednessDirection;
	/** Quiet `Root: [ spann › ]` chip surfaced when `MorphemesLine` is suppressed. */
	readonly rootChip?: WordFamilyRootChip;
	/** Legacy inline mode (kept optional for compact contexts). */
	readonly inline?: boolean;
}) {
	if (formations.length === 0 && !rootChip) return null;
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
		<div data-slot="formations-list" className="flex flex-col gap-2">
			{rootChip ? (
				<div
					data-slot="word-family-root-chip"
					className="flex flex-wrap items-center gap-2 text-xs"
				>
					<NoteAside>Root:</NoteAside>
					<button
						type="button"
						onClick={() => follow(rootChip.link)}
						className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] border border-hairline bg-raised/65 px-2 py-0.5 text-[0.875rem] font-[460] text-ink transition-[background-color,border-color,scale] duration-150 active:scale-[0.96] hover-fine:hover:border-line-strong hover-fine:hover:bg-raised focus-visible:outline-2 focus-visible:outline-link"
					>
						<bdi>{rootChip.canonicalForm}</bdi>
						<ChevronRightIcon
							aria-hidden="true"
							className="size-3.5 text-ink-faint"
						/>
					</button>
					{rootChip.gloss ? (
						<span className="text-ink-muted">{rootChip.gloss}</span>
					) : null}
				</div>
			) : null}
			{formations.length > 0 ? (
				<NoteList as="div" gap="tight">
					{formations.map((group) => (
						<FormationLine
							key={group.group}
							group={group}
							ambiguous={ambiguous}
							follow={follow}
							cited={cited}
							baseCanonicalForm={baseCanonicalForm}
							defaultHeadedness={defaultHeadedness}
						/>
					))}
				</NoteList>
			) : null}
			{onOpenHubLens && formations.length > 0 ? (
				<div className="pt-0.5">
					<GrammarChip
						kind="link"
						label="Open family lens"
						onClick={onOpenHubLens}
					/>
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
					Word family
				</h3>
				{content}
			</div>
		);
	}

	return (
		<NoteSection
			label="Word family"
			data-block-kind="formations"
			visibility="sheet"
		>
			{content}
		</NoteSection>
	);
}
