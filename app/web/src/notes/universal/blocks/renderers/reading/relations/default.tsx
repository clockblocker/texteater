import {
	LinkButton,
	NoteAside,
	NoteList,
	NoteMorphReveal,
	NoteSection,
} from "lego";
import { LockIcon, ScaleIcon } from "lucide-react";
import { useState } from "react";
import {
	EncounterPill,
	genderToLinkTone,
	PragmaticPills,
	UnmetGapsToggle,
} from "@/views/lenses/lens-badges";
import { relationPreference } from "../../../../../../../shared/knowledge-preferences";
import {
	relationGroupHeading,
	relationOrderIndex,
} from "../../../../../../../shared/relation-labels";
import { isSupportedTargetLanguage } from "../../../../../../../shared/supported-target-language";
import { citationText } from "../../../citation";
import type { ReadingDefaultRenderer } from "../../../renderer";
import { RelationMark } from "../../common/relation-mark";

type ReadingContext = Parameters<ReadingDefaultRenderer>[0];
type ResolvedRelation = ReadingContext["noteData"]["relations"][number];
type PendingRelation = ReadingContext["noteData"]["pendingRelations"][number];

type RelationAxisGroup = {
	readonly relation: string;
	readonly resolved: readonly ResolvedRelation[];
	readonly pending: readonly PendingRelation[];
};

function groupRelationsByAxis(
	resolved: readonly ResolvedRelation[],
	pending: readonly PendingRelation[],
): readonly RelationAxisGroup[] {
	const groups = new Map<
		string,
		{ resolved: ResolvedRelation[]; pending: PendingRelation[] }
	>();
	for (const item of resolved) {
		const bucket = groups.get(item.relation) ?? {
			resolved: [],
			pending: [],
		};
		bucket.resolved.push(item);
		groups.set(item.relation, bucket);
	}
	for (const item of pending) {
		const bucket = groups.get(item.relation) ?? {
			resolved: [],
			pending: [],
		};
		bucket.pending.push(item);
		groups.set(item.relation, bucket);
	}
	return [...groups.entries()]
		.sort(
			([left], [right]) =>
				relationOrderIndex(left) - relationOrderIndex(right),
		)
		.map(([relation, bucket]) => ({
			relation,
			resolved: bucket.resolved,
			pending: bucket.pending,
		}));
}

function ResolvedRelationRow({
	relation,
	sourceReadingId,
	sourceLanguage,
	Citation,
	follow,
}: {
	readonly relation: ResolvedRelation;
	readonly sourceReadingId: string;
	readonly sourceLanguage: string;
	readonly Citation: ReadingContext["Citation"];
	readonly follow: ReadingContext["PresentationCapabilities"]["follow"];
}) {
	const cited = citationText(
		Citation({
			lemma: { canonicalForm: relation.targetCanonicalForm },
			reflexive: relation.targetReflexive,
		}),
	);
	const canCompare = Boolean(
		relation.targetReadingId &&
			relation.targetReadingId !== sourceReadingId &&
			isSupportedTargetLanguage(sourceLanguage),
	);
	return (
		<li
			data-slot="relation-row"
			data-encountered={relation.isEncountered ? "true" : "false"}
			className="flex flex-wrap items-baseline justify-between gap-x-2.5 gap-y-1 rounded-lg px-1.5 py-1 transition-colors hover-fine:hover:bg-surface-hover/50"
		>
			<div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
				<LinkButton
					tone={genderToLinkTone(relation.targetGender)}
					onClick={() => follow(relation.target)}
					className="font-medium"
				>
					{relation.targetEmojiDescription ? (
						<span
							aria-hidden="true"
							className="me-1 inline-flex shrink-0 items-center text-[0.875em] leading-none"
						>
							{relation.targetEmojiDescription}
						</span>
					) : null}
					<bdi>{cited}</bdi>
				</LinkButton>
				{relation.targetGloss ? (
					<span className="text-xs text-ink-soft">
						{relation.targetGloss}
					</span>
				) : null}
			</div>
			<div className="flex shrink-0 items-center gap-1.5">
				<PragmaticPills
					register={relation.targetRegister}
					attitude={relation.targetAttitude}
					variety={relation.targetVariety}
				/>
				<EncounterPill
					encounterCount={relation.encounterCount}
					isEncountered={relation.isEncountered}
				/>
				{canCompare ? (
					<NoteMorphReveal visibility="sheet">
						<button
							type="button"
							data-slot="compare-relation-button"
							aria-label={`Compare with ${relation.targetCanonicalForm}`}
							title={`Compare with ${relation.targetCanonicalForm}`}
							onClick={() => {
								if (
									relation.targetReadingId &&
									isSupportedTargetLanguage(sourceLanguage)
								) {
									follow({
										kind: "Contrast",
										language: sourceLanguage,
										readingIds: [
											sourceReadingId,
											relation.targetReadingId,
										],
									});
								}
							}}
							className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] border-0 bg-control-rest px-2 py-0.5 text-[0.6875rem] leading-none font-medium text-ink-soft transition-colors hover-fine:hover:bg-control-hover hover-fine:hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50"
						>
							<ScaleIcon
								className="size-2.5"
								aria-hidden="true"
							/>
							<span>Compare</span>
						</button>
					</NoteMorphReveal>
				) : null}
			</div>
		</li>
	);
}

function PendingRelationRow({
	relation,
	follow,
}: {
	readonly relation: PendingRelation;
	readonly follow: ReadingContext["PresentationCapabilities"]["follow"];
}) {
	const displayForm =
		relation.displayFormHint ?? relation.targetCanonicalForm;
	return (
		<li
			data-slot="pending-relation-row"
			data-tier={relation.tier ?? "tier2"}
			className="flex flex-wrap items-baseline justify-between gap-x-2.5 gap-y-1 rounded-lg border border-dashed border-hairline/75 bg-raised/20 px-2 py-1"
		>
			<div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
				<LinkButton
					tone="shadow"
					onClick={() => follow(relation.target)}
					aria-label={`${relation.targetCanonicalForm}, not yet in dictionary`}
				>
					<LockIcon aria-hidden="true" strokeWidth={1.5} />
					<bdi>{displayForm}</bdi>
				</LinkButton>
				{relation.senseGlossHint ? (
					<span className="text-xs text-ink-faint">
						{relation.senseGlossHint}
					</span>
				) : null}
			</div>
			<span className="shrink-0 text-[0.6875rem] font-medium text-ink-faint">
				Unmet
			</span>
		</li>
	);
}

function ReadingRelationsBlock({
	relations,
	allPending,
	grammaticalAlternatives,
	noteData,
	PresentationCapabilities,
	Citation,
	animateArrival,
}: {
	readonly relations: readonly ResolvedRelation[];
	readonly allPending: readonly PendingRelation[];
	readonly grammaticalAlternatives: NonNullable<
		ReadingContext["noteData"]["grammaticalAlternatives"]
	>;
	readonly noteData: ReadingContext["noteData"];
	readonly PresentationCapabilities: ReadingContext["PresentationCapabilities"];
	readonly Citation: ReadingContext["Citation"];
	readonly animateArrival: boolean;
}) {
	const [showUnmetGaps, setShowUnmetGaps] = useState(false);
	const [arrived] = useState(() => animateArrival);

	const tier1Pending = allPending.filter((item) => item.tier === "tier1");
	const tier2Pending = allPending.filter((item) => item.tier !== "tier1");
	const visiblePending = showUnmetGaps ? allPending : tier1Pending;

	const axisGroups = groupRelationsByAxis(relations, visiblePending);

	return (
		<NoteSection
			label="Relations"
			data-block-kind="relations"
			visibility="sheet"
			className={arrived ? "note-arrival" : undefined}
		>
			{axisGroups.length > 0 ? (
				<div
					data-slot="semantic-relations-groups"
					className="flex flex-col gap-3"
				>
					{axisGroups.map((group) => (
						<div
							key={group.relation}
							data-relation-group={group.relation}
							className="flex flex-col gap-1"
						>
							<h3 className="flex items-center gap-1.5 text-[0.6875rem] font-medium tracking-[0.04em] text-ink-faint uppercase">
								<RelationMark
									relation={group.relation}
									className="me-0 min-w-3.5 text-ink-faint"
								/>
								<span>
									{relationGroupHeading(group.relation)}
								</span>
							</h3>
							<NoteList
								gap="tight"
								aria-label={relationGroupHeading(
									group.relation,
								)}
							>
								{group.resolved.map((relation) => (
									<ResolvedRelationRow
										key={`${relation.relation}:${
											relation.target.kind === "Reading"
												? relation.target.readingId
												: relation.target.lemmaId
										}`}
										relation={relation}
										sourceReadingId={
											noteData.target.readingId
										}
										sourceLanguage={
											noteData.reading.lemma.language
										}
										Citation={Citation}
										follow={PresentationCapabilities.follow}
									/>
								))}
								{group.pending.map((relation) => (
									<PendingRelationRow
										key={relation.locatorKey}
										relation={relation}
										follow={PresentationCapabilities.follow}
									/>
								))}
							</NoteList>
						</div>
					))}
				</div>
			) : null}

			{tier2Pending.length > 0 ? (
				<div className={axisGroups.length > 0 ? "mt-2.5" : ""}>
					<UnmetGapsToggle
						checked={showUnmetGaps}
						onToggle={() => setShowUnmetGaps((prev) => !prev)}
						unmetCount={tier2Pending.length}
						label={
							showUnmetGaps
								? "Hide unmet gaps"
								: "Show unmet gaps"
						}
					/>
				</div>
			) : null}

			{noteData.relationsTruncated ? (
				<NoteAside as="p" className="mt-2">
					Some related words aren’t shown
				</NoteAside>
			) : null}

			{grammaticalAlternatives.length > 0 ? (
				<div
					data-slot="grammatical-alternatives"
					className={
						axisGroups.length > 0 || tier2Pending.length > 0
							? "mt-3 flex flex-col gap-1"
							: "flex flex-col gap-1"
					}
				>
					<h3 className="text-[0.6875rem] font-medium tracking-[0.04em] text-ink-faint uppercase">
						Related forms
					</h3>
					<NoteList gap="tight" aria-label="Grammatical alternatives">
						{grammaticalAlternatives.map((alternative) => (
							<li
								key={`${alternative.feature}:${alternative.readingKey}`}
								className="flex flex-wrap items-baseline gap-x-2"
							>
								<LinkButton
									disabled={
										!PresentationCapabilities.grammaticalAlternatives ||
										PresentationCapabilities
											.grammaticalAlternatives.pending
									}
									onClick={() => {
										void PresentationCapabilities.grammaticalAlternatives
											?.follow(alternative.readingKey)
											.catch(() => {});
									}}
								>
									<bdi>{alternative.canonicalForm}</bdi>
								</LinkButton>
								<span className="text-xs text-ink-faint">
									· {alternative.feature}
								</span>
							</li>
						))}
					</NoteList>
				</div>
			) : null}

			{PresentationCapabilities.grammaticalAlternatives?.error ? (
				<p role="alert" className="mt-2 text-sm text-destructive">
					{PresentationCapabilities.grammaticalAlternatives.error}
				</p>
			) : null}
		</NoteSection>
	);
}

export const renderDefaultReadingRelations = (({
	noteData,
	PresentationCapabilities,
	Citation,
}) => {
	const relations = noteData.relations.filter(
		({ relation }) =>
			PresentationCapabilities.knowledgeSettings.semanticRelations[
				relationPreference(relation)
			] !== false,
	);
	const allPending = noteData.pendingRelations.filter(
		({ relation }) =>
			PresentationCapabilities.knowledgeSettings.semanticRelations[
				relationPreference(relation)
			] !== false,
	);
	const grammaticalAlternatives = noteData.grammaticalAlternatives ?? [];

	// A Source shows in the Breakdown Block (ADR 0050).
	if (
		relations.length === 0 &&
		allPending.length === 0 &&
		grammaticalAlternatives.length === 0
	) {
		return null;
	}

	return (
		<ReadingRelationsBlock
			relations={relations}
			allPending={allPending}
			grammaticalAlternatives={grammaticalAlternatives}
			noteData={noteData}
			PresentationCapabilities={PresentationCapabilities}
			Citation={Citation}
			animateArrival={Boolean(
				PresentationCapabilities.arrival?.secondary,
			)}
		/>
	);
}) satisfies ReadingDefaultRenderer;
