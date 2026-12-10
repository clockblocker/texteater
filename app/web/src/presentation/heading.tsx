import { ArrowLeftIcon, PanelRightIcon, XIcon } from "lucide-react";
import {
	createContext,
	type ReactNode,
	type RefObject,
	useContext,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { remPx } from "./deck-geometry";
import { coverFoldRem, foldedAt } from "./form";
import {
	HEADING_CHROME_OPACITY_CSS,
	HEADING_CHROME_SCALE_CSS,
	headingGutterCss,
	headingTitleStyle,
} from "./morph";
import { RestingControls } from "./resting-controls";

/**
 * What a Heading row holds: one persistent layout shared across Card and
 * Cover forms (app/web ADR 0006).
 *
 * `lego`'s `[data-title-bar]` rules own `NoteTitle` / `NoteTitleRow` layout,
 * truncation, and fluid sizing via `--note-title-size`, so this module needs
 * no deep descendant selector overrides.
 */

/** How a Heading's title reads a press. */
export type HeadingDesign = {
	/**
	 * On: pressing a link in the Heading and moving past the slop lifts the
	 * Cover, and a release inside the slop follows the link. Off: a link,
	 * and a little padding either side of it, never starts a drag.
	 */
	readonly linksDrag: boolean;
};

export const DEFAULT_HEADING_DESIGN: HeadingDesign = { linksDrag: true };

const HeadingDesignContext = createContext(DEFAULT_HEADING_DESIGN);
export const HeadingDesignProvider = HeadingDesignContext.Provider;
export function useHeadingDesign(): HeadingDesign {
	return useContext(HeadingDesignContext);
}

/**
 * `foldedAt`, for a Cover, whose Heading is its own: watches the Body's
 * scroller under `root`. Resets synchronously when `watching` turns off or
 * `resetKey` changes (e.g. switching peer Guides in place).
 */
export function useFolded(
	root: RefObject<HTMLElement | null>,
	watching: boolean,
	resetKey?: string,
): boolean {
	const [folded, setFolded] = useState(false);
	/* an unwatched Cover or a freshly replaced peer Subject is unfolded at
	   once, so the Heading never flickers folded for a frame */
	const [tracked, setTracked] = useState({ watching, resetKey });
	if (watching !== tracked.watching || resetKey !== tracked.resetKey) {
		setTracked({ watching, resetKey });
		if (!watching || resetKey !== tracked.resetKey) setFolded(false);
	}
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- subscribes to [data-scroller] DOM scroll events to fold the Cover bar on scroll
	useEffect(() => {
		if (!watching) return;
		const scroller =
			root.current?.querySelector<HTMLElement>("[data-scroller]");
		if (!scroller) return;
		const update = () =>
			setFolded((was) =>
				foldedAt(
					was,
					scroller.scrollTop,
					scroller.scrollHeight -
						scroller.clientHeight -
						coverFoldRem() * remPx(),
				),
			);
		update();
		scroller.addEventListener("scroll", update, { passive: true });
		return () => scroller.removeEventListener("scroll", update);
	}, [resetKey, root, watching]);
	return folded;
}

/** A control a Heading or a Pane bar draws: ←, ×, or a keyboard handle. */
export type HeadingControl = {
	readonly label: string;
	readonly enabled: boolean;
	readonly onPress: () => void;
};

/**
 * Widens every link in the title by half a rem either side, so that the
 * padding is part of the link: it follows on a click and never drags.
 */
const STILL_LINKS =
	"[&_button]:relative [&_button]:before:absolute [&_button]:before:inset-y-0 [&_button]:before:-inset-x-2 [&_button]:before:content-['']";

/**
 * One unified Heading layout for a Note Presentation across Card and Cover
 * forms. Never unmounts or crossfades between two heading trees:
 *
 * - Gutters glide from `0.875rem` (Card) to `2.5rem` (Cover) via `--note-morph`,
 *   keeping the headword's first letter aligned with the Body's blocks at every
 *   frame.
 * - `←` and `×` fade smoothly into the gutters as the Card opens into a Cover
 *   and rest `inert` while in Card form.
 * - The title scales fluidly from `1rem` (Card / folded bar) to the Cover
 *   headword (`clamp(1.375rem, 5.5cqi, 1.75rem)`).
 */
export function PresentationHeading({
	maxWidth,
	atFoot,
	tail = false,
	folded,
	foldTransition = false,
	flexible = false,
	resting,
	chromeActive,
	back,
	clear,
	dock = null,
	children,
}: {
	readonly maxWidth: string;
	readonly atFoot: boolean;
	readonly tail?: boolean;
	readonly folded: boolean;
	/**
	 * Enables CSS transitions on title font-size/weight/tracking ONLY when a
	 * settled Cover folds or unfolds via scroll — never while `--note-morph`
	 * is animating or scrubbed.
	 */
	readonly foldTransition?: boolean;
	/** Settled unfolded Cover: allows 2-line headwords to grow cleanly without clipping. */
	readonly flexible?: boolean;
	readonly resting: boolean;
	readonly chromeActive: boolean;
	readonly back: HeadingControl | null;
	readonly clear: HeadingControl | null;
	readonly dock?: HeadingControl | null;
	readonly children: ReactNode;
}) {
	const { linksDrag } = useHeadingDesign();
	const titleBarRef = useRef<HTMLDivElement>(null);
	const prevFoldedRef = useRef(folded);
	const foldAnimRef = useRef<Animation | null>(null);

	/* Compositor-only settle when a settled Cover folds or unfolds on scroll:
	   glyph size switches cleanly once (zero per-frame re-rasterization jank)
	   while transform + opacity glide on the GPU. */
	useLayoutEffect(() => {
		const prev = prevFoldedRef.current;
		prevFoldedRef.current = folded;
		if (prev === folded || !foldTransition) return;
		const row = titleBarRef.current?.querySelector<HTMLElement>(
			'[data-slot="note-title-row"]',
		);
		if (!row || typeof row.animate !== "function") return;
		const reduced =
			typeof window !== "undefined" &&
			window.matchMedia?.("(prefers-reduced-motion: reduce)").matches &&
			document.documentElement.dataset.motionPreference !== "ignore";
		if (reduced) return;
		foldAnimRef.current?.cancel();
		const dy = folded ? 6 : -6;
		const fromScale = folded ? 1.08 : 0.92;
		foldAnimRef.current = row.animate(
			[
				{
					transform: `translate3d(0, ${dy}px, 0) scale(${fromScale})`,
					opacity: 0.78,
				},
				{ transform: "translate3d(0, 0, 0) scale(1)", opacity: 1 },
			],
			{ duration: 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
		);
		return () => {
			foldAnimRef.current?.cancel();
			foldAnimRef.current = null;
		};
	}, [folded, foldTransition]);

	const gutter = headingGutterCss();
	const trailingTrack = dock ? `minmax(${gutter}, auto)` : gutter;
	const bottomPad = folded
		? "0px"
		: atFoot
			? "0.875rem"
			: "calc(0.75rem - 0.25rem * var(--note-morph))";
	const chromeStyle = {
		opacity: HEADING_CHROME_OPACITY_CSS,
		scale: HEADING_CHROME_SCALE_CSS,
	};
	return (
		<>
			<div
				className={
					flexible
						? "relative flex w-full flex-1 pt-4"
						: "absolute inset-0 flex"
				}
			>
				<div
					className={`@container mx-auto grid w-full min-w-0 ${flexible ? "flex-1" : "h-full"} ${folded ? "items-center" : "items-end"}`}
					style={{ maxWidth, paddingBottom: bottomPad }}
				>
					<div
						className="grid min-w-0 items-center"
						style={{
							gridTemplateColumns: `${gutter} minmax(0, 1fr) ${trailingTrack}`,
						}}
					>
						{back ? (
							<div
								inert={!chromeActive || undefined}
								className={`col-start-1 row-start-1 justify-self-start ${chromeActive ? "" : "pointer-events-none"}`}
								style={chromeStyle}
							>
								<ChromeButton control={back} name="back">
									{/* Back points toward inline-start (#479) */}
									<ArrowLeftIcon
										aria-hidden="true"
										className="-translate-x-px rtl:translate-x-px rtl:-scale-x-100"
									/>
								</ChromeButton>
							</div>
						) : null}
						<div
							ref={titleBarRef}
							data-heading-title=""
							data-title-bar=""
							data-title-fold-transition={
								foldTransition || undefined
							}
							data-links={linksDrag ? "drag" : "still"}
							style={headingTitleStyle(folded, tail)}
							className={`col-start-2 row-start-1 min-w-0 ${linksDrag ? "" : STILL_LINKS}`}
						>
							<RestingControls
								resting={resting}
								className="min-w-0"
							>
								{children}
							</RestingControls>
						</div>
						{dock || clear ? (
							<div
								inert={!chromeActive || undefined}
								className={`col-start-3 row-start-1 flex items-center gap-3 justify-self-end ${chromeActive ? "" : "pointer-events-none"}`}
								style={chromeStyle}
							>
								{dock ? (
									<span className="hidden min-[75rem]:inline-flex">
										<ChromeButton
											control={dock}
											name="dock"
										>
											<PanelRightIcon aria-hidden="true" />
										</ChromeButton>
									</span>
								) : null}
								{clear ? (
									<ChromeButton control={clear} name="clear">
										<XIcon aria-hidden="true" />
									</ChromeButton>
								) : null}
							</div>
						) : null}
					</div>
				</div>
			</div>
			<span
				aria-hidden="true"
				className={`absolute inset-x-0 bottom-0 h-px bg-line transition-opacity duration-200 ease-out motion-reduce:transition-none ${folded && chromeActive ? "opacity-100" : "opacity-0"}`}
			/>
		</>
	);
}

/**
 * ← or ×: one icon size and one stroke, at the outer side of its gutter so
 * the title keeps some air. Expands hit target to 44×44px via pseudo-element
 * and gates hover surfaces to fine pointers so touch devices never stick.
 */
const CHROME_HOVER = {
	back: "[@media(hover:hover)_and_(pointer:fine)]:enabled:hover:bg-raised [@media(hover:hover)_and_(pointer:fine)]:enabled:hover:text-ink",
	dock: "[@media(hover:hover)_and_(pointer:fine)]:enabled:hover:bg-raised [@media(hover:hover)_and_(pointer:fine)]:enabled:hover:text-ink",
	clear: "[@media(hover:hover)_and_(pointer:fine)]:enabled:hover:bg-destructive/12 [@media(hover:hover)_and_(pointer:fine)]:enabled:hover:text-destructive",
} as const;

function ChromeButton({
	control,
	name,
	className = "",
	children,
}: {
	control: HeadingControl;
	name: keyof typeof CHROME_HOVER;
	className?: string;
	children: ReactNode;
}) {
	return (
		<button
			type="button"
			data-heading-chrome={name}
			disabled={!control.enabled}
			aria-label={control.label}
			title={control.label}
			onClick={control.onPress}
			className={`${className} ${CHROME_HOVER[name]} relative row-start-1 -my-1.5 grid size-8 translate-y-[1px] touch-manipulation place-items-center rounded-md text-ink-muted transition-[color,background-color,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] after:absolute after:-inset-1.5 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 enabled:cursor-pointer enabled:active:scale-[0.96] disabled:cursor-default disabled:text-ink-faint/75 motion-reduce:transition-none [&_svg]:size-4 [&_svg]:stroke-[1.75]`}
		>
			{children}
		</button>
	);
}

/**
 * The keyboard's way to Lift and Expand: buttons that are out of sight
 * and out of the pointer's way until they have keyboard focus, then show
 * at the inline-end of the row they handle.
 */
export function KeyHandles({
	controls,
}: {
	controls: readonly (HeadingControl & { readonly text: string })[];
}) {
	return (
		<div className="pointer-events-none absolute end-2 top-2 z-10 flex gap-1">
			{controls.map((control) => (
				<button
					key={control.text}
					type="button"
					data-key-handle={control.text.toLowerCase()}
					aria-label={control.label}
					disabled={!control.enabled}
					onClick={(event) => {
						event.stopPropagation();
						control.onPress();
					}}
					className="pointer-events-auto sr-only rounded-sm border border-link/50 bg-raised px-2 py-0.5 font-mono text-[0.62rem] font-bold tracking-[0.12em] text-link uppercase enabled:cursor-pointer disabled:cursor-default focus-visible:not-sr-only focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50"
				>
					{control.text}
				</button>
			))}
		</div>
	);
}

/** A Heading's words for a Subject with a plain name, such as a Scroll or a Section. */
export function PlainTitle({ children }: { children: ReactNode }) {
	return <span className="min-w-0 truncate font-serif">{children}</span>;
}
