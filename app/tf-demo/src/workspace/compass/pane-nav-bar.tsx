import { useAtomValue } from "@effect/atom-react";
import {
	NavMenu,
	NavMenuContent,
	NavMenuGroup,
	NavMenuGroupLabel,
	NavMenuItem,
	NavMenuSeparator,
	NavMenuTrigger,
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "lego";
import {
	ArrowLeftIcon,
	BookOpenIcon,
	CheckIcon,
	ChevronDownIcon,
	ChevronRightIcon,
	FlaskConicalIcon,
	FolderOpenIcon,
	MenuIcon,
	MoonIcon,
	SettingsIcon,
	SunIcon,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { HeadingControl } from "@/presentation/heading";
import {
	type PaneChapterMenu,
	paneChapterMenuAtom,
	shellNavActionsAtom,
} from "./pane-header-meta";
import type { MenuItem } from "./subject";

type TrailCrumb = {
	readonly rungIndex: number;
	readonly node: ReactNode;
};

const BAR_ICON_BUTTON_CLASS =
	"group/btn relative inline-grid size-11 shrink-0 -my-1 place-items-center touch-manipulation select-none text-ink-muted focus-visible:outline-none disabled:pointer-events-none disabled:text-ink-faint/60 [@media(pointer:fine)]:size-8";

const BAR_ICON_PILL_CLASS =
	"grid size-7 place-items-center rounded-md transition-[background-color,color,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-active/btn:scale-[0.95] group-active/btn:bg-raised group-focus-visible/btn:ring-2 group-focus-visible/btn:ring-link/50 group-data-[popup-open]/btn:bg-raised group-data-[popup-open]/btn:text-ink [@media(hover:hover)_and_(pointer:fine)]:group-hover/btn:bg-raised [@media(hover:hover)_and_(pointer:fine)]:group-hover/btn:text-ink [&_svg]:size-4 [&_svg]:stroke-[1.75]";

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

function LocationPopoverBody({
	crumbs,
	chapterMenu,
	onJumpToRung,
	onClose,
}: {
	readonly crumbs: readonly TrailCrumb[];
	readonly chapterMenu: PaneChapterMenu | null;
	readonly onJumpToRung: (rungIndex: number) => void;
	readonly onClose: () => void;
}) {
	const hasParts = chapterMenu !== null && chapterMenu.parts.length > 1;
	// When the Parts list below already shows the current part, avoid repeating it in the trail above.
	const trailRows = hasParts ? crumbs.slice(0, -1) : crumbs;
	const hasTrailRows = trailRows.length > 0;
	return (
		<div className="flex flex-col gap-0.5">
			{hasTrailRows ? (
				<div className="flex flex-col gap-0.5">
					{trailRows.map((crumb, index) => {
						const isCurrent =
							!hasParts && index === trailRows.length - 1;
						return (
							<button
								key={crumb.rungIndex}
								type="button"
								aria-current={isCurrent ? "page" : undefined}
								disabled={isCurrent}
								onClick={() => {
									onJumpToRung(crumb.rungIndex);
									onClose();
								}}
								className={`flex min-h-9 w-full touch-manipulation select-none items-start gap-2 rounded-lg px-2.5 py-1.5 text-start text-[0.8125rem] leading-[1.3] transition-[background-color,color,scale] duration-120 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:items-center ${
									isCurrent
										? "bg-raised/75 font-[550] text-ink"
										: "cursor-pointer text-ink-muted active:scale-[0.98] active:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
								}`}
							>
								<span
									className={`mt-1.5 size-1.5 shrink-0 rounded-full [@media(pointer:coarse)]:mt-0 ${
										isCurrent
											? "bg-link"
											: "bg-ink-faint/40"
									}`}
									aria-hidden="true"
								/>
								<span className="line-clamp-2 min-w-0 flex-1">
									<bdi>{crumb.node}</bdi>
								</span>
							</button>
						);
					})}
				</div>
			) : null}

			{hasParts ? (
				<>
					{hasTrailRows ? (
						<div className="-mx-0.5 my-1 h-px bg-hairline" />
					) : null}
					<div className="px-2.5 pt-1 pb-0.5 font-mono text-[0.625rem] font-semibold tracking-[0.1em] text-ink-faint uppercase select-none">
						Parts ({chapterMenu.parts.length})
					</div>
					<div className="flex max-h-60 flex-col gap-0.5 overflow-y-auto overscroll-contain">
						{chapterMenu.parts.map((part) => {
							const active =
								part.scrollId === chapterMenu.currentScrollId;
							return (
								<button
									key={part.scrollId}
									type="button"
									aria-current={active ? "page" : undefined}
									disabled={active}
									onClick={() => {
										chapterMenu.onSelectPart(part);
										onClose();
									}}
									className={`flex min-h-9 w-full touch-manipulation select-none items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-start text-[0.8125rem] leading-[1.3] tabular-nums transition-[background-color,color,scale] duration-120 [@media(pointer:coarse)]:min-h-11 ${
										active
											? "bg-raised/75 font-[550] text-ink"
											: "cursor-pointer text-ink-muted active:scale-[0.98] active:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
									}`}
								>
									<span className="min-w-0 truncate">
										<bdi>{part.title}</bdi>
									</span>
									{active ? (
										<CheckIcon
											className="size-3.5 shrink-0 text-link"
											aria-hidden="true"
										/>
									) : null}
								</button>
							);
						})}
					</div>
				</>
			) : null}
		</div>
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
						className="min-w-[3.25rem] max-w-[16rem] cursor-pointer truncate rounded-md px-1.5 py-1 text-[0.8125rem] leading-none font-[450] tracking-[-0.005em] text-ink-muted touch-manipulation select-none transition-[background-color,color,scale] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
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
								className={`inline-flex min-w-[6rem] max-w-[min(28rem,62%)] shrink-[0.25] cursor-pointer items-center gap-1 rounded-md px-1.5 py-1 text-[0.8125rem] leading-none font-[550] tracking-[-0.01em] tabular-nums touch-manipulation select-none transition-[background-color,color,scale] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 data-[popup-open]:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised ${currentColor}`}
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
					className={`min-w-0 truncate px-1.5 text-[0.8125rem] leading-none font-[550] tracking-[-0.01em] tabular-nums transition-colors duration-150 ${currentColor}`}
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
								className="inline-flex h-8 max-w-full min-w-0 cursor-pointer items-center justify-center rounded-md px-2 touch-manipulation select-none transition-[background-color,scale] duration-150 active:scale-[0.98] active:bg-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 data-[popup-open]:bg-raised"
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
						<NavMenuItem onClick={shellActions.toggleTheme}>
							{shellActions.isDark ? (
								<SunIcon
									className="size-4 shrink-0 text-ink-muted"
									aria-hidden="true"
								/>
							) : (
								<MoonIcon
									className="size-4 shrink-0 text-ink-muted"
									aria-hidden="true"
								/>
							)}
							<span className="min-w-0 flex-1">
								{shellActions.isDark
									? "Light mode"
									: "Dark mode"}
							</span>
						</NavMenuItem>
					</>
				) : null}

				{shellActions?.openPlayground ? (
					<>
						<NavMenuSeparator />
						<NavMenuGroup>
							<NavMenuGroupLabel>Developer</NavMenuGroupLabel>
							<NavMenuItem onClick={shellActions.openPlayground}>
								<FlaskConicalIcon
									className="size-4 shrink-0 text-ink-muted"
									aria-hidden="true"
								/>
								<span className="min-w-0 flex-1">
									Playground
								</span>
							</NavMenuItem>
						</NavMenuGroup>
					</>
				) : null}
			</NavMenuContent>
		</NavMenu>
	);
}

/**
 * Unified single-row navigation header for Rooted Panes (both mobile & desktop):
 * - `[←]` Back at inline-start (44×44 coarse hit target, RTL-mirrored)
 * - Clean interactive Location Trail in center (no redundant `MENU ›` prefix;
 *   desktop shows clickable crumbs with current-title priority; mobile shows a
 *   compact 1- or 2-line title trigger that opens the ancestor + chapters popover)
 * - `[≡]` App Menu at inline-end (Library, Settings, Dark mode, DEV Playground).
 */
const WIDE_BAR_BREAKPOINT_PX = 640;

export function RootedNavBar({
	back,
	trail,
	menu,
	activeMenuItem,
	holding,
	scrolled,
	onJumpToRung,
	onSelectMenuItem,
}: {
	readonly back: HeadingControl | null;
	readonly trail: readonly ReactNode[];
	readonly menu: readonly MenuItem[];
	readonly activeMenuItem: string | null;
	readonly holding: boolean;
	readonly scrolled: boolean;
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

			<AppNavMenuButton
				menu={menu}
				activeMenuItem={activeMenuItem}
				onSelectMenuItem={onSelectMenuItem}
			/>
		</div>
	);
}
