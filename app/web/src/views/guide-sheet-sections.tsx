import {
	ExternalLinkRow,
	GrammarChip,
	NoteList,
	NoteSection,
	ReferenceTable,
	type ReferenceTableCellView,
	type ReferenceTableRowView,
} from "lego";
import { ChevronRight } from "lucide-react";
import { citationFor, citedOrigin, SourceQuote, TargetSpanView } from "@/notes";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import type {
	CompiledTargetSpan,
	ReferenceTable as GuideReferenceTable,
	ReferenceTableCell,
} from "../../shared/guide-types";
import { dirOf } from "../../shared/text-direction";
import type { GuideDetailData } from "./guide-sheet-view";

function renderTableCellContent(
	cell: ReferenceTableCell,
	language: string,
	showPointed: boolean,
) {
	if (!showPointed && cell.unvoweledVisibility === "hidden") {
		return <span className="text-ink-faint">—</span>;
	}
	return (
		<span className="inline-flex flex-col gap-0.5">
			{cell.target ? (
				<TargetSpanView
					tokens={cell.target.tokens}
					language={language}
					plain={cell.plain ?? cell.target.plain}
					showPointed={showPointed}
				/>
			) : (
				<span>
					{!showPointed && cell.plain ? cell.plain : cell.text}
				</span>
			)}
			{cell.translit ? (
				<span className="font-sans text-[11px] font-normal italic text-ink-muted">
					{cell.translit}
				</span>
			) : null}
		</span>
	);
}

/** Stacked 80/20 editorial diff tables rendered via Lego's `ReferenceTable`. */
export function GuideReferenceTablesSection({
	tables,
	language,
	onFollowGuide,
}: {
	readonly tables: readonly GuideReferenceTable[];
	readonly language: string;
	readonly onFollowGuide: (guideId: string, title?: string) => void;
}) {
	if (tables.length === 0) return null;
	const dir = dirOf(language);

	return (
		<NoteSection label="At a glance">
			<div data-slot="guide-tables" className="flex flex-col gap-4">
				{tables.map((table, index) => {
					const rows: ReferenceTableRowView<ReferenceTableCell>[] =
						table.rows.map((row) => ({
							label: row.label,
							sublabel: row.sublabel,
							tone: row.tone,
							rowGroup: row.rowGroup,
							targetGuideId: row.targetGuideId,
							cells: row.cells.map(
								(
									cell,
								): ReferenceTableCellView<ReferenceTableCell> => ({
									emphasis: cell.emphasis,
									sublabel: cell.sublabel,
									colSpan: cell.colSpan,
									targetGuideId: cell.targetGuideId,
									payload: cell,
								}),
							),
						}));
					return (
						<ReferenceTable<ReferenceTableCell, CompiledTargetSpan>
							key={
								table.id ??
								`${table.caption ?? "table"}-${index}`
							}
							id={table.id}
							caption={table.caption}
							scriptMode={table.scriptMode}
							collapsible={table.collapsible}
							groupHeaders={table.groupHeaders}
							columns={table.columns}
							rows={rows}
							takeaway={table.takeaway}
							calloutChips={table.calloutChips}
							language={language}
							dir={dir}
							onNavigateGuide={(guideId) =>
								onFollowGuide(guideId)
							}
							renderCell={(cell, { showPointed }) =>
								renderTableCellContent(
									cell,
									language,
									showPointed,
								)
							}
							renderCalloutChip={(chip, { showPointed }) => (
								<TargetSpanView
									tokens={chip.tokens}
									language={language}
									plain={chip.plain}
									showPointed={showPointed}
								/>
							)}
						/>
					);
				})}
			</div>
		</NoteSection>
	);
}

/** Category Hub child index with encounter counts and cross-list badges. */
export function GuideCategoryChildrenSection({
	childrenList,
	onFollowGuide,
}: {
	readonly childrenList: GuideDetailData["children"];
	readonly onFollowGuide: (guideId: string, title?: string) => void;
}) {
	if (childrenList.length === 0) return null;
	return (
		<NoteSection label="Topics in this category">
			<ul
				data-slot="guide-category-children"
				className="flex flex-col divide-y divide-hairline"
			>
				{childrenList.map((child) => (
					<li key={child.guideId}>
						<button
							type="button"
							onClick={() =>
								onFollowGuide(child.guideId, child.title)
							}
							className="group -mx-2 flex w-[calc(100%+1rem)] cursor-pointer items-start justify-between gap-3 rounded-md px-2 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring hover-fine:hover:bg-surface-hover/55"
						>
							<div className="min-w-0 flex-1">
								<div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
									<span className="text-sm font-medium text-ink hover-fine:group-hover:underline hover-fine:group-hover:decoration-line-strong hover-fine:group-hover:underline-offset-4">
										{child.title}
									</span>
									{child.nativeTerm &&
									child.nativeTerm !== child.title ? (
										<span className="text-xs text-ink-muted">
											{child.nativeTerm}
										</span>
									) : null}
									{child.level ? (
										<span className="text-[11px] text-ink-faint">
											{child.level}
										</span>
									) : null}
									{child.isSecondary ? (
										<span className="text-[11px] text-ink-faint italic">
											Cross-listed
										</span>
									) : null}
								</div>
								<p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ink-soft">
									{child.oneLiner}
								</p>
							</div>
							<div className="flex shrink-0 items-center gap-2 pt-0.5">
								{child.encounterCount > 0 ? (
									<span
										data-slot="guide-child-encounter-count"
										className="text-xs font-medium text-ink-muted tabular-nums"
									>
										{child.encounterCount}
									</span>
								) : null}
								<ChevronRight
									aria-hidden="true"
									className="size-3.5 text-ink-faint transition-transform hover-fine:group-hover:translate-x-0.5 hover-fine:group-hover:text-ink"
								/>
							</div>
						</button>
					</li>
				))}
			</ul>
		</NoteSection>
	);
}

/** Visitor's live reading encounters for a Feature Guide or Category Hub. */
export function GuideEncountersSection({
	guide,
	activeFacetFilter,
	onFacetFilterChange,
	onFollowTarget,
}: {
	readonly guide: GuideDetailData;
	readonly activeFacetFilter?: string;
	readonly onFacetFilterChange?: (facetKey: string | undefined) => void;
	readonly onFollowTarget?: (target: WorkspaceTarget) => void;
}) {
	const isCategory = guide.taxonomy?.role === "category";
	const tracksFacets =
		guide.taxonomy !== undefined || guide.encounters.length > 0;
	if (!tracksFacets) return null;

	const filterableChildren = isCategory
		? guide.children.filter(
				(child) =>
					!child.isSecondary &&
					child.encounterFacet !== undefined &&
					child.encounterCount > 0,
			)
		: [];
	const cite = citationFor(guide.language);

	return (
		<NoteSection label="Seen in">
			<div data-slot="guide-encounters" className="flex flex-col gap-3">
				{filterableChildren.length > 1 && onFacetFilterChange ? (
					<div
						data-slot="guide-encounter-filters"
						className="flex flex-wrap items-center gap-2"
					>
						<GrammarChip
							kind="toggle"
							label="All"
							size="sm"
							active={!activeFacetFilter}
							onClick={() => onFacetFilterChange(undefined)}
						/>
						{filterableChildren.map((child) => (
							<GrammarChip
								key={child.guideId}
								kind="toggle"
								label={
									child.shortCode ??
									(child.title
										.replace(/\s*\([^)]*\)\s*$/u, "")
										.trim() ||
										child.title)
								}
								count={child.encounterCount}
								size="sm"
								active={
									activeFacetFilter === child.encounterFacet
								}
								onClick={() =>
									onFacetFilterChange(
										activeFacetFilter ===
											child.encounterFacet
											? undefined
											: child.encounterFacet,
									)
								}
							/>
						))}
					</div>
				) : null}

				{guide.encounters.length > 0 ? (
					<NoteList gap="loose">
						{guide.encounters.map((encounter) => (
							<li key={encounter.attestationId}>
								<SourceQuote
									segments={encounter.segments}
									memberSegmentIndices={
										encounter.memberSegmentIndices
									}
									language={guide.language}
									origin={citedOrigin(encounter.origin, cite)}
									follow={() =>
										onFollowTarget?.(encounter.target)
									}
								/>
							</li>
						))}
					</NoteList>
				) : (
					<p
						data-slot="guide-encounters-empty"
						className="text-xs leading-relaxed text-ink-muted"
					>
						No encounters in your readings yet — tap words in any
						text to collect live examples here.
					</p>
				)}
			</div>
		</NoteSection>
	);
}

/** Curated adult external grammar links rendered via Lego's `ExternalLinkRow`. */
export function GuideExternalLinksSection({
	links,
}: {
	readonly links: GuideDetailData["externalLinks"];
}) {
	if (!links || links.length === 0) return null;
	return (
		<NoteSection label="Further reading">
			<div
				data-slot="guide-external-links"
				className="flex flex-col divide-y divide-hairline"
			>
				{links.map((link) => (
					<ExternalLinkRow
						key={link.url}
						label={link.label}
						href={link.url}
						source={link.source}
						language={link.language}
					/>
				))}
			</div>
		</NoteSection>
	);
}
