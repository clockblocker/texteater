import { useAtomValue } from "@effect/atom-react";
import { BAR_REM } from "compass";
import {
	BookOpenIcon,
	ChevronRightIcon,
	FolderOpenIcon,
	SettingsIcon,
} from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode, PointerEvent as ReactPointerEvent } from "react";
import { type HeadingControl, KeyHandles } from "@/presentation/heading";
import { useDeckReducedMotion } from "@/workspace/motion/reduced-motion";
import { useDeckMotion } from "@/workspace/motion/runtime-config";
import { activeScrollProgressAtom } from "@/workspace/workspace-shell-atoms";
import { RootedNavBar } from "./pane-nav-bar";
import type { MenuItem } from "./subject";

/** A Pane's own chrome: the Pane bar, and the lists a Ground's first rungs show. */

/**
 * A Rooted Ground's column, gutters included, on every rung: the Menu, a
 * Menu Item, and a Scroll, whose reading column (`--container-note`) it is.
 */
const GROUND_COLUMN_WIDTH = "var(--container-note)";

/**
 * The Ground column's box: uses `--pane-gutter` (`1rem` on mobile, `2.5rem` on
 * `>= 40rem` desktop) so phones reclaim 48px of horizontal breathing room while
 * desktop keeps the exact `38rem` literary measure.
 */
export const GROUND_COLUMN_STYLE = {
	maxWidth: GROUND_COLUMN_WIDTH,
	paddingInline: "var(--pane-gutter, 1rem)",
} as const;

function groundItemIcon(key: string) {
	if (key === "library") {
		return (
			<BookOpenIcon
				className="size-[1.125rem] shrink-0 stroke-[1.65] text-primary"
				aria-hidden="true"
			/>
		);
	}
	if (key === "settings") {
		return (
			<SettingsIcon
				className="size-[1.125rem] shrink-0 stroke-[1.65] text-ink-muted"
				aria-hidden="true"
			/>
		);
	}
	return (
		<FolderOpenIcon
			className="size-[1.125rem] shrink-0 stroke-[1.65] text-ink-muted"
			aria-hidden="true"
		/>
	);
}

/**
 * A list a Ground walks by tapping: the Menu, or what a Menu Item lists.
 * An application may draw its Menu Items' rungs with it too.
 */
export function GroundList({
	title,
	items,
	onPick,
}: {
	title: string;
	items: readonly { readonly key: string; readonly label: string }[];
	onPick: (key: string) => void;
}) {
	return (
		<div
			data-scroller=""
			className="h-full overflow-auto overscroll-contain bg-paper text-ink"
			style={{ paddingBlockStart: `${BAR_REM.toString()}rem` }}
		>
			<div
				className="mx-auto w-full pt-4 sm:pt-10"
				style={{
					...GROUND_COLUMN_STYLE,
					paddingBlockEnd:
						"calc(3rem + var(--safe-area-bottom, 0px))",
				}}
			>
				<h1 className="mb-5 text-[1.625rem] leading-[1.15] font-semibold tracking-[-0.025em] text-ink text-balance sm:text-[1.75rem]">
					{title}
				</h1>
				<ul data-slot="codex-list" className="flex flex-col">
					{items.map((item) => (
						<li key={item.key} className="py-0.5 first:pt-0">
							<button
								type="button"
								data-ground-item={item.key}
								onClick={() => onPick(item.key)}
								className="group -mx-3 flex min-h-12 w-[calc(100%+1.5rem)] cursor-pointer touch-manipulation items-center justify-between gap-3 rounded-xl px-3 py-3 text-start transition-[background-color,transform] duration-150 ease-out select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 active:scale-[0.99] active:bg-surface-hover motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:hover:bg-surface-hover"
							>
								<span className="flex min-w-0 items-center gap-3">
									{groundItemIcon(item.key)}
									<span className="truncate font-sans text-[0.9375rem] leading-snug font-medium tracking-[-0.01em] text-ink">
										{item.label}
									</span>
								</span>
								<ChevronRightIcon
									className="size-4 shrink-0 stroke-[1.5] text-ink-faint transition-[transform,color] duration-150 ease-out rtl:-scale-x-100 motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:rtl:group-hover:-translate-x-0.5"
									aria-hidden="true"
								/>
							</button>
						</li>
					))}
				</ul>
			</div>
		</div>
	);
}

/** How the Pane bar handles its Ground: held to lift, or not at all. */
type BarHandle = "press" | "none";

function paneBarSurfaceClass(scrolled: boolean): string {
	return scrolled
		? "border-hairline bg-paper/82 backdrop-blur-md backdrop-saturate-150 [@media(prefers-reduced-transparency:reduce)]:border-line [@media(prefers-reduced-transparency:reduce)]:bg-paper [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none"
		: "border-transparent bg-paper";
}

function paneBarCursorClass(handle: BarHandle): string {
	return handle === "press"
		? "cursor-pointer touch-none"
		: "touch-manipulation";
}

function ReadingProgressHairline({
	progress,
}: {
	readonly progress: number | null;
}) {
	if (progress === null) return null;
	const clamped = Math.min(1, Math.max(0, progress));
	return (
		<div
			aria-hidden="true"
			data-slot="reading-progress"
			className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden"
		>
			<div
				className="h-full w-full origin-left bg-primary/70 transition-transform duration-150 ease-out will-change-transform rtl:origin-right motion-reduce:transition-none"
				style={{ transform: `scaleX(${clamped.toString()})` }}
			/>
		</div>
	);
}

/**
 * The Rooted Pane bar: single compact translucent row with ← Back, interactive
 * location trail / chapter switcher, and ≡ App Menu (ADR 0006, 0008).
 */
export function PaneBar({
	rem,
	covered,
	handle,
	holding,
	scrolled = false,
	isReading = false,
	back,
	keys,
	trail,
	menu = [],
	activeMenuItem = null,
	onJumpToRung,
	onSelectMenuItem,
	onPointerDown,
	onPointerMove,
	onStop,
}: {
	rem: number;
	/** A Cover lies over the bar and carries its own. */
	covered: boolean;
	handle: BarHandle;
	/** The hold is under way; see `GROUND_PRESS_MS`. */
	holding: boolean;
	/** Whether the active Ground has scrolled past top (activates translucent glass + hairline). */
	scrolled?: boolean;
	/** Whether the active Ground is a reading text (shows `Aa` typography trigger). */
	isReading?: boolean;
	back: HeadingControl | null;
	keys: readonly (HeadingControl & { readonly text: string })[];
	trail: readonly ReactNode[];
	menu?: readonly MenuItem[];
	activeMenuItem?: string | null;
	onJumpToRung?: (rungIndex: number) => void;
	onSelectMenuItem?: (item: string) => void;
	onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
	onPointerMove: (event: ReactPointerEvent<HTMLElement>) => void;
	onStop: () => void;
}) {
	const {
		transition,
		MORPH,
		GROUND_FILL,
		HOLD_RELEASE,
		BAR_ENTER,
		BAR_EXIT,
	} = useDeckMotion();
	const reduce = useDeckReducedMotion();
	const scrollProgress = useAtomValue(activeScrollProgressAtom);
	const surfaceClass = paneBarSurfaceClass(scrolled);
	const cursorClass = paneBarCursorClass(handle);
	return (
		<motion.div
			data-pane-bar=""
			data-handle={handle}
			data-holding={holding}
			data-scrolled={scrolled || undefined}
			/* a Cover lies over the bar and carries its own, so the Pane's
			   steps back under it rather than peek past its sides */
			inert={covered}
			initial={false}
			animate={{ height: BAR_REM * rem, opacity: covered ? 0 : 1 }}
			transition={{
				height: MORPH,
				opacity: transition(covered ? BAR_EXIT : BAR_ENTER),
			}}
			onPointerDown={onPointerDown}
			onPointerMove={onPointerMove}
			onPointerUp={onStop}
			onPointerCancel={onStop}
			onPointerLeave={onStop}
			className={`@container absolute inset-x-0 top-0 border-b transition-[background-color,border-color] duration-180 ease-out select-none [-webkit-touch-callout:none] ${covered ? "pointer-events-none z-0" : "z-20"} ${surfaceClass} ${cursorClass}`}
		>
			{/* the hold's countdown: it fills from the inline-start edge in
			    exactly the press time, and drains fast when let go. Reduced,
			    it deepens in place instead of sweeping across. Under the
			    bar's words, over its paper */}
			<motion.div
				aria-hidden="true"
				data-hold-fill=""
				initial={false}
				animate={{
					scaleX: reduce || holding ? 1 : 0,
					opacity: !reduce || holding ? 1 : 0,
				}}
				transition={transition(holding ? GROUND_FILL : HOLD_RELEASE)}
				className="pointer-events-none absolute inset-0 -z-10 origin-left bg-link/15 rtl:origin-right"
			/>
			<div
				className="size-full"
				style={{
					paddingInlineStart:
						"var(--pane-safe-inline-start, var(--safe-area-inline-start, 0px))",
					paddingInlineEnd:
						"var(--pane-safe-inline-end, var(--safe-area-inline-end, 0px))",
				}}
			>
				<RootedNavBar
					back={back}
					trail={trail}
					menu={menu}
					activeMenuItem={activeMenuItem}
					holding={holding}
					scrolled={scrolled}
					isReading={isReading}
					onJumpToRung={onJumpToRung ?? (() => {})}
					onSelectMenuItem={onSelectMenuItem ?? (() => {})}
				/>
			</div>
			<ReadingProgressHairline progress={scrollProgress} />
			{keys.length ? <KeyHandles controls={keys} /> : null}
		</motion.div>
	);
}
