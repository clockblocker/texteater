import { GrammarChip, LinkButton, NoteSection } from "lego";
import {
	ChevronDownIcon,
	ChevronRightIcon,
	LoaderCircleIcon,
	SparklesIcon,
} from "lucide-react";
import { useState } from "react";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import type { HubSpokeLensData } from "./hub-spoke-lens";
import { EncounterPill, genderToLinkTone } from "./lens-badges";

export type HeadRoleFilter = "all" | "head" | "modifier";
export type SeparabilityFilter = "all" | "separable" | "inseparable";
export type FormationMember =
	HubSpokeLensData["formations"][number]["formations"][number];
export type MorphemeHeaderData = NonNullable<
	HubSpokeLensData["morphemeHeader"]
>;
export type RootHeaderData = NonNullable<HubSpokeLensData["rootHeader"]>;
export type RootTreeData = {
	readonly hop1: readonly FormationMember[];
	readonly childrenByVia: ReadonlyMap<string, readonly FormationMember[]>;
	readonly orphanDeeper: readonly FormationMember[];
};

const GROUP_HEADINGS: Readonly<Record<string, string>> = {
	Prefixed: "Prefixed formations",
	Compounds: "Compounds",
	Derivations: "Derivations",
	Sourced: "Derived from this base",
	Phrases: "Phrases & expressions",
};

export function FormationRowCard({
	member,
	roleLabels,
	onOpenTarget,
	nestedChildren,
}: {
	readonly member: FormationMember;
	readonly roleLabels: { readonly head: string; readonly modifier: string };
	readonly onOpenTarget: (target: WorkspaceTarget) => void;
	readonly nestedChildren?: readonly FormationMember[];
}) {
	const [expanded, setExpanded] = useState(false);
	const childCount = nestedChildren?.length ?? 0;

	return (
		<li data-slot="hub-formation-row" className="flex flex-col">
			<div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-xl border border-hairline bg-paper px-3.5 py-2">
				<div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
					<LinkButton
						tone={genderToLinkTone(member.gender)}
						onClick={() => onOpenTarget(member.target)}
						className="font-medium"
					>
						{member.emojiDescription ? (
							<span
								aria-hidden="true"
								className="me-1 text-[0.875em]"
							>
								{member.emojiDescription}
							</span>
						) : null}
						<bdi>{member.canonicalForm}</bdi>
					</LinkButton>
					{member.gloss ? (
						<span className="text-xs text-ink-soft">
							{member.gloss}
						</span>
					) : null}
				</div>
				<div className="flex shrink-0 items-center gap-2">
					{member.separabilityGroup ? (
						<span
							data-slot="hub-separability-tag"
							className="text-[0.6875rem] leading-none font-medium text-ink-faint"
						>
							{member.separabilityGroup === "separable"
								? "sep"
								: "insep"}
						</span>
					) : null}
					{member.headRole ? (
						<span className="text-[0.6875rem] leading-none font-medium text-ink-faint">
							{member.headRole === "head"
								? roleLabels.head
								: roleLabels.modifier}
						</span>
					) : null}
					{childCount > 0 ? (
						<button
							type="button"
							aria-expanded={expanded}
							data-slot="root-deeper-toggle"
							onClick={() => setExpanded((v) => !v)}
							className="inline-flex cursor-pointer items-center gap-0.5 rounded-md bg-control-rest px-1.5 py-0.5 font-mono text-[0.6875rem] tabular-nums text-ink-soft transition-colors hover-fine:hover:bg-control-hover hover-fine:hover:text-ink focus-visible:outline-2 focus-visible:outline-link"
						>
							{expanded ? (
								<ChevronDownIcon className="size-3" />
							) : (
								<ChevronRightIcon className="size-3" />
							)}
							<span>+{childCount} deeper</span>
						</button>
					) : null}
					<EncounterPill
						encounterCount={member.encounterCount}
						isEncountered={(member.encounterCount ?? 0) > 0}
					/>
				</div>
			</div>

			{childCount > 0 && nestedChildren ? (
				<div
					data-slot="root-tree-fold"
					data-open={expanded ? "true" : "false"}
				>
					<div data-slot="root-tree-fold-inner">
						<ul className="mt-1.5 ms-4 flex flex-col gap-1 border-s-[1.5px] border-hairline ps-3">
							{nestedChildren.map((child) => (
								<li
									key={child.readingId}
									data-slot="hub-deeper-row"
									className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 rounded-lg border border-hairline/70 bg-raised/35 px-3 py-1.5 text-sm"
								>
									<div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
										<LinkButton
											tone={genderToLinkTone(
												child.gender,
											)}
											onClick={() =>
												onOpenTarget(child.target)
											}
											className="font-medium"
										>
											{child.emojiDescription ? (
												<span
													aria-hidden="true"
													className="me-1 text-[0.875em]"
												>
													{child.emojiDescription}
												</span>
											) : null}
											<bdi>{child.canonicalForm}</bdi>
										</LinkButton>
										{child.gloss ? (
											<span className="text-xs text-ink-soft">
												{child.gloss}
											</span>
										) : null}
									</div>
									<EncounterPill
										encounterCount={child.encounterCount}
										isEncountered={
											(child.encounterCount ?? 0) > 0
										}
									/>
								</li>
							))}
						</ul>
					</div>
				</div>
			) : null}
		</li>
	);
}

export function MorphemeHubHeader({
	morpheme,
	onOpenTarget,
}: {
	readonly morpheme: MorphemeHeaderData;
	readonly onOpenTarget: (target: WorkspaceTarget) => void;
}) {
	const senses = morpheme.senses ?? [];
	const seeGuideId = morpheme.seeGuideId;
	return (
		<div
			data-slot="morpheme-hub-header"
			className="mt-3 flex flex-col gap-3 rounded-xl border border-hairline bg-raised/35 px-4 py-3.5"
		>
			{senses.length > 1 ? (
				<ol
					data-slot="morpheme-senses"
					className="flex flex-col gap-2.5"
				>
					{senses.map((sense, idx) => (
						<li
							key={`${sense.label ?? idx}:${sense.gloss}`}
							className="flex flex-col gap-1 border-b border-hairline/60 pb-2.5 last:border-b-0 last:pb-0"
						>
							<div className="flex flex-wrap items-baseline gap-2">
								<span className="font-mono text-[0.6875rem] tabular-nums text-ink-faint">
									{idx + 1}.
								</span>
								{sense.label ? (
									<span className="text-xs font-medium text-ink-soft">
										{sense.label}
									</span>
								) : null}
								{sense.derivedPos || sense.derivedGender ? (
									<span className="text-[0.6875rem] text-ink-faint">
										{[sense.derivedPos, sense.derivedGender]
											.filter(Boolean)
											.join(" · ")}
									</span>
								) : null}
							</div>
							<p className="text-sm font-medium text-ink">
								{sense.gloss}
							</p>
							<p className="text-xs leading-relaxed text-ink-soft">
								{sense.coreFunction}
							</p>
							{sense.readingHint ? (
								<p className="text-xs italic text-ink-muted">
									{sense.readingHint}
								</p>
							) : null}
						</li>
					))}
				</ol>
			) : (
				<div className="flex flex-col gap-1.5">
					<p className="text-sm font-medium text-ink">
						{morpheme.gloss}
					</p>
					<p className="text-xs leading-relaxed text-ink-soft">
						{morpheme.coreFunction}
					</p>
				</div>
			)}

			{morpheme.allomorphs && morpheme.allomorphs.length > 0 ? (
				<p
					data-slot="morpheme-allomorphs"
					className="text-xs text-ink-muted"
				>
					<span className="text-ink-faint">Also appears as: </span>
					<span className="font-medium text-ink-soft">
						{morpheme.allomorphs.join(", ")}
					</span>
				</p>
			) : null}

			{morpheme.parts && morpheme.parts.length > 0 ? (
				<div
					data-slot="morpheme-parts"
					className="flex flex-wrap items-center gap-1.5 text-xs"
				>
					<span className="text-ink-faint">Built from:</span>
					{morpheme.parts.map((p, idx) => (
						<span
							key={`${p.kind}:${p.canonicalForm}`}
							className="inline-flex items-center gap-1.5"
						>
							{idx > 0 ? (
								<span
									aria-hidden="true"
									className="text-ink-faint"
								>
									+
								</span>
							) : null}
							<button
								type="button"
								onClick={() => onOpenTarget(p.target)}
								className="inline-flex cursor-pointer items-baseline gap-1 rounded-md border border-hairline bg-paper px-2 py-0.5 font-medium text-ink transition-colors hover-fine:hover:border-line-strong hover-fine:hover:text-link focus-visible:outline-2 focus-visible:outline-link"
							>
								<bdi>{p.canonicalForm}</bdi>
								{p.gloss ? (
									<span className="font-normal text-ink-muted">
										{p.gloss}
									</span>
								) : null}
							</button>
						</span>
					))}
				</div>
			) : null}

			{seeGuideId ? (
				<div className="pt-0.5">
					<GrammarChip
						kind="link"
						label={morpheme.seeGuideTitle ?? "Read grammar guide"}
						onClick={() =>
							onOpenTarget({
								kind: "Guide",
								guideId: seeGuideId,
								...(morpheme.seeGuideTitle
									? { title: morpheme.seeGuideTitle }
									: {}),
							})
						}
					/>
				</div>
			) : null}
		</div>
	);
}

export function RootHubHeader({
	rootHeader,
	onExplainRoot,
	explainingRoot,
	explainRootError,
}: {
	readonly rootHeader: RootHeaderData;
	readonly onExplainRoot?: () => void;
	readonly explainingRoot: boolean;
	readonly explainRootError: string | null;
}) {
	return (
		<div
			data-slot="root-hub-header"
			className="mt-3 flex flex-col gap-2.5 rounded-xl border border-hairline bg-raised/35 px-4 py-3.5"
		>
			{rootHeader.storedReadings.length > 0 ? (
				<div
					data-slot="root-stored-explanations"
					className="flex flex-col gap-2"
				>
					{rootHeader.storedReadings.map((reading) => (
						<div
							key={reading.readingId}
							className="flex flex-col gap-1"
						>
							<div className="flex items-baseline gap-2">
								{reading.emojiDescription ? (
									<span aria-hidden="true">
										{reading.emojiDescription}
									</span>
								) : null}
								{reading.gloss ? (
									<p className="text-sm font-medium text-ink">
										{reading.gloss}
									</p>
								) : null}
							</div>
							{reading.definition ? (
								<p className="text-xs leading-relaxed text-ink-soft">
									{reading.definition}
								</p>
							) : null}
						</div>
					))}
				</div>
			) : (
				<div className="flex flex-wrap items-center justify-between gap-3">
					<p className="text-xs leading-relaxed text-ink-soft">
						Shared morphological root across the words below.
					</p>
					{onExplainRoot ? (
						<button
							type="button"
							data-slot="explain-root-cta"
							disabled={explainingRoot}
							onClick={onExplainRoot}
							className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-hairline bg-paper px-3 py-1.5 text-xs font-medium text-ink shadow-2xs transition-[background-color,border-color,scale] duration-150 active:scale-[0.97] hover-fine:hover:border-line-strong hover-fine:hover:bg-control-hover disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-link"
						>
							{explainingRoot ? (
								<LoaderCircleIcon className="size-3.5 animate-spin" />
							) : (
								<SparklesIcon className="size-3.5 text-ink-muted" />
							)}
							<span>
								{explainingRoot
									? "Explaining root…"
									: "Explain root"}
							</span>
						</button>
					) : null}
				</div>
			)}
			{explainRootError ? (
				<p className="text-xs text-destructive" role="alert">
					{explainRootError}
				</p>
			) : null}
		</div>
	);
}

export function HubFilterControls({
	lens,
	roleLabels,
	isDualPrefix,
	hasRoleSplit,
	roleFilter,
	sepFilter,
	onRoleFilter,
	onSepFilter,
}: {
	readonly lens: HubSpokeLensData;
	readonly roleLabels: { readonly head: string; readonly modifier: string };
	readonly isDualPrefix: boolean;
	readonly hasRoleSplit: boolean;
	readonly roleFilter: HeadRoleFilter;
	readonly sepFilter: SeparabilityFilter;
	readonly onRoleFilter: (next: HeadRoleFilter) => void;
	readonly onSepFilter: (next: SeparabilityFilter) => void;
}) {
	return (
		<div className="mt-3 flex flex-wrap items-center justify-between gap-2">
			<div className="flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums text-ink-muted">
				<span>
					{lens.totalCount}{" "}
					{lens.totalCount === 1 ? "formation" : "formations"}
				</span>
				<span>{lens.encounteredCount} seen</span>
				{lens.asHeadCount > 0 ? (
					<span>
						{lens.asHeadCount} {roleLabels.head.toLowerCase()}
					</span>
				) : null}
				{lens.asModifierCount > 0 ? (
					<span>
						{lens.asModifierCount}{" "}
						{roleLabels.modifier.toLowerCase()}
					</span>
				) : null}
			</div>

			<div className="flex flex-wrap items-center gap-2">
				{isDualPrefix ? (
					<fieldset
						aria-label="Filter by separability"
						data-slot="hub-separability-filter"
						className="inline-flex items-center gap-0.5 rounded-md bg-seg-track p-0.5"
					>
						{(
							[
								{ key: "all", label: "All" },
								{ key: "separable", label: "Separable" },
								{ key: "inseparable", label: "Inseparable" },
							] as const
						).map((option) => {
							const active = sepFilter === option.key;
							return (
								<button
									key={option.key}
									type="button"
									aria-pressed={active}
									onClick={() => onSepFilter(option.key)}
									className={`cursor-pointer rounded-[6px] px-2 py-0.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 ${
										active
											? "bg-seg-active text-ink shadow-2xs"
											: "text-ink-muted hover-fine:hover:text-ink"
									}`}
								>
									{option.label}
								</button>
							);
						})}
					</fieldset>
				) : null}

				{hasRoleSplit ? (
					<fieldset
						aria-label="Filter by structural role"
						className="inline-flex items-center gap-0.5 rounded-md bg-seg-track p-0.5"
					>
						{(
							[
								{ key: "all", label: "All" },
								{ key: "head", label: roleLabels.head },
								{ key: "modifier", label: roleLabels.modifier },
							] as const
						).map((option) => {
							const active = roleFilter === option.key;
							return (
								<button
									key={option.key}
									type="button"
									aria-pressed={active}
									onClick={() => onRoleFilter(option.key)}
									className={`cursor-pointer rounded-[6px] px-2 py-0.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 ${
										active
											? "bg-seg-active text-ink shadow-2xs"
											: "text-ink-muted hover-fine:hover:text-ink"
									}`}
								>
									{option.label}
								</button>
							);
						})}
					</fieldset>
				) : null}
			</div>
		</div>
	);
}

export function HubFormationsBody({
	lens,
	rootTree,
	visibleGroups,
	roleLabels,
	onOpenTarget,
}: {
	readonly lens: HubSpokeLensData;
	readonly rootTree: RootTreeData | null;
	readonly visibleGroups: HubSpokeLensData["formations"];
	readonly roleLabels: { readonly head: string; readonly modifier: string };
	readonly onOpenTarget: (target: WorkspaceTarget) => void;
}) {
	if (rootTree) {
		const isEmpty =
			rootTree.hop1.length === 0 &&
			rootTree.orphanDeeper.length === 0 &&
			(lens.rootHeader?.baseLexemes.length ?? 0) === 0;
		return (
			<>
				{rootTree.hop1.length > 0 ? (
					<NoteSection
						label={`Word family (${rootTree.hop1.length})`}
					>
						<ul className="flex flex-col gap-1.5">
							{rootTree.hop1.map((member) => (
								<FormationRowCard
									key={member.readingId}
									member={member}
									roleLabels={roleLabels}
									onOpenTarget={onOpenTarget}
									nestedChildren={rootTree.childrenByVia.get(
										member.canonicalForm,
									)}
								/>
							))}
						</ul>
					</NoteSection>
				) : null}
				{rootTree.orphanDeeper.length > 0 ? (
					<NoteSection
						label={`Deeper derivations (${rootTree.orphanDeeper.length})`}
					>
						<ul className="flex flex-col gap-1.5">
							{rootTree.orphanDeeper.map((member) => (
								<FormationRowCard
									key={member.readingId}
									member={member}
									roleLabels={roleLabels}
									onOpenTarget={onOpenTarget}
								/>
							))}
						</ul>
					</NoteSection>
				) : null}
				{isEmpty ? (
					<NoteSection label="Word family">
						<p className="rounded-xl border border-dashed border-hairline px-4 py-6 text-center text-xs text-ink-muted">
							No words built on{" "}
							<span className="font-medium text-ink">
								{lens.canonicalForm}
							</span>{" "}
							recorded yet.
						</p>
					</NoteSection>
				) : null}
				{lens.rootHeader?.truncatedAtDepth !== undefined ? (
					<p
						data-slot="root-truncation-note"
						className="mt-2 text-xs text-ink-faint"
					>
						Showing the closest {lens.rootHeader.truncatedAtDepth}{" "}
						derivation steps.
					</p>
				) : null}
			</>
		);
	}

	if (visibleGroups.length === 0) {
		return (
			<NoteSection label="Formations">
				<p className="rounded-xl border border-dashed border-hairline px-4 py-6 text-center text-xs text-ink-muted">
					No formations recorded for this hub yet. Words built from{" "}
					<span className="font-medium text-ink">
						{lens.canonicalForm}
					</span>{" "}
					appear here as you read them.
				</p>
			</NoteSection>
		);
	}

	return (
		<>
			{visibleGroups.map((group) => (
				<NoteSection
					key={group.group}
					label={`${GROUP_HEADINGS[group.group] ?? group.group} (${group.formations.length})`}
				>
					<ul className="flex flex-col gap-1.5">
						{group.formations.map((member) => (
							<FormationRowCard
								key={member.readingId}
								member={member}
								roleLabels={roleLabels}
								onOpenTarget={onOpenTarget}
							/>
						))}
					</ul>
				</NoteSection>
			))}
		</>
	);
}
