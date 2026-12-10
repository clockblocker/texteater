import { convexQuery } from "@convex-dev/react-query";
import { useAtom, useAtomSet, useAtomValue } from "@effect/atom-react";
import { useQuery } from "@tanstack/react-query";
import { CircularProgress, THEME_PRESETS, useTheme } from "lego";
import {
	BookOpenIcon,
	LayersIcon,
	PanelLeftCloseIcon,
	SearchIcon,
	SettingsIcon,
	XIcon,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import {
	type CodexEntry,
	cleanChapterTitle,
	entryTarget,
	splitBookTitleByline,
	splitYoutubeBookHeading,
} from "@/views/codex-entries";
import { centerInScroller } from "@/views/scroll-prose-list";
import { useDeckReducedMotion } from "@/workspace/motion/reduced-motion";
import { api } from "../../convex/_generated/api";
import { LENSES, LIBRARY, SETTINGS } from "./application-menu";
import { paneChapterMenuAtom } from "./compass/pane-header-atoms";
import {
	DRAWER_ENTER,
	DRAWER_EXIT,
	DRAWER_SCRIM,
	motionOf,
	RAIL_CONTENT,
	RAIL_REDUCED,
} from "./motion/motion-spec";
import { THEME_PRESET_META } from "./reader-typography-popover";
import { SidebarGrammarSection } from "./sidebar-grammar-section";
import {
	activeScrollInspectorAtom,
	activeScrollProgressAtom,
	quickFindOpenAtom,
	sidebarDrawerOpenAtom,
	sidebarOpenAtom,
} from "./workspace-shell-atoms";
import {
	type WorkspaceSubject,
	workspaceSubjectFor,
	workspaceSubjectKey,
} from "./workspace-subject";

const DESKTOP_SIDEBAR_QUERY = "(min-width: 1024px)";
const MAX_READING_ITEMS = 5;

const ROW_BASE_CLASS =
	"flex min-h-8 w-full cursor-pointer touch-manipulation items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-start text-[0.8125rem] leading-[1.3] transition-[background-color,color,scale] duration-150 ease-out select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 active:scale-[0.985] [@media(pointer:coarse)]:min-h-10";

const ROW_ACTIVE_CLASS = "bg-surface-sidebar-active font-medium text-ink";
const ROW_IDLE_CLASS =
	"text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--surface-hover)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink";

const HEADER_ICON_BUTTON_CLASS =
	"grid size-7 shrink-0 cursor-pointer touch-manipulation place-items-center rounded-md text-ink-muted transition-[background-color,color,scale] duration-150 ease-out select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 active:scale-[0.95] active:bg-[var(--surface-hover)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--surface-hover)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink [&_svg]:size-4 [&_svg]:stroke-[1.75]";

/** Whether the viewport is wide enough (`>= 1024px`) for the persistent desktop rail. */
export function isDesktopSidebarViewport(): boolean {
	return (
		typeof window !== "undefined" &&
		window.matchMedia(DESKTOP_SIDEBAR_QUERY).matches
	);
}

function sidebarEntryTitle(entry: CodexEntry): string {
	const rawTitle = entry.kind === "Section" ? entry.title : entry.preview;
	if (entry.shelf) {
		return splitBookTitleByline(rawTitle).primary;
	}
	if (entry.mediaKind === "youtube" && entry.channelTitle) {
		return splitYoutubeBookHeading(rawTitle, entry.channelTitle).heading;
	}
	return rawTitle;
}

function escapeSelectorValue(value: string): string {
	if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
		return CSS.escape(value);
	}
	return value.replaceAll('"', '\\"');
}

function scrollToSentence(sentenceId: string): void {
	const escaped = escapeSelectorValue(sentenceId);
	const element =
		document.querySelector<HTMLElement>(
			`[data-form="ground"] [data-scroll-heading="${escaped}"]`,
		) ??
		document.querySelector<HTMLElement>(
			`[data-form="ground"] [data-sentence="${escaped}"]`,
		) ??
		document.querySelector<HTMLElement>(`[data-sentence="${escaped}"]`);
	if (element) centerInScroller(element);
}

function SectionHeading({ children }: { readonly children: string }) {
	return (
		<h2 className="mb-1 px-2.5 text-[0.6875rem] font-medium tracking-[0.04em] text-ink-faint select-none">
			{children}
		</h2>
	);
}

function SidebarHeader({
	isDrawer,
	onQuickFind,
	onCollapse,
}: {
	readonly isDrawer: boolean;
	readonly onQuickFind: () => void;
	readonly onCollapse: () => void;
}) {
	return (
		<div className="flex h-[2.75rem] shrink-0 items-center justify-between gap-2 px-3">
			<span className="truncate text-[0.8125rem] font-semibold tracking-[-0.015em] text-ink-soft select-none">
				Textfresser
			</span>
			<div className="flex items-center gap-0.5">
				<button
					type="button"
					aria-label="Quick find"
					title="Quick find (⌘K)"
					onClick={onQuickFind}
					className={HEADER_ICON_BUTTON_CLASS}
				>
					<SearchIcon aria-hidden="true" />
				</button>
				<button
					type="button"
					aria-label={isDrawer ? "Close sidebar" : "Collapse sidebar"}
					title={isDrawer ? "Close sidebar" : "Collapse sidebar ([)"}
					onClick={onCollapse}
					className={HEADER_ICON_BUTTON_CLASS}
				>
					{isDrawer ? (
						<XIcon aria-hidden="true" />
					) : (
						<PanelLeftCloseIcon aria-hidden="true" />
					)}
				</button>
			</div>
		</div>
	);
}

function SidebarPrimaryNav({
	activeMenuItem,
	isAtMenuItemRoot,
	onSelectMenuItem,
}: {
	readonly activeMenuItem: string | null;
	readonly isAtMenuItemRoot: boolean;
	readonly onSelectMenuItem: (item: string) => void;
}) {
	const libraryActive = isAtMenuItemRoot && activeMenuItem === LIBRARY;
	const lensesActive = isAtMenuItemRoot && activeMenuItem === LENSES;
	const settingsActive = isAtMenuItemRoot && activeMenuItem === SETTINGS;

	return (
		<nav aria-label="Primary" className="flex flex-col gap-0.5">
			<button
				type="button"
				aria-current={libraryActive ? "page" : undefined}
				onClick={() => onSelectMenuItem(LIBRARY)}
				className={`${ROW_BASE_CLASS} ${libraryActive ? ROW_ACTIVE_CLASS : ROW_IDLE_CLASS}`}
			>
				<BookOpenIcon
					className="size-4 shrink-0 stroke-[1.75] text-ink-muted"
					aria-hidden="true"
				/>
				<span className="min-w-0 truncate">Library</span>
			</button>
			<button
				type="button"
				aria-current={lensesActive ? "page" : undefined}
				onClick={() => onSelectMenuItem(LENSES)}
				className={`${ROW_BASE_CLASS} ${lensesActive ? ROW_ACTIVE_CLASS : ROW_IDLE_CLASS}`}
			>
				<LayersIcon
					className="size-4 shrink-0 stroke-[1.75] text-ink-muted"
					aria-hidden="true"
				/>
				<span className="min-w-0 truncate">Lenses</span>
			</button>
			<button
				type="button"
				aria-current={settingsActive ? "page" : undefined}
				onClick={() => onSelectMenuItem(SETTINGS)}
				className={`${ROW_BASE_CLASS} ${settingsActive ? ROW_ACTIVE_CLASS : ROW_IDLE_CLASS}`}
			>
				<SettingsIcon
					className="size-4 shrink-0 stroke-[1.75] text-ink-muted"
					aria-hidden="true"
				/>
				<span className="min-w-0 truncate">Settings</span>
			</button>
		</nav>
	);
}

function SidebarReadingSection({
	entries,
	activeGroundSubjectKey,
	activeLineSubjectKeys,
	scrollProgress,
	onNavigate,
}: {
	readonly entries: readonly CodexEntry[];
	readonly activeGroundSubjectKey: string | null;
	readonly activeLineSubjectKeys: ReadonlySet<string>;
	readonly scrollProgress: number | null;
	readonly onNavigate: (subject: WorkspaceSubject) => void;
}) {
	if (entries.length === 0) return null;

	return (
		<section aria-label="Reading" className="flex flex-col">
			<SectionHeading>Reading</SectionHeading>
			<ul className="flex flex-col gap-0.5">
				{entries.map((entry) => {
					const subject = workspaceSubjectFor(entryTarget(entry));
					const key = workspaceSubjectKey(subject);
					const isExactActive = key === activeGroundSubjectKey;
					const isLineActive =
						isExactActive || activeLineSubjectKeys.has(key);
					const showRing = isExactActive && scrollProgress !== null;
					const progressPct = showRing
						? Math.round(
								Math.min(1, Math.max(0, scrollProgress)) * 100,
							)
						: 0;

					return (
						<li key={key}>
							<button
								type="button"
								aria-current={
									isExactActive ? "page" : undefined
								}
								onClick={() => onNavigate(subject)}
								className={`${ROW_BASE_CLASS} ${isLineActive ? ROW_ACTIVE_CLASS : ROW_IDLE_CLASS}`}
							>
								<span className="grid size-4 shrink-0 place-items-center">
									{showRing ? (
										<CircularProgress
											value={progressPct}
											max={100}
											size={14}
											label="Reading progress"
										/>
									) : (
										<span
											aria-hidden="true"
											className={`size-1.5 rounded-full ${
												isLineActive
													? "bg-primary"
													: "bg-link/70"
											}`}
										/>
									)}
								</span>
								<span className="min-w-0 flex-1 truncate">
									<bdi>{sidebarEntryTitle(entry)}</bdi>
								</span>
							</button>
						</li>
					);
				})}
			</ul>
		</section>
	);
}

function SidebarContentsSection({
	onCloseDrawer,
}: {
	readonly onCloseDrawer: () => void;
}) {
	const chapterMenu = useAtomValue(paneChapterMenuAtom);
	const activeScroll = useAtomValue(activeScrollInspectorAtom);
	const hasParts = chapterMenu !== null && chapterMenu.parts.length > 1;
	const headings = activeScroll?.headings ?? [];
	const hasHeadings = headings.length > 0;

	if (!hasParts && !hasHeadings) return null;

	return (
		<section aria-label="Contents" className="flex flex-col">
			<SectionHeading>Contents</SectionHeading>
			{hasParts ? (
				<ul className="flex flex-col gap-0.5">
					{chapterMenu.parts.map((part) => {
						const active =
							part.scrollId === chapterMenu.currentScrollId;
						return (
							<li key={part.scrollId}>
								<button
									type="button"
									aria-current={active ? "page" : undefined}
									onClick={() => {
										if (!active) {
											chapterMenu.onSelectPart(part);
										}
										onCloseDrawer();
									}}
									className={`${ROW_BASE_CLASS} ${active ? ROW_ACTIVE_CLASS : ROW_IDLE_CLASS}`}
								>
									<span className="min-w-0 flex-1 truncate">
										<bdi>
											{cleanChapterTitle(part.title)}
										</bdi>
									</span>
								</button>
							</li>
						);
					})}
				</ul>
			) : null}

			{!hasParts && hasHeadings ? (
				<ul className="flex flex-col gap-0.5">
					{headings.map((heading) => (
						<li key={heading.sentenceId}>
							<button
								type="button"
								onClick={() => {
									scrollToSentence(heading.sentenceId);
									onCloseDrawer();
								}}
								className={`${ROW_BASE_CLASS} ${ROW_IDLE_CLASS}`}
							>
								<span className="min-w-0 flex-1 truncate">
									<bdi>{heading.text}</bdi>
								</span>
							</button>
						</li>
					))}
				</ul>
			) : null}
		</section>
	);
}

function SidebarThemeFooter() {
	const { resolvedPreset, setPreset } = useTheme();
	return (
		<div
			className="mt-auto flex shrink-0 items-center justify-between gap-2 px-3.5 pt-3"
			style={{
				paddingBlockEnd: "max(0.75rem, var(--safe-area-bottom, 0px))",
			}}
		>
			<span className="text-[0.6875rem] font-medium text-ink-faint select-none">
				Theme
			</span>
			<fieldset
				aria-label="Theme"
				className="m-0 flex items-center gap-2 border-0 p-0"
			>
				{THEME_PRESETS.map((preset) => {
					const meta = THEME_PRESET_META[preset];
					const active = resolvedPreset === preset;
					return (
						<button
							key={preset}
							type="button"
							aria-label={meta.label}
							aria-pressed={active}
							title={meta.label}
							onClick={() => setPreset(preset)}
							className={`size-4 cursor-pointer touch-manipulation rounded-full transition-[opacity,scale] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/60 active:scale-[0.95] ${
								active
									? "ring-2 ring-primary ring-offset-2 ring-offset-[var(--sidebar)]"
									: "opacity-85 [@media(hover:hover)_and_(pointer:fine)]:hover:opacity-100"
							}`}
							style={{
								backgroundColor: meta.paper,
								boxShadow: `inset 0 0 0 1px ${meta.ring}`,
							}}
						/>
					);
				})}
			</fieldset>
		</div>
	);
}

function SidebarBody({
	isDrawer,
	activeMenuItem,
	isAtMenuItemRoot,
	activeGroundSubjectKey,
	activeLineSubjectKeys,
	readingEntries,
	scrollProgress,
	onSelectMenuItem,
	onNavigate,
	onQuickFind,
	onCollapse,
	onCloseDrawer,
}: {
	readonly isDrawer: boolean;
	readonly activeMenuItem: string | null;
	readonly isAtMenuItemRoot: boolean;
	readonly activeGroundSubjectKey: string | null;
	readonly activeLineSubjectKeys: ReadonlySet<string>;
	readonly readingEntries: readonly CodexEntry[];
	readonly scrollProgress: number | null;
	readonly onSelectMenuItem: (item: string) => void;
	readonly onNavigate: (subject: WorkspaceSubject) => void;
	readonly onQuickFind: () => void;
	readonly onCollapse: () => void;
	readonly onCloseDrawer: () => void;
}) {
	return (
		<div className="flex h-full w-[236px] shrink-0 flex-col bg-[var(--sidebar)] text-ink">
			<SidebarHeader
				isDrawer={isDrawer}
				onQuickFind={onQuickFind}
				onCollapse={onCollapse}
			/>
			<div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-2 pt-2 pb-4">
				<SidebarPrimaryNav
					activeMenuItem={activeMenuItem}
					isAtMenuItemRoot={isAtMenuItemRoot}
					onSelectMenuItem={onSelectMenuItem}
				/>
				<SidebarReadingSection
					entries={readingEntries}
					activeGroundSubjectKey={activeGroundSubjectKey}
					activeLineSubjectKeys={activeLineSubjectKeys}
					scrollProgress={scrollProgress}
					onNavigate={onNavigate}
				/>
				<SidebarGrammarSection onNavigate={onNavigate} />
				<SidebarContentsSection onCloseDrawer={onCloseDrawer} />
			</div>
			<SidebarThemeFooter />
		</div>
	);
}

/**
 * Calm Things-inspired left navigation rail (`236px`):
 * - Desktop (`>= 1024px`): collapsible rail beside the Compass pane.
 * - Mobile (`< 1024px`): overlay drawer with scrim, capture-phase Escape, and
 *   auto-close on navigation.
 */
export function WorkspaceSidebar({
	activeMenuItem,
	isAtMenuItemRoot,
	activeGroundSubjectKey,
	activeLineSubjectKeys,
	onSelectMenuItem,
	onNavigate,
}: {
	readonly activeMenuItem: string | null;
	readonly isAtMenuItemRoot: boolean;
	readonly activeGroundSubjectKey: string | null;
	readonly activeLineSubjectKeys: ReadonlySet<string>;
	readonly onSelectMenuItem: (item: string) => void;
	readonly onNavigate: (subject: WorkspaceSubject) => void;
}) {
	const visitorId = useAnonymousVisitorId();
	const [desktopOpen, setDesktopOpen] = useAtom(sidebarOpenAtom);
	const [drawerOpen, setDrawerOpen] = useAtom(sidebarDrawerOpenAtom);
	const setQuickFind = useAtomSet(quickFindOpenAtom);
	const scrollProgress = useAtomValue(activeScrollProgressAtom);
	const reduce = useDeckReducedMotion();

	const libraryQuery = useQuery(convexQuery(api.library.list, { visitorId }));
	const readingEntries =
		libraryQuery.data
			?.filter((entry) => entry.status === "InProgress" && !entry.fixture)
			.slice(0, MAX_READING_ITEMS) ?? [];

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- closes mobile sidebar drawer on capture-phase Escape before workspace listeners handle it
	useEffect(() => {
		if (!drawerOpen) return;
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;
			event.preventDefault();
			event.stopPropagation();
			setDrawerOpen(false);
		};
		window.addEventListener("keydown", onKeyDown, { capture: true });
		return () =>
			window.removeEventListener("keydown", onKeyDown, {
				capture: true,
			});
	}, [drawerOpen, setDrawerOpen]);

	const closeDrawer = () => setDrawerOpen(false);
	const handleSelectMenuItem = (item: string) => {
		onSelectMenuItem(item);
		setDrawerOpen(false);
	};
	const handleNavigate = (subject: WorkspaceSubject) => {
		onNavigate(subject);
		setDrawerOpen(false);
	};
	const handleQuickFind = () => {
		setDrawerOpen(false);
		setQuickFind("global");
	};

	const railTransition = motionOf(reduce ? RAIL_REDUCED : RAIL_CONTENT);
	const scrimTransition = motionOf(reduce ? RAIL_REDUCED : DRAWER_SCRIM);
	const drawerEnter = motionOf(reduce ? RAIL_REDUCED : DRAWER_ENTER);
	const drawerExit = motionOf(reduce ? RAIL_REDUCED : DRAWER_EXIT);
	const isRtl =
		typeof document !== "undefined" &&
		document.documentElement.dir === "rtl";
	const railOpen = { transform: "translateX(0px)", opacity: 1 };
	const railClosed = reduce
		? { transform: "translateX(0px)", opacity: 0 }
		: {
				transform: isRtl ? "translateX(6px)" : "translateX(-6px)",
				opacity: 0,
			};
	const drawerOffscreenTransform = reduce
		? "translateX(0%)"
		: isRtl
			? "translateX(100%)"
			: "translateX(-100%)";
	const drawerInitial = {
		transform: drawerOffscreenTransform,
		opacity: reduce ? 0 : 1,
	};

	return (
		<>
			{/* Desktop collapsible left rail (>= 1024px): 0ms column snap, GPU inner glide */}
			<aside
				aria-label="Sidebar"
				data-slot="workspace-sidebar"
				inert={!desktopOpen || undefined}
				aria-hidden={!desktopOpen || undefined}
				className={`hidden h-full shrink-0 overflow-hidden bg-[var(--sidebar)] lg:flex ${
					desktopOpen
						? "w-[236px] border-e border-hairline"
						: "w-0 border-e-0"
				}`}
			>
				<motion.div
					initial={false}
					animate={desktopOpen ? railOpen : railClosed}
					transition={railTransition}
					className="flex h-full w-[236px] shrink-0"
				>
					<SidebarBody
						isDrawer={false}
						activeMenuItem={activeMenuItem}
						isAtMenuItemRoot={isAtMenuItemRoot}
						activeGroundSubjectKey={activeGroundSubjectKey}
						activeLineSubjectKeys={activeLineSubjectKeys}
						readingEntries={readingEntries}
						scrollProgress={scrollProgress}
						onSelectMenuItem={handleSelectMenuItem}
						onNavigate={handleNavigate}
						onQuickFind={handleQuickFind}
						onCollapse={() => setDesktopOpen(false)}
						onCloseDrawer={closeDrawer}
					/>
				</motion.div>
			</aside>

			{/* Mobile overlay drawer (< 1024px) */}
			<AnimatePresence>
				{drawerOpen ? (
					<div className="fixed inset-0 z-40 flex lg:hidden">
						<motion.button
							type="button"
							tabIndex={-1}
							aria-label="Close sidebar"
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							exit={{ opacity: 0 }}
							transition={scrimTransition}
							onClick={closeDrawer}
							className="fixed inset-0 cursor-pointer bg-scrim/45 backdrop-blur-[2px]"
						/>
						<motion.aside
							aria-label="Sidebar"
							data-slot="workspace-sidebar-drawer"
							initial={drawerInitial}
							animate={{
								transform: "translateX(0%)",
								opacity: 1,
								transition: drawerEnter,
							}}
							exit={{
								transform: drawerOffscreenTransform,
								opacity: reduce ? 0 : 1,
								transition: drawerExit,
							}}
							className="relative z-10 flex h-full w-[236px] max-w-[85vw] border-e border-hairline bg-[var(--sidebar)] shadow-[var(--shadow-card)]"
							style={{
								paddingBlockStart: "var(--safe-area-top, 0px)",
								paddingInlineStart:
									"var(--safe-area-inline-start, 0px)",
							}}
						>
							<SidebarBody
								isDrawer
								activeMenuItem={activeMenuItem}
								isAtMenuItemRoot={isAtMenuItemRoot}
								activeGroundSubjectKey={activeGroundSubjectKey}
								activeLineSubjectKeys={activeLineSubjectKeys}
								readingEntries={readingEntries}
								scrollProgress={scrollProgress}
								onSelectMenuItem={handleSelectMenuItem}
								onNavigate={handleNavigate}
								onQuickFind={handleQuickFind}
								onCollapse={closeDrawer}
								onCloseDrawer={closeDrawer}
							/>
						</motion.aside>
					</div>
				) : null}
			</AnimatePresence>
		</>
	);
}
