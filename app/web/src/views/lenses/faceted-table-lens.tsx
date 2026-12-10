import { convexQuery } from "@convex-dev/react-query";
import { useQuery } from "@tanstack/react-query";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import {
	Badge,
	NoteFrame,
	NoteLinesSkeleton,
	NoteSection,
	NoteTitle,
	NoteTitleRow,
} from "lego";
import { BookOpenIcon, SearchIcon } from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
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
import type { LensTarget } from "../../../shared/navigation";
import {
	EncounterPill,
	formatFacetValue,
	PragmaticPills,
	UnmetGapsToggle,
} from "./lens-badges";

export type FacetedLensData = FunctionReturnType<
	typeof api.lenses.getFacetedLens
>;
type FacetedLensRow = FacetedLensData["rows"][number];
type FacetedLensTarget = Extract<LensTarget, { readonly lensKind: "faceted" }>;

function rowMatchesFilters(
	row: FacetedLensRow,
	selectedFacets: Readonly<Record<string, string>>,
	normalizedSearch: string,
): boolean {
	for (const [columnKey, wanted] of Object.entries(selectedFacets)) {
		if (!wanted) continue;
		const values = row.facets[columnKey] ?? [];
		if (!values.includes(wanted)) return false;
	}
	if (normalizedSearch.length === 0) return true;
	return [
		row.displayForm,
		row.canonicalForm,
		row.gloss,
		row.usageTip,
		...(row.valencySummary ?? []),
	].some((text) => text?.toLowerCase().includes(normalizedSearch));
}

function FacetFilterBars({
	columns,
	selectedFacets,
	onToggleFacet,
	onResetAll,
}: {
	readonly columns: FacetedLensData["columns"];
	readonly selectedFacets: Readonly<Record<string, string>>;
	readonly onToggleFacet: (columnKey: string, value: string) => void;
	readonly onResetAll: () => void;
}) {
	const hasSelection = Object.values(selectedFacets).some(Boolean);
	if (columns.length === 0) return null;

	return (
		<div
			data-slot="lens-facet-filters"
			className="flex flex-col gap-2.5 rounded-xl border border-hairline bg-raised/35 p-3"
		>
			{columns.map((column) => {
				if (column.values.length === 0) return null;
				const active = selectedFacets[column.key] ?? "";
				return (
					<div
						key={column.key}
						className="flex flex-wrap items-center gap-1.5"
					>
						<span className="me-1 min-w-20 text-[0.6875rem] font-medium tracking-[0.04em] text-ink-faint uppercase">
							{column.label}
						</span>
						<button
							type="button"
							aria-pressed={active === ""}
							onClick={() => onToggleFacet(column.key, "")}
							className={`cursor-pointer rounded-full border-0 px-2.5 py-0.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 ${
								active === ""
									? "bg-control-active font-medium text-ink"
									: "bg-control-rest text-ink-soft hover-fine:hover:bg-control-hover hover-fine:hover:text-ink"
							}`}
						>
							All
						</button>
						{column.values.map((value) => {
							const isSelected = active === value;
							return (
								<button
									key={value}
									type="button"
									aria-pressed={isSelected}
									onClick={() =>
										onToggleFacet(
											column.key,
											isSelected ? "" : value,
										)
									}
									className={`cursor-pointer rounded-full border-0 px-2.5 py-0.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 ${
										isSelected
											? "bg-control-active font-medium text-ink"
											: "bg-control-rest text-ink-soft hover-fine:hover:bg-control-hover hover-fine:hover:text-ink"
									}`}
								>
									{formatFacetValue(value)}
								</button>
							);
						})}
					</div>
				);
			})}
			{hasSelection ? (
				<div className="flex justify-end pt-0.5">
					<button
						type="button"
						onClick={onResetAll}
						className="cursor-pointer text-xs font-medium text-link hover-fine:hover:underline"
					>
						Clear filters
					</button>
				</div>
			) : null}
		</div>
	);
}

function FacetedLensRowItem({
	row,
	columns,
	pendingRowKey,
	onOpenRow,
	onFollowGuide,
}: {
	readonly row: FacetedLensRow;
	readonly columns: FacetedLensData["columns"];
	readonly pendingRowKey: string | null;
	readonly onOpenRow: (row: FacetedLensRow) => void;
	readonly onFollowGuide: (guideId: string) => void;
}) {
	const canOpen = Boolean(
		row.readingId || (row.readingKey && row.isAuthored),
	);
	const isBusy = pendingRowKey === row.rowKey;

	return (
		<li
			data-slot="faceted-lens-row"
			data-encountered={row.isEncountered ? "true" : "false"}
			className={`flex flex-col gap-1.5 rounded-xl border px-3.5 py-2.5 transition-colors ${
				row.isEncountered
					? "border-hairline bg-paper"
					: "border-dashed border-hairline/80 bg-raised/20 opacity-85"
			}`}
		>
			<div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
				<div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
					<button
						type="button"
						disabled={!canOpen || isBusy}
						onClick={() => onOpenRow(row)}
						className={`inline-flex items-baseline gap-1.5 text-start font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 ${
							canOpen
								? "cursor-pointer text-link hover-fine:hover:underline"
								: "cursor-default text-ink-muted"
						}`}
					>
						{row.emojiDescription ? (
							<span
								aria-hidden="true"
								className="text-[0.875em] leading-none"
							>
								{row.emojiDescription}
							</span>
						) : null}
						<bdi className="text-[0.9375rem]">
							{row.displayForm}
						</bdi>
					</button>
					{row.gloss ? (
						<span className="text-sm text-ink-soft">
							{row.gloss}
						</span>
					) : null}
				</div>
				<div className="flex shrink-0 items-center gap-1.5">
					<PragmaticPills
						register={row.pragmatics.register}
						attitude={row.pragmatics.attitude}
						variety={row.pragmatics.variety}
					/>
					<EncounterPill
						encounterCount={row.encounterCount}
						isEncountered={row.isEncountered}
					/>
				</div>
			</div>

			<div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
				{columns.flatMap((column) =>
					(row.facets[column.key] ?? []).map((value) => (
						<span
							key={`${column.key}:${value}`}
							className="text-[0.6875rem] leading-none text-ink-muted"
						>
							{formatFacetValue(value)}
						</span>
					)),
				)}
				{row.valencySummary?.map((summary) => (
					<span
						key={summary}
						className="font-mono text-[0.6875rem] leading-none text-ink-soft"
					>
						{summary}
					</span>
				))}
				{row.seeGuideId ? (
					<button
						type="button"
						onClick={() => {
							if (row.seeGuideId) onFollowGuide(row.seeGuideId);
						}}
						className="ms-auto inline-flex cursor-pointer items-center gap-1 rounded-[6px] border-0 bg-control-rest px-2 py-0.5 text-[0.6875rem] font-medium text-ink-soft transition-colors hover-fine:hover:bg-control-hover hover-fine:hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50"
					>
						<BookOpenIcon className="size-3" aria-hidden="true" />
						<span>Guide</span>
					</button>
				) : null}
			</div>

			{row.usageTip ? (
				<p className="text-xs leading-relaxed text-ink-muted">
					{row.usageTip}
				</p>
			) : null}
		</li>
	);
}

function facetedLensHeading(lens: FacetedLensData) {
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

/** Pure presentational Faceted Table Lens, exported for DOM tests. */
export function FacetedTableLensContent({
	lens,
	presentation = "Sheet",
	showUnmetGaps,
	onToggleUnmetGaps,
	pendingRowKey = null,
	onOpenRow,
	onFollowGuide,
}: {
	readonly lens: FacetedLensData;
	readonly presentation?: "Card" | "Sheet";
	readonly showUnmetGaps: boolean;
	readonly onToggleUnmetGaps: () => void;
	readonly pendingRowKey?: string | null;
	readonly onOpenRow: (row: FacetedLensRow) => void;
	readonly onFollowGuide: (guideId: string) => void;
}) {
	const hosted = usePresentationHost() !== null;
	const [search, setSearch] = useState("");
	const [selectedFacets, setSelectedFacets] = useState<
		Record<string, string>
	>({});
	const normalizedSearch = search.trim().toLowerCase();

	const filteredRows = useMemo(
		() =>
			lens.rows.filter((row) =>
				rowMatchesFilters(row, selectedFacets, normalizedSearch),
			),
		[lens.rows, normalizedSearch, selectedFacets],
	);

	const unmetCount = Math.max(0, lens.totalCount - lens.encounteredCount);

	return (
		<NoteFrame
			form={presentation === "Card" ? "card" : "sheet"}
			underHeading={hosted}
			frameAs={hosted ? "div" : "article"}
			data-slot="faceted-lens-sheet"
			frameLabel={hosted ? undefined : `${lens.title} Lens`}
		>
			{hosted ? null : facetedLensHeading(lens)}

			<p className="text-sm leading-relaxed text-ink-muted">
				{lens.subtitle}
			</p>

			<div className="flex flex-wrap items-center gap-2">
				<label className="relative flex min-w-44 flex-1 items-center">
					<SearchIcon
						className="pointer-events-none absolute start-2.5 size-3.5 text-ink-faint"
						aria-hidden="true"
					/>
					<input
						type="search"
						value={search}
						onChange={(event) => setSearch(event.target.value)}
						placeholder="Filter by word, gloss, or usage…"
						aria-label="Filter lens entries"
						className="h-8 w-full rounded-lg border border-hairline bg-paper ps-8 pe-3 text-xs text-ink placeholder:text-ink-placeholder focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50"
					/>
				</label>
				{unmetCount > 0 ? (
					<UnmetGapsToggle
						checked={showUnmetGaps}
						onToggle={onToggleUnmetGaps}
						unmetCount={unmetCount}
					/>
				) : null}
			</div>

			<FacetFilterBars
				columns={lens.columns}
				selectedFacets={selectedFacets}
				onToggleFacet={(columnKey, value) =>
					setSelectedFacets((prev) => ({
						...prev,
						[columnKey]: value,
					}))
				}
				onResetAll={() => setSelectedFacets({})}
			/>

			<NoteSection label={`Entries (${filteredRows.length})`}>
				{filteredRows.length === 0 ? (
					<p className="rounded-xl border border-dashed border-hairline px-4 py-6 text-center text-xs text-ink-muted">
						No entries match the active filters.
					</p>
				) : (
					<ul className="flex flex-col gap-2">
						{filteredRows.map((row) => (
							<FacetedLensRowItem
								key={row.rowKey}
								row={row}
								columns={lens.columns}
								pendingRowKey={pendingRowKey}
								onOpenRow={onOpenRow}
								onFollowGuide={onFollowGuide}
							/>
						))}
					</ul>
				)}
			</NoteSection>
		</NoteFrame>
	);
}

/** Connected Faceted Filterable Table Lens Sheet (`konnektoren`, `modalpartikeln`, `adpositions`, `wh-adverbs`, `government`). */
export function FacetedTableLensView({
	target,
	presentation = "Sheet",
}: {
	readonly target: FacetedLensTarget;
	readonly presentation?: "Card" | "Sheet";
}) {
	const visitorId = useAnonymousVisitorId();
	const hosted = usePresentationHost() !== null;
	const { follow } = useWorkspaceInteraction();
	const [showUnmetGaps, setShowUnmetGaps] = useState(
		target.lensId !== "government",
	);
	const [pendingRowKey, setPendingRowKey] = useState<string | null>(null);
	const materializeReading = useMutation(
		api.lenses.materializeAuthoredLensReading,
	);

	const lensQuery = useQuery(
		convexQuery(api.lenses.getFacetedLens, {
			language: target.language,
			lensId: target.lensId,
			...(target.facetKey ? { facetKey: target.facetKey } : {}),
			showUnmetGaps,
			visitorId,
		}),
	);

	async function handleOpenRow(row: FacetedLensRow) {
		if (row.readingId) {
			follow({ kind: "Reading", readingId: row.readingId });
			return;
		}
		if (!row.readingKey || !row.isAuthored) return;
		setPendingRowKey(row.rowKey);
		try {
			const readingId = await materializeReading({
				readingKey: row.readingKey,
				visitorId,
			});
			if (readingId) {
				follow({ kind: "Reading", readingId } as WorkspaceTarget);
			}
		} finally {
			setPendingRowKey(null);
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
				<NoteSection label="Lens" aria-busy="true">
					<NoteLinesSkeleton
						className="max-w-[38rem]"
						widths={["w-1/2", "w-full", "w-5/6", "w-2/3"]}
					/>
				</NoteSection>
			</NoteFrame>
		);
	} else if (!lensQuery.data) {
		heading = hosted ? <PlainTitle>Lens unavailable</PlainTitle> : null;
		body = (
			<NotFoundBody
				title="Lens unavailable"
				description="This lens is not available for the current language."
			/>
		);
	} else {
		heading = hosted ? facetedLensHeading(lensQuery.data) : null;
		body = (
			<FacetedTableLensContent
				lens={lensQuery.data}
				presentation={presentation}
				showUnmetGaps={showUnmetGaps}
				onToggleUnmetGaps={() => setShowUnmetGaps((prev) => !prev)}
				pendingRowKey={pendingRowKey}
				onOpenRow={(row) => void handleOpenRow(row)}
				onFollowGuide={(guideId) => follow({ kind: "Guide", guideId })}
			/>
		);
	}

	return <PresentationLayout heading={heading}>{body}</PresentationLayout>;
}
