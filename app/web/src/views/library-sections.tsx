import { Button, Skeleton } from "lego";
import { ChevronRightIcon } from "lucide-react";
import { useId } from "react";
import {
	SUPPORTED_TARGET_LANGUAGE_VALUES,
	type SupportedTargetLanguage,
} from "../../shared/supported-target-language";
import { type CodexEntry, CodexEntryList } from "./codex-entries";
import { LIBRARY_LANGUAGE_META } from "./library-add-dialog";

export type ShelfLanguageFilter = "all" | SupportedTargetLanguage;
export type ShelfStatusFilter = "all" | "reading" | "done";

const SHELF_FILTER_OPTIONS: readonly {
	readonly value: ShelfLanguageFilter;
	readonly label: string;
}[] = [
	{ value: "all", label: "All" },
	...SUPPORTED_TARGET_LANGUAGE_VALUES.map((code) => ({
		value: code,
		label: LIBRARY_LANGUAGE_META[code].label,
	})),
];

const STATUS_FILTER_OPTIONS: readonly {
	readonly value: ShelfStatusFilter;
	readonly label: string;
}[] = [
	{ value: "all", label: "All" },
	{ value: "reading", label: "Reading" },
	{ value: "done", label: "Done" },
];

export function matchesLibraryFilter(
	entry: CodexEntry,
	shelfLanguage: ShelfLanguageFilter,
	statusFilter: ShelfStatusFilter,
): boolean {
	if (shelfLanguage !== "all" && entry.language !== shelfLanguage) {
		return false;
	}
	if (statusFilter === "reading") return entry.status === "InProgress";
	if (statusFilter === "done") return entry.status === "Done";
	return true;
}

function emptyFilterMessage(
	shelfLanguage: ShelfLanguageFilter,
	statusFilter: ShelfStatusFilter,
): string {
	const langLabel =
		shelfLanguage === "all"
			? null
			: LIBRARY_LANGUAGE_META[shelfLanguage].label;
	if (statusFilter === "reading") {
		return langLabel
			? `No ${langLabel} texts currently being read.`
			: "No texts currently being read.";
	}
	if (statusFilter === "done") {
		return langLabel
			? `No finished ${langLabel} texts yet.`
			: "No finished texts yet.";
	}
	return langLabel
		? `No ${langLabel} texts in your library yet.`
		: "No texts in your library yet.";
}

function SectionEyebrow({
	id,
	label,
	count,
}: {
	readonly id: string;
	readonly label: string;
	readonly count?: number;
}) {
	return (
		<div className="mb-1 flex items-baseline justify-between gap-3">
			<h2
				id={id}
				className="text-[0.6875rem] font-semibold tracking-[0.08em] text-ink-faint uppercase select-none"
			>
				{label}
			</h2>
			{count !== undefined ? (
				<span className="font-mono text-[0.6875rem] text-ink-faint tabular-nums">
					{count}
				</span>
			) : null}
		</div>
	);
}

function LibrarySkeleton({
	count = 4,
	label = "Loading texts",
}: {
	readonly count?: number;
	readonly label?: string;
}) {
	return (
		<div
			className="divide-y divide-hairline"
			role="status"
			aria-label={label}
		>
			{Array.from({ length: count }, (_, index) => (
				<div key={index} className="flex flex-col gap-2 py-3.5">
					<Skeleton className="h-4 w-3/5 rounded-xs" />
					<Skeleton className="h-3 w-2/5 rounded-xs" />
				</div>
			))}
		</div>
	);
}

function LibraryListSection({
	id,
	label,
	entries,
	isLoading,
	skeletonCount,
	skeletonLabel,
	dated,
	showLanguage,
	className,
	onOpen,
}: {
	readonly id: string;
	readonly label: string;
	readonly entries: readonly CodexEntry[] | undefined;
	readonly isLoading: boolean;
	readonly skeletonCount: number;
	readonly skeletonLabel: string;
	readonly dated?: boolean;
	readonly showLanguage: boolean;
	readonly className: string;
	readonly onOpen: (entry: CodexEntry) => void;
}) {
	if (!isLoading && (!entries || entries.length === 0)) {
		return null;
	}
	return (
		<section className={className} aria-labelledby={id}>
			<SectionEyebrow
				id={id}
				label={label}
				count={isLoading ? undefined : entries?.length}
			/>
			{isLoading ? (
				<LibrarySkeleton count={skeletonCount} label={skeletonLabel} />
			) : entries ? (
				<CodexEntryList
					entries={entries}
					onOpen={onOpen}
					dated={dated}
					showLanguage={showLanguage}
				/>
			) : null}
		</section>
	);
}

export function LibraryFilterStrip({
	languageName,
	statusName,
	shelfLanguage,
	statusFilter,
	onLanguageChange,
	onStatusChange,
}: {
	readonly languageName: string;
	readonly statusName: string;
	readonly shelfLanguage: ShelfLanguageFilter;
	readonly statusFilter: ShelfStatusFilter;
	readonly onLanguageChange: (next: ShelfLanguageFilter) => void;
	readonly onStatusChange: (next: ShelfStatusFilter) => void;
}) {
	return (
		<div className="mt-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-hairline sm:mt-4">
			<fieldset className="flex items-center gap-5">
				<legend className="sr-only">Filter Library by language</legend>
				{SHELF_FILTER_OPTIONS.map((option) => {
					const selected = shelfLanguage === option.value;
					return (
						<label
							key={option.value}
							className={`relative -mb-px inline-flex h-9 cursor-pointer touch-manipulation items-center border-b-[1.5px] text-[0.8125rem] transition-[color,border-color,scale] duration-150 ease-out select-none active:scale-[0.97] before:absolute before:-inset-x-2 before:-inset-y-1 before:content-[''] has-[:focus-visible]:rounded-xs has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-link/50 ${
								selected
									? "border-ink font-medium text-ink"
									: "border-transparent font-normal text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
							}`}
						>
							<input
								type="radio"
								name={languageName}
								value={option.value}
								checked={selected}
								onChange={() => onLanguageChange(option.value)}
								className="sr-only"
							/>
							<span className="relative">{option.label}</span>
						</label>
					);
				})}
			</fieldset>

			<fieldset className="mb-1.5 inline-flex items-center gap-0.5 rounded-lg bg-raised/55 p-0.5 ring-1 ring-hairline">
				<legend className="sr-only">
					Filter Library by reading status
				</legend>
				{STATUS_FILTER_OPTIONS.map((option) => {
					const selected = statusFilter === option.value;
					return (
						<label
							key={option.value}
							className={`inline-flex h-6 cursor-pointer touch-manipulation items-center rounded-[6px] px-2.5 text-xs transition-[background-color,color,box-shadow,scale] duration-150 ease-out select-none active:scale-[0.97] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-link/50 ${
								selected
									? "bg-popover font-medium text-ink shadow-xs ring-1 ring-hairline"
									: "text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
							}`}
						>
							<input
								type="radio"
								name={statusName}
								value={option.value}
								checked={selected}
								onChange={() => onStatusChange(option.value)}
								className="sr-only"
							/>
							<span>{option.label}</span>
						</label>
					);
				})}
			</fieldset>
		</div>
	);
}

export function LibrarySections({
	isPending,
	showShelfSkeleton,
	shelfLanguage,
	statusFilter,
	visibleStored,
	visibleShelf,
	fixtureEntries,
	onResetFilters,
	onOpen,
}: {
	readonly isPending: boolean;
	readonly showShelfSkeleton: boolean;
	readonly shelfLanguage: ShelfLanguageFilter;
	readonly statusFilter: ShelfStatusFilter;
	readonly visibleStored: readonly CodexEntry[] | undefined;
	readonly visibleShelf: readonly CodexEntry[] | undefined;
	readonly fixtureEntries: readonly CodexEntry[] | undefined;
	readonly onResetFilters: () => void;
	readonly onOpen: (entry: CodexEntry) => void;
}) {
	const idPrefix = useId();
	const storedTitleId = `${idPrefix}-stored-title`;
	const shelfTitleId = `${idPrefix}-shelf-title`;
	const showLanguageBadges = shelfLanguage === "all";
	const hasActiveFilter = shelfLanguage !== "all" || statusFilter !== "all";
	const hasStored = (visibleStored?.length ?? 0) > 0;
	const hasShelf = (visibleShelf?.length ?? 0) > 0;
	const showStoredSection = isPending || hasStored;

	if (
		!isPending &&
		!showShelfSkeleton &&
		hasActiveFilter &&
		!hasStored &&
		!hasShelf
	) {
		return (
			<div className="mt-10 flex flex-col items-start gap-2.5">
				<p className="text-sm text-ink-muted">
					{emptyFilterMessage(shelfLanguage, statusFilter)}
				</p>
				<Button
					type="button"
					variant="outline"
					size="sm"
					onClick={onResetFilters}
				>
					{statusFilter === "all"
						? "Show all languages"
						: "Show all texts"}
				</Button>
			</div>
		);
	}

	return (
		<>
			<LibraryListSection
				id={storedTitleId}
				label="Your texts"
				entries={visibleStored}
				isLoading={isPending}
				skeletonCount={3}
				skeletonLabel="Loading your texts"
				dated
				showLanguage={showLanguageBadges}
				className="mt-6 flex flex-col sm:mt-7"
				onOpen={onOpen}
			/>

			<LibraryListSection
				id={shelfTitleId}
				label="Starter shelf"
				entries={visibleShelf}
				isLoading={showShelfSkeleton}
				skeletonCount={2}
				skeletonLabel="Loading starter shelf"
				showLanguage={showLanguageBadges}
				className={`${showStoredSection ? "mt-8 sm:mt-10" : "mt-6 sm:mt-7"} flex flex-col`}
				onOpen={onOpen}
			/>

			{import.meta.env.DEV &&
			fixtureEntries &&
			fixtureEntries.length > 0 ? (
				<details className="group/fixtures mt-8 border-t border-hairline pt-4">
					<summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-md py-1 text-xs font-medium text-ink-muted transition-colors duration-150 ease-out select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink [&::-webkit-details-marker]:hidden">
						<ChevronRightIcon
							className="size-3.5 text-ink-faint transition-[rotate] duration-150 ease-out group-open/fixtures:rotate-90 rtl:-scale-x-100 motion-reduce:transition-none"
							aria-hidden="true"
						/>
						<span>E2E fixtures</span>
						<span className="font-mono text-[0.6875rem] text-ink-faint tabular-nums">
							({fixtureEntries.length})
						</span>
					</summary>
					<div className="mt-2">
						<CodexEntryList
							entries={fixtureEntries}
							onOpen={onOpen}
							dated
							showLanguage={showLanguageBadges}
						/>
					</div>
				</details>
			) : null}
		</>
	);
}
