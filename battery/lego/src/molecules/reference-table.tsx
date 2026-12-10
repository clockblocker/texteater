import { ChevronDown, ChevronRight } from "lucide-react";
import * as React from "react";

import { cn } from "../utils";

type ReferenceTableTone =
	| "neutral"
	| "trigger"
	| "effect"
	| "contrast"
	| "masculine"
	| "feminine"
	| "neuter"
	| "common";

type ReferenceTableColumnView = {
	readonly label: string;
	readonly shortHeader?: string;
	readonly sublabel?: string;
	readonly tone?: ReferenceTableTone;
};

type ReferenceTableGroupHeaderView = {
	readonly label: string;
	readonly colSpan: number;
};

export type ReferenceTableCellView<TCell = unknown> = {
	readonly emphasis?:
		| "baseline"
		| "changed"
		| "accent"
		| "note"
		| "masculine"
		| "feminine"
		| "neuter"
		| "common";
	readonly sublabel?: string;
	readonly colSpan?: number;
	readonly targetGuideId?: string;
	readonly payload: TCell;
};

export type ReferenceTableRowView<TCell = unknown> = {
	readonly label?: string;
	readonly sublabel?: string;
	readonly tone?: ReferenceTableTone;
	readonly rowGroup?: string;
	readonly targetGuideId?: string;
	readonly cells: readonly ReferenceTableCellView<TCell>[];
};

type ReferenceTableProps<TCell = unknown, TChip = unknown> = {
	readonly id?: string;
	readonly caption?: string;
	readonly scriptMode?: "pointed-toggle" | "dual-inline";
	readonly collapsible?: {
		readonly label: string;
		readonly defaultOpen?: boolean;
	};
	readonly groupHeaders?: readonly ReferenceTableGroupHeaderView[];
	readonly columns: readonly ReferenceTableColumnView[];
	readonly rows: readonly ReferenceTableRowView<TCell>[];
	readonly takeaway?: string;
	readonly calloutChips?: readonly TChip[];
	readonly language?: string;
	readonly dir?: "ltr" | "rtl";
	readonly pointedToggleLabels?: {
		readonly pointed: string;
		readonly plain: string;
	};
	readonly onNavigateGuide?: (guideId: string) => void;
	readonly renderCell: (
		cell: TCell,
		options: { readonly showPointed: boolean },
	) => React.ReactNode;
	readonly renderCalloutChip?: (
		chip: TChip,
		options: { readonly showPointed: boolean },
	) => React.ReactNode;
	readonly className?: string;
};

const COLUMN_TONE_CLASS: Record<ReferenceTableTone, string> = {
	neutral: "text-ink-muted",
	trigger: "text-guide-trigger-ink",
	effect: "text-guide-effect-ink",
	contrast: "text-guide-contrast-ink",
	masculine: "text-guide-masc-ink",
	feminine: "text-guide-fem-ink",
	neuter: "text-guide-neut-ink",
	common: "text-guide-comm-ink",
};

const CELL_EMPHASIS_CLASS: Record<
	NonNullable<ReferenceTableCellView["emphasis"]>,
	string
> = {
	baseline: "text-cell-baseline-ink",
	changed: "bg-cell-changed-bg text-cell-changed-ink font-medium",
	accent: "bg-cell-accent-bg text-cell-accent-ink font-medium",
	note: "text-ink-muted italic",
	masculine: "bg-guide-masc-bg text-guide-masc-ink font-medium",
	feminine: "bg-guide-fem-bg text-guide-fem-ink font-medium",
	neuter: "bg-guide-neut-bg text-guide-neut-ink font-medium",
	common: "bg-guide-comm-bg text-guide-comm-ink font-medium",
};

function renderHeaderLabel(column: ReferenceTableColumnView) {
	if (!column.shortHeader) return column.label;
	return (
		<>
			<span className="hidden sm:inline">{column.label}</span>
			<span className="sm:hidden" title={column.label}>
				{column.shortHeader}
			</span>
		</>
	);
}

function renderRowHeader<TCell>(
	row: ReferenceTableRowView<TCell>,
	onNavigateGuide?: (guideId: string) => void,
) {
	if (!row.label) {
		return (
			<th
				scope="row"
				className="sticky left-0 z-[1] border-r border-hairline bg-paper px-3 py-2.5 text-left align-top text-xs font-medium text-ink-muted"
			/>
		);
	}
	const inner = (
		<span className="inline-flex flex-col text-left">
			<span className="inline-flex items-center gap-1">
				<span>{row.label}</span>
				{row.targetGuideId && onNavigateGuide ? (
					<ChevronRight
						aria-hidden="true"
						className="size-3 shrink-0 text-ink-faint transition-transform hover-fine:group-hover/row-nav:translate-x-0.5 hover-fine:group-hover/row-nav:text-ink"
					/>
				) : null}
			</span>
			{row.sublabel ? (
				<span className="text-[10.5px] font-normal text-ink-muted">
					{row.sublabel}
				</span>
			) : null}
		</span>
	);
	const rowToneClass =
		row.tone && row.tone !== "neutral"
			? COLUMN_TONE_CLASS[row.tone]
			: undefined;
	return (
		<th
			scope="row"
			data-row-tone={row.tone}
			className={cn(
				"sticky left-0 z-[1] border-r border-hairline bg-paper px-3 py-2.5 text-left align-top text-xs font-medium whitespace-nowrap",
				rowToneClass ?? "text-ink-soft",
			)}
		>
			{row.targetGuideId && onNavigateGuide ? (
				<button
					type="button"
					onClick={() => onNavigateGuide(row.targetGuideId as string)}
					className={cn(
						"group/row-nav inline-flex cursor-pointer items-center text-left underline-offset-4 hover-fine:hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
						rowToneClass ?? "text-ink",
					)}
				>
					{inner}
				</button>
			) : (
				inner
			)}
		</th>
	);
}

/**
 * Editorial diff-table molecule for compact grammar paradigms (ADR 0060).
 *
 * Unchanged baseline cells stay quiet (`--cell-baseline-ink`) while changed
 * and accent cells surface cleanly across all 4 themes. Supports stacked
 * mini-tables, collapsible `<details>` disclosure, `rowGroup` banding,
 * `groupHeaders`, `shortHeader`, `colSpan`, clickable rows/cells, Semitic
 * `scriptMode` toggle, `calloutChips`, and a 1-line `takeaway`.
 */
export function ReferenceTable<TCell = unknown, TChip = unknown>({
	id,
	caption,
	scriptMode,
	collapsible,
	groupHeaders,
	columns,
	rows,
	takeaway,
	calloutChips,
	language,
	dir,
	pointedToggleLabels = { pointed: "Vowels", plain: "Plain" },
	onNavigateGuide,
	renderCell,
	renderCalloutChip,
	className,
}: ReferenceTableProps<TCell, TChip>) {
	const [showPointed, setShowPointed] = React.useState(true);
	const captionId = React.useId();
	const hasRowLabels = rows.some((row) => Boolean(row.label));

	const tableBody = (
		<div
			data-slot="reference-table"
			data-target-lang={language}
			className={cn("space-y-2", className)}
			id={id}
		>
			{caption || scriptMode === "pointed-toggle" ? (
				<div className="flex flex-wrap items-center justify-between gap-2">
					{caption ? (
						<p
							id={captionId}
							className="text-xs font-medium tracking-[0.02em] text-ink-soft"
						>
							{caption}
						</p>
					) : (
						<span />
					)}
					{scriptMode === "pointed-toggle" ? (
						<button
							type="button"
							data-slot="reference-table-script-toggle"
							onClick={() => setShowPointed((prev) => !prev)}
							aria-pressed={showPointed}
							className="cursor-pointer touch-manipulation rounded-full border-0 bg-control-rest px-2.5 py-0.5 text-[11px] font-medium text-ink-soft transition-[color,background-color,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.96] active:bg-control-press motion-reduce:transition-none motion-reduce:active:scale-100 hover-fine:hover:bg-control-hover hover-fine:hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
						>
							{showPointed
								? pointedToggleLabels.pointed
								: pointedToggleLabels.plain}
						</button>
					) : null}
				</div>
			) : null}

			<section
				// biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard-scrollable responsive table region per WAI-ARIA.
				tabIndex={0}
				aria-labelledby={caption ? captionId : undefined}
				aria-label={caption ? undefined : "Grammar reference table"}
				className="overflow-x-auto rounded-lg border border-hairline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
			>
				<table
					dir={dir}
					className="w-full border-collapse text-left text-[13px] tabular-nums"
				>
					<thead>
						{groupHeaders && groupHeaders.length > 0 ? (
							<tr className="border-b border-hairline bg-raised/55">
								{hasRowLabels ? (
									<th className="sticky left-0 z-[1] border-r border-hairline bg-raised px-3 py-1.5" />
								) : null}
								{groupHeaders.map((group) => (
									<th
										key={`${group.label}-${group.colSpan}`}
										colSpan={group.colSpan}
										scope="colgroup"
										className="px-3 py-1.5 text-[10.5px] font-medium tracking-[0.05em] text-ink-muted uppercase"
									>
										{group.label}
									</th>
								))}
							</tr>
						) : null}
						<tr className="border-b border-line bg-raised/45">
							{hasRowLabels ? (
								<th
									scope="col"
									className="sticky left-0 z-[1] border-r border-hairline bg-raised px-3 py-2 text-[11px] font-medium tracking-[0.04em] text-ink-faint uppercase"
								>
									<span className="sr-only">Row</span>
								</th>
							) : null}
							{columns.map((column) => (
								<th
									key={column.label}
									scope="col"
									data-column-tone={column.tone}
									className={cn(
										"px-3 py-2 align-bottom text-[11px] font-medium tracking-[0.04em] whitespace-nowrap uppercase",
										COLUMN_TONE_CLASS[
											column.tone ?? "neutral"
										],
									)}
								>
									<div>{renderHeaderLabel(column)}</div>
									{column.sublabel ? (
										<div className="mt-0.5 text-[10px] font-normal tracking-normal text-ink-faint normal-case">
											{column.sublabel}
										</div>
									) : null}
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{rows.map((row, rowIndex) => {
							const previousGroup =
								rowIndex > 0
									? rows[rowIndex - 1]?.rowGroup
									: undefined;
							const startsNewGroup =
								rowIndex > 0 &&
								row.rowGroup !== undefined &&
								row.rowGroup !== previousGroup;
							return (
								<tr
									key={`${row.label ?? "row"}-${rowIndex}`}
									data-row-group={row.rowGroup}
									className={cn(
										"border-b border-hairline last:border-b-0",
										row.targetGuideId &&
											onNavigateGuide &&
											"transition-colors hover-fine:hover:bg-surface-hover/40",
										startsNewGroup &&
											"border-t-2 border-t-line",
									)}
								>
									{hasRowLabels
										? renderRowHeader(row, onNavigateGuide)
										: null}
									{row.cells.map((cell, cellIndex) => {
										const cellContent = (
											<span className="inline-flex flex-col gap-0.5">
												<span className="target-script">
													{renderCell(cell.payload, {
														showPointed,
													})}
												</span>
												{cell.sublabel ? (
													<span className="font-sans text-[10.5px] leading-tight font-normal text-ink-muted">
														{cell.sublabel}
													</span>
												) : null}
											</span>
										);
										const cellGuideId = cell.targetGuideId;
										return (
											<td
												key={`${rowIndex}-${cellIndex}`}
												colSpan={cell.colSpan}
												data-emphasis={
													cell.emphasis ?? "default"
												}
												className={cn(
													"px-3 py-2.5 align-top",
													cell.emphasis
														? CELL_EMPHASIS_CLASS[
																cell.emphasis
															]
														: "text-ink",
												)}
											>
												{cellGuideId &&
												onNavigateGuide ? (
													<button
														type="button"
														onClick={() =>
															onNavigateGuide(
																cellGuideId,
															)
														}
														className="cursor-pointer text-left underline decoration-line-strong underline-offset-4 hover-fine:hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
													>
														{cellContent}
													</button>
												) : (
													cellContent
												)}
											</td>
										);
									})}
								</tr>
							);
						})}
					</tbody>
				</table>
			</section>

			{calloutChips && calloutChips.length > 0 && renderCalloutChip ? (
				<div
					data-slot="reference-table-callout-chips"
					className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft"
				>
					{calloutChips.map((chip, index) => (
						<span
							key={`chip-${index}`}
							className="target-script inline-flex items-center"
						>
							{renderCalloutChip(chip, { showPointed })}
						</span>
					))}
				</div>
			) : null}

			{takeaway ? (
				<p
					data-slot="reference-table-takeaway"
					className="text-xs leading-relaxed text-ink-muted"
				>
					{takeaway}
				</p>
			) : null}
		</div>
	);

	if (collapsible) {
		return (
			<details
				data-slot="reference-table-disclosure"
				open={collapsible.defaultOpen}
				className="group/disclosure rounded-lg border border-hairline bg-paper px-3 py-2"
			>
				<summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-medium text-ink-soft hover-fine:hover:text-ink [&::-webkit-details-marker]:hidden">
					<span>{collapsible.label}</span>
					<ChevronDown
						aria-hidden="true"
						className="size-3.5 shrink-0 text-ink-muted transition-transform duration-150 group-open/disclosure:rotate-180"
					/>
				</summary>
				<div className="mt-2.5">{tableBody}</div>
			</details>
		);
	}

	return tableBody;
}
