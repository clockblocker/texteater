import { useAtom, useAtomSet, useAtomValue } from "@effect/atom-react";
import {
	NavMenu,
	NavMenuContent,
	NavMenuItem,
	NavMenuSeparator,
	NavMenuTrigger,
	Popover,
	PopoverContent,
	PopoverTrigger,
	THEME_PRESETS,
} from "lego";
import {
	ArrowLeftIcon,
	BookOpenIcon,
	CheckIcon,
	ChevronDownIcon,
	ChevronRightIcon,
	FolderOpenIcon,
	MenuIcon,
	PanelLeftIcon,
	PanelRightIcon,
	SearchIcon,
	SettingsIcon,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { HeadingControl } from "@/presentation/heading";
import {
	ReaderTypographyPopover,
	THEME_PRESET_META,
} from "@/workspace/reader-typography-popover";
import {
	activeScrollInspectorAtom,
	inspectorOpenAtom,
	quickFindOpenAtom,
	sidebarDrawerOpenAtom,
	sidebarOpenAtom,
} from "@/workspace/workspace-shell-atoms";
import { isDesktopSidebarViewport } from "@/workspace/workspace-sidebar";
import {
	type PaneChapterMenu,
	paneChapterMenuAtom,
	shellNavActionsAtom,
} from "./pane-header-meta";
import { LocationPopoverBody, type TrailCrumb } from "./pane-location-popover";
import type { MenuItem } from "./subject";

const BAR_ICON_BUTTON_BASE =
	"group/btn relative size-11 shrink-0 cursor-pointer touch-manipulation select-none text-ink-muted focus-visible:outline-none disabled:pointer-events-none disabled:cursor-default disabled:text-ink-faint/60 [@media(pointer:fine)]:size-8";

const BAR_ICON_BUTTON_CLASS = `inline-grid place-items-center ${BAR_ICON_BUTTON_BASE}`;

const BAR_ICON_PILL_CLASS =
	"grid size-7 place-items-center rounded-md transition-[background-color,color,scale] duration-150 ease-out group-active/btn:scale-[0.95] group-active/btn:bg-raised group-focus-visible/btn:ring-2 group-focus-visible/btn:ring-link/50 group-data-[popup-open]/btn:bg-raised group-data-[popup-open]/btn:text-ink [@media(hover:hover)_and_(pointer:fine)]:group-hover/btn:bg-raised [@media(hover:hover)_and_(pointer:fine)]:group-hover/btn:text-ink [&_svg]:size-4 [&_svg]:stroke-[1.75]";

function menuItemIcon(key: string) {
	if (key === "library") {
		return (
			<BookOpenIcon
				className="size-4 shrink-0 text-ink-muted"
				aria-hidden="true"
			/>
		);
	}
	if (key === "settings") {
		return (
			<SettingsIcon
				className="size-4 shrink-0 text-ink-muted"
				aria-hidden="true"
			/>
		);
	}
	return (
		<FolderOpenIcon
			className="size-4 shrink-0 text-ink-muted"
			aria-hidden="true"
		/>
	);
}

function DesktopTrail({
	crumbs,
	holding,
	scrolled,
	canOpenPopover,
	chapterMenu,
	onJumpToRung,
}: {
	readonly crumbs: readonly TrailCrumb[];
	readonly holding: boolean;
	readonly scrolled: boolean;
	readonly canOpenPopover: boolean;
	readonly chapterMenu: PaneChapterMenu | null;
	readonly onJumpToRung: (rungIndex: number) => void;
}) {
	const [open, setOpen] = useState(false);
	const ancestors = crumbs.slice(0, -1);
	const current = crumbs.at(-1);
	if (!current) return null;

	const quietAtTop = crumbs.length === 1 && !scrolled;
	const currentColor = holding
		? "text-link"
		: quietAtTop
			? "text-ink-muted"
			: "text-ink";

	return (
		<div className="flex min-w-0 flex-1 items-center gap-0.5">
			{ancestors.map((crumb, index) => (
				<span key={crumb.rungIndex} className="contents">
					{index > 0 ? (
						<span
							aria-hidden="true"
							className="inline-flex shrink-0 items-center text-ink-faint/70"
						>
							<span className="sr-only"> › </span>
							<ChevronRightIcon className="size-3 rtl:-scale-x-100" />
						</span>
					) : null}
					<button
						type="button"
						data-trail-crumb={crumb.rungIndex}
						onClick={() => onJumpToRung(crumb.rungIndex)}
						className="min-w-[3.25rem] max-w-[16rem] cursor-pointer truncate rounded-md px-1.5 py-1 text-[0.8125rem] leading-none font-[450] tracking-[-0.005em] text-ink-muted touch-manipulation select-none transition-[background-color,color,scale] duration-150 ease-out active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
					>
						<bdi>{crumb.node}</bdi>
					</button>
				</span>
			))}

			{ancestors.length > 0 ? (
				<span
					aria-hidden="true"
					className="inline-flex shrink-0 items-center text-ink-faint/70"
				>
					<span className="sr-only"> › </span>
					<ChevronRightIcon className="size-3 rtl:-scale-x-100" />
				</span>
			) : null}

			{canOpenPopover ? (
				<Popover open={open} onOpenChange={setOpen}>
					<PopoverTrigger
						render={
							<button
								type="button"
								data-location-trigger=""
								aria-label="Open navigation and parts"
								className={`inline-flex min-w-[6rem] max-w-[min(28rem,62%)] shrink-[0.25] cursor-pointer items-center gap-1 rounded-md px-1.5 py-1 text-[0.8125rem] leading-none font-[550] tracking-[-0.01em] tabular-nums touch-manipulation select-none transition-[background-color,color,scale] duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 data-[popup-open]:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised ${currentColor}`}
							/>
						}
					>
						<span className="min-w-0 truncate">
							<bdi>{current.node}</bdi>
						</span>
						<ChevronDownIcon
							className="size-3 shrink-0 text-ink-muted"
							aria-hidden="true"
						/>
					</PopoverTrigger>
					<PopoverContent align="start">
						<LocationPopoverBody
							crumbs={crumbs}
							chapterMenu={chapterMenu}
							onJumpToRung={onJumpToRung}
							onClose={() => setOpen(false)}
						/>
					</PopoverContent>
				</Popover>
			) : (
				<span
					className={`min-w-0 truncate px-1.5 text-[0.8125rem] leading-none font-[550] tracking-[-0.01em] tabular-nums transition-colors duration-150 ease-out ${currentColor}`}
				>
					<bdi>{current.node}</bdi>
				</span>
			)}
		</div>
	);
}

function MobileLocationTrigger({
	crumbs,
	holding,
	scrolled,
	canOpenPopover,
	chapterMenu,
	onJumpToRung,
}: {
	readonly crumbs: readonly TrailCrumb[];
	readonly holding: boolean;
	readonly scrolled: boolean;
	readonly canOpenPopover: boolean;
	readonly chapterMenu: PaneChapterMenu | null;
	readonly onJumpToRung: (rungIndex: number) => void;
}) {
	const [open, setOpen] = useState(false);
	const current = crumbs.at(-1);
	if (!current) return null;
	// Show 2-line parent/current stack when nested inside a Section (e.g. Video Book -> Part 1).
	const parent = crumbs.length >= 3 ? crumbs.at(-2) : null;
	const quietAtTop = crumbs.length === 1 && !scrolled;
	const currentColor = holding
		? "text-link"
		: quietAtTop
			? "text-ink-muted"
			: "text-ink";

	const labelContent = parent ? (
		<span className="flex min-w-0 max-w-full flex-col items-center justify-center leading-none">
			<span className="max-w-full truncate text-[0.65rem] leading-[1.15] font-normal text-ink-muted">
				<bdi>{parent.node}</bdi>
			</span>
			<span
				className={`inline-flex max-w-full items-center gap-0.5 text-[0.8125rem] leading-[1.15] font-[550] tracking-[-0.01em] tabular-nums ${currentColor}`}
			>
				<span className="min-w-0 truncate">
					<bdi>{current.node}</bdi>
				</span>
				{canOpenPopover ? (
					<ChevronDownIcon
						className="size-3 shrink-0 text-ink-muted"
						aria-hidden="true"
					/>
				) : null}
			</span>
		</span>
	) : (
		<span
			className={`inline-flex max-w-full items-center gap-1 text-[0.84375rem] leading-none font-[550] tracking-[-0.01em] tabular-nums ${currentColor}`}
		>
			<span className="min-w-0 truncate">
				<bdi>{current.node}</bdi>
			</span>
			{canOpenPopover ? (
				<ChevronDownIcon
					className="size-3 shrink-0 text-ink-muted"
					aria-hidden="true"
				/>
			) : null}
		</span>
	);

	return (
		<div className="flex min-w-0 flex-1 items-center justify-center">
			{canOpenPopover ? (
				<Popover open={open} onOpenChange={setOpen}>
					<PopoverTrigger
						render={
							<button
								type="button"
								data-location-trigger=""
								aria-label="Open navigation and parts"
								className="inline-flex h-8 max-w-full min-w-0 cursor-pointer items-center justify-center rounded-md px-2 touch-manipulation select-none transition-[background-color,scale] duration-150 ease-out active:scale-[0.98] active:bg-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 data-[popup-open]:bg-raised"
							/>
						}
					>
						{labelContent}
					</PopoverTrigger>
					<PopoverContent align="center">
						<LocationPopoverBody
							crumbs={crumbs}
							chapterMenu={chapterMenu}
							onJumpToRung={onJumpToRung}
							onClose={() => setOpen(false)}
						/>
					</PopoverContent>
				</Popover>
			) : (
				<div className="flex max-w-full min-w-0 items-center justify-center px-2">
					{labelContent}
				</div>
			)}
		</div>
	);
}

function AppNavMenuButton({
	menu,
	activeMenuItem,
	onSelectMenuItem,
}: {
	readonly menu: readonly MenuItem[];
	readonly activeMenuItem: string | null;
	readonly onSelectMenuItem: (item: string) => void;
}) {
	const shellActions = useAtomValue(shellNavActionsAtom);
	const hasMenuItems = menu.length > 0;
	if (!hasMenuItems && !shellActions) return null;

	return (
		<NavMenu>
			<NavMenuTrigger
				render={
					<button
						type="button"
						data-heading-chrome="menu"
						aria-label="Menu"
						title="Menu"
						className={BAR_ICON_BUTTON_CLASS}
					/>
				}
			>
				<span className={BAR_ICON_PILL_CLASS}>
					<MenuIcon aria-hidden="true" />
				</span>
			</NavMenuTrigger>
			<NavMenuContent align="end">
				{menu.map((item) => {
					const active = activeMenuItem === item.key;
					return (
						<NavMenuItem
							key={item.key}
							onClick={() => onSelectMenuItem(item.key)}
						>
							{menuItemIcon(item.key)}
							<span className="min-w-0 flex-1 truncate">
								{item.label}
							</span>
							{active ? (
								<CheckIcon
									className="size-3.5 shrink-0 text-link"
									aria-hidden="true"
								/>
							) : null}
						</NavMenuItem>
					);
				})}

				{shellActions ? (
					<>
						{hasMenuItems ? <NavMenuSeparator /> : null}
						<div className="px-2.5 pt-1 pb-0.5 text-[0.6875rem] font-medium text-ink-faint select-none">
							Theme
						</div>
						{THEME_PRESETS.map((preset) => {
							const meta = THEME_PRESET_META[preset];
							const active =
								shellActions.resolvedPreset === preset;
							return (
								<NavMenuItem
									key={preset}
									onClick={() =>
										shellActions.setPreset(preset)
									}
								>
									<span
										aria-hidden="true"
										className="size-3.5 shrink-0 rounded-full"
										style={{
											backgroundColor: meta.paper,
											boxShadow: `inset 0 0 0 1px ${meta.ring}`,
										}}
									/>
									<span className="min-w-0 flex-1">
										{meta.label}
									</span>
									{active ? (
										<CheckIcon
											className="size-3.5 shrink-0 text-link"
											aria-hidden="true"
										/>
									) : null}
								</NavMenuItem>
							);
						})}
					</>
				) : null}
			</NavMenuContent>
		</NavMenu>
	);
}

function SidebarToggleButton() {
	const [desktopOpen, setDesktopOpen] = useAtom(sidebarOpenAtom);
	const [drawerOpen, setDrawerOpen] = useAtom(sidebarDrawerOpenAtom);

	function handleToggle() {
		if (isDesktopSidebarViewport()) {
			setDesktopOpen(!desktopOpen);
			return;
		}
		setDrawerOpen(!drawerOpen);
	}

	return (
		<button
			type="button"
			data-heading-chrome="sidebar"
			aria-label="Toggle sidebar"
			title="Toggle sidebar ([)"
			onClick={handleToggle}
			className={BAR_ICON_BUTTON_CLASS}
		>
			<span className={BAR_ICON_PILL_CLASS}>
				<PanelLeftIcon aria-hidden="true" />
			</span>
		</button>
	);
}

function InspectorToggleButton() {
	const [inspectorOpen, setInspectorOpen] = useAtom(inspectorOpenAtom);
	return (
		<button
			type="button"
			data-heading-chrome="inspector"
			aria-label="Toggle inspector"
			aria-pressed={inspectorOpen}
			title="Toggle inspector (])"
			onClick={() => setInspectorOpen(!inspectorOpen)}
			className={`hidden items-center justify-center min-[75rem]:inline-flex ${BAR_ICON_BUTTON_BASE}`}
		>
			<span
				className={`${BAR_ICON_PILL_CLASS} ${
					inspectorOpen ? "bg-[var(--surface-selected)] text-ink" : ""
				}`}
			>
				<PanelRightIcon aria-hidden="true" />
			</span>
		</button>
	);
}

/**
 * Unified single-row navigation header for the Rooted Pane (both mobile & desktop):
 * - Sidebar toggle + `[←]` Back at inline-start
 * - Clean interactive Location Trail in center
 * - Quick Find, `Aa` reading appearance (in a text), Inspector toggle (desktop), and `[≡]` App Menu.
 */
const WIDE_BAR_BREAKPOINT_PX = 640;

export function RootedNavBar({
	back,
	trail,
	menu,
	activeMenuItem,
	holding,
	scrolled,
	isReading = false,
	onJumpToRung,
	onSelectMenuItem,
}: {
	readonly back: HeadingControl | null;
	readonly trail: readonly ReactNode[];
	readonly menu: readonly MenuItem[];
	readonly activeMenuItem: string | null;
	readonly holding: boolean;
	readonly scrolled: boolean;
	readonly isReading?: boolean;
	readonly onJumpToRung: (rungIndex: number) => void;
	readonly onSelectMenuItem: (item: string) => void;
}) {
	const barRef = useRef<HTMLDivElement>(null);
	const [isWide, setIsWide] = useState(() =>
		typeof window === "undefined"
			? true
			: window.innerWidth >= WIDE_BAR_BREAKPOINT_PX,
	);
	useEffect(() => {
		const el = barRef.current;
		if (!el) return;
		const update = (width: number) => {
			if (width > 0) setIsWide(width >= WIDE_BAR_BREAKPOINT_PX);
		};
		update(el.getBoundingClientRect().width);
		if (typeof ResizeObserver === "undefined") return;
		const observer = new ResizeObserver((entries) => {
			const entry = entries[0];
			if (entry) update(entry.contentRect.width);
		});
		observer.observe(el);
		return () => observer.disconnect();
	}, []);

	const chapterMenu = useAtomValue(paneChapterMenuAtom);
	const activeScroll = useAtomValue(activeScrollInspectorAtom);
	const setQuickFind = useAtomSet(quickFindOpenAtom);
	const showTypography = isReading || activeScroll !== null;
	const allCrumbs: TrailCrumb[] = trail.map((node, rungIndex) => ({
		rungIndex,
		node,
	}));
	// Drop the redundant "Menu" prefix once the reader is inside a Menu Item or deeper.
	const visibleCrumbs = allCrumbs.length > 1 ? allCrumbs.slice(1) : allCrumbs;
	const hasChapterParts =
		chapterMenu !== null && chapterMenu.parts.length > 1;
	const canOpenPopover = visibleCrumbs.length > 1 || hasChapterParts;

	return (
		<div
			ref={barRef}
			className="relative flex size-full items-center gap-0.5 px-1 @min-[40rem]:gap-1 @min-[40rem]:px-2"
		>
			<SidebarToggleButton />

			{back ? (
				<button
					type="button"
					data-heading-chrome="back"
					disabled={!back.enabled}
					aria-label={back.label}
					title={back.label}
					onClick={back.onPress}
					className={BAR_ICON_BUTTON_CLASS}
				>
					<span className={BAR_ICON_PILL_CLASS}>
						<ArrowLeftIcon
							aria-hidden="true"
							className="-translate-x-px rtl:translate-x-px rtl:-scale-x-100"
						/>
					</span>
				</button>
			) : null}

			<nav
				aria-label="Trail"
				className="flex min-w-0 flex-1 items-center"
			>
				{isWide ? (
					<DesktopTrail
						crumbs={visibleCrumbs}
						holding={holding}
						scrolled={scrolled}
						canOpenPopover={canOpenPopover}
						chapterMenu={chapterMenu}
						onJumpToRung={onJumpToRung}
					/>
				) : (
					<MobileLocationTrigger
						crumbs={visibleCrumbs}
						holding={holding}
						scrolled={scrolled}
						canOpenPopover={canOpenPopover}
						chapterMenu={chapterMenu}
						onJumpToRung={onJumpToRung}
					/>
				)}
			</nav>

			<div className="flex shrink-0 items-center">
				<button
					type="button"
					data-heading-chrome="quick-find"
					aria-label="Quick find"
					title="Quick find (⌘K)"
					onClick={() => setQuickFind("global")}
					className={BAR_ICON_BUTTON_CLASS}
				>
					<span className={BAR_ICON_PILL_CLASS}>
						<SearchIcon aria-hidden="true" />
					</span>
				</button>
				{showTypography ? (
					<ReaderTypographyPopover
						triggerClassName={BAR_ICON_BUTTON_CLASS}
						pillClassName={BAR_ICON_PILL_CLASS}
					/>
				) : null}
				<InspectorToggleButton />
				<AppNavMenuButton
					menu={menu}
					activeMenuItem={activeMenuItem}
					onSelectMenuItem={onSelectMenuItem}
				/>
			</div>
		</div>
	);
}
