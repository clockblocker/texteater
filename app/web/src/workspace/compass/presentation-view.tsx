import {
	type PlacementStyle,
	type Presentation,
	sheetZ,
	tailScaleForDepth,
	Z,
} from "compass";
import { motion, PresenceContext, useMotionValue } from "motion/react";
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
	type KeyHandleControl,
	KeyHandles,
} from "@/presentation/heading";
import { PresentationBox } from "@/presentation/presentation-box";
import {
	PresentationErrorBoundary,
	PresentationHostProvider,
} from "@/presentation/presentation-content";
import { restingBorder } from "@/presentation/skin";
import { useDeckReducedMotion } from "@/workspace/motion/reduced-motion";
import { useDeckMotion } from "@/workspace/motion/runtime-config";
import { useContentMotion } from "./content-motion";
import type { NoteHandle } from "./deck-gesture";
import type { Form, Place, SubjectRenderer, SubjectView } from "./subject";
import { useCardSlotMotion } from "./use-card-slot-motion";
import { useCoverPresence } from "./use-cover-presence";
import type { DeckAnchorMeta, TailRevealMeta } from "./use-deck-anchors";
import { useDeckEnter } from "./use-deck-enter";

/**
 * What a Note's Segments and Links do, and how it updates its Deck.
 * A Card's Segments and Links do nothing, while its Deck still reconciles.
 */
export type SheetActions<S> = {
	readonly deal: SubjectView<S>["deal"];
	readonly follow: SubjectView<S>["follow"];
	readonly reconcile: SubjectView<S>["reconcile"];
	readonly line: SubjectView<S>["line"];
	readonly walk: SubjectView<S>["walk"];
};

export function inertActions<S>(): SheetActions<S> {
	return {
		deal: () => {},
		follow: () => {},
		reconcile: () => {},
		line: null,
		walk: () => {},
	};
}

function cardOriginY(place: Place, growsFromTop: boolean): 0 | 0.5 | 1 {
	if (place === "above") return 0;
	if (place === "below") return 1;
	return growsFromTop ? 0 : 0.5;
}

function resolveCardBorder(
	shape: PresentationForm,
	depth: number,
	dismissArmed: boolean,
	expandArmed: boolean,
): string {
	if (dismissArmed) {
		return "color-mix(in oklab, var(--destructive) 68%, var(--border-card-rest))";
	}
	if (expandArmed) {
		return "color-mix(in oklab, var(--link) 62%, var(--border-card-rest))";
	}
	return restingBorder(shape, depth);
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
	exiting,
	section,
}: {
	readonly activeCover: boolean;
	readonly cardId: string;
	readonly exiting: boolean;
	readonly section: RefObject<HTMLElement | null>;
}) {
	const previousFocus = useRef<HTMLElement | null>(null);
	const wasActiveCover = useRef(false);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- coordinates DOM focus entry into an active Cover and restores prior focus on exit
	useEffect(() => {
		if (!activeCover) {
			if (wasActiveCover.current && exiting) {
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
	}, [activeCover, cardId, exiting, section]);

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
	cardId,
	initialScrollTop,
	section,
}: {
	readonly cardId: string;
	readonly initialScrollTop: number;
	readonly section: RefObject<HTMLElement | null>;
}) {
	const lastCardIdRef = useRef<string | null>(null);
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- syncs DOM scroller.scrollTop and ResizeObserver fallback when a Cover mounts or peer-replaces
	useLayoutEffect(() => {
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
	}, [cardId, initialScrollTop, section]);
}

function useCardUncoverReset({
	covered,
	restScale,
	x,
	y,
	opacity,
	scale,
}: {
	readonly covered: boolean;
	readonly restScale: number;
	readonly x: { jump: (v: number) => void };
	readonly y: { jump: (v: number) => void };
	readonly opacity: { jump: (v: number) => void };
	readonly scale: { jump: (v: number) => void };
}) {
	/* When a Deck Card was pulled upward to Expand, keep its live offset while
	   `<DeckFadeLayer>` fades out, then reset cleanly on the first frame the
	   Deck returns (`opacity: 0 → 1`). */
	const wasCoveredRef = useRef(covered);
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- resets imperatively animated MotionValues when a covered Deck Card returns to view
	useLayoutEffect(() => {
		const wasCovered = wasCoveredRef.current;
		wasCoveredRef.current = covered;
		if (wasCovered && !covered) {
			x.jump(0);
			y.jump(0);
			opacity.jump(1);
			scale.jump(restScale);
		}
	}, [covered, opacity, restScale, scale, x, y]);
}

/** Whether a pointer-down on a resting Deck Card starts a Deck gesture. */
function canPickCard(
	event: ReactPointerEvent<HTMLElement>,
	inactive: boolean,
): boolean {
	if (inactive) return false;
	const target = event.target as HTMLElement;
	if (target.closest("button")) return false;
	/* A press on a scrollbar scrolls; it never picks the Card up (works in LTR and RTL). */
	if (target.hasAttribute("data-scroller")) {
		const rect = target.getBoundingClientRect();
		if (rect.width > 0) {
			const contentStart = rect.left + target.clientLeft;
			const contentEnd = contentStart + target.clientWidth;
			if (event.clientX < contentStart || event.clientX >= contentEnd) {
				return false;
			}
		} else {
			const rtl = getComputedStyle(target).direction === "rtl";
			const onScrollbar = rtl
				? event.nativeEvent.offsetX < 0
				: event.nativeEvent.offsetX >= target.clientWidth;
			if (onScrollbar) return false;
		}
	}
	return true;
}

function makeSubjectView<S>(
	form: Form,
	place: Place,
	ground: boolean,
	covered: boolean,
	lit: string | null,
	actions: SheetActions<S>,
): SubjectView<S> {
	return {
		form,
		place,
		ground,
		covered,
		lit,
		...actions,
	};
}

/**
 * Ground Sheet presentation: static container-relative CSS on a plain
 * `<article>` with zero MotionValues, zero FLIP hooks, and zero GPU compositing
 * overhead (web ADR 0006, 0012).
 */
export function GroundPresentationView<S>({
	renderer,
	card,
	placement,
	sheetId,
	covered,
	lit,
	actions,
}: {
	readonly renderer: SubjectRenderer<S>;
	readonly card: Presentation<S>;
	readonly placement: PlacementStyle;
	readonly sheetId: string;
	readonly covered: boolean;
	readonly lit: string | null;
	readonly actions: SheetActions<S>;
}) {
	const draw = useContentMotion({ form: "sheet" });
	const subject = card.subject;
	const view = makeSubjectView("sheet", "open", true, covered, lit, actions);

	return (
		<PresentationBox
			as="article"
			form="ground"
			lift={0}
			depth={0}
			inert={covered || undefined}
			aria-hidden={covered || undefined}
			aria-label={`${renderer.label(subject)} ground`}
			data-card-id={card.id}
			data-form="ground"
			data-sheet-id={sheetId}
			style={{
				...placement,
				zIndex: sheetZ(0),
			}}
			className={`${covered ? "pointer-events-none" : "pointer-events-auto"} absolute outline-none`}
		>
			<PresentationHostProvider
				value={{
					form: "ground",
					columnRem: renderer.columnRem(subject),
					chrome: { back: null, clear: null, dock: null },
					grab: false,
					keys: null,
					draw,
				}}
			>
				<PresentationErrorBoundary
					fallbackTitle={renderer.label(subject)}
					resetKey={card.id}
				>
					{renderer.render(subject, view)}
				</PresentationErrorBoundary>
			</PresentationHostProvider>
		</PresentationBox>
	);
}

/**
 * Modal Rising Sheet Cover presentation: static container-relative CSS +
 * 3 GPU-only `useCoverPresence` MotionValues (`y`, `scale`, `opacity`), modal
 * focus management, and scroll restoration across Cover stack transitions
 * (web ADR 0006, 0017).
 */
export function CoverPresentationView<S>({
	renderer,
	card,
	placement,
	sheetId,
	lit,
	skipEnter,
	initialScrollTop,
	shouldExitInstantly,
	registerExitFlush,
	onExited,
	back,
	clear,
	dock,
	actions,
}: {
	readonly renderer: SubjectRenderer<S>;
	readonly card: Presentation<S>;
	readonly placement: PlacementStyle;
	readonly sheetId: string;
	readonly lit: string | null;
	readonly skipEnter: boolean;
	readonly initialScrollTop: number;
	readonly shouldExitInstantly?: () => boolean;
	readonly registerExitFlush?: (flush: (() => void) | null) => void;
	readonly onExited?: () => void;
	readonly back: HeadingControl | null;
	readonly clear: HeadingControl | null;
	readonly dock: HeadingControl | null;
	readonly actions: SheetActions<S>;
}) {
	const reduce = useDeckReducedMotion();
	const section = useRef<HTMLElement>(null);
	const y = useMotionValue(0);
	const scale = useMotionValue(1);
	const opacity = useMotionValue(1);

	const { exiting } = useCoverPresence({
		isCover: true,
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
	const activeCover = !exiting;
	const effectiveZ = exiting
		? instantExit
			? sheetZ(1)
			: Z.deck + 10
		: sheetZ(2);

	useCoverFocus({
		activeCover,
		cardId: card.id,
		exiting,
		section,
	});
	useCoverScrollSync({
		cardId: card.id,
		initialScrollTop,
		section,
	});

	const draw = useContentMotion({ form: "sheet" });
	const subject = card.subject;
	const view = makeSubjectView("sheet", "open", false, exiting, lit, actions);

	return (
		/* Isolate Cover's PresenceContext so only `useCoverPresence` drives
		   unmount timing and descendant `<motion.*>` nodes never block exit. */
		<PresenceContext.Provider value={null}>
			<PresentationBox
				as={motion.article}
				form="cover"
				lift={0}
				depth={0}
				ref={section}
				tabIndex={activeCover ? -1 : undefined}
				inert={exiting || undefined}
				aria-hidden={exiting || undefined}
				aria-label={`${renderer.label(subject)} sheet`}
				data-card-id={card.id}
				data-form="sheet"
				data-exiting={exiting ? "true" : undefined}
				data-sheet-id={sheetId}
				style={{
					...placement,
					y,
					scale,
					opacity,
					zIndex: effectiveZ,
					...(instantExit ? { visibility: "hidden" as const } : {}),
				}}
				className={`${exiting ? "pointer-events-none" : "pointer-events-auto"} absolute outline-none transition-[box-shadow,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]`}
			>
				<PresentationHostProvider
					value={{
						form: "cover",
						columnRem: renderer.columnRem(subject),
						chrome: { back, clear, dock },
						grab: false,
						keys: null,
						scrollResetKey: card.id,
						draw,
					}}
				>
					<PresentationErrorBoundary
						fallbackTitle={renderer.label(subject)}
						resetKey={card.id}
					>
						{renderer.render(subject, view)}
					</PresentationErrorBoundary>
				</PresentationHostProvider>
			</PresentationBox>
		</PresenceContext.Provider>
	);
}

/**
 * Resting Deck Card presentation: container-relative CSS slot placement,
 * GPU-only FLIP slot translation (`useCardSlotMotion`), rigid-body deal
 * emergence (`useDeckEnter`), ADR 0016 fold-to-close / expand-upward swipe
 * handles, and direct keyboard handles (`Open`, `Front`, `Close`).
 */
export function CardPresentationView<S>({
	renderer,
	card,
	place,
	depth,
	growsFromTop,
	enterMeta,
	onEntered,
	tailReveal,
	onTailRevealed,
	placement,
	z,
	swiping,
	dismissArmed,
	expandArmed,
	covered,
	register,
	keys,
	actions,
	onDown,
}: {
	readonly renderer: SubjectRenderer<S>;
	readonly card: Presentation<S>;
	readonly place: Place;
	readonly depth: number;
	readonly growsFromTop: boolean;
	readonly enterMeta: DeckAnchorMeta | null;
	readonly onEntered: () => void;
	readonly tailReveal: TailRevealMeta | null;
	readonly onTailRevealed: () => void;
	readonly placement: PlacementStyle;
	readonly z: number;
	readonly swiping: boolean;
	readonly dismissArmed: boolean;
	readonly expandArmed: boolean;
	readonly covered: boolean;
	readonly register: (
		id: string,
		handle: NoteHandle | null,
		expected?: NoteHandle,
	) => void;
	readonly keys: readonly KeyHandleControl[];
	readonly actions: SheetActions<S>;
	readonly onDown: (event: ReactPointerEvent<HTMLElement>) => void;
}) {
	const { transition, MORPH, OPEN_SCALE, NOTE_BORDER } = useDeckMotion();
	const reduce = useDeckReducedMotion();
	const section = useRef<HTMLElement>(null);
	const shape = cardForm(place);
	const restScale = tailScaleForDepth(
		place === "open" ? 0 : depth,
		OPEN_SCALE,
	);
	const originY = cardOriginY(place, growsFromTop);

	const { handle, x, y, shownX, shownY, scale, opacity, setCancelEnter } =
		useCardSlotMotion({
			element: section,
			place: placement,
			covered,
			reduce,
			MORPH,
			restScale,
			originY,
		});

	const cancelEnter = useDeckEnter({
		element: section,
		enterMeta: covered ? null : enterMeta,
		tailReveal: covered ? null : tailReveal,
		swiping,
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
		restScale,
		x,
		y,
		opacity,
		scale,
	});

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- registers this Deck Card's imperative NoteHandle with the gesture registry
	useLayoutEffect(() => {
		if (covered) return;
		const own = handle.current;
		register(card.id, own);
		return () => {
			register(card.id, null, own);
		};
	}, [card.id, covered, handle, register]);

	function down(event: ReactPointerEvent<HTMLElement>) {
		if (canPickCard(event, covered)) onDown(event);
	}

	const draw = useContentMotion({ form: "card" });
	const borderColor = resolveCardBorder(
		shape,
		depth,
		dismissArmed,
		expandArmed,
	);
	const subject = card.subject;
	const view = makeSubjectView("card", place, false, covered, null, actions);

	return (
		<PresentationBox
			as={motion.article}
			form={shape}
			lift={swiping ? 1 : 0}
			depth={depth}
			ref={section}
			inert={covered || undefined}
			aria-hidden={covered || undefined}
			aria-label={`${renderer.label(subject)} card`}
			data-card-id={card.id}
			data-form={covered ? "covered-card" : "card"}
			data-place={place}
			data-swiping={swiping || undefined}
			data-past={dismissArmed}
			initial={false}
			animate={{ borderColor }}
			transition={transition(NOTE_BORDER)}
			style={{
				...placement,
				x: shownX,
				y: shownY,
				scale,
				originY,
				opacity,
				zIndex: z,
			}}
			onPointerDown={down}
			className={`${covered ? "pointer-events-none" : "pointer-events-auto"} absolute outline-none transition-[box-shadow,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]`}
		>
			<PresentationHostProvider
				value={{
					form: shape,
					columnRem: renderer.columnRem(subject),
					chrome: { back: null, clear: null, dock: null },
					grab: false,
					keys: keys.length ? <KeyHandles controls={keys} /> : null,
					draw,
				}}
			>
				<PresentationErrorBoundary
					fallbackTitle={renderer.label(subject)}
					resetKey={card.id}
				>
					{renderer.render(subject, view)}
				</PresentationErrorBoundary>
			</PresentationHostProvider>
		</PresentationBox>
	);
}
