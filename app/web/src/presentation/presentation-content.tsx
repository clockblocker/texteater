import { type NoteSurfaceForm, NoteSurfaceProvider } from "lego";
import {
	Component,
	type Context,
	type CSSProperties,
	createContext,
	type ReactElement,
	type ReactNode,
	type RefObject,
	useContext,
	useEffect,
	useRef,
} from "react";
import {
	formLayout,
	type HeadingFace,
	headingRowRem,
	type PresentationForm,
} from "./form";
import {
	type HeadingControl,
	PlainTitle,
	PresentationHeading,
	useFolded,
} from "./heading";
import { RestingControls } from "./resting-controls";
import { headingMaxWidthCss } from "./skin";

/** What the content hands a host to draw the Heading row with. */
type PartDom = {
	readonly ref?: RefObject<HTMLDivElement | null>;
	readonly className: string;
	readonly style?: CSSProperties;
	readonly children?: ReactNode;
	readonly "aria-hidden"?: "true";
	readonly [data: `data-${string}`]: string | boolean | undefined;
};

/**
 * How a host draws the Heading row. Compass passes a `row` callback to animate
 * settled Cover scroll-fold (`HEADING_RESIZE`); without one, the Heading row
 * renders as a plain `<div>`.
 */
export type ContentDrawing = {
	/** The Heading row, `heightRem` tall; `face` is `null` where it folds shut. */
	readonly row: (
		dom: PartDom,
		row: {
			readonly face: HeadingFace | null;
			readonly heightRem: number;
			readonly flexible?: boolean;
		},
	) => ReactElement;
};

const STILL: ContentDrawing = {
	row: (dom, { face, heightRem, flexible }) => (
		<div
			{...dom}
			style={{
				...dom.style,
				...(flexible
					? { minHeight: `${heightRem.toString()}rem` }
					: { height: `${heightRem.toString()}rem` }),
				opacity: face ? 1 : 0,
			}}
		/>
	),
};

export type PresentationHostConfig = {
	readonly form: PresentationForm;
	/** The content column the Subject lays out in as a Sheet, in rem. */
	readonly columnRem: number;
	/** A Cover's ←, ×, and optional desktop Dock, drawn in its Heading. */
	readonly chrome?: {
		readonly back: HeadingControl | null;
		readonly clear: HeadingControl | null;
		readonly dock?: HeadingControl | null;
	} | null;
	/** The Heading row is draggable right now. */
	readonly grab?: boolean;
	/** Focus-visible keyboard handles for a Deck Card; see `KeyHandles`. */
	readonly keys?: ReactNode;
	/** A quiet surface whose ink recedes while paper stays opaque. */
	readonly quiet?: boolean;
	/** Changes when a Cover's Subject is replaced in place so fold state resets cleanly. */
	readonly scrollResetKey?: string;
	readonly draw?: ContentDrawing;
	/** Render the heading inline at the top of the scroller (used by Right Inspector Sheets). */
	readonly inlineHeading?: boolean;
};

const PresentationHostContext: Context<PresentationHostConfig | null> =
	(import.meta.hot?.data.presentationHostContext as
		| Context<PresentationHostConfig | null>
		| undefined) ?? createContext<PresentationHostConfig | null>(null);
if (import.meta.hot) {
	import.meta.hot.data.presentationHostContext = PresentationHostContext;
}

export const PresentationHostProvider = PresentationHostContext.Provider;

/** The enclosing Presentation host, or `null` when rendered standalone. */
export function usePresentationHost(): PresentationHostConfig | null {
	return useContext(PresentationHostContext);
}

/**
 * Hides a Card's bottom clip fade whenever all content fits without scrolling
 * (or scrolled to the foot) so short Editorial Index Cards never wash out
 * their bottom utility strip.
 */
function useCardOverflowFade(
	root: RefObject<HTMLDivElement | null>,
	active: boolean,
): void {
	useEffect(() => {
		if (!active) return;
		const container = root.current;
		if (!container) return;
		const scroller =
			container.querySelector<HTMLElement>("[data-scroller]");
		const fadeEl = container.querySelector<HTMLElement>(
			"[data-card-clip-fade]",
		);
		if (!scroller || !fadeEl) return;
		const sync = () => {
			const remaining =
				scroller.scrollHeight -
				scroller.clientHeight -
				scroller.scrollTop;
			fadeEl.dataset.clipOverflow = remaining > 4 ? "true" : "false";
		};
		sync();
		scroller.addEventListener("scroll", sync, { passive: true });
		const resizeObserver =
			typeof ResizeObserver === "function"
				? new ResizeObserver(sync)
				: null;
		resizeObserver?.observe(scroller);
		const inner = scroller.firstElementChild;
		if (inner) resizeObserver?.observe(inner);
		return () => {
			scroller.removeEventListener("scroll", sync);
			resizeObserver?.disconnect();
		};
	}, [active, root]);
}

function resolveChromeControls(
	chrome: {
		readonly back: HeadingControl | null;
		readonly clear: HeadingControl | null;
		readonly dock?: HeadingControl | null;
	} | null,
) {
	return {
		back: chrome?.back ?? null,
		clear: chrome?.clear ?? null,
		dock: chrome?.dock ?? null,
	};
}

/**
 * What a Presentation's box holds, in one discrete form (web ADR 0006, 0017):
 * one Heading row and one Body scroller inside a discrete `NoteSurface`
 * (`"card"` or `"sheet"`), with zero continuous morph state.
 */
export function PresentationContent({
	form,
	columnRem,
	heading,
	body,
	chrome = null,
	grab = false,
	keys = null,
	quiet = false,
	scrollResetKey,
	draw = STILL,
	inlineHeading = false,
}: {
	readonly form: PresentationForm;
	/** The content column the Subject lays out in as a Sheet, in rem. */
	readonly columnRem: number;
	/** The Heading Block's words, rendered inside the Heading row (or inline when `inlineHeading`). */
	readonly heading: ReactNode;
	/** Every other Block, as `form` shows them. */
	readonly body: ReactNode;
	/** A Cover's ←, ×, and optional desktop Dock, drawn in its Heading. */
	readonly chrome?: {
		readonly back: HeadingControl | null;
		readonly clear: HeadingControl | null;
		readonly dock?: HeadingControl | null;
	} | null;
	/** The Heading row is draggable right now. */
	readonly grab?: boolean;
	/** The keyboard's handles for this Heading; see `KeyHandles`. */
	readonly keys?: ReactNode;
	/** A quiet surface whose ink recedes while paper stays opaque. */
	readonly quiet?: boolean;
	/** Changes when a Cover's Subject is replaced in place so fold state resets cleanly. */
	readonly scrollResetKey?: string;
	readonly draw?: ContentDrawing;
	/** Render the heading inline at the top of the scroller (used by Right Inspector Sheets). */
	readonly inlineHeading?: boolean;
}) {
	const root = useRef<HTMLDivElement>(null);
	const layout = formLayout(form);
	const surfaceForm: NoteSurfaceForm = layout.sheet ? "sheet" : "card";
	const folded = useFolded(
		root,
		form === "cover" && !inlineHeading,
		scrollResetKey,
	);
	const { face } = layout;
	const chromeActive = face === "cover";
	const heightRem = headingRowRem(form, folded);
	const foldTransition = form === "cover" && !inlineHeading;
	const flexibleHeading = face === "cover" && !folded;
	const controls = resolveChromeControls(chrome);

	useCardOverflowFade(root, !layout.sheet && !layout.headingAtFoot);

	const headingElement =
		face !== null ? (
			<PresentationHeading
				maxWidth={headingMaxWidthCss(columnRem)}
				atFoot={layout.headingAtFoot}
				tail={form === "tail-above" || form === "tail-below"}
				folded={face === "cover" && folded}
				foldTransition={foldTransition}
				flexible={flexibleHeading}
				resting={layout.resting}
				chromeActive={chromeActive}
				back={controls.back}
				clear={controls.clear}
				dock={controls.dock}
			>
				{heading}
			</PresentationHeading>
		) : null;

	return (
		<NoteSurfaceProvider
			value={{
				form: surfaceForm,
				managed: true,
			}}
		>
			<div
				ref={root}
				data-note-surface={surfaceForm}
				data-density={
					surfaceForm === "card" ? "compact" : "comfortable"
				}
				className={`flex min-h-0 w-full flex-1 flex-col ${quiet ? "opacity-50" : ""}`}
			>
				{draw.row(
					{
						"data-heading": "",
						"data-folded": face === "cover" ? folded : undefined,
						className: `relative w-full shrink-0 ${flexibleHeading ? "flex flex-col" : "overflow-clip"} select-none ${grab ? "cursor-grab touch-none active:cursor-grabbing" : ""}`,
						style: {
							order: layout.headingAtFoot ? 2 : 0,
						},
						children: (
							<>
								{headingElement}
								{face ? keys : null}
							</>
						),
					},
					{ face, heightRem, flexible: flexibleHeading },
				)}
				<div
					data-scroller=""
					data-under-heading-bar=""
					className={`relative order-1 min-h-0 flex-1 overscroll-y-contain ${layout.scrolls ? "overflow-y-auto" : "overflow-clip"}`}
				>
					<RestingControls
						resting={layout.resting}
						className="min-h-full"
					>
						{inlineHeading && heading ? (
							<div className="px-5 pt-4 pb-1">{heading}</div>
						) : null}
						{body}
					</RestingControls>
					{layout.fades ? (
						<div
							aria-hidden="true"
							data-card-clip-fade=""
							className="pointer-events-none sticky bottom-0 -mt-6 h-6 bg-linear-to-t/oklab from-[var(--note-bg,var(--paper))] to-transparent transition-opacity duration-150 data-[clip-overflow=false]:!opacity-0"
						/>
					) : null}
				</div>
			</div>
		</NoteSurfaceProvider>
	);
}

/**
 * Single-mount layout primitive for every Note, Guide, Lens, and Scroll view
 * (web ADR 0006, 0017). Inside a `PresentationHostProvider` (Compass Ground,
 * Cover, Card, or Right Inspector), delegates to `PresentationContent` so
 * Heading and Body share one React mount and one scroller lifecycle. Outside
 * a host (standalone tests or previews), renders `heading` then `children`.
 */
export function PresentationLayout({
	heading,
	children,
}: {
	readonly heading: ReactNode;
	readonly children: ReactNode;
}) {
	const host = usePresentationHost();
	if (!host) {
		return (
			<>
				{heading}
				{children}
			</>
		);
	}
	return (
		<PresentationContent
			form={host.form}
			columnRem={host.columnRem}
			heading={heading}
			body={children}
			chrome={host.chrome}
			grab={host.grab}
			keys={host.keys}
			quiet={host.quiet}
			scrollResetKey={host.scrollResetKey}
			draw={host.draw}
			inlineHeading={host.inlineHeading}
		/>
	);
}

type PresentationErrorBoundaryProps = {
	readonly fallbackTitle: string;
	readonly resetKey?: string;
	readonly children: ReactNode;
};

type PresentationErrorBoundaryState = {
	readonly failed: boolean;
	readonly failedKey: string | undefined;
};

class PresentationErrorBoundaryInner extends Component<
	PresentationErrorBoundaryProps,
	PresentationErrorBoundaryState,
	unknown
> {
	override state: PresentationErrorBoundaryState = {
		failed: false,
		failedKey: undefined,
	};

	static getDerivedStateFromError(): Partial<PresentationErrorBoundaryState> {
		return { failed: true };
	}

	static getDerivedStateFromProps(
		props: PresentationErrorBoundaryProps,
		state: PresentationErrorBoundaryState,
	): PresentationErrorBoundaryState | null {
		if (state.failed && state.failedKey === undefined) {
			return { failed: true, failedKey: props.resetKey };
		}
		if (state.failed && props.resetKey !== state.failedKey) {
			return { failed: false, failedKey: undefined };
		}
		return null;
	}

	override render(): ReactNode {
		if (this.state.failed) {
			return (
				<PresentationLayout
					heading={
						<PlainTitle>{this.props.fallbackTitle}</PlainTitle>
					}
				>
					<div
						role="alert"
						className="px-6 py-8 text-sm text-ink-muted"
					>
						Unable to display this note.
					</div>
				</PresentationLayout>
			);
		}
		return this.props.children;
	}
}

/**
 * Safety net wrapping a single-mounted Subject view inside `PresentationHostProvider`:
 * if the view throws during render, the Cover's Heading bar and `←` / `×` chrome
 * still render cleanly so the user is never stranded.
 */
export function PresentationErrorBoundary(
	props: PresentationErrorBoundaryProps,
) {
	return <PresentationErrorBoundaryInner {...props} />;
}
