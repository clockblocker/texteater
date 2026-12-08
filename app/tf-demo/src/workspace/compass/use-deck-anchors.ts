import {
	type DeckPlacementOptions,
	type DeckSide,
	deckVarNames,
	findPane,
	type LayoutNode,
	type PaneNode,
	panesOf,
	restingCards,
	type WritingDirection,
} from "compass";
import { type RefObject, useEffect, useRef } from "react";
import {
	findSegmentBySelection,
	type MeasuredDeckAnchor,
	measureDeckAnchor,
} from "./deck-anchor";
import { sheetsOf } from "./sheets";

/** Per-Deck motion metadata consumed once on initial deal mount (and reused on quiet dismiss). */
export type DeckAnchorMeta = {
	readonly deckId: string;
	readonly anchorFrameX: number;
	readonly anchorEdgeFrameY: number;
	readonly side: DeckSide;
	readonly scrollDeltaPx: number;
	readonly warm: boolean;
	readonly keyboard: boolean;
};

type StoredDeckAnchor = {
	readonly deckId: string;
	readonly paneId: string;
	readonly sheetId: string;
	readonly selection: string;
	readonly count: number;
	readonly expectedCount: number;
	readonly barRem: number;
	from: HTMLElement | null;
	vars: Record<string, number>;
	meta: DeckAnchorMeta;
	/** Card ids present in the initial `Deal` batch (excludes later `ReconcileDeck` additions). */
	readonly initialCardIds: ReadonlySet<string>;
	/** Card ids whose initial deal entrance has completed or been interrupted by a gesture. */
	readonly settledCardIds: Set<string>;
};

function writeDeckVars(
	root: HTMLElement | null,
	deckId: string,
	inlineStartPx: number,
	topPx: number,
	pileHeightPx: number,
): Record<string, number> {
	const names = deckVarNames(deckId);
	const vars: Record<string, number> = {
		[names.inlineStart]: inlineStartPx,
		[names.top]: topPx,
		[names.pile]: pileHeightPx,
	};
	if (root) {
		root.style.setProperty(names.inlineStart, `${inlineStartPx}px`);
		root.style.setProperty(names.top, `${topPx}px`);
		root.style.setProperty(names.pile, `${pileHeightPx}px`);
	}
	return vars;
}

function clearDeckVars(root: HTMLElement | null, deckId: string): void {
	if (!root) return;
	const names = deckVarNames(deckId);
	root.style.removeProperty(names.inlineStart);
	root.style.removeProperty(names.top);
	root.style.removeProperty(names.pile);
}

function remeasureEntry<S>(
	frame: HTMLElement,
	entry: StoredDeckAnchor,
	ctx: {
		readonly layout: LayoutNode<S>;
		readonly rem: number;
		readonly openScale: number;
		readonly direction: WritingDirection;
		readonly barRemOf: (pane: PaneNode<S> | null) => number;
	},
): void {
	const pane = findPane(ctx.layout, entry.paneId);
	if (!pane) return;
	const sheet = sheetsOf(pane).find((s) => s.sheetId === entry.sheetId);
	if (!sheet?.deck || sheet.deck.id !== entry.deckId) return;
	if (!entry.from?.isConnected) {
		entry.from = findSegmentBySelection(
			frame,
			entry.sheetId,
			entry.selection,
		);
	}
	if (!entry.from) return;
	const barRem = sheet.ground ? ctx.barRemOf(pane) : 0.75;
	const liveCount = Math.max(1, restingCards(ctx.layout, sheet.deck).length);
	const measured = measureDeckAnchor({
		root: frame,
		paneId: entry.paneId,
		from: entry.from,
		count: liveCount,
		expectedCount: Math.max(liveCount, entry.expectedCount),
		rem: ctx.rem,
		openScale: ctx.openScale,
		barRem,
		direction: ctx.direction,
		allowScroll: false,
	});
	if (!measured) return;
	entry.vars = writeDeckVars(
		frame,
		entry.deckId,
		measured.resolved.inlineStartPx,
		measured.resolved.topPx,
		measured.resolved.pileHeightPx,
	);
	entry.meta = {
		...entry.meta,
		anchorFrameX: measured.anchorFrameX,
		anchorEdgeFrameY: measured.anchorEdgeFrameY,
		side: measured.side,
	};
}

/**
 * Owns contextual Deck CSS custom properties (`--deck-inline-<id>`,
 * `--deck-top-<id>`, `--deck-pile-<id>`) on `[data-deck-frame]`, keyed by
 * `deckId` so a hidden Ground Deck and a Cover Deck never collide.
 *
 * Updates CSS vars directly on the DOM during `ResizeObserver` callbacks
 * (0 React re-renders, 0 `useNoteBox` false morphs) while CSS `anchor()` keeps
 * Frame 0 clamped strictly inside each Pane (ADR 0012).
 */
export function useDeckAnchors<S>({
	root,
	layout,
	rem,
	openScale,
	direction,
	barRemOf,
}: {
	readonly root: RefObject<HTMLDivElement | null>;
	readonly layout: LayoutNode<S>;
	readonly rem: number;
	readonly openScale: number;
	readonly direction: WritingDirection;
	readonly barRemOf: (pane: PaneNode<S> | null) => number;
}) {
	const store = useRef(new Map<string, StoredDeckAnchor>());
	const lastInputKeyboardRef = useRef(false);
	const latestRef = useRef({ layout, rem, openScale, direction, barRemOf });
	latestRef.current = { layout, rem, openScale, direction, barRemOf };

	// Track whether the latest interaction inside the frame came from keyboard or pointer.
	useEffect(() => {
		const frame = root.current;
		if (!frame) return;
		const onPointer = () => {
			lastInputKeyboardRef.current = false;
		};
		const onKey = (event: KeyboardEvent) => {
			if (event.key === "Enter" || event.key === " ") {
				lastInputKeyboardRef.current = true;
			}
		};
		frame.addEventListener("pointerdown", onPointer, {
			capture: true,
			passive: true,
		});
		frame.addEventListener("keydown", onKey, { capture: true });
		return () => {
			frame.removeEventListener("pointerdown", onPointer, {
				capture: true,
			});
			frame.removeEventListener("keydown", onKey, { capture: true });
		};
	}, [root]);

	// Prune CSS custom properties for Decks that have been swept or closed.
	useEffect(() => {
		const liveIds = new Set<string>();
		for (const pane of panesOf(layout)) {
			for (const sheet of sheetsOf(pane)) {
				if (sheet.deck) liveIds.add(sheet.deck.id);
			}
		}
		for (const deckId of [...store.current.keys()]) {
			if (!liveIds.has(deckId)) {
				clearDeckVars(root.current, deckId);
				store.current.delete(deckId);
			}
		}
	}, [layout, root]);

	// Re-solve live contextual Deck vars on window or Pane resize (never scrolling!).
	useEffect(() => {
		const frame = root.current;
		if (!frame || typeof ResizeObserver === "undefined") return;
		const remeasure = () => {
			for (const entry of store.current.values()) {
				remeasureEntry(frame, entry, latestRef.current);
			}
		};
		const observer = new ResizeObserver(remeasure);
		observer.observe(frame);
		return () => observer.disconnect();
	}, [root]);

	/** Records a newly dealt Deck's contextual position and writes its CSS vars synchronously. */
	function anchorDeck({
		deckId,
		cardIds,
		paneId,
		sheetId,
		selection,
		from,
		count,
		expectedCount,
		barRem,
		measured,
		warm,
		keyboard,
	}: {
		readonly deckId: string;
		readonly cardIds: readonly string[];
		readonly paneId: string;
		readonly sheetId: string;
		readonly selection: string;
		readonly from: HTMLElement;
		readonly count: number;
		readonly expectedCount: number;
		readonly barRem: number;
		readonly measured: MeasuredDeckAnchor;
		readonly warm: boolean;
		readonly keyboard: boolean;
	}): void {
		const vars = writeDeckVars(
			root.current,
			deckId,
			measured.resolved.inlineStartPx,
			measured.resolved.topPx,
			measured.resolved.pileHeightPx,
		);
		store.current.set(deckId, {
			deckId,
			paneId,
			sheetId,
			selection,
			count,
			expectedCount,
			barRem,
			from,
			vars,
			meta: {
				deckId,
				anchorFrameX: measured.anchorFrameX,
				anchorEdgeFrameY: measured.anchorEdgeFrameY,
				side: measured.side,
				scrollDeltaPx: measured.resolved.scrollDeltaPx,
				warm,
				keyboard,
			},
			initialCardIds: new Set(cardIds),
			settledCardIds: new Set(),
		});
	}

	/** Placement options passed into `deckSlots`, `deckColumnIn`, and `returnBandIn`. */
	function optionsFor(
		deckId: string,
		count: number,
	): DeckPlacementOptions | undefined {
		const entry = store.current.get(deckId);
		if (!entry) return undefined;
		return {
			deckId,
			vars: entry.vars,
			count,
			barRem: entry.barRem,
			direction: latestRef.current.direction,
		};
	}

	/**
	 * Returns entrance metadata while `(deckId, cardId)` is still eligible for
	 * its initial deal entrance (StrictMode-safe: only marked settled once the
	 * entrance finishes or a gesture interrupts it).
	 */
	function enterMetaFor(
		deckId: string,
		cardId: string,
	): DeckAnchorMeta | null {
		const entry = store.current.get(deckId);
		if (!entry) return null;
		if (!entry.initialCardIds.has(cardId)) return null;
		if (entry.settledCardIds.has(cardId)) return null;
		return entry.meta;
	}

	/** Marks a Card's initial deal entrance as settled so it never replays. */
	function markCardEntered(deckId: string, cardId: string): void {
		store.current.get(deckId)?.settledCardIds.add(cardId);
	}

	/** Anchor metadata for quiet retract dismissal (returns `null` for unanchored Decks). */
	function metaFor(deckId: string): DeckAnchorMeta | null {
		return store.current.get(deckId)?.meta ?? null;
	}

	/**
	 * Measures and solves contextual placement synchronously before `Deal`
	 * dispatches; returns an `onDealt` callback that writes the minted Deck's
	 * CSS custom properties before React paints Frame 0.
	 */
	function prepareDeal(
		paneId: string,
		sheetId: string,
		selection: string,
		count: number,
		from: HTMLElement,
	): {
		readonly onDealt: (
			deckId: string,
			cardIds: readonly string[],
			warm: boolean,
		) => void;
		readonly scroller: HTMLElement | null;
		readonly scrollDeltaPx: number;
	} | null {
		const frame = root.current;
		if (!frame) return null;
		const {
			layout: curLayout,
			rem: curRem,
			openScale: curScale,
			direction: curDir,
			barRemOf: curBarRemOf,
		} = latestRef.current;
		const pane = findPane(curLayout, paneId);
		if (!pane) return null;
		const sheet = sheetsOf(pane).find((s) => s.sheetId === sheetId);
		const barRem = sheet?.ground ? curBarRemOf(pane) : 0.75;
		// Reserve a slightly taller budget for 1–2 card decks that may still be resolving.
		const expectedCount = count <= 2 ? 3 : count;
		const measured = measureDeckAnchor({
			root: frame,
			paneId,
			from,
			count: Math.max(1, count),
			expectedCount,
			rem: curRem,
			openScale: curScale,
			barRem,
			direction: curDir,
			allowScroll: true,
		});
		if (!measured) return null;
		const keyboard = lastInputKeyboardRef.current;
		return {
			scroller: measured.scroller,
			scrollDeltaPx: measured.resolved.scrollDeltaPx,
			onDealt: (deckId, cardIds, warm) => {
				anchorDeck({
					deckId,
					cardIds,
					paneId,
					sheetId,
					selection,
					from,
					count: Math.max(1, count),
					expectedCount,
					barRem,
					measured,
					warm,
					keyboard,
				});
			},
		};
	}

	return {
		prepareDeal,
		optionsFor,
		enterMetaFor,
		markCardEntered,
		metaFor,
	};
}
