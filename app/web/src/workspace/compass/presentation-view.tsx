import {
	type PlacementStyle,
	type Presentation,
	sheetZ,
	tailScaleForDepth,
	Z,
} from "compass";
import { motion, PresenceContext } from "motion/react";
import {
	type PointerEvent as ReactPointerEvent,
	type RefObject,
	useEffect,
	useLayoutEffect,
	useRef,
} from "react";
import { cardForm, type PresentationForm } from "@/presentation/form";
import {
	type HeadingControl,
	KeyHandles,
	useHeadingDesign,
} from "@/presentation/heading";
import { PresentationBox } from "@/presentation/presentation-box";
import { PresentationContent } from "@/presentation/presentation-content";
import { restingBorder } from "@/presentation/skin";
import { useDeckReducedMotion } from "@/workspace/motion/reduced-motion";
import { useDeckMotion } from "@/workspace/motion/runtime-config";
import { useContentMotion } from "./content-motion";
import type { Fate, NoteHandle } from "./gesture";
import type { Form, Place, SubjectRenderer, SubjectView } from "./subject";
import { useCoverPresence } from "./use-cover-presence";
import type { DeckAnchorMeta, TailRevealMeta } from "./use-deck-anchors";
import { useDeckEnter } from "./use-deck-enter";
import { useNoteBox } from "./use-note-box";

/**
 * What a Note's Segments and Links do, and how it updates its Deck. A
 * Card's Segments and Links do nothing, and a ghost does nothing at all.
 */
export type SheetActions<S> = Pick<
	SubjectView<S>,
	"deal" | "follow" | "liftOnDrag" | "reconcile" | "line" | "walk"
>;

export function inertActions<S>(): SheetActions<S> {
	return {
		deal: () => {},
		follow: () => {},
		liftOnDrag: () => {},
		reconcile: () => {},
		line: null,
		walk: () => {},
	};
}

/** What the gesture in progress says of a Note, for the page and its specs to read. */
function gestureData({
	held,
	swiping,
	fate,
	pastCommit,
}: {
	held: boolean;
	swiping: boolean;
	fate: Fate | null;
	pastCommit: boolean;
}) {
	return {
		"data-held": held || undefined,
		"data-arm": held && swiping ? "sweep" : undefined,
		"data-fate": fate ?? undefined,
		"data-past": pastCommit,
		"data-swiping": swiping || undefined,
	};
}

function cardOriginY(
	form: Form,
	place: Place,
	growsFromTop: boolean,
): 0 | 0.5 | 1 {
	if (form === "card" && place === "above") return 0;
	if (form === "card" && place === "below") return 1;
	return growsFromTop ? 0 : 0.5;
}

function cardRestScale(
	form: Form,
	place: Place,
	depth: number,
	lifted: boolean,
	openScale: number,
): number {
	if (form !== "card" || lifted) return 1;
	return tailScaleForDepth(place === "open" ? 0 : depth, openScale);
}

function resolveDataForm(
	ground: boolean,
	form: Form,
	covered: boolean,
): string {
	if (ground) return "ground";
	if (form === "card" && covered) return "covered-card";
	return form;
}

function restoreFocusIfEligible(
	restoreTo: HTMLElement,
	container: HTMLElement | null,
): void {
	queueMicrotask(() => {
		const active = document.activeElement;
		const focusLostOrInside =
			!active ||
			active === document.body ||
			active === container ||
			container?.contains(active) ||
			active.hasAttribute("data-deck-frame");
		if (
			restoreTo.isConnected &&
			!restoreTo.closest("[inert]") &&
			focusLostOrInside
		) {
			restoreTo.focus({ preventScroll: true });
		}
	});
}

/** Modal focus management: move focus into an active Cover and restore on exit/collapse. */
function useCoverFocus({
	activeCover,
	cardId,
	covered,
	exiting,
	section,
}: {
	readonly activeCover: boolean;
	readonly cardId: string;
	readonly covered: boolean;
	readonly exiting: boolean;
	readonly section: RefObject<HTMLElement | null>;
}) {
	const previousFocus = useRef<HTMLElement | null>(null);
	const wasActiveCover = useRef(false);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- coordinates DOM focus entry into an active Cover and restores prior focus on exit
	useEffect(() => {
		if (!activeCover) {
			if (wasActiveCover.current && (!covered || exiting)) {
				const restoreTo = previousFocus.current;
				previousFocus.current = null;
				wasActiveCover.current = false;
				if (restoreTo) {
					restoreFocusIfEligible(restoreTo, section.current);
				}
			}
			return;
		}
		const container = section.current;
		if (!container) return;
		if (!wasActiveCover.current) {
			const active =
				document.activeElement instanceof HTMLElement
					? document.activeElement
					: null;
			if (active && !container.contains(active)) {
				previousFocus.current = active;
			}
			wasActiveCover.current = true;
		}
		if (!container.contains(document.activeElement)) {
			container.focus({ preventScroll: true });
		}
	}, [activeCover, cardId, covered, exiting, section]);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- restores captured DOM focus if the Cover unmounts while still active
	useEffect(
		() => () => {
			if (!wasActiveCover.current) return;
			const restoreTo = previousFocus.current;
			previousFocus.current = null;
			wasActiveCover.current = false;
			if (restoreTo) restoreFocusIfEligible(restoreTo, null);
		},
		[],
	);
}

/**
 * Restores a revealed Cover's saved `scrollTop` (after `GoBack`) or resets the
 * scroller to top when a peer Subject replaces the active Cover in place.
 */
function useCoverScrollSync({
	isCover,
	cardId,
	initialScrollTop,
	section,
}: {
	readonly isCover: boolean;
	readonly cardId: string;
	readonly initialScrollTop: number;
	readonly section: RefObject<HTMLElement | null>;
}) {
	const lastCardIdRef = useRef<string | null>(null);
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- syncs DOM scroller.scrollTop and ResizeObserver fallback when a Cover mounts or peer-replaces
	useLayoutEffect(() => {
		if (!isCover) return;
		const scroller =
			section.current?.querySelector<HTMLElement>("[data-scroller]");
		if (!scroller) return;
		const isPeerReplace =
			lastCardIdRef.current !== null && lastCardIdRef.current !== cardId;
		lastCardIdRef.current = cardId;
		const targetTop = isPeerReplace ? 0 : Math.max(0, initialScrollTop);
		scroller.scrollTop = targetTop;
		if (targetTop <= 0) return;
		if (scroller.scrollHeight - scroller.clientHeight >= targetTop) return;
		if (typeof ResizeObserver !== "function") return;
		let aborted = false;
		const abort = () => {
			aborted = true;
			observer.disconnect();
		};
		const observer = new ResizeObserver(() => {
			if (aborted) return;
			scroller.scrollTop = targetTop;
			if (scroller.scrollHeight - scroller.clientHeight >= targetTop) {
				observer.disconnect();
			}
		});
		const inner = scroller.firstElementChild;
		if (inner) observer.observe(inner);
		observer.observe(scroller);
		scroller.addEventListener("wheel", abort, {
			passive: true,
			once: true,
		});
		scroller.addEventListener("touchstart", abort, {
			passive: true,
			once: true,
		});
		return () => {
			observer.disconnect();
			scroller.removeEventListener("wheel", abort);
			scroller.removeEventListener("touchstart", abort);
		};
	}, [cardId, initialScrollTop, isCover, section]);
}

/** The foundation's form for a Presentation the Compass holds this way. */
function shapeOf(
	form: Form,
	place: Place,
	ground: boolean,
	/** It has a ←: a Cover draws its own bar. */
	barred: boolean,
): PresentationForm {
	if (form === "card") return cardForm(place);
	return ground ? "ground" : barred ? "cover" : "sheet";
}

function resolveBorderColor(
	shape: PresentationForm,
	depth: number,
	leaves: boolean,
	opens: boolean,
): string {
	if (leaves) {
		return "color-mix(in oklab, var(--destructive) 68%, var(--border-card-rest))";
	}
	if (opens) {
		return "color-mix(in oklab, var(--link) 62%, var(--border-card-rest))";
	}
	return restingBorder(shape, depth);
}

function resolveEffectiveZ(
	z: number,
	exiting: boolean,
	instantExit: boolean,
): number {
	if (!exiting) return z;
	return instantExit ? sheetZ(1) : Z.deck + 10;
}

function resolveAriaSuffix(ground: boolean, sheet: boolean): string {
	if (ground) return "ground";
	return sheet ? "sheet" : "card";
}

function useCardUncoverReset({
	covered,
	form,
	restScale,
	x,
	y,
	rotate,
	opacity,
	scale,
}: {
	readonly covered: boolean;
	readonly form: Form;
	readonly restScale: number;
	readonly x: { jump: (v: number) => void };
	readonly y: { jump: (v: number) => void };
	readonly rotate: { jump: (v: number) => void };
	readonly opacity: { jump: (v: number) => void };
	readonly scale: { jump: (v: number) => void };
}) {
	/* When a Deck Card was pulled upward to Expand (`growFromHand`), keep its
	   live offset while `<DeckFadeLayer>` fades out, then reset cleanly on the
	   first frame the Deck returns (`opacity: 0 → 1`). */
	const wasCoveredRef = useRef(covered);
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- resets imperatively animated MotionValues when a covered Deck Card returns to view
	useLayoutEffect(() => {
		const wasCovered = wasCoveredRef.current;
		wasCoveredRef.current = covered;
		if (wasCovered && !covered && form === "card") {
			x.jump(0);
			y.jump(0);
			rotate.jump(0);
			opacity.jump(1);
			scale.jump(restScale);
		}
	}, [covered, form, opacity, restScale, rotate, scale, x, y]);
}

/**
 * Whether a press picks the Note up. A Sheet is handled by its bar, never
 * by its content: a Card is picked up from anywhere, a Sheet's body only
 * scrolls. A Cover's bar is its Heading.
 */
function picksUp(
	event: ReactPointerEvent<HTMLElement>,
	{
		form,
		inactive,
		linksDrag,
	}: { form: Form; inactive: boolean; linksDrag: boolean },
): boolean {
	const target = event.target as HTMLElement;
	/* a button is a click, except a link in a Cover's title while the
	   links drag: that one is the Heading's to read past the slop */
	if (
		target.closest("button") &&
		!(linksDrag && target.closest("[data-heading-title] button"))
	)
		return false;
	if (inactive) return false;
	/* a press on a scrollbar scrolls; it never picks the Note up (works in LTR and RTL) */
	if (target.hasAttribute("data-scroller")) {
		const rect = target.getBoundingClientRect();
		if (rect.width > 0) {
			const contentStart = rect.left + target.clientLeft;
			const contentEnd = contentStart + target.clientWidth;
			if (event.clientX < contentStart || event.clientX >= contentEnd)
				return false;
		} else {
			const rtl = getComputedStyle(target).direction === "rtl";
			const onScrollbar = rtl
				? event.nativeEvent.offsetX < 0
				: event.nativeEvent.offsetX >= target.clientWidth;
			if (onScrollbar) return false;
		}
	}
	return form === "card" || target.closest("[data-heading]") !== null;
}

/**
 * One Presentation in one of its forms (web ADR 0006 & ADR 0017):
 * - Deck Cards translate smoothly between slots via `useNoteBox` and emerge
 *   via `useDeckEnter`.
 * - Modal Covers enter and exit as decoupled Rising Sheets via
 *   `useCoverPresence`, preserving real browser borders, corners, and opaque
 *   paper surfaces on every frame.
 */
export function PresentationView<S>({
	renderer,
	card,
	form,
	place,
	depth = 0,
	growsFromTop = false,
	enterMeta = null,
	onEntered,
	tailReveal = null,
	onTailRevealed,
	placement,
	z,
	held,
	lifted = false,
	fate,
	swiping = false,
	pastCommit,
	paneId,
	sheetId,
	ground,
	covered = false,
	lit,
	register,
	skipEnter = false,
	initialScrollTop = 0,
	shouldExitInstantly,
	registerExitFlush,
	onExited,
	back = null,
	clear = null,
	dock = null,
	keys = [],
	actions,
	onDown,
}: {
	renderer: SubjectRenderer<S>;
	card: Presentation<S>;
	form: Form;
	place: Place;
	/** Distance in slots from the open Card (`0` = open, `1..3+` = receding Tails). */
	depth?: number;
	/**
	 * The open Card rests scaled from its top edge rather than its centre,
	 * when no Card lies below it, so it leaves the Card Tail above it its
	 * whole Heading row.
	 */
	growsFromTop?: boolean;
	/** Anchor metadata for initial rigid-body emergence on a newly dealt Deck. */
	enterMeta?: DeckAnchorMeta | null;
	onEntered?: () => void;
	/** Reveal metadata for a late `ReconcileDeck` tail card gliding out from behind the front Card. */
	tailReveal?: TailRevealMeta | null;
	onTailRevealed?: () => void;
	/**
	 * Where the Note sits: its Pane's placement for it at rest, or a
	 * measured box while a gesture holds it.
	 */
	placement: PlacementStyle;
	z: number;
	held: boolean;
	/** Lifted out of a Sheet or from nowhere (rather than picked off its Deck). */
	lifted?: boolean;
	/** In hand: what letting go now does to it. */
	fate: Fate | null;
	/** On a Deck being swiped: it moves with the Deck, whichever Card leads. */
	swiping?: boolean;
	/**
	 * On a Deck a release now would sweep: swiped past the line, or its
	 * Card carried into the dismiss zone.
	 */
	pastCommit: boolean;
	paneId: string;
	/** The Sheet this is, when it is one; a Deck can belong to it. */
	sheetId: string | null;
	/** A Ground fills its Pane and wears no Card chrome. */
	ground: boolean;
	/** A Sheet under another Sheet in the same Pane, or a Deck Card under a Cover. */
	covered?: boolean;
	/** The selection this Sheet's Deck was dealt for. */
	lit: string | null;
	register: (
		id: string,
		handle: NoteHandle | null,
		expected?: NoteHandle,
	) => void;
	/** Mount a revealed/deep-linked Cover calmly settled on Frame 0 with no rise animation. */
	skipEnter?: boolean;
	/** Restored scroll offset for a previously buried Cover revealed via `GoBack`. */
	initialScrollTop?: number;
	/** Returns true when a departing Cover should remove synchronously (buried / Escape / LiftSheet). */
	shouldExitInstantly?: () => boolean;
	/** Registers a synchronous exit flush callback while a Cover is exiting. */
	registerExitFlush?: (flush: (() => void) | null) => void;
	/** Fires once a departing Cover finishes exiting its `<AnimatePresence>` layer. */
	onExited?: () => void;
	/** A Cover's ←, drawn in its Heading; a Ground's is on the Pane bar. */
	back?: HeadingControl | null;
	/** A Cover's ×, drawn in its Heading's inline-end gutter. */
	clear?: HeadingControl | null;
	/** Optional desktop Dock control to pin an open Cover into the Right Inspector. */
	dock?: HeadingControl | null;
	/** The keyboard's Lift and Expand for this Note. */
	keys?: readonly (HeadingControl & { readonly text: string })[];
	actions: SheetActions<S>;
	onDown: (event: ReactPointerEvent<HTMLElement>) => void;
}) {
	const { transition, MORPH, OPEN_SCALE, NOTE_BORDER } = useDeckMotion();
	const reduce = useDeckReducedMotion();
	const design = useHeadingDesign();
	const section = useRef<HTMLElement>(null);
	const sheet = form === "sheet";
	const shape = shapeOf(form, place, ground, back !== null);

	const restScale = cardRestScale(form, place, depth, lifted, OPEN_SCALE);
	const originY = cardOriginY(form, place, growsFromTop);
	const {
		handle,
		insetInlineStart,
		top,
		width,
		height,
		x,
		y,
		shownX,
		shownY,
		rotate,
		scale,
		opacity,
		setCancelEnter,
	} = useNoteBox({
		element: section,
		place: placement,
		preview: covered,
		reduce,
		MORPH,
		restScale,
		originY,
	});

	const { exiting } = useCoverPresence({
		isCover: shape === "cover",
		reduce,
		skipEnter,
		y,
		scale,
		opacity,
		shouldExitInstantly,
		registerExitFlush,
		onExited,
	});

	const instantExit = exiting && Boolean(shouldExitInstantly?.());
	const inactive = covered || exiting;
	const activeCover = shape === "cover" && !inactive;
	const effectiveZ = resolveEffectiveZ(z, exiting, instantExit);
	const activeCard = form === "card" && !covered;

	const cancelEnter = useDeckEnter({
		element: section,
		enterMeta: activeCard ? enterMeta : null,
		tailReveal: activeCard ? tailReveal : null,
		held,
		reduce,
		restScale,
		originY,
		x,
		y,
		scale,
		onEntered,
		onTailRevealed,
	});
	setCancelEnter(cancelEnter);

	useCardUncoverReset({
		covered,
		form,
		restScale,
		x,
		y,
		rotate,
		opacity,
		scale,
	});

	/* Register synchronously before paint so `useLift`'s `useEffect` sees live
	   handles immediately, and never register covered Deck Cards or exiting Covers. */
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- registers this Presentation's imperative NoteHandle with the Compass gesture registry
	useLayoutEffect(() => {
		if (inactive) return;
		const own = handle.current;
		register(card.id, own);
		return () => {
			register(card.id, null, own);
		};
	}, [card.id, handle, inactive, register]);

	function down(event: ReactPointerEvent<HTMLElement>) {
		if (picksUp(event, { form, inactive, linksDrag: design.linksDrag }))
			onDown(event);
	}
	useCoverFocus({
		activeCover,
		cardId: card.id,
		covered,
		exiting,
		section,
	});
	useCoverScrollSync({
		isCover: shape === "cover",
		cardId: card.id,
		initialScrollTop,
		section,
	});

	const draw = useContentMotion({
		section,
		form,
		below: place === "below" && form !== "sheet",
		held,
	});
	/* a Cover's Heading is its lift handle, unless another Sheet covers it */
	const grabs = shape === "cover" && !inactive;
	/* Solid semantic border cue: red when dismissing/leaving, blue when
	   expanding, resting border otherwise. Stationery stays 100% opaque. */
	const borderColor = resolveBorderColor(
		shape,
		depth,
		pastCommit || fate === "leave",
		fate === "open",
	);
	const boxStyle = ground
		? {
				insetInlineStart,
				top,
				width,
				height,
				zIndex: effectiveZ,
			}
		: {
				insetInlineStart,
				top,
				width,
				height,
				x: shownX,
				y: shownY,
				rotate,
				scale,
				originY,
				opacity,
				zIndex: effectiveZ,
				...(instantExit ? { visibility: "hidden" as const } : {}),
			};
	const subject = card.subject;
	const view = (as: Form): SubjectView<S> => ({
		form: as,
		place,
		ground,
		covered: inactive,
		lit,
		...actions,
	});

	return (
		/* Isolate Cover's PresenceContext so only `useCoverPresence` drives
		   unmount timing and descendant `<motion.*>` nodes never block exit. */
		<PresenceContext.Provider value={null}>
			<PresentationBox
				as={motion.article}
				form={shape}
				lift={held ? 1 : 0}
				depth={depth}
				ref={section}
				tabIndex={activeCover ? -1 : undefined}
				inert={inactive || undefined}
				aria-hidden={inactive || undefined}
				aria-label={`${renderer.label(subject)} ${resolveAriaSuffix(ground, sheet)}`}
				data-card-id={card.id}
				data-form={resolveDataForm(ground, form, covered)}
				data-exiting={exiting ? "true" : undefined}
				data-place={sheet ? undefined : place}
				{...gestureData({ held, swiping, fate, pastCommit })}
				data-pane={paneId}
				data-sheet-id={sheetId ?? undefined}
				/* The border is the arm state. Grounds keep a flat static box with
				   no resting transform or border animation so full-viewport scroll
				   layers avoid unnecessary GPU compositing surfaces. */
				initial={false}
				animate={ground ? undefined : { borderColor }}
				transition={ground ? undefined : transition(NOTE_BORDER)}
				style={boxStyle}
				onPointerDown={down}
				/* the shadow and surface plane follow form and lift as state: they
				   are no part of a move, so they ride a short ease-out */
				className={`${inactive ? "pointer-events-none" : "pointer-events-auto"} absolute outline-none transition-[box-shadow,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]`}
			>
				<PresentationContent
					form={shape}
					columnRem={renderer.columnRem(subject)}
					heading={renderer.render(subject, view(form), "heading")}
					body={renderer.render(subject, view(form), "body")}
					chrome={{ back, clear, dock }}
					grab={grabs}
					keys={keys.length ? <KeyHandles controls={keys} /> : null}
					scrollResetKey={shape === "cover" ? card.id : undefined}
					draw={draw}
				/>
			</PresentationBox>
		</PresenceContext.Provider>
	);
}
