import { BAR_REM } from "compass";
import { motion } from "motion/react";
import type { ReactNode, PointerEvent as ReactPointerEvent } from "react";
import {
	type HeadingControl,
	KeyHandles,
	SheetChrome,
} from "@/presentation/heading";
import { useDeckReducedMotion } from "@/workspace/motion/reduced-motion";
import { useDeckMotion } from "@/workspace/motion/runtime-config";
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
			className="h-full overflow-auto overscroll-contain"
			style={{ paddingBlockStart: `${BAR_REM.toString()}rem` }}
		>
			<div
				className="mx-auto w-full pt-6 sm:pt-10"
				style={{
					...GROUND_COLUMN_STYLE,
					paddingBlockEnd:
						"calc(3rem + var(--safe-area-bottom, 0px))",
				}}
			>
				<h2 className="mb-4 font-sans text-[0.68rem] font-bold tracking-[0.12em] text-ink-muted uppercase">
					{title}
				</h2>
				<ul className="flex flex-col gap-1">
					{items.map((item) => (
						<li key={item.key}>
							<button
								type="button"
								data-ground-item={item.key}
								onClick={() => onPick(item.key)}
								className="-mx-3 w-[calc(100%+1.5rem)] touch-manipulation rounded-md px-3 py-2 text-start font-serif text-[1.15rem] text-ink transition-[background-color,scale] duration-150 ease-out select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 active:scale-[0.99] active:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised"
							>
								{item.label}
							</button>
						</li>
					))}
				</ul>
			</div>
		</div>
	);
}

/** How a Pane bar handles its Ground: held to lift, dragged to lift, or not at all. */
export type BarHandle = "press" | "drag" | "none";

function paneBarSurfaceClass(
	preview: boolean,
	isRootedBar: boolean,
	scrolled: boolean,
	barRem: number,
): string {
	if (preview) return "border-dashed border-link/60 bg-paper";
	if (isRootedBar) {
		return scrolled
			? "border-hairline bg-paper/82 backdrop-blur-md backdrop-saturate-150 [@media(prefers-reduced-transparency:reduce)]:border-line [@media(prefers-reduced-transparency:reduce)]:bg-paper [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none"
			: "border-transparent bg-paper";
	}
	return barRem === BAR_REM
		? "border-line bg-paper"
		: "border-transparent bg-paper";
}

function paneBarCursorClass(handle: BarHandle): string {
	if (handle === "drag")
		return "cursor-grab touch-none active:cursor-grabbing";
	if (handle === "press") return "cursor-pointer touch-none";
	return "touch-manipulation";
}

/**
 * The Pane bar: Sheet chrome, owned by the Pane, and the Ground's handle
 * (ADR 0006). A Rooted Pane uses `RootedNavBar` (single compact translucent row
 * with ← Back, interactive location trail / chapter switcher, and ≡ App Menu);
 * a Floating Pane keeps `SheetChrome` with × and its folding Ground title.
 */
export function PaneBar({
	rem,
	barRem,
	covered,
	preview,
	handle,
	holding,
	scrolled = false,
	columnWidth,
	back,
	clear,
	keys,
	title,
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
	/** The bar's height; a Floating Pane's folds with its Ground's body. */
	barRem: number;
	/** A Cover lies over the bar and carries its own. */
	covered: boolean;
	preview: boolean;
	handle: BarHandle;
	/** The hold is under way; see `GROUND_PRESS_MS`. */
	holding: boolean;
	/** Whether the active Ground has scrolled past top (activates translucent glass + hairline). */
	scrolled?: boolean;
	/** The column the bar's words sit on, gutters included. */
	columnWidth: string;
	back: HeadingControl | null;
	clear: HeadingControl | null;
	keys: readonly (HeadingControl & { readonly text: string })[];
	/** The Floating Ground's title; a Rooted Pane shows `RootedNavBar` instead. */
	title: ReactNode | null;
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
	const isRootedBar = title === null;
	const surfaceClass = paneBarSurfaceClass(
		preview,
		isRootedBar,
		scrolled,
		barRem,
	);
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
			animate={{ height: barRem * rem, opacity: covered ? 0 : 1 }}
			/* the bar's height and its Ground's box move as one */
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
				{isRootedBar ? (
					<RootedNavBar
						back={back}
						trail={trail}
						menu={menu}
						activeMenuItem={activeMenuItem}
						holding={holding}
						scrolled={scrolled}
						onJumpToRung={onJumpToRung ?? (() => {})}
						onSelectMenuItem={onSelectMenuItem ?? (() => {})}
					/>
				) : (
					<div className="relative size-full">
						<SheetChrome
							ruled={false}
							maxWidth={columnWidth}
							back={back}
							clear={clear}
						>
							{title}
						</SheetChrome>
					</div>
				)}
			</div>
			{keys.length && !preview ? <KeyHandles controls={keys} /> : null}
		</motion.div>
	);
}
