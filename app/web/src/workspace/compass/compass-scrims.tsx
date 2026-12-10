import {
	type Box,
	boxStyle,
	DECK_TOP_REM,
	type DeckPlacementOptions,
	deckSlots,
	dropRegions,
	type PaneNode,
	type PlacementStyle,
	type Presentation,
	paneAnchor,
	placementStyle,
	sheetZ,
	type WritingDirection,
	Z,
} from "compass";
import {
	type AnimationPlaybackControls,
	animate,
	motion,
	useMotionValue,
} from "motion/react";
import {
	type ReactNode,
	type PointerEvent as ReactPointerEvent,
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
} from "react";
import { useDeckReducedMotion } from "@/workspace/motion/reduced-motion";
import { useDeckMotion } from "@/workspace/motion/runtime-config";
import { DropZones } from "./drop-zones";
import {
	type DeckLayerHandle,
	type Destination,
	type Drag,
	type Fate,
	homeLabel,
	type NoteHandle,
} from "./gesture";
import { PresentationView, type SheetActions } from "./presentation-view";
import type { SheetView } from "./sheets";
import type { SubjectRenderer } from "./subject";
import type { DeckAnchorMeta, TailRevealMeta } from "./use-deck-anchors";

const ignore = () => {};

/**
 * Single composited fade layer for one Deck's Cards.
 *
 * Stays `position: static` as a CSS Grid item (`col-start-1 row-start-1`) inside
 * `[data-deck-frame]` so `position: absolute` children keep `[data-deck-frame]`
 * as their CSS Anchor Positioning containing block, while grid-item `z-index`
 * elevates the composited opacity group to `Z.deck` while fading and lowers it
 * to `coveredZ` strictly behind `<CoverScrim>` and Covers while covered.
 */
export function DeckFadeLayer({
	deckId,
	covered = false,
	coveredZ = sheetZ(0),
	enterMeta,
	onEntered,
	shouldRevealInstantly,
	onCoverRevealHandled,
	registerDeckLayer,
	children,
}: {
	readonly deckId: string;
	readonly covered?: boolean;
	readonly coveredZ?: number;
	readonly enterMeta: DeckAnchorMeta | null;
	readonly onEntered: () => void;
	readonly shouldRevealInstantly?: () => boolean;
	readonly onCoverRevealHandled?: () => void;
	readonly registerDeckLayer: (
		deckId: string,
		handle: DeckLayerHandle | null,
	) => void;
	readonly children: ReactNode;
}) {
	const {
		transition,
		DECK_ENTER,
		DECK_REDUCED,
		DECK_COVER_HIDE,
		DECK_COVER_SHOW,
		COVER_REDUCED,
	} = useDeckMotion();
	const reduce = useDeckReducedMotion();
	const layerRef = useRef<HTMLDivElement>(null);
	const opacity = useMotionValue(covered ? 0 : 1);
	const onEnteredRef = useRef(onEntered);
	onEnteredRef.current = onEntered;
	const enterMetaRef = useRef(enterMeta);
	enterMetaRef.current = enterMeta;
	const shouldRevealInstantlyRef = useRef(shouldRevealInstantly);
	shouldRevealInstantlyRef.current = shouldRevealInstantly;
	const onCoverRevealHandledRef = useRef(onCoverRevealHandled);
	onCoverRevealHandledRef.current = onCoverRevealHandled;

	const setFading = useCallback((active: boolean) => {
		const el = layerRef.current;
		if (!el) return;
		if (active) el.style.zIndex = String(Z.deck);
		else el.style.removeProperty("z-index");
	}, []);

	const activeEnterRef = useRef<{
		readonly control: AnimationPlaybackControls;
		readonly markFinished: () => void;
	} | null>(null);
	const activeCoverFadeRef = useRef<AnimationPlaybackControls | null>(null);

	const stopCoverFade = useCallback(() => {
		activeCoverFadeRef.current?.stop();
		activeCoverFadeRef.current = null;
	}, []);

	const cancelEnter = useCallback(() => {
		stopCoverFade();
		const active = activeEnterRef.current;
		if (active) {
			activeEnterRef.current = null;
			active.markFinished();
			active.control.stop();
			onEnteredRef.current();
		}
		const el = layerRef.current;
		if (el) el.style.removeProperty("visibility");
		opacity.jump(1);
		setFading(false);
	}, [opacity, setFading, stopCoverFade]);

	const handleRef = useRef<DeckLayerHandle>({
		opacity,
		setFading,
		cancelEnter,
	});
	handleRef.current = { opacity, setFading, cancelEnter };

	useEffect(() => {
		const proxy: DeckLayerHandle = {
			opacity,
			setFading: (active) => handleRef.current.setFading(active),
			cancelEnter: () => handleRef.current.cancelEnter(),
		};
		registerDeckLayer(deckId, proxy);
		return () => {
			registerDeckLayer(deckId, null);
		};
	}, [deckId, opacity, registerDeckLayer]);

	/* Initial cold deal entrance (skipped when mounted already covered). */
	useLayoutEffect(() => {
		const meta = enterMetaRef.current;
		if (covered || !meta || meta.keyboard || meta.warm) {
			if (meta) onEnteredRef.current();
			return;
		}
		setFading(true);
		opacity.jump(0);
		const control = animate(
			opacity,
			1,
			transition(reduce ? DECK_REDUCED : DECK_ENTER),
		);
		let finished = false;
		const markFinished = () => {
			finished = true;
		};
		activeEnterRef.current = { control, markFinished };
		void control.then(() => {
			if (finished) return;
			finished = true;
			if (activeEnterRef.current?.markFinished === markFinished) {
				activeEnterRef.current = null;
			}
			setFading(false);
			onEnteredRef.current();
		});
		return () => {
			if (finished) return;
			finished = true;
			if (activeEnterRef.current?.markFinished === markFinished) {
				activeEnterRef.current = null;
			}
			control.stop();
			opacity.jump(1);
			setFading(false);
		};
	}, [
		DECK_ENTER,
		DECK_REDUCED,
		covered,
		deckId,
		opacity,
		reduce,
		setFading,
		transition,
	]);

	/* Calm Deck handoff behind a Rising Sheet Cover: recedes on `DECK_COVER_HIDE`
	   strictly behind `CoverScrim` + Cover, and returns as one opaque unit on
	   `DECK_COVER_SHOW` (or `0ms` on Escape / LiftSheet). */
	const wasCoveredRef = useRef<boolean | null>(null);
	useLayoutEffect(() => {
		const el = layerRef.current;
		const prev = wasCoveredRef.current;
		wasCoveredRef.current = covered;

		if (prev === null) {
			if (covered && el) {
				el.style.zIndex = String(coveredZ);
				el.style.visibility = "hidden";
				opacity.jump(0);
			}
			return;
		}
		if (prev === covered) return;

		stopCoverFade();
		if (covered) {
			if (activeEnterRef.current) {
				const active = activeEnterRef.current;
				activeEnterRef.current = null;
				active.markFinished();
				active.control.stop();
				onEnteredRef.current();
			}
			if (el) {
				el.style.zIndex = String(coveredZ);
				el.style.removeProperty("visibility");
			}
			onCoverRevealHandledRef.current?.();
			const hideSpec = transition(
				reduce ? COVER_REDUCED : DECK_COVER_HIDE,
			);
			const control = animate(opacity, 0, hideSpec);
			activeCoverFadeRef.current = control;
			let cancelled = false;
			void control.then(() => {
				if (cancelled) return;
				if (activeCoverFadeRef.current === control) {
					activeCoverFadeRef.current = null;
				}
				if (layerRef.current) {
					layerRef.current.style.visibility = "hidden";
				}
			});
			return () => {
				cancelled = true;
				control.stop();
				if (activeCoverFadeRef.current === control) {
					activeCoverFadeRef.current = null;
				}
			};
		}

		if (el) el.style.removeProperty("visibility");
		const instant = Boolean(shouldRevealInstantlyRef.current?.());
		onCoverRevealHandledRef.current?.();
		if (instant) {
			opacity.jump(1);
			setFading(false);
			return;
		}
		setFading(true);
		const showSpec = transition(reduce ? COVER_REDUCED : DECK_COVER_SHOW);
		const control = animate(opacity, 1, showSpec);
		activeCoverFadeRef.current = control;
		let cancelled = false;
		void control.then(() => {
			if (cancelled) return;
			if (activeCoverFadeRef.current === control) {
				activeCoverFadeRef.current = null;
			}
			setFading(false);
		});
		return () => {
			cancelled = true;
			control.stop();
			if (activeCoverFadeRef.current === control) {
				activeCoverFadeRef.current = null;
			}
			setFading(false);
		};
	}, [
		COVER_REDUCED,
		DECK_COVER_HIDE,
		DECK_COVER_SHOW,
		covered,
		coveredZ,
		opacity,
		reduce,
		setFading,
		stopCoverFade,
		transition,
	]);

	return (
		<motion.div
			ref={layerRef}
			data-deck-layer={deckId}
			data-covered={covered || undefined}
			inert={covered || undefined}
			aria-hidden={covered || undefined}
			style={{ opacity }}
			className="pointer-events-none col-start-1 row-start-1"
		>
			{children}
		</motion.div>
	);
}

/** Drop zone overlays rendered across the shown Pane while a Card is held. */
export function renderDropZones<S>({
	shown,
	restBoxes,
	drag,
	renderer,
	rem,
	barRemOf,
	direction,
	destination,
	zonesShown,
}: {
	readonly shown: readonly PaneNode<S>[];
	readonly restBoxes: Readonly<Record<string, Box>>;
	readonly drag: Drag<S>;
	readonly renderer: SubjectRenderer<S>;
	readonly rem: number;
	readonly barRemOf: (pane: PaneNode<S>) => number;
	readonly direction: WritingDirection;
	readonly destination: Destination | null;
	readonly zonesShown: boolean;
}): ReactNode[] {
	return shown.flatMap((pane) => {
		const box = restBoxes[pane.id];
		return box
			? [
					<DropZones
						key={`zones-${pane.id}`}
						paneId={pane.id}
						regions={dropRegions(
							box,
							renderer.columnRem(drag.card.subject),
							rem,
							{
								barRem: barRemOf(pane),
								direction,
								edges: false,
							},
						)}
						destination={destination}
						homeLabel={homeLabel(drag)}
						shown={zonesShown}
					/>,
				]
			: [];
	});
}

function resolveDeckCardFate(
	held: boolean,
	swiping: boolean,
	swipeExpandArmed: boolean,
	fate: Fate | null,
): Fate | null {
	if (!held) return null;
	if (!swiping) return fate;
	return swipeExpandArmed ? "open" : null;
}

/** Renders a Sheet's Deck Cards with depth hierarchy & contextual anchor motion. */
export function renderDeckCards<S>({
	sheet,
	openIds,
	covered = false,
	openScale,
	direction,
	drag,
	returning,
	pastCommit,
	destination,
	fate,
	renderer,
	optionsFor,
	enterMetaFor,
	markCardEntered,
	tailRevealFor,
	markTailRevealed,
	register,
	cardActionsOf,
	onExpandCard,
	onLiftCard,
	onCardDown,
}: {
	readonly sheet: SheetView<S>;
	readonly openIds: ReadonlySet<string>;
	/** When covered by a Cover above, keeps all Deck Cards seated intact at `opacity: 0`. */
	readonly covered?: boolean;
	readonly openScale: number;
	readonly direction: WritingDirection;
	readonly drag: Drag<S> | null;
	readonly returning: boolean;
	readonly pastCommit: boolean;
	readonly destination: Destination | null;
	readonly fate: Fate | null;
	readonly renderer: SubjectRenderer<S>;
	readonly optionsFor: (
		deckId: string,
		count: number,
	) => DeckPlacementOptions | undefined;
	readonly enterMetaFor: (
		deckId: string,
		cardId: string,
	) => DeckAnchorMeta | null;
	readonly markCardEntered: (deckId: string, cardId: string) => void;
	readonly tailRevealFor: (
		deckId: string,
		cardId: string,
		slotIndex: number,
		openAt: number,
	) => TailRevealMeta | null;
	readonly markTailRevealed: (deckId: string, cardId: string) => void;
	readonly register: (
		id: string,
		handle: NoteHandle | null,
		expected?: NoteHandle,
	) => void;
	readonly cardActionsOf: (presentationId: string) => SheetActions<S>;
	readonly onExpandCard: (sheetId: string, card: Presentation<S>) => void;
	readonly onLiftCard: (card: Presentation<S>, sheet: SheetView<S>) => void;
	readonly onCardDown: (
		event: ReactPointerEvent<HTMLElement>,
		card: Presentation<S>,
		sheet: SheetView<S>,
	) => void;
}): ReactNode[] {
	const deck = sheet.deck;
	if (!deck) return [];
	const anchor = paneAnchor(sheet.paneId);
	const cards = covered
		? deck.cards
		: deck.cards.filter((card) => !openIds.has(card.id));
	const deckOptions = optionsFor(deck.id, cards.length);
	const slots = deckSlots(
		cards,
		deck.frontId,
		openScale,
		deckOptions ?? DECK_TOP_REM,
	);
	const swiping =
		!covered &&
		drag?.phase === "swiping" &&
		drag.deckSheet === sheet.sheetId;
	const swipeDismissArmed =
		swiping && pastCommit && drag?.swipeAction === "dismiss";
	const swipeExpandArmed =
		swiping && pastCommit && drag?.swipeAction === "expand";
	const sweeps =
		!covered &&
		drag?.deckSheet === sheet.sheetId &&
		(swiping ? swipeDismissArmed : destination?.kind === "sweep");
	const openIndex = slots.findIndex((slot) => slot.place === "open");
	const openAt = openIndex === -1 ? Math.max(0, slots.length - 1) : openIndex;
	const openIsLast = slots.at(-1)?.place === "open";
	return slots.map(
		({ card, place, depth, placement, z: restingZ }, index) => {
			const held =
				!covered &&
				drag !== null &&
				drag.phase !== "pressed" &&
				drag.card.id === card.id;
			const floating = held && !returning && !swiping;
			const z = floating ? Z.held : restingZ;
			const cardFate = resolveDeckCardFate(
				held,
				swiping,
				swipeExpandArmed,
				fate,
			);
			const name = renderer.label(card.subject);
			return (
				<PresentationView
					key={card.id}
					renderer={renderer}
					card={card}
					form="card"
					place={place}
					depth={depth}
					growsFromTop={place === "open" && openIsLast}
					enterMeta={covered ? null : enterMetaFor(deck.id, card.id)}
					onEntered={() => markCardEntered(deck.id, card.id)}
					tailReveal={
						covered
							? null
							: tailRevealFor(deck.id, card.id, index, openAt)
					}
					onTailRevealed={() => markTailRevealed(deck.id, card.id)}
					placement={
						floating
							? boxStyle(drag.origin, direction)
							: placementStyle(placement, anchor)
					}
					z={z}
					held={held}
					lifted={floating && drag.lifted}
					fate={cardFate}
					swiping={swiping}
					pastCommit={sweeps}
					paneId={sheet.paneId}
					sheetId={null}
					ground={false}
					covered={covered}
					lit={null}
					register={register}
					keys={
						covered
							? []
							: [
									{
										text: "Open",
										label: `Open ${name} as a Cover`,
										enabled: drag === null,
										onPress: () =>
											onExpandCard(sheet.sheetId, card),
									},
									{
										text: "Lift",
										label: `Lift ${name}`,
										enabled: drag === null,
										onPress: () => onLiftCard(card, sheet),
									},
								]
					}
					actions={cardActionsOf(card.id)}
					onDown={
						covered
							? ignore
							: (event) => onCardDown(event, card, sheet)
					}
				/>
			);
		},
	);
}

/** Pane-scoped backdrop scrim dimmed beneath open modal Covers (never beneath inline Decks). */
export function CoverScrim({
	paneId,
	placement,
	visible,
	interactive,
}: {
	readonly paneId: string;
	readonly placement: PlacementStyle;
	readonly visible: boolean;
	readonly interactive: boolean;
}) {
	return (
		<div
			aria-hidden="true"
			data-scrim="cover"
			data-pane={paneId}
			style={{
				...placement,
				zIndex: visible ? sheetZ(1) : sheetZ(0),
			}}
			className={`absolute bg-[var(--scrim-cover)] transition-opacity ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:duration-100 ${visible ? "opacity-100 duration-200" : "opacity-0 duration-150"} ${interactive ? "pointer-events-auto overflow-hidden overscroll-contain" : "pointer-events-none"}`}
		/>
	);
}
