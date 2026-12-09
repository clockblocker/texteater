import {
	type Box,
	boxStyle,
	coverPlacement,
	DECK_TOP_REM,
	deckColumnIn,
	deckHolding,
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
import { MotionConfig } from "motion/react";
import {
	type ReactNode,
	type RefObject,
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
import { CoverScrim, renderDeckCards, renderDropZones } from "./compass-scrims";
import type { DropReading } from "./destination";
import { ReturnZone } from "./drop-zones";
import {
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
import {
	previewLayout,
	type SheetView,
	sheetsOf,
	shownPanes,
	topSheetOf,
} from "./sheets";
import type { MenuItem, MenuItemView, SubjectRenderer } from "./subject";
import type { CompassWorkspace } from "./use-compass-workspace";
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
 * Card of a Lift (tf-demo ADR 0008). Every Presentation is one element in
 * every form (ADR 0006): the same `PresentationView` is a Card in a Deck,
 * the Held Card under the pointer, and the Sheet in a Pane; only its box
 * moves, and the Subject's parts read the form and adapt.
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
		THROW_PROJECTION_MS,
		FLICK_SPEED,
	} = useDeckMotion();
	const tuning: ThrowTuning = {
		sampleMs: VELOCITY_SAMPLE_MS,
		staleMs: VELOCITY_STALE_MS,
		projectionMs: THROW_PROJECTION_MS,
		flickSpeed: FLICK_SPEED,
	};
	const { label } = renderer;
	const { layout, activePaneId } = workspace.state;
	const root = useRef<HTMLDivElement>(null);
	const handles = useRef(new Map<string, NoteHandle>());
	const press = useRef<PagePress | null>(null);
	const gesture = useGestureState<S>();
	const { drag, destination, returning, pastCommit } = gesture;
	const moves = useNoteMoves();
	const displayLayout = useMemo(
		() =>
			moves.reduce && drag && !drag.lifted
				? layout
				: previewLayout(layout, drag ? drag.card : null, destination),
		[layout, drag, destination, moves.reduce],
	);
	const { paneBoxes, restBoxes, rem, direction, narrow } = usePaneBoxes(
		root,
		displayLayout,
		activePaneId,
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
	const shown = shownPanes(layout, activePaneId);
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

	const { cancelQuietSweep, sweepAway } = useSweepRunner<S>({
		handles,
		moves,
		direction,
		metaFor: anchors.metaFor,
		settle: gesture.settle,
	});

	const commands = useWorkspaceCommands({
		workspace,
		smooth: !moves.reduce,
		deckTopOf: (paneId) => {
			const frameBox = root.current?.getBoundingClientRect();
			const column = deckColumnOf(paneId);
			return frameBox && column ? frameBox.top + column.top : null;
		},
		prepareDeal: anchors.prepareDeal,
		cancelQuietSweep,
		sweepAway,
	});
	const drags = useDrag({
		root,
		workspace,
		gesture,
		moves,
		commands,
		handles,
		sweeps,
		direction,
		paneBoxes,
		tuning,
		reading,
		press,
		linksDrag,
		deckColumnOf,
	});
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
	const dismiss = useDismiss({
		root,
		workspace,
		press,
		dragging: () => gesture.dragRef.current !== null,
		swallowClick: drags.swallowClick,
		sweep: commands.sweep,
		coverBack: commands.coverBack,
		clearCovers: commands.clearCovers,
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
	const register = (id: string, handle: NoteHandle | null) => {
		if (handle) handles.current.set(id, handle);
		else handles.current.delete(id);
	};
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
			follow: (subject) => commands.follow(paneId, subject),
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

	/**
	 * The top Sheet's Deck: Cards in slots one Heading row apart. While a
	 * ghost Cover hides the Deck, only the Card in hand is drawn, in the
	 * place it has on the Deck it will show again.
	 */
	function renderDeck(sheet: SheetView<S>, heldOnly: boolean): ReactNode[] {
		return renderDeckCards({
			sheet,
			heldOnly,
			openIds: open,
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
			register,
			cardActionsOf,
			onExpandCard: commands.expandCard,
			onLiftCard: keyboard.liftCard,
			onCardDown: drags.cardDown,
		});
	}

	/** The drawn Rooted Pane from the display layout. */
	const drawn = shown.flatMap((pane) => {
		const at = findPane(displayLayout, pane.id);
		return at ? [at] : [];
	});

	/**
	 * Every Note, in whatever form it is in right now, with the box it
	 * should occupy: each Pane's Ground and Covers, the top Sheet's Deck,
	 * and a loose Card in hand. Read off the display layout, so a ghost is
	 * drawn by the same path as the Sheet it previews, and the Deck under
	 * a ghost Cover is hidden the way it would be. The Card in hand stays
	 * in hand: a ghost of it is a second element of the same Subject.
	 */
	// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: complexity baseline (#994): decompose to remove
	function renderNotes(): ReactNode {
		const notes: ReactNode[] = [];
		const rendered = new Set<string>();
		for (const pane of drawn) {
			const anchor = paneAnchor(pane.id);
			const sheets = sheetsOf(pane);
			const top = topSheetOf(pane);
			const real = findPane(layout, pane.id);
			const realTop = real ? topSheetOf(real) : null;
			const hasCover = sheets.length > 1;
			const hasRealCover = (real?.covers.length ?? 0) > 0;
			const paneCoverStyle = placementStyle(groundPlacement(0), anchor);
			const pushCoverScrim = () => {
				notes.push(
					<CoverScrim
						key={`cover-scrim-${pane.id}`}
						paneId={pane.id}
						placement={paneCoverStyle}
						visible={hasCover}
						interactive={hasRealCover && !showZones}
					/>,
				);
			};
			// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: complexity baseline (#994): decompose to remove
			sheets.forEach((sheet, index) => {
				const card = sheet.presentation;
				if (card) {
					const isTop = index === sheets.length - 1;
					const ghost = sheet.preview;
					if (!ghost) rendered.add(card.id);
					/* a Cover's Heading is its bar: the ← and the handle ride
					   the Note's own box rather than sitting beside it */
					const grabs = isTop && !ghost;
					const live = !ghost && isTop;
					notes.push(
						<PresentationView
							key={
								ghost
									? `ghost-${pane.id}-${sheet.sheetId}`
									: card.id
							}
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
							z={sheetZ(index)}
							held={false}
							fate={null}
							pastCommit={false}
							paneId={pane.id}
							sheetId={ghost ? null : sheet.sheetId}
							ground={sheet.ground}
							covered={!isTop}
							preview={ghost}
							lit={isTop ? (sheet.deck?.selection ?? null) : null}
							register={ghost ? ignore : register}
							back={
								sheet.ground
									? null
									: {
											label: deckHolding(layout, card.id)
												? "Collapse back to card"
												: "Close cover",
											enabled: live,
											onPress: () =>
												commands.coverBack(
													pane.id,
													sheet.sheetId,
												),
										}
							}
							clear={
								sheet.ground
									? null
									: {
											label: "Close every Cover",
											enabled: live,
											onPress: () =>
												commands.clearCovers(pane.id),
										}
							}
							dock={
								!sheet.ground && onDockCover
									? {
											label: "Dock to inspector",
											enabled: live,
											onPress: () =>
												onDockCover(
													pane.id,
													sheet.sheetId,
													card.subject,
												),
										}
									: null
							}
							keys={
								sheet.ground || !grabs
									? []
									: [
											{
												text: "Lift",
												label: `Lift ${label(card.subject)}`,
												enabled: true,
												onPress: () => {
													const heading = handleIn(
														`[data-sheet-id="${sheet.sheetId}"] [data-heading]`,
													);
													if (heading)
														keyboard.liftSheet(
															sheet,
															heading,
														);
												},
											},
										]
							}
							actions={
								ghost
									? inert
									: actionsOf(
											pane.id,
											sheet.sheetId,
											card.id,
											sheet.ground ? lineOf(pane) : null,
										)
							}
							onDown={
								grabs
									? (event) =>
											drags.coverHeadingDown(event, sheet)
									: ignore
							}
						/>,
					);
				}
				if (index === 0) pushCoverScrim();
			});
			/* the Deck is the real top Sheet's; a ghost Cover hides it, and
			   the Card in hand is the one thing still drawn from it. No
			   full-pane dimming scrim beneath an inline Deck so the clicked
			   sentence and companion media stay bright and unobstructed. */
			const hidden = top.preview && !top.ground;
			const deckCards =
				realTop?.deck && !hidden
					? restingCards(layout, realTop.deck)
					: [];
			if (!realTop?.deck) continue;
			if (!hidden) for (const card of deckCards) rendered.add(card.id);
			else if (drag) rendered.add(drag.card.id);
			notes.push(...renderDeck(realTop, hidden));
			const paneBox = paneBoxes[pane.id];
			if (showZones && paneBox && drag?.deckSheet === realTop.sheetId)
				notes.push(
					<ReturnZone
						key={`return-${realTop.sheetId}`}
						box={returnBandIn(
							paneBox,
							renderer.columnRem(drag.card.subject),
							rem,
							OPEN_SCALE,
							{
								topRem: DECK_TOP_REM,
								...anchors.optionsFor(
									realTop.deck.id,
									Math.max(1, deckCards.length),
								),
								narrow,
							},
						)}
						active={destination?.kind === "return"}
						shown={zonesShown}
					/>,
				);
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
	const laidOut = drawn[0] ?? null;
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
			}}
			onClickCapture={dismiss.pageClick}
			className={`relative h-full min-h-0 overflow-clip ${drag && drag.phase !== "pressed" ? "cursor-grabbing" : ""}`}
			onPointerMove={drags.frameMove}
			onPointerUp={drags.frameUp}
			onPointerCancel={drags.cancelDrag}
		>
			<HeadingDesignProvider value={{ linksDrag }}>
				{laidOut ? renderPane(laidOut, paneScope) : null}
				{/* every Note, in every form, placed over the Panes. No
				    AnimatePresence: nothing here has an exit to play, and
				    holding a swept Note for the frame it takes to find that
				    out leaves the old deck standing over the new one. The
				    layer draws no box, so the frame is every Note's
				    containing block: a Note may anchor only to an element
				    inside its containing block, and the Panes are in the
				    frame. */}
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
