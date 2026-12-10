import { convexQuery } from "@convex-dev/react-query";
import { useQuery } from "@tanstack/react-query";
import type { FunctionReturnType } from "convex/server";
import {
	Badge,
	LinkButton,
	NoteFrame,
	NoteLinesSkeleton,
	NoteSection,
	NoteTitle,
	NoteTitleRow,
} from "lego";
import { useMemo, useState } from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { HeadingSkeleton, useNotePart } from "@/workspace/note-part";
import { useWorkspaceInteraction } from "@/workspace/workspace-controller";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import type { LensTarget } from "../../../shared/navigation";
import { EncounterPill, genderToLinkTone } from "./lens-badges";

export type HubSpokeLensData = FunctionReturnType<
	typeof api.lenses.getHubSpokeLens
>;
type HubSpokeLensTarget = Extract<LensTarget, { readonly lensKind: "hub" }>;
type HeadRoleFilter = "all" | "head" | "modifier";

const GROUP_HEADINGS: Readonly<Record<string, string>> = {
	Prefixed: "Prefixed formations",
	Compounds: "Compounds",
	Derivations: "Derivations",
	Sourced: "Derived from this base",
	Phrases: "Phrases & expressions",
};

/** Pure presentational Grouped Hub-Spoke / Derivational Tree Lens, exported for DOM tests. */
export function HubSpokeLensContent({
	lens,
	part = null,
	presentation = "Sheet",
	onOpenTarget,
}: {
	readonly lens: HubSpokeLensData;
	readonly part?: "heading" | "body" | null;
	readonly presentation?: "Card" | "Sheet";
	readonly onOpenTarget: (target: WorkspaceTarget) => void;
}) {
	const [roleFilter, setRoleFilter] = useState<HeadRoleFilter>("all");
	const hasRoleSplit = lens.asHeadCount > 0 || lens.asModifierCount > 0;

	const visibleGroups = useMemo(() => {
		if (roleFilter === "all") return lens.formations;
		return lens.formations
			.map((group) => ({
				...group,
				formations: group.formations.filter(
					(member) => member.headRole === roleFilter,
				),
			}))
			.filter((group) => group.formations.length > 0);
	}, [lens.formations, roleFilter]);

	const heading = (
		<NoteTitleRow>
			<div className="flex flex-wrap items-center gap-2">
				<NoteTitle>{lens.canonicalForm}</NoteTitle>
				<Badge variant="outline">{lens.kind}</Badge>
				{lens.morphemeHeader?.separability ? (
					<Badge variant="secondary">
						{lens.morphemeHeader.separability}
					</Badge>
				) : null}
			</div>
		</NoteTitleRow>
	);

	if (part === "heading") return heading;

	return (
		<NoteFrame
			mode={presentation === "Card" ? "card" : "sheet"}
			underHeading={part === "body"}
			frameAs={part === null ? "article" : "div"}
			data-slot="hub-spoke-lens-sheet"
			frameLabel={
				part === null ? `${lens.canonicalForm} Family Lens` : undefined
			}
		>
			{part === null ? heading : null}

			{lens.morphemeHeader ? (
				<div
					data-slot="morpheme-hub-header"
					className="flex flex-col gap-2 rounded-xl border border-hairline bg-raised/35 px-4 py-3"
				>
					<p className="text-sm font-medium text-ink">
						{lens.morphemeHeader.gloss}
					</p>
					<p className="text-xs leading-relaxed text-ink-soft">
						{lens.morphemeHeader.coreFunction}
					</p>
					{lens.morphemeHeader.examples.length > 0 ? (
						<div className="flex flex-wrap gap-1.5 pt-0.5">
							{lens.morphemeHeader.examples.map((example) => (
								<span
									key={example}
									className="rounded-md border border-hairline bg-paper px-2 py-0.5 text-xs text-ink-muted"
								>
									{example}
								</span>
							))}
						</div>
					) : null}
				</div>
			) : null}

			<div className="flex flex-wrap items-center justify-between gap-2">
				<div className="flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums text-ink-muted">
					<span>{lens.totalCount} formations</span>
					<span>{lens.encounteredCount} seen</span>
					{lens.asHeadCount > 0 ? (
						<span>{lens.asHeadCount} as head</span>
					) : null}
					{lens.asModifierCount > 0 ? (
						<span>{lens.asModifierCount} as modifier</span>
					) : null}
				</div>
				{hasRoleSplit ? (
					<fieldset
						aria-label="Filter by structural role"
						className="inline-flex items-center gap-0.5 rounded-lg bg-raised/70 p-0.5 ring-1 ring-hairline"
					>
						{(
							[
								{ key: "all", label: "All" },
								{ key: "head", label: "As head" },
								{ key: "modifier", label: "As modifier" },
							] as const
						).map((option) => {
							const active = roleFilter === option.key;
							return (
								<button
									key={option.key}
									type="button"
									aria-pressed={active}
									onClick={() => setRoleFilter(option.key)}
									className={`cursor-pointer rounded-[6px] px-2 py-0.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 ${
										active
											? "bg-paper text-ink shadow-xs ring-1 ring-hairline"
											: "text-ink-muted hover:text-ink"
									}`}
								>
									{option.label}
								</button>
							);
						})}
					</fieldset>
				) : null}
			</div>

			{visibleGroups.length === 0 ? (
				<NoteSection label="Formations">
					<p className="rounded-xl border border-dashed border-hairline px-4 py-6 text-center text-xs text-ink-muted">
						No formations recorded for this hub yet. Words built
						from{" "}
						<span className="font-medium text-ink">
							{lens.canonicalForm}
						</span>{" "}
						appear here as you read them.
					</p>
				</NoteSection>
			) : (
				visibleGroups.map((group) => (
					<NoteSection
						key={group.group}
						label={`${GROUP_HEADINGS[group.group] ?? group.group} (${group.formations.length})`}
					>
						<ul className="flex flex-col gap-1.5">
							{group.formations.map((member) => (
								<li
									key={member.readingId}
									data-slot="hub-formation-row"
									className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-xl border border-hairline bg-paper px-3.5 py-2"
								>
									<div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
										<LinkButton
											tone={genderToLinkTone(
												member.gender,
											)}
											onClick={() =>
												onOpenTarget(member.target)
											}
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
									<div className="flex shrink-0 items-center gap-1.5">
										{member.headRole ? (
											<span className="rounded-full border border-hairline bg-raised/70 px-1.5 py-0.5 text-[0.625rem] leading-none font-medium text-ink-muted">
												{member.headRole === "head"
													? "As head"
													: "As modifier"}
											</span>
										) : null}
										<EncounterPill
											encounterCount={
												member.encounterCount
											}
											isEncountered={
												(member.encounterCount ?? 0) > 0
											}
										/>
									</div>
								</li>
							))}
						</ul>
					</NoteSection>
				))
			)}
		</NoteFrame>
	);
}

/** Connected Grouped Hub-Spoke / Derivational Tree Lens Sheet. */
export function HubSpokeLensView({
	target,
	presentation = "Sheet",
}: {
	readonly target: HubSpokeLensTarget;
	readonly presentation?: "Card" | "Sheet";
}) {
	const visitorId = useAnonymousVisitorId();
	const part = useNotePart();
	const { follow } = useWorkspaceInteraction();

	const lensQuery = useQuery(
		convexQuery(api.lenses.getHubSpokeLens, {
			language: target.language,
			canonicalForm: target.canonicalForm,
			...(target.family ? { family: target.family } : {}),
			...(target.formKind ? { kind: target.formKind } : {}),
			...(target.shadowId
				? { shadowId: target.shadowId as Id<"shadows"> }
				: {}),
			visitorId,
		}),
	);

	if (lensQuery.isPending) {
		if (part === "heading") {
			return (
				<NoteTitleRow>
					<HeadingSkeleton />
				</NoteTitleRow>
			);
		}
		return (
			<NoteFrame
				mode={presentation === "Card" ? "card" : "sheet"}
				underHeading={part === "body"}
			>
				<NoteSection label="Family lens" aria-busy="true">
					<NoteLinesSkeleton
						className="max-w-[38rem]"
						widths={["w-1/2", "w-full", "w-5/6"]}
					/>
				</NoteSection>
			</NoteFrame>
		);
	}

	if (!lensQuery.data) return null;

	return (
		<HubSpokeLensContent
			lens={lensQuery.data}
			part={part}
			presentation={presentation}
			onOpenTarget={follow}
		/>
	);
}
