import { convexQuery } from "@convex-dev/react-query";
import { useAtom, useAtomValue } from "@effect/atom-react";
import { useQuery } from "@tanstack/react-query";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	useTheme,
} from "lego";
import { CornerDownLeftIcon, SearchIcon } from "lucide-react";
import {
	type KeyboardEvent as ReactKeyboardEvent,
	type RefObject,
	useId,
	useRef,
	useState,
} from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { api } from "../../convex/_generated/api";
import { paneChapterMenuAtom } from "./compass/pane-header-atoms";
import {
	buildCommandItems,
	buildContentsItems,
	buildGrammarItems,
	buildLensItems,
	buildLibraryItems,
	buildNotebookItems,
	buildThemeItems,
	type IndexedGroup,
	indexGroups,
	type QuickFindGroup,
} from "./quick-find-items";
import {
	activeScrollInspectorAtom,
	inspectorOpenAtom,
	type QuickFindMode,
	quickFindOpenAtom,
	sidebarDrawerOpenAtom,
	sidebarOpenAtom,
} from "./workspace-shell-atoms";
import { isDesktopSidebarViewport } from "./workspace-sidebar";
import type { WorkspaceSubject } from "./workspace-subject";

type ActiveQuickFindScope = Exclude<QuickFindMode, "closed">;

function QuickFindSearchHeader({
	inputRef,
	query,
	hasActiveText,
	effectiveScope,
	onQueryChange,
	onScopeChange,
}: {
	readonly inputRef: RefObject<HTMLInputElement | null>;
	readonly query: string;
	readonly hasActiveText: boolean;
	readonly effectiveScope: ActiveQuickFindScope;
	readonly onQueryChange: (next: string) => void;
	readonly onScopeChange: (next: ActiveQuickFindScope) => void;
}) {
	const focusedOnceRef = useRef(false);
	return (
		<div className="flex items-center gap-2.5 border-b border-hairline px-3.5 py-2.5">
			<SearchIcon
				className="size-4 shrink-0 text-ink-faint"
				aria-hidden="true"
			/>
			<input
				ref={(node) => {
					inputRef.current = node;
					if (node && !focusedOnceRef.current) {
						focusedOnceRef.current = true;
						node.focus();
					}
				}}
				type="search"
				value={query}
				onChange={(event) => onQueryChange(event.target.value)}
				placeholder={
					effectiveScope === "scroll"
						? "Find in this text…"
						: "Jump to a text, grammar guide, or command…"
				}
				aria-label="Quick find"
				className="min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-ink-placeholder focus:outline-none"
			/>
			{hasActiveText ? (
				<fieldset className="inline-flex shrink-0 items-center gap-0.5 rounded-lg bg-raised/60 p-0.5 ring-1 ring-hairline">
					<legend className="sr-only">Search scope</legend>
					<button
						type="button"
						aria-pressed={effectiveScope === "global"}
						onClick={() => onScopeChange("global")}
						className={`h-6 cursor-pointer touch-manipulation rounded-[6px] px-2 text-xs transition-[background-color,color,box-shadow,scale] duration-150 ease-out select-none active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 ${
							effectiveScope === "global"
								? "bg-popover font-medium text-ink shadow-xs ring-1 ring-hairline"
								: "text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
						}`}
					>
						All
					</button>
					<button
						type="button"
						aria-pressed={effectiveScope === "scroll"}
						onClick={() => onScopeChange("scroll")}
						className={`h-6 cursor-pointer touch-manipulation rounded-[6px] px-2 text-xs transition-[background-color,color,box-shadow,scale] duration-150 ease-out select-none active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 ${
							effectiveScope === "scroll"
								? "bg-popover font-medium text-ink shadow-xs ring-1 ring-hairline"
								: "text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
						}`}
					>
						In this text
					</button>
				</fieldset>
			) : null}
		</div>
	);
}

function QuickFindResultsList({
	idPrefix,
	indexedGroups,
	activeIndex,
	effectiveScope,
	itemRefs,
	onHoverIndex,
	onSwitchGlobal,
}: {
	readonly idPrefix: string;
	readonly indexedGroups: readonly IndexedGroup[];
	readonly activeIndex: number;
	readonly effectiveScope: ActiveQuickFindScope;
	readonly itemRefs: RefObject<Map<string, HTMLButtonElement>>;
	readonly onHoverIndex: (index: number) => void;
	readonly onSwitchGlobal: () => void;
}) {
	if (indexedGroups.length === 0) {
		return (
			<div className="flex flex-col items-center justify-center gap-2 px-4 py-10 text-center">
				<p className="text-xs text-ink-muted">
					{effectiveScope === "scroll"
						? "No matches in this text."
						: "No matching texts or commands."}
				</p>
				{effectiveScope === "scroll" ? (
					<button
						type="button"
						onClick={onSwitchGlobal}
						className="cursor-pointer rounded-md border border-hairline bg-paper px-2.5 py-1 text-xs font-medium text-ink-soft hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50"
					>
						Search everywhere
					</button>
				) : null}
			</div>
		);
	}

	return (
		<div
			data-slot="quick-find-results"
			className="flex max-h-[22rem] flex-col gap-2 overflow-y-auto overscroll-contain p-1.5"
		>
			{indexedGroups.map((group) => {
				const headingId = `${idPrefix}-group-${group.id}`;
				return (
					<section
						key={group.id}
						aria-labelledby={headingId}
						className="flex flex-col"
					>
						<h3
							id={headingId}
							className="px-2.5 pt-1 pb-1 text-[0.6875rem] font-medium tracking-[0.04em] text-ink-faint select-none"
						>
							{group.label}
						</h3>
						<ul className="flex flex-col gap-0.5">
							{group.items.map(({ item, flatIndex }) => {
								const isSelected = flatIndex === activeIndex;
								return (
									<li key={item.id}>
										<button
											ref={(node) => {
												if (node) {
													itemRefs.current.set(
														item.id,
														node,
													);
												} else {
													itemRefs.current.delete(
														item.id,
													);
												}
											}}
											type="button"
											data-quick-find-item={item.id}
											data-active={
												isSelected ? "true" : undefined
											}
											aria-current={
												isSelected ? "true" : undefined
											}
											onMouseEnter={() =>
												onHoverIndex(flatIndex)
											}
											onClick={item.onSelect}
											className={`flex min-h-9 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-start text-[0.8125rem] leading-[1.3] select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 ${
												isSelected
													? "bg-surface-selected text-ink"
													: "text-ink-soft"
											}`}
										>
											<span className="grid size-4 shrink-0 place-items-center">
												{item.icon}
											</span>
											<span className="flex min-w-0 flex-1 flex-col">
												<span className="truncate font-medium">
													<bdi>{item.label}</bdi>
												</span>
												{item.subtitle ? (
													<span className="truncate text-xs text-ink-muted">
														<bdi>
															{item.subtitle}
														</bdi>
													</span>
												) : null}
											</span>
											{item.trailing}
											{isSelected ? (
												<CornerDownLeftIcon
													className="size-3 shrink-0 text-ink-faint"
													aria-hidden="true"
												/>
											) : null}
										</button>
									</li>
								);
							})}
						</ul>
					</section>
				);
			})}
		</div>
	);
}

function QuickFindFooter() {
	return (
		<div className="hidden items-center justify-between gap-3 border-t border-hairline bg-paper/60 px-3.5 py-2 text-[0.6875rem] text-ink-faint select-none sm:flex">
			<div className="flex items-center gap-3">
				<span className="inline-flex items-center gap-1">
					<kbd className="rounded border border-hairline bg-popover px-1 py-0.5 font-mono text-[0.625rem] leading-none">
						↑↓
					</kbd>
					<span>Navigate</span>
				</span>
				<span className="inline-flex items-center gap-1">
					<kbd className="rounded border border-hairline bg-popover px-1 py-0.5 font-mono text-[0.625rem] leading-none">
						↵
					</kbd>
					<span>Open</span>
				</span>
			</div>
			<span className="inline-flex items-center gap-1">
				<kbd className="rounded border border-hairline bg-popover px-1 py-0.5 font-mono text-[0.625rem] leading-none">
					Esc
				</kbd>
				<span>Close</span>
			</span>
		</div>
	);
}

function QuickFindPanel({
	mode,
	onModeChange,
	onClose,
	onSelectMenuItem,
	onNavigate,
	onOpenCover,
}: {
	readonly mode: ActiveQuickFindScope;
	readonly onModeChange: (next: ActiveQuickFindScope) => void;
	readonly onClose: () => void;
	readonly onSelectMenuItem: (item: string) => void;
	readonly onNavigate: (subject: WorkspaceSubject) => void;
	readonly onOpenCover?: (subject: WorkspaceSubject) => void;
}) {
	const idPrefix = useId();
	const visitorId = useAnonymousVisitorId();
	const activeScroll = useAtomValue(activeScrollInspectorAtom);
	const chapterMenu = useAtomValue(paneChapterMenuAtom);
	const [desktopSidebarOpen, setDesktopSidebarOpen] =
		useAtom(sidebarOpenAtom);
	const [sidebarDrawerOpen, setSidebarDrawerOpen] = useAtom(
		sidebarDrawerOpenAtom,
	);
	const [inspectorOpen, setInspectorOpen] = useAtom(inspectorOpenAtom);
	const { resolvedPreset, setPreset } = useTheme();

	const [query, setQuery] = useState("");
	const [activeIndex, setActiveIndex] = useState(0);
	const inputRef = useRef<HTMLInputElement>(null);
	const itemRefs = useRef(new Map<string, HTMLButtonElement>());

	const libraryQuery = useQuery(convexQuery(api.library.list, { visitorId }));
	const grammarLanguage = activeScroll?.language ?? "de";
	const grammarQuery = useQuery(
		convexQuery(api.guides.listForLanguage, {
			language: grammarLanguage,
			visitorId,
		}),
	);

	const hasActiveText =
		activeScroll !== null ||
		(chapterMenu !== null && chapterMenu.parts.length > 1);
	const effectiveScope: ActiveQuickFindScope =
		mode === "scroll" && hasActiveText ? "scroll" : "global";
	const normalized = query.trim().toLowerCase();

	function handleToggleSidebar() {
		if (isDesktopSidebarViewport()) {
			setDesktopSidebarOpen(!desktopSidebarOpen);
			return;
		}
		setSidebarDrawerOpen(!sidebarDrawerOpen);
	}

	function handleToggleInspector() {
		setInspectorOpen(!inspectorOpen);
	}

	const contentsLimit =
		effectiveScope === "scroll" ? 40 : normalized.length === 0 ? 4 : 10;
	const notebookLimit =
		effectiveScope === "scroll" ? 40 : normalized.length === 0 ? 4 : 10;
	const libraryLimit = normalized.length === 0 ? 6 : 12;
	const grammarLimit = normalized.length === 0 ? 7 : 12;

	const rawGroups: QuickFindGroup[] = [];
	if (hasActiveText) {
		rawGroups.push(
			{
				id: "contents",
				label: "Contents",
				items: buildContentsItems({
					chapterMenu,
					activeScroll,
					normalized,
					limit: contentsLimit,
					onClose,
				}),
			},
			{
				id: "notebook",
				label: "Notebook",
				items: buildNotebookItems({
					activeScroll,
					normalized,
					limit: notebookLimit,
					onClose,
				}),
			},
		);
	}

	if (effectiveScope === "global") {
		rawGroups.push(
			{
				id: "library",
				label: "Library",
				items: buildLibraryItems({
					entries: libraryQuery.data,
					normalized,
					limit: libraryLimit,
					onNavigate,
					onClose,
				}),
			},
			{
				id: "grammar",
				label: "Grammar",
				items: buildGrammarItems({
					guides: grammarQuery.data,
					normalized,
					limit: grammarLimit,
					onNavigate,
					onClose,
				}),
			},
			{
				id: "lenses",
				label: "Lenses",
				items: buildLensItems({
					normalized,
					onOpenCover,
					onClose,
				}),
			},
			{
				id: "commands",
				label: "Commands",
				items: buildCommandItems({
					normalized,
					onSelectMenuItem,
					onToggleSidebar: handleToggleSidebar,
					onToggleInspector: handleToggleInspector,
					onClose,
				}),
			},
			{
				id: "theme",
				label: "Theme",
				items: buildThemeItems({
					resolvedPreset,
					setPreset,
					normalized,
					onClose,
				}),
			},
		);
	}

	const { indexedGroups, flatItems } = indexGroups(rawGroups);
	const clampedIndex =
		flatItems.length === 0
			? -1
			: Math.min(activeIndex, flatItems.length - 1);

	function moveActive(delta: 1 | -1) {
		if (flatItems.length === 0) return;
		const current = clampedIndex < 0 ? 0 : clampedIndex;
		const next = (current + delta + flatItems.length) % flatItems.length;
		setActiveIndex(next);
		const nextItem = flatItems[next];
		if (nextItem) {
			itemRefs.current
				.get(nextItem.id)
				?.scrollIntoView?.({ block: "nearest" });
		}
	}

	function handleKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
		if (event.key === "Escape") {
			event.preventDefault();
			onClose();
			return;
		}
		if (event.key === "ArrowDown") {
			event.preventDefault();
			moveActive(1);
			return;
		}
		if (event.key === "ArrowUp") {
			event.preventDefault();
			moveActive(-1);
			return;
		}
		if (
			event.key === "Enter" &&
			!(event.target instanceof HTMLButtonElement)
		) {
			const activeItem =
				clampedIndex >= 0 ? flatItems[clampedIndex] : undefined;
			if (!activeItem) return;
			event.preventDefault();
			activeItem.onSelect();
		}
	}

	function handleScopeChange(next: ActiveQuickFindScope) {
		onModeChange(next);
		setActiveIndex(0);
		inputRef.current?.focus();
	}

	return (
		<form
			onSubmit={(event) => event.preventDefault()}
			onKeyDown={handleKeyDown}
			className="flex flex-col"
		>
			<QuickFindSearchHeader
				inputRef={inputRef}
				query={query}
				hasActiveText={hasActiveText}
				effectiveScope={effectiveScope}
				onQueryChange={(next) => {
					setQuery(next);
					setActiveIndex(0);
				}}
				onScopeChange={handleScopeChange}
			/>
			<QuickFindResultsList
				idPrefix={idPrefix}
				indexedGroups={indexedGroups}
				activeIndex={clampedIndex}
				effectiveScope={effectiveScope}
				itemRefs={itemRefs}
				onHoverIndex={setActiveIndex}
				onSwitchGlobal={() => handleScopeChange("global")}
			/>
			<QuickFindFooter />
		</form>
	);
}

/**
 * Zero-latency Quick Find dialog (`⌘K` global, `⌘F` in-text) mounted by
 * `ApplicationWorkspace`. Searches current text contents & notebook words,
 * Library texts & books, workspace commands, and theme presets.
 */
export function QuickFindDialog({
	onSelectMenuItem,
	onNavigate,
	onOpenCover,
}: {
	readonly onSelectMenuItem: (item: string) => void;
	readonly onNavigate: (subject: WorkspaceSubject) => void;
	readonly onOpenCover?: (subject: WorkspaceSubject) => void;
}) {
	const [mode, setMode] = useAtom(quickFindOpenAtom);
	const isOpen = mode !== "closed";

	function close() {
		setMode("closed");
	}

	function handleOpenChange(open: boolean) {
		if (!open) close();
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogContent
				instant
				showCloseButton={false}
				className="top-[18%] translate-y-0 gap-0 overflow-hidden border border-hairline bg-popover p-0 shadow-[var(--shadow-popover)] ring-0 sm:max-w-[34rem]"
			>
				<DialogHeader className="sr-only">
					<DialogTitle>Quick find</DialogTitle>
					<DialogDescription>
						Jump to a text, section, word, command, or theme.
					</DialogDescription>
				</DialogHeader>
				{isOpen ? (
					<QuickFindPanel
						mode={mode}
						onModeChange={setMode}
						onClose={close}
						onSelectMenuItem={onSelectMenuItem}
						onNavigate={onNavigate}
						onOpenCover={onOpenCover}
					/>
				) : null}
			</DialogContent>
		</Dialog>
	);
}
