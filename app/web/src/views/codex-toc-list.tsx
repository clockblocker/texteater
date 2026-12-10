import { CircularProgress } from "lego";
import { CheckIcon, ChevronRightIcon } from "lucide-react";
import { dirOf } from "../../shared/text-direction";
import { formatTimeRangeMs } from "../../shared/youtube";
import {
	type CodexEntry,
	cleanChapterTitle,
	entryKey,
	formatSectionCount,
	sectionProgressMetrics,
} from "./codex-entries";

function TocTrailingMeta({ entry }: { readonly entry: CodexEntry }) {
	const isDone = entry.status === "Done";
	const isInProgress = entry.status === "InProgress";
	const timeRangeLabel =
		entry.kind === "Scroll" && entry.timeRange
			? formatTimeRangeMs(entry.timeRange.startMs, entry.timeRange.endMs)
			: null;

	return (
		<span className="flex shrink-0 items-center gap-2 text-xs tabular-nums">
			{isInProgress ? (
				<span
					data-slot="reading-status"
					className="inline-flex items-center gap-1.5 font-sans text-[0.6875rem] font-medium text-primary"
				>
					<span
						className="size-1.5 rounded-full bg-primary"
						aria-hidden="true"
					/>
					<span>Reading</span>
				</span>
			) : isDone ? (
				<span data-slot="reading-status" className="sr-only">
					Done
				</span>
			) : null}

			{timeRangeLabel ? (
				<span
					dir="ltr"
					className="font-mono text-ink-faint transition-colors duration-150 ease-out [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-ink-muted"
				>
					{timeRangeLabel}
				</span>
			) : entry.kind === "Section" ? (
				<span className="inline-flex items-center gap-1 text-ink-faint transition-colors duration-150 ease-out [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-ink-muted">
					{entry.scrollCount !== undefined &&
					entry.scrollCount > 0 ? (
						<span>
							{formatSectionCount(
								entry.scrollCount,
								entry.doneScrolls,
								entry.status,
								"chapter",
								"chapters",
							)}
						</span>
					) : null}
					<ChevronRightIcon
						className="size-3.5 stroke-[1.75] text-ink-faint/80 transition-[translate] duration-150 ease-out rtl:-scale-x-100 motion-reduce:translate-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 [@media(hover:hover)_and_(pointer:fine)]:rtl:group-hover:-translate-x-0.5"
						aria-hidden="true"
					/>
				</span>
			) : null}
		</span>
	);
}

function TocLeadingRail({
	entry,
	indexLabel,
}: {
	readonly entry: CodexEntry;
	readonly indexLabel: string;
}) {
	if (entry.status === "Done") {
		return (
			<span
				aria-hidden="true"
				className="mt-0.5 flex h-5 items-center text-accent-emerald"
			>
				<CheckIcon className="size-3.5 stroke-[2]" />
			</span>
		);
	}
	if (entry.kind === "Section") {
		const { value, max } = sectionProgressMetrics(entry);
		return (
			<span aria-hidden="true" className="mt-0.5 flex h-5 items-center">
				<CircularProgress value={value} max={max} size={14} />
			</span>
		);
	}
	const isInProgress = entry.status === "InProgress";
	return (
		<span
			aria-hidden="true"
			data-index={indexLabel}
			className={`mt-0.5 flex h-5 items-center font-mono text-xs tabular-nums before:content-[attr(data-index)] ${
				isInProgress ? "font-medium text-primary" : "text-ink-faint"
			}`}
		/>
	);
}

function CodexTocRow({
	entry,
	indexLabel,
	gridColsClass,
	isActive,
	onOpen,
}: {
	readonly entry: CodexEntry;
	readonly indexLabel: string;
	readonly gridColsClass: string;
	readonly isActive: boolean;
	readonly onOpen: (entry: CodexEntry) => void;
}) {
	const isDone = entry.status === "Done";
	const rawTitle = entry.kind === "Section" ? entry.title : entry.preview;
	const displayTitle =
		entry.kind === "Scroll"
			? cleanChapterTitle(rawTitle, entry.timeRange)
			: rawTitle;
	const titleClass = isActive
		? "font-medium text-ink"
		: isDone
			? "font-normal text-ink-muted"
			: "font-normal text-ink";

	return (
		<li className="py-0.5 first:pt-0">
			<button
				type="button"
				data-codex-entry={entry.kind}
				data-status={entry.status}
				data-media={
					entry.mediaKind === "youtube" ? "youtube" : undefined
				}
				data-current={isActive || undefined}
				onClick={() => onOpen(entry)}
				className={`group relative -mx-3 grid w-[calc(100%+1.5rem)] cursor-pointer touch-manipulation ${gridColsClass} items-start gap-x-2.5 rounded-xl px-3 py-3.5 text-start transition-[background-color,scale] duration-150 ease-out select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 active:scale-[0.99] active:bg-surface-hover [@media(hover:hover)_and_(pointer:fine)]:hover:bg-surface-hover ${
					isActive ? "bg-surface-selected/45" : ""
				}`}
			>
				<TocLeadingRail entry={entry} indexLabel={indexLabel} />

				<span className="flex min-w-0 flex-col gap-1">
					<span className="flex items-baseline justify-between gap-3">
						<span
							className={`min-w-0 line-clamp-2 text-[0.9375rem] leading-snug ${titleClass}`}
						>
							<bdi>{displayTitle}</bdi>
						</span>
						<TocTrailingMeta entry={entry} />
					</span>

					{entry.kind === "Scroll" && entry.excerpt ? (
						<span
							lang={entry.language}
							dir={dirOf(entry.language)}
							className="line-clamp-2 text-[0.84375rem] leading-[1.48] text-ink-muted text-pretty"
						>
							{entry.excerpt}
						</span>
					) : null}
				</span>
			</button>
		</li>
	);
}

/**
 * Editorial Table of Contents for Book & Video Book Codex views:
 * - Leading tabular index (`01`, `02`, … via CSS `::before` so textContent
 *   begins directly with the chapter title), radial progress on nested
 *   Sections, or emerald `✓` when Done.
 * - Regular chapter titles beneath the Semibold hero title, right-aligned
 *   tabular time span (`0:00–13:31`) or nested chapter progress.
 */
export function CodexTocList({
	entries,
	activeEntryId,
	onOpen,
}: {
	readonly entries: readonly CodexEntry[];
	readonly activeEntryId?: string | null;
	readonly onOpen: (entry: CodexEntry) => void;
}) {
	const padWidth = entries.length >= 100 ? 3 : 2;
	const gridColsClass =
		entries.length >= 100
			? "grid-cols-[2.25rem_minmax(0,1fr)]"
			: "grid-cols-[1.75rem_minmax(0,1fr)]";

	return (
		<ol data-slot="codex-list">
			{entries.map((entry, index) => {
				const id = entryKey(entry);
				return (
					<CodexTocRow
						key={id}
						entry={entry}
						indexLabel={String(index + 1).padStart(padWidth, "0")}
						gridColsClass={gridColsClass}
						isActive={activeEntryId === id}
						onOpen={onOpen}
					/>
				);
			})}
		</ol>
	);
}
