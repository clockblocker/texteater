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
import { ArrowLeftRightIcon, ScaleIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { HeadingSkeleton, PlainTitle } from "@/presentation/heading";
import {
	PresentationLayout,
	usePresentationHost,
} from "@/presentation/presentation-content";
import { NotFoundBody } from "@/views/not-found-view";
import { useWorkspaceInteraction } from "@/workspace/workspace-controller";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import { api } from "../../../convex/_generated/api";
import type {
	ComparativeLensAxis,
	LensTarget,
} from "../../../shared/navigation";
import {
	EncounterPill,
	genderToLinkTone,
	PragmaticPills,
	UnmetGapsToggle,
} from "./lens-badges";

export type ComparativeLensData = FunctionReturnType<
	typeof api.lenses.getComparativeLens
>;
type ComparativeEndpoint = ComparativeLensData["pairs"][number]["left"];
type ComparativeLensTarget = Extract<
	LensTarget,
	{ readonly lensKind: "comparative" }
>;

const AXIS_TABS: readonly {
	readonly axis: ComparativeLensAxis;
	readonly label: string;
}[] = [
	{ axis: "causativeOf", label: "Causative ↔ Base" },
	{ axis: "converse", label: "Converses" },
	{ axis: "antonym", label: "Antonyms" },
];

function ComparativeEndpointCell({
	endpoint,
	roleHeader,
	onOpenEndpoint,
}: {
	readonly endpoint: ComparativeEndpoint;
	readonly roleHeader: string;
	readonly onOpenEndpoint: (endpoint: ComparativeEndpoint) => void;
}) {
	const canOpen = Boolean(endpoint.readingId || endpoint.lemmaId);
	return (
		<div className="flex min-w-0 flex-1 flex-col gap-1">
			<span className="text-[0.625rem] font-medium tracking-[0.05em] text-ink-faint uppercase sm:hidden">
				{roleHeader}
			</span>
			<div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
				{canOpen ? (
					<LinkButton
						tone={genderToLinkTone(endpoint.gender)}
						onClick={() => onOpenEndpoint(endpoint)}
						className="font-medium"
					>
						{endpoint.emojiDescription ? (
							<span
								aria-hidden="true"
								className="me-1 text-[0.875em]"
							>
								{endpoint.emojiDescription}
							</span>
						) : null}
						<bdi>{endpoint.canonicalForm}</bdi>
					</LinkButton>
				) : (
					<span className="font-medium text-ink-muted">
						{endpoint.emojiDescription ? (
							<span
								aria-hidden="true"
								className="me-1 text-[0.875em]"
							>
								{endpoint.emojiDescription}
							</span>
						) : null}
						<bdi>{endpoint.canonicalForm}</bdi>
					</span>
				)}
				<EncounterPill
					encounterCount={endpoint.encounterCount}
					isEncountered={endpoint.isEncountered}
				/>
			</div>
			{endpoint.gloss ? (
				<p className="text-xs leading-snug text-ink-soft">
					{endpoint.gloss}
				</p>
			) : null}
			{endpoint.valencySummary && endpoint.valencySummary.length > 0 ? (
				<div className="flex flex-wrap gap-x-2 gap-y-0.5 pt-0.5">
					{endpoint.valencySummary.map((frame) => (
						<span
							key={frame}
							className="font-mono text-[0.6875rem] leading-none text-ink-muted"
						>
							{frame}
						</span>
					))}
				</div>
			) : null}
			<PragmaticPills
				register={endpoint.pragmatics.register}
				attitude={endpoint.pragmatics.attitude}
				variety={endpoint.pragmatics.variety}
				className="pt-0.5"
			/>
		</div>
	);
}

function comparativeLensHeading(lens: ComparativeLensData) {
	return (
		<NoteTitleRow>
			<div className="flex flex-wrap items-center gap-2">
				<NoteTitle>{lens.title}</NoteTitle>
				<Badge variant="outline" className="font-mono tabular-nums">
					{lens.encounteredCount}/{lens.totalCount}
				</Badge>
			</div>
		</NoteTitleRow>
	);
}

/** Pure presentational Fixed 2-Column Comparative Table Lens, exported for DOM tests. */
export function ComparativeTableLensContent({
	lens,
	presentation = "Sheet",
	showUnmetGaps,
	onToggleUnmetGaps,
	onSelectAxis,
	onOpenEndpoint,
	onComparePair,
}: {
	readonly lens: ComparativeLensData;
	readonly presentation?: "Card" | "Sheet";
	readonly showUnmetGaps: boolean;
	readonly onToggleUnmetGaps: () => void;
	readonly onSelectAxis: (axis: ComparativeLensAxis) => void;
	readonly onOpenEndpoint: (endpoint: ComparativeEndpoint) => void;
	readonly onComparePair?: (
		leftReadingId: string,
		rightReadingId: string,
	) => void;
}) {
	const hosted = usePresentationHost() !== null;
	const unmetCount = Math.max(0, lens.totalCount - lens.encounteredCount);

	return (
		<NoteFrame
			form={presentation === "Card" ? "card" : "sheet"}
			underHeading={hosted}
			frameAs={hosted ? "div" : "article"}
			data-slot="comparative-lens-sheet"
			frameLabel={hosted ? undefined : `${lens.title} Comparative Lens`}
		>
			{hosted ? null : comparativeLensHeading(lens)}

			<p className="text-sm leading-relaxed text-ink-muted">
				{lens.subtitle}
			</p>

			<div className="flex flex-wrap items-center justify-between gap-2">
				<div
					role="tablist"
					aria-label="Comparative axis"
					className="inline-flex flex-wrap items-center gap-0.5 rounded-md bg-seg-track p-0.5"
				>
					{AXIS_TABS.map((tab) => {
						const active = tab.axis === lens.axis;
						return (
							<button
								key={tab.axis}
								type="button"
								role="tab"
								aria-selected={active}
								onClick={() => onSelectAxis(tab.axis)}
								className={`cursor-pointer rounded-[6px] px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 ${
									active
										? "bg-seg-active text-ink shadow-2xs"
										: "text-ink-muted hover-fine:hover:text-ink"
								}`}
							>
								{tab.label}
							</button>
						);
					})}
				</div>
				{unmetCount > 0 ? (
					<UnmetGapsToggle
						checked={showUnmetGaps}
						onToggle={onToggleUnmetGaps}
						unmetCount={unmetCount}
					/>
				) : null}
			</div>

			<NoteSection label={`Pairs (${lens.pairs.length})`}>
				{lens.pairs.length === 0 ? (
					<p className="rounded-xl border border-dashed border-hairline px-4 py-6 text-center text-xs text-ink-muted">
						No stored pairs for this axis yet. Keep reading to build
						paired relations, or toggle unmet gaps.
					</p>
				) : (
					<div className="flex flex-col gap-2">
						<div className="hidden grid-cols-[1fr_auto_1fr_auto] items-center gap-3 px-3.5 text-[0.6875rem] font-medium tracking-[0.04em] text-ink-faint uppercase sm:grid">
							<span>{lens.leftHeader}</span>
							<span className="w-5" aria-hidden="true" />
							<span>{lens.rightHeader}</span>
							<span className="sr-only">Actions</span>
						</div>
						<ul className="flex flex-col gap-2">
							{lens.pairs.map((pair) => {
								const canCompare = Boolean(
									onComparePair &&
										pair.left.readingId &&
										pair.right.readingId,
								);
								return (
									<li
										key={pair.pairKey}
										data-slot="comparative-pair-row"
										className={`grid grid-cols-1 gap-3 rounded-xl border px-3.5 py-3 sm:grid-cols-[1fr_auto_1fr_auto] sm:items-start ${
											pair.bothEncountered
												? "border-hairline bg-paper"
												: "border-dashed border-hairline/80 bg-raised/20"
										}`}
									>
										<ComparativeEndpointCell
											endpoint={pair.left}
											roleHeader={lens.leftHeader}
											onOpenEndpoint={onOpenEndpoint}
										/>
										<div className="hidden items-center justify-center pt-1 text-ink-faint sm:flex">
											<ArrowLeftRightIcon
												className="size-3.5"
												aria-hidden="true"
											/>
										</div>
										<ComparativeEndpointCell
											endpoint={pair.right}
											roleHeader={lens.rightHeader}
											onOpenEndpoint={onOpenEndpoint}
										/>
										{canCompare ? (
											<div className="flex items-center justify-end sm:pt-0.5">
												<button
													type="button"
													data-slot="compare-pair-button"
													onClick={() => {
														if (
															onComparePair &&
															pair.left
																.readingId &&
															pair.right.readingId
														) {
															onComparePair(
																pair.left
																	.readingId,
																pair.right
																	.readingId,
															);
														}
													}}
													className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] border-0 bg-control-rest px-2.5 py-1 text-[0.6875rem] font-medium text-ink-soft transition-colors hover-fine:hover:bg-control-hover hover-fine:hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50"
												>
													<ScaleIcon
														className="size-3"
														aria-hidden="true"
													/>
													<span>Compare</span>
												</button>
											</div>
										) : null}
									</li>
								);
							})}
						</ul>
					</div>
				)}
			</NoteSection>
		</NoteFrame>
	);
}

/** Connected Fixed 2-Column Comparative Table Lens Sheet (`causativeOf`, `converse`, `antonym`). */
export function ComparativeTableLensView({
	target,
	presentation = "Sheet",
}: {
	readonly target: ComparativeLensTarget;
	readonly presentation?: "Card" | "Sheet";
}) {
	const visitorId = useAnonymousVisitorId();
	const hosted = usePresentationHost() !== null;
	const { follow } = useWorkspaceInteraction();
	const [axis, setAxis] = useState<ComparativeLensAxis>(target.axis);
	const [showUnmetGaps, setShowUnmetGaps] = useState(true);

	const lensQuery = useQuery(
		convexQuery(api.lenses.getComparativeLens, {
			language: target.language,
			axis,
			showUnmetGaps,
			visitorId,
		}),
	);

	function handleOpenEndpoint(endpoint: ComparativeEndpoint) {
		if (endpoint.readingId) {
			follow({ kind: "Reading", readingId: endpoint.readingId });
			return;
		}
		if (endpoint.lemmaId) {
			follow({
				kind: "Lemma",
				lemmaId: endpoint.lemmaId,
			} as WorkspaceTarget);
		}
	}

	let heading: ReactNode = null;
	let body: ReactNode;

	if (lensQuery.isPending) {
		heading = hosted ? (
			<NoteTitleRow>
				<HeadingSkeleton />
			</NoteTitleRow>
		) : null;
		body = (
			<NoteFrame
				form={presentation === "Card" ? "card" : "sheet"}
				underHeading={hosted}
			>
				<NoteSection label="Comparative lens" aria-busy="true">
					<NoteLinesSkeleton
						className="max-w-[38rem]"
						widths={["w-1/2", "w-full", "w-5/6"]}
					/>
				</NoteSection>
			</NoteFrame>
		);
	} else if (!lensQuery.data) {
		heading = hosted ? (
			<PlainTitle>Comparative lens unavailable</PlainTitle>
		) : null;
		body = (
			<NotFoundBody
				title="Comparative lens unavailable"
				description="This comparative lens is not available for the current language."
			/>
		);
	} else {
		heading = hosted ? comparativeLensHeading(lensQuery.data) : null;
		body = (
			<ComparativeTableLensContent
				lens={lensQuery.data}
				presentation={presentation}
				showUnmetGaps={showUnmetGaps}
				onToggleUnmetGaps={() => setShowUnmetGaps((prev) => !prev)}
				onSelectAxis={setAxis}
				onOpenEndpoint={handleOpenEndpoint}
				onComparePair={(leftReadingId, rightReadingId) =>
					follow({
						kind: "Contrast",
						language: target.language,
						readingIds: [leftReadingId, rightReadingId],
					})
				}
			/>
		);
	}

	return <PresentationLayout heading={heading}>{body}</PresentationLayout>;
}
