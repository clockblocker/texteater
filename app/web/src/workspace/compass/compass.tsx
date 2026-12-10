import {
	BAR_REM,
	coverPlacement,
	DECK_TOP_REM,
	deckColumnIn,
	groundPlacement,
	openIds,
	placementStyle,
	restingCards,
	type SheetRef,
	sheetsOf,
	sheetZ,
	topSheetOf,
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
import { VELOCITY_SAMPLE_MS } from "@/workspace/motion/motion-spec";
import { useDeckMotion } from "@/workspace/motion/runtime-config";
import { CoverScrim, DeckFadeLayer, renderDeckCards } from "./compass-scrims";
import { buildCoverSheetProps } from "./compass-sheet-props";
import type {
	DeckLayerHandle,
	NoteHandle,
	PagePress,
	ThrowTuning,
} from "./deck-gesture";
import { useNoteMoves, useSweepRunner } from "./note-moves";
import { type PaneScope, renderPane } from "./pane-layer";
import {
	CoverPresentationView,
	GroundPresentationView,
	inertActions,
	type SheetActions,
} from "./presentation-view";
import type { MenuItem, MenuItemView, SubjectRenderer } from "./subject";
import type { CompassWorkspace } from "./use-compass-workspace";
import { useCoverStack } from "./use-cover-stack";
import { useDeckAnchors } from "./use-deck-anchors";
import { useDeckGesture } from "./use-deck-gesture";
import { useDismiss } from "./use-dismiss";
import { useFrameMetrics } from "./use-frame-metrics";
import { useGroundFold } from "./use-ground-fold";
import { useWorkspaceCommands } from "./use-workspace-commands";

/**
 * The Compass renderer: single-pane Ground + CoverStack + contextual Decks
 * (web ADR 0006, 0008, 0012, 0016, 0017). Deck Cards keep one continuous
 * element across rest, fold-swipe, and reorder, while modal Covers enter and
 * exit as decoupled Rising Sheets over a calm intact Deck handoff.
 *
 * Generic over the Subject: the application holds the workspace
 * (`useCompassWorkspace`) and supplies `SubjectRenderer`, the top-level
 * Menu items, and each Menu Item's view.
 */
export type CompassProps<S> = {
	readonly workspace: CompassWorkspace<S>;
	readonly renderer: SubjectRenderer<S>;
	/** The Menu's Items, in order: the first rung after the Menu. */
	readonly menu: readonly MenuItem[];
	/** What a Menu Item's rung shows; a selection there goes on the Ground. */
	readonly renderMenuItem: (item: string, view: MenuItemView<S>) => ReactNode;
	/**
	 * Whether a swipe toward inline-start or downward folds and sweeps the whole
	 * Deck; without it only a dismissive click, Escape, and keyboard Close sweep.
	 */
	readonly sweeps?: boolean;
	/**
	 * Filled with what cancels the gesture in progress, if any, for a
	 * change that comes from outside, such as the browser's Back.
	 */
	readonly cancelGestureRef?: RefObject<(() => void) | null>;
	/** Optional desktop action to dock an open Cover into an external Inspector rail. */
	readonly onDockCover?: (sheetId: string, subject: S) => void;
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

function CompassRuntime<S>({
	workspace,
	renderer,
	menu,
	renderMenuItem,
	sweeps = true,
	cancelGestureRef,
	onDockCover,
}: CompassProps<S>) {
	const {
		OPEN_SCALE,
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
	const state = workspace.state;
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
	const moves = useNoteMoves();
	const coverStack = useCoverStack(state.covers);
	const {
		instantExitSheetIdsRef,
		instantRevealRef,
		markInstantCoverExit,
		markAnimatedCoverExit,
	} = coverStack;
	const { rem, direction, narrow } = useFrameMetrics(root);
	const fold = useGroundFold();
	const anchors = useDeckAnchors({
		root,
		state,
		rem,
		openScale: OPEN_SCALE,
		direction,
	});
	const open = useMemo(() => openIds(state), [state]);

	function deckTop(): number | null {
		const frameRect = root.current?.getBoundingClientRect();
		if (!frameRect || frameRect.width <= 0 || frameRect.height <= 0) {
			return null;
		}
		const live = workspace.current();
		const deck = topSheetOf(live).deck;
		const options = deck
			? anchors.optionsFor(
					deck.id,
					Math.max(1, restingCards(live, deck).length),
				)
			: undefined;
		const column = deckColumnIn(
			{
				left: 0,
				top: 0,
				width: frameRect.width,
				height: frameRect.height,
			},
			rem,
			OPEN_SCALE,
			options ?? DECK_TOP_REM,
		);
		return frameRect.top + column.top;
	}

	const cancelDeckSwipeRef = useRef<() => void>(() => {});
	const { cancelQuietSweep, sweepAway } = useSweepRunner<S>({
		handles,
		deckLayers,
		moves,
		metaFor: anchors.metaFor,
	});
	const cancelActiveDeckMotion = useCallback(() => {
		cancelDeckSwipeRef.current();
		cancelQuietSweep();
	}, [cancelQuietSweep]);

	const commands = useWorkspaceCommands({
		workspace,
		smooth: !moves.reduce,
		deckTop,
		expectedDeckCount: renderer.expectedDeckCount,
		prepareDeal: anchors.prepareDeal,
		cancelQuietSweep: cancelActiveDeckMotion,
		sweepAway,
	});
	const gestures = useDeckGesture({
		root,
		workspace,
		moves,
		commands,
		handles,
		deckLayers,
		sweeps,
		direction,
		tuning,
	});
	cancelDeckSwipeRef.current = gestures.cancelDeckSwipe;

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- exposes gesture cancellation callback to browser history controller
	useLayoutEffect(() => {
		if (!cancelGestureRef) return;
		cancelGestureRef.current = () => gestures.cancelDrag();
		return () => {
			cancelGestureRef.current = null;
		};
	});

	function handleCoverBack(
		sheetId: string,
		options?: { readonly instant?: boolean },
	) {
		if (options?.instant) markInstantCoverExit(sheetId);
		else markAnimatedCoverExit();
		commands.coverBack(sheetId);
	}
	function handleClearCovers() {
		markAnimatedCoverExit();
		commands.clearCovers();
	}

	const dismiss = useDismiss({
		root,
		workspace,
		press,
		dragging: gestures.isDragging,
		sweep: commands.sweep,
		coverBack: handleCoverBack,
		clearCovers: handleClearCovers,
		cancelDrag: () => gestures.cancelDrag(),
	});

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

	function cardActionsOf(presentationId: string): SheetActions<S> {
		return {
			...inert,
			reconcile: (cards) => commands.reconcile(presentationId, cards),
		};
	}

	function sheetActionsOf(
		sheetId: string,
		presentationId: string,
		line: readonly S[] | null = null,
	): SheetActions<S> {
		return {
			deal: (selection, cards, from) =>
				commands.deal(sheetId, selection, cards, from),
			follow: commands.follow,
			reconcile: (cards) => commands.reconcile(presentationId, cards),
			line,
			walk: commands.walk,
		};
	}

	const groundLine = state.line.flatMap((rung) =>
		rung.kind === "Sheet" ? [rung.presentation.subject] : [],
	);

	function renderDeckLayer(
		sheet: SheetRef<S>,
		sheetIndex: number,
		isTopDeck: boolean,
	): ReactNode {
		const deck = sheet.deck;
		if (!deck) return null;
		const covered = !isTopDeck;
		return (
			<DeckFadeLayer
				key={`deck-layer-${deck.id}`}
				deckId={deck.id}
				covered={covered}
				coveredZ={sheetZ(sheetIndex)}
				enterMeta={anchors.deckEnterMetaFor(deck.id)}
				onEntered={() => anchors.markDeckEntered(deck.id)}
				shouldRevealInstantly={() => instantRevealRef.current}
				onCoverRevealHandled={() => {
					instantRevealRef.current = false;
				}}
				registerDeckLayer={registerDeckLayer}
			>
				{renderDeckCards({
					sheet,
					openIds: open,
					covered,
					openScale: OPEN_SCALE,
					drag: gestures.drag,
					pastCommit: gestures.pastCommit,
					renderer,
					optionsFor: anchors.optionsFor,
					enterMetaFor: anchors.enterMetaFor,
					markCardEntered: anchors.markCardEntered,
					tailRevealFor: anchors.tailRevealFor,
					markTailRevealed: anchors.markTailRevealed,
					register,
					cardActionsOf,
					onExpandCard: commands.expandCard,
					onBringToFront: commands.bringToFront,
					onCloseDeck: (sheetId) =>
						commands.sweep(sheetId, "instant"),
					onCardDown: gestures.cardDown,
				})}
			</DeckFadeLayer>
		);
	}

	const sheets = sheetsOf(state);
	const groundSheet = sheets[0];
	const hasCover = sheets.length > 1;
	const topCover = hasCover ? (sheets.at(-1) ?? null) : null;

	const groundNode = groundSheet?.presentation ? (
		<GroundPresentationView
			key={groundSheet.presentation.id}
			renderer={renderer}
			card={groundSheet.presentation}
			placement={placementStyle(groundPlacement(BAR_REM))}
			sheetId={groundSheet.sheetId}
			covered={hasCover}
			lit={!hasCover ? (groundSheet.deck?.selection ?? null) : null}
			actions={sheetActionsOf(
				groundSheet.sheetId,
				groundSheet.presentation.id,
				groundLine,
			)}
		/>
	) : null;

	const coverNode = topCover?.presentation ? (
		<CoverPresentationView
			key={topCover.sheetId}
			renderer={renderer}
			card={topCover.presentation}
			placement={placementStyle(coverPlacement(narrow))}
			sheetId={topCover.sheetId}
			lit={topCover.deck?.selection ?? null}
			skipEnter={coverStack.shouldSkipEnter(topCover.sheetId)}
			initialScrollTop={coverStack.savedScrollTopOf(topCover.sheetId)}
			registerExitFlush={(flush) =>
				coverStack.setExitFlush(topCover.sheetId, flush)
			}
			{...buildCoverSheetProps({
				sheet: topCover,
				card: topCover.presentation,
				isTop: true,
				state,
				workspace,
				instantExitSheetIdsRef,
				onCoverBack: handleCoverBack,
				onClearCovers: handleClearCovers,
				onDockCover,
				onAnimatedCoverExit: markAnimatedCoverExit,
			})}
			actions={sheetActionsOf(topCover.sheetId, topCover.presentation.id)}
		/>
	) : null;

	const paneScope: PaneScope<S> = {
		renderer,
		menu,
		renderMenuItem,
		fold,
		commands,
	};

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
			className={`relative grid h-full min-h-0 grid-cols-1 grid-rows-1 overflow-clip ${gestures.drag?.phase === "swiping" ? "cursor-grabbing" : ""}`}
			onPointerMove={gestures.frameMove}
			onPointerUp={gestures.frameUp}
			onPointerCancel={gestures.cancelDrag}
		>
			{renderPane(state, paneScope)}
			{/* Every Note, in every form, placed over the workspace frame.
			    `display: contents` keeps `[data-deck-frame]` as every Note's
			    containing block, while `<AnimatePresence>` stays scoped
			    strictly to modal Covers (never swept Decks). */}
			<div data-deck-notes="" className="pointer-events-none contents">
				{groundNode}
				{groundSheet
					? renderDeckLayer(groundSheet, 0, !hasCover)
					: null}
				<CoverScrim
					placement={placementStyle(groundPlacement(0))}
					visible={hasCover}
					interactive={hasCover}
				/>
				<AnimatePresence>{coverNode}</AnimatePresence>
				{topCover
					? renderDeckLayer(topCover, sheets.length - 1, true)
					: null}
			</div>
		</div>
	);
}
