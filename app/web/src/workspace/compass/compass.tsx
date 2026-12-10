import {
	type Box,
	boxStyle,
	coverPlacement,
	DECK_TOP_REM,
	deckColumnIn,
	findPane,
	groundPlacement,
	openIds,
	type PaneNode,
	type Presentation,
	paneAnchor,
	placementStyle,
	restingCards,
	returnBandIn,
	sheetZ,
	Z,
} from "compass";
import { AnimatePresence, MotionConfig } from "motion/react";
import {
	type ReactNode,
	type RefObject,
	useCallback,
	useLayoutEffect,
	useMemo,
	useRef,
} from "react";
import { useMotionPreference } from "@/lib/motion-preference";
import {
	DEFAULT_HEADING_DESIGN,
	HeadingDesignProvider,
} from "@/presentation/heading";
import { VELOCITY_SAMPLE_MS } from "@/workspace/motion/motion-spec";
import { useDeckMotion } from "@/workspace/motion/runtime-config";
import {
	CoverScrim,
	DeckFadeLayer,
	renderDeckCards,
	renderDropZones,
} from "./compass-scrims";
import { buildCoverSheetProps } from "./compass-sheet-props";
import type { DropReading } from "./destination";
import { ReturnZone } from "./drop-zones";
import {
	type DeckLayerHandle,
	type Fate,
	fateOf,
	inHandOf,
	type NoteHandle,
	type ThrowTuning,
} from "./gesture";
import { useNoteMoves, useSweepRunner } from "./note-moves";
import { type PaneScope, renderPane } from "./pane-layer";
import {
	inertActions,
	PresentationView,
	type SheetActions,
} from "./presentation-view";
import { type SheetView, sheetsOf, shownPanes, topSheetOf } from "./sheets";
import type { MenuItem, MenuItemView, SubjectRenderer } from "./subject";
import type { CompassWorkspace } from "./use-compass-workspace";
import { useCoverStack } from "./use-cover-stack";
import { useDeckAnchors } from "./use-deck-anchors";
import { useDismiss } from "./use-dismiss";
import { type PagePress, useDrag } from "./use-drag";
import { useGestureState } from "./use-gesture-state";
import { useGroundFold } from "./use-ground-fold";
import { useKeyboardLift } from "./use-keyboard-lift";
import { usePaneBoxes } from "./use-pane-boxes";
import { useWorkspaceCommands } from "./use-workspace-commands";

/**
 * The Compass renderer: the battery's Pane algebra drawn as Panes with a
 * Ground beneath their Covers, the Decks their Sheets deal, and the Held
 * Card of a Lift (tf-demo ADR 0008). Deck Cards keep one continuous element
 * across rest, drag, and reorder, while modal Covers enter and exit as
 * decoupled Rising Sheets over a calm intact Deck handoff (web ADR 0006).
 *
 * It is generic over the Subject. The application holds the workspace
 * (`useCompassWorkspace`) and says what a Subject is and looks like
 * (`SubjectRenderer`), what the Menu lists, and what each Menu Item's rung
 * shows.
 */
export type CompassProps<S> = {
	workspace: CompassWorkspace<S>;
	renderer: SubjectRenderer<S>;
	/** The Menu's Items, in order: the first rung after the Menu. */
	menu: readonly MenuItem[];
	/** What a Menu Item's rung shows; a selection there goes on the Ground. */
	renderMenuItem: (item: string, view: MenuItemView<S>) => ReactNode;
	/**
	 * Whether a swipe toward inline-start sweeps the whole Deck (issue
	 * 479); without it only a dismissive click, Escape and a new selection
	 * sweep.
	 */
	sweeps?: boolean;
	/** Whether a link in a Heading's title lifts the Sheet when dragged. */
	linksDrag?: boolean;
	/** Draw the drop regions while a Card is in hand; they are read either way. */
	zonesShown?: boolean;
	/**
	 * Filled with what cancels the gesture in progress, if any, for a
	 * change that comes from outside, such as the browser's Back.
	 */
	cancelGestureRef?: RefObject<(() => void) | null>;
	/** Optional desktop action to dock an open Cover into an external Inspector rail. */
	onDockCover?: (paneId: string, sheetId: string, subject: S) => void;
};

export function Compass<S>(props: CompassProps<S>) {
	const { preference } = useMotionPreference();
	return (
		<MotionConfig
			reducedMotion={preference === "ignore" ? "never" : "user"}
		>
			<CompassRuntime {...props} />
		</MotionConfig>
	);
}

const ignore = () => {};

function CompassRuntime<S>({
	workspace,
	renderer,
	menu,
	renderMenuItem,
	linksDrag = DEFAULT_HEADING_DESIGN.linksDrag,
	zonesShown = false,
	sweeps = true,
	cancelGestureRef,
	onDockCover,
}: CompassProps<S>) {
	const {
		OPEN_SCALE,
		COMMIT,
		VELOCITY_STALE_MS,
		THROW_DECELERATION_RATE,
		FLICK_SPEED,
	} = useDeckMotion();
	const tuning: ThrowTuning = {
		sampleMs: VELOCITY_SAMPLE_MS,
		staleMs: VELOCITY_STALE_MS,
		decelerationRate: THROW_DECELERATION_RATE,
		flickSpeed: FLICK_SPEED,
	};
	const { layout, activePaneId } = workspace.state;
	const root = useRef<HTMLDivElement>(null);
	const handles = useRef(new Map<string, NoteHandle>());
	const deckLayers = useRef(new Map<string, DeckLayerHandle>());
	const registerDeckLayer = useCallback(
		(deckId: string, handle: DeckLayerHandle | null) => {
			if (handle) deckLayers.current.set(deckId, handle);
			else deckLayers.current.delete(deckId);
		},
		[],
	);
	const press = useRef<PagePress | null>(null);
	const gesture = useGestureState<S>();
	const { drag, destination, returning, pastCommit } = gesture;
	const moves = useNoteMoves();
	const shown = shownPanes(layout, activePaneId);
	const coverStack = useCoverStack(shown);
	const {
		instantExitSheetIdsRef,
		instantRevealPanesRef,
		markInstantCoverExit,
		markAnimatedCoverExit,
	} = coverStack;
	const paneKey = shown.map((pane) => pane.id).join(",");
	const { paneBoxes, restBoxes, rem, direction, narrow } = usePaneBoxes(
		root,
		paneKey,
	);
	const fold = useGroundFold();
	const anchors = useDeckAnchors({
		root,
		layout,
		rem,
		openScale: OPEN_SCALE,
		direction,
		barRemOf: fold.barRemOf,
	});
	const open = useMemo(() => openIds(layout), [layout]);

	function deckColumnOf(paneId: string): Box | null {
		const box = paneBoxes[paneId];
		if (!box) return null;
		const top = findPane(layout, paneId);
		const deck = top ? topSheetOf(top).deck : null;
		const options = deck
			? anchors.optionsFor(
					deck.id,
					Math.max(1, restingCards(layout, deck).length),
				)
			: undefined;
		return deckColumnIn(box, rem, OPEN_SCALE, options ?? DECK_TOP_REM);
	}
	function reading(card: Presentation<S>): DropReading<S> {
		return {
			layout: workspace.current().layout,
			shown: shownPanes(
				workspace.current().layout,
				workspace.current().activePaneId,
			),
			paneBoxes,
			restBoxes,
			rem,
			direction,
			narrow,
			columnRem: renderer.columnRem(card.subject),
			barRemOf: fold.barRemOf,
			sweeps,
			tuning,
			commit: COMMIT,
			openScale: OPEN_SCALE,
			deckOptionsOf: anchors.optionsFor,
		};
	}

	const cancelDeckSwipeRef = useRef<() => void>(() => {});
	const { cancelQuietSweep, sweepAway } = useSweepRunner<S>({
		handles,
		deckLayers,
		moves,
		metaFor: anchors.metaFor,
		settle: gesture.settle,
	});
	const cancelActiveDeckMotion = useCallback(() => {
		cancelDeckSwipeRef.current();
		cancelQuietSweep();
	}, [cancelQuietSweep]);

	const commands = useWorkspaceCommands({
		workspace,
		smooth: !moves.reduce,
		deckTopOf: (paneId) => {
			const frameBox = root.current?.getBoundingClientRect();
			const column = deckColumnOf(paneId);
			return frameBox && column ? frameBox.top + column.top : null;
		},
		expectedDeckCount: renderer.expectedDeckCount,
		prepareDeal: anchors.prepareDeal,
		cancelQuietSweep: cancelActiveDeckMotion,
		sweepAway,
	});
	const drags = useDrag({
		root,
		workspace,
		gesture,
		moves,
		commands,
		handles,
		deckLayers,
		sweeps,
		direction,
		paneBoxes,
		tuning,
		reading,
		press,
		linksDrag,
		deckColumnOf,
		markInstantCoverExit,
	});
	cancelDeckSwipeRef.current = drags.cancelDeckSwipe;
	const keyboard = useKeyboardLift({
		root,
		gesture,
		drag: drags,
		moves,
		handles,
		renderer,
		direction,
		reading,
	});
	useLayoutEffect(() => {
		if (!cancelGestureRef) return;
		cancelGestureRef.current = () => drags.cancelDrag();
		return () => {
			cancelGestureRef.current = null;
		};
	});
	function handleCoverBack(
		paneId: string,
		sheetId: string,
		options?: { readonly instant?: boolean },
	) {
		if (options?.instant) markInstantCoverExit(paneId, sheetId);
		else markAnimatedCoverExit(paneId);
		commands.coverBack(paneId, sheetId);
	}
	function handleClearCovers(paneId: string) {
		markAnimatedCoverExit(paneId);
		commands.clearCovers(paneId);
	}
	const dismiss = useDismiss({
		root,
		workspace,
		press,
		dragging: () => gesture.dragRef.current !== null,
		swallowClick: drags.swallowClick,
		sweep: commands.sweep,
		coverBack: handleCoverBack,
		clearCovers: handleClearCovers,
		cancelDrag: () => drags.cancelDrag(),
	});

	/* --- render --- */

	const showZones = drag?.phase === "held";
	/* nothing wears a label: the ghost says where a Card opens, the moving
	   Deck says it is being swiped, and the Card's own border and ink say
	   what letting go does to it */
	const fate: Fate | null =
		drag?.phase === "held" ? fateOf(drag, destination) : null;
	const inert = inertActions<S>();
	const register = useCallback(
		(id: string, handle: NoteHandle | null, expected?: NoteHandle) => {
			if (handle) {
				handles.current.set(id, handle);
			} else if (!expected || handles.current.get(id) === expected) {
				handles.current.delete(id);
			}
		},
		[],
	);
	/** A Card's Segments and Links do nothing, but its Deck still keeps up with it. */
	function cardActionsOf(presentationId: string): SheetActions<S> {
		return {
			...inert,
			reconcile: (cards) => commands.reconcile(presentationId, cards),
		};
	}
	/**
	 * What a Sheet's Segments and Links do, bound to its Pane. `line` is a
	 * Rooted Ground's, whose content may walk it.
	 */
	function actionsOf(
		paneId: string,
		sheetId: string,
		presentationId: string,
		line: readonly S[] | null = null,
	): SheetActions<S> {
		return {
			deal: (selection, cards, from) =>
				commands.deal(paneId, sheetId, selection, cards, from),
			follow: (subject, options) =>
				commands.follow(paneId, subject, options),
			liftOnDrag: (event, make) => drags.segmentDown(event, paneId, make),
			reconcile: (cards) => commands.reconcile(presentationId, cards),
			line,
			walk: (keep, to) => commands.walk(paneId, keep, to),
		};
	}
	/** The Rooted Ground's line: the Subjects of its Sheet rungs, bottom first. */
	function lineOf(pane: PaneNode<S>): readonly S[] {
		return pane.line.flatMap((rung) =>
			rung.kind === "Sheet" ? [rung.presentation.subject] : [],
		);
	}
	function handleIn(selector: string): HTMLElement | null {
		return root.current?.querySelector<HTMLElement>(selector) ?? null;
	}

	/** A Sheet's Deck: Cards in slots one Heading row apart (kept seated when covered). */
	function renderDeck(sheet: SheetView<S>, covered: boolean): ReactNode[] {
		return renderDeckCards({
			sheet,
			openIds: open,
			covered,
			openScale: OPEN_SCALE,
			direction,
			drag,
			returning,
			pastCommit,
			destination,
			fate,
			renderer,
			optionsFor: anchors.optionsFor,
			enterMetaFor: anchors.enterMetaFor,
			markCardEntered: anchors.markCardEntered,
			tailRevealFor: anchors.tailRevealFor,
			markTailRevealed: anchors.markTailRevealed,
			register,
			cardActionsOf,
			onExpandCard: commands.expandCard,
			onLiftCard: keyboard.liftCard,
			onCardDown: drags.cardDown,
		});
	}

	function renderSheetPresentation(
		pane: PaneNode<S>,
		sheet: SheetView<S>,
		index: number,
		sheetsCount: number,
		anchor: string,
		rendered: Set<string>,
	): ReactNode {
		const card = sheet.presentation;
		if (!card) return null;
		const isTop = index === sheetsCount - 1;
		rendered.add(card.id);
		const coverProps = buildCoverSheetProps({
			paneId: pane.id,
			sheet,
			card,
			isTop,
			layout,
			workspace,
			label: renderer.label,
			instantExitSheetIdsRef,
			handleIn,
			onCoverBack: handleCoverBack,
			onClearCovers: handleClearCovers,
			onDockCover,
			onAnimatedCoverExit: markAnimatedCoverExit,
			onLiftSheet: keyboard.liftSheet,
		});
		const isCover = !sheet.ground;
		return (
			<PresentationView
				key={sheet.ground ? card.id : sheet.sheetId}
				renderer={renderer}
				card={card}
				form="sheet"
				place="open"
				placement={placementStyle(
					sheet.ground
						? groundPlacement(fold.barRemOf(pane))
						: coverPlacement(narrow),
					anchor,
				)}
				z={sheet.ground ? sheetZ(0) : sheetZ(2)}
				held={false}
				fate={null}
				pastCommit={false}
				paneId={pane.id}
				sheetId={sheet.sheetId}
				ground={sheet.ground}
				covered={!isTop}
				lit={isTop ? (sheet.deck?.selection ?? null) : null}
				register={register}
				skipEnter={
					isCover
						? coverStack.shouldSkipEnter(pane.id, sheet.sheetId)
						: false
				}
				initialScrollTop={
					isCover
						? coverStack.savedScrollTopOf(pane.id, sheet.sheetId)
						: 0
				}
				registerExitFlush={
					isCover
						? (flush) =>
								coverStack.setExitFlush(
									pane.id,
									sheet.sheetId,
									flush,
								)
						: undefined
				}
				{...coverProps}
				actions={actionsOf(
					pane.id,
					sheet.sheetId,
					card.id,
					sheet.ground ? lineOf(pane) : null,
				)}
				onDown={
					isTop
						? (event) => drags.coverHeadingDown(event, sheet)
						: ignore
				}
			/>
		);
	}

	function renderPaneDeckLayer(
		paneId: string,
		sheet: SheetView<S>,
		sheetIndex: number,
		isTopDeck: boolean,
		rendered: Set<string>,
	): ReactNode {
		const deck = sheet.deck;
		if (!deck) return null;
		const covered = !isTopDeck;
		if (isTopDeck) {
			for (const card of restingCards(layout, deck))
				rendered.add(card.id);
		}
		return (
			<DeckFadeLayer
				key={`deck-layer-${deck.id}`}
				deckId={deck.id}
				covered={covered}
				coveredZ={sheetZ(sheetIndex)}
				enterMeta={anchors.deckEnterMetaFor(deck.id)}
				onEntered={() => anchors.markDeckEntered(deck.id)}
				shouldRevealInstantly={() =>
					instantRevealPanesRef.current.has(paneId)
				}
				onCoverRevealHandled={() => {
					instantRevealPanesRef.current.delete(paneId);
				}}
				registerDeckLayer={registerDeckLayer}
			>
				{renderDeck(sheet, covered)}
			</DeckFadeLayer>
		);
	}

	function renderPaneNotes(
		pane: PaneNode<S>,
		rendered: Set<string>,
	): ReactNode[] {
		const notes: ReactNode[] = [];
		const anchor = paneAnchor(pane.id);
		const sheets = sheetsOf(pane);
		const top = topSheetOf(pane);
		const hasCover = sheets.length > 1;
		const paneCoverStyle = placementStyle(groundPlacement(0), anchor);
		const groundSheet = sheets[0];
		if (groundSheet) {
			const groundNode = renderSheetPresentation(
				pane,
				groundSheet,
				0,
				sheets.length,
				anchor,
				rendered,
			);
			if (groundNode) notes.push(groundNode);
			const groundDeck = renderPaneDeckLayer(
				pane.id,
				groundSheet,
				0,
				!hasCover,
				rendered,
			);
			if (groundDeck) notes.push(groundDeck);
		}
		notes.push(
			<CoverScrim
				key={`cover-scrim-${pane.id}`}
				paneId={pane.id}
				placement={paneCoverStyle}
				visible={hasCover}
				interactive={hasCover && !showZones}
			/>,
		);
		const topCover = sheets.length > 1 ? (sheets.at(-1) ?? null) : null;
		const coverNode = topCover
			? renderSheetPresentation(
					pane,
					topCover,
					sheets.length - 1,
					sheets.length,
					anchor,
					rendered,
				)
			: null;
		notes.push(
			<AnimatePresence key={`covers-${pane.id}`}>
				{coverNode}
			</AnimatePresence>,
		);
		if (topCover) {
			const topDeck = renderPaneDeckLayer(
				pane.id,
				topCover,
				sheets.length - 1,
				true,
				rendered,
			);
			if (topDeck) notes.push(topDeck);
		}
		const paneBox = paneBoxes[pane.id];
		if (
			showZones &&
			paneBox &&
			top.deck &&
			drag?.deckSheet === top.sheetId
		) {
			notes.push(
				<ReturnZone
					key={`return-${top.sheetId}`}
					box={returnBandIn(
						paneBox,
						renderer.columnRem(drag.card.subject),
						rem,
						OPEN_SCALE,
						{
							topRem: DECK_TOP_REM,
							...anchors.optionsFor(
								top.deck.id,
								Math.max(
									1,
									restingCards(layout, top.deck).length,
								),
							),
							narrow,
						},
					)}
					active={destination?.kind === "return"}
					shown={zonesShown}
				/>,
			);
		}
		return notes;
	}

	/**
	 * Every Note in whatever form it holds right now:
	 * 1. Ground (`z = sheetZ(0)`)
	 * 2. Ground's `<DeckFadeLayer>` (intact Deck receding strictly below `<CoverScrim>`
	 *    when covered and surfacing at `Z.deck` underneath any exiting Cover)
	 * 3. `<CoverScrim>` (`z = sheetZ(1)` when open, `sheetZ(0)` when closing)
	 * 4. `<AnimatePresence>` active top Cover keyed by `sheet.sheetId` (`z = sheetZ(2)`,
	 *    buried Covers unmounted at 0ms, departing Cover gliding out at `Z.deck + 10`)
	 * 5. Active top Cover's Deck inside its own `<DeckFadeLayer>` (if any)
	 * 6. Any loose Card in hand (`Z.held`) and drop zones.
	 */
	function renderNotes(): ReactNode {
		const notes: ReactNode[] = [];
		const rendered = new Set<string>();
		for (const pane of shown) {
			notes.push(...renderPaneNotes(pane, rendered));
		}
		/* a Card from nowhere, or a Sheet in hand whose Deck is hidden or
		   gone: nothing above drew it, and the hand still holds it */
		const inHand = inHandOf(gesture.loose, drag, rendered);
		if (inHand) {
			const held = drag?.card.id === inHand.card.id;
			notes.push(
				<PresentationView
					key={inHand.card.id}
					renderer={renderer}
					card={inHand.card}
					form="card"
					place="open"
					placement={boxStyle(
						held ? drag.origin : inHand.box,
						direction,
					)}
					z={Z.held}
					held={held}
					lifted={held && Boolean(drag?.lifted)}
					fate={held ? fate : null}
					pastCommit={false}
					paneId={drag?.paneId ?? activePaneId}
					sheetId={null}
					ground={false}
					lit={null}
					register={register}
					actions={cardActionsOf(inHand.card.id)}
					onDown={ignore}
				/>,
			);
		}
		if (showZones && drag) {
			notes.push(
				...renderDropZones({
					shown,
					restBoxes,
					drag,
					renderer,
					rem,
					barRemOf: fold.barRemOf,
					direction,
					destination,
					zonesShown,
				}),
			);
		}
		return notes;
	}

	const paneScope: PaneScope<S> = {
		renderer,
		menu,
		renderMenuItem,
		rem,
		fold,
		drags,
		commands,
		keyboard,
		handleIn,
	};
	const laidOut = shown[0] ?? null;
	return (
		<div
			ref={root}
			data-deck-frame=""
			data-narrow={narrow || undefined}
			tabIndex={-1}
			onPointerDownCapture={(event) => {
				const target = event.target;
				if (
					!(target instanceof Element) ||
					!target.closest(
						"input, textarea, button, a, select, [contenteditable]",
					)
				) {
					root.current?.focus({ preventScroll: true });
				}
				dismiss.pageDown(event);
			}}
			onPointerMoveCapture={dismiss.pageMove}
			onPointerUpCapture={dismiss.pageUp}
			onScrollCapture={(event) => {
				dismiss.pageScroll();
				fold.onScroll(event);
				coverStack.recordCoverScroll(event);
			}}
			onClickCapture={dismiss.pageClick}
			className={`relative grid h-full min-h-0 grid-cols-1 grid-rows-1 overflow-clip ${drag && drag.phase !== "pressed" ? "cursor-grabbing" : ""}`}
			onPointerMove={drags.frameMove}
			onPointerUp={drags.frameUp}
			onPointerCancel={drags.cancelDrag}
		>
			<HeadingDesignProvider value={{ linksDrag }}>
				{laidOut ? renderPane(laidOut, paneScope) : null}
				{/* Every Note, in every form, placed over the Panes. The layer draws
				    no box (`display: contents`) so `[data-deck-frame]` stays every
				    Note's CSS Anchor Positioning containing block, while `<AnimatePresence>`
				    stays scoped strictly to modal Covers per Pane (never swept Decks). */}
				<div
					data-deck-notes=""
					className="pointer-events-none contents"
				>
					{renderNotes()}
				</div>
			</HeadingDesignProvider>
			<div aria-live="polite" className="sr-only">
				{keyboard.announcement}
			</div>
		</div>
	);
}
