import type { PaneNode } from "compass";
import {
	type UIEvent,
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
} from "react";

function restoreFocusIfEligible(restoreTo: HTMLElement): void {
	queueMicrotask(() => {
		const active = document.activeElement;
		const focusLostOrOnFrame =
			!active ||
			active === document.body ||
			active.hasAttribute("data-deck-frame");
		if (
			restoreTo.isConnected &&
			!restoreTo.closest("[inert]") &&
			focusLostOrOnFrame
		) {
			restoreTo.focus({ preventScroll: true });
		}
	});
}

function capturePreCoverFocus(
	paneId: string,
	prevCount: number,
	nextCount: number,
	preCoverFocus: Map<string, HTMLElement>,
): void {
	if (prevCount !== 0 || nextCount === 0 || typeof document === "undefined") {
		return;
	}
	const active = document.activeElement;
	if (
		active instanceof HTMLElement &&
		active !== document.body &&
		!active.hasAttribute("data-deck-frame")
	) {
		preCoverFocus.set(paneId, active);
	}
}

function trackTopPresentation<S>(
	pane: PaneNode<S>,
	topPresentationBySheet: Map<string, string>,
	coverScrollTops: Map<string, number>,
): void {
	const topCover = pane.covers.at(-1);
	if (!topCover) return;
	const prevPresentationId = topPresentationBySheet.get(topCover.id);
	if (
		prevPresentationId !== undefined &&
		prevPresentationId !== topCover.presentation.id
	) {
		coverScrollTops.delete(topCover.id);
	}
	topPresentationBySheet.set(topCover.id, topCover.presentation.id);
}

/**
 * Coordinates Compass's bounded Cover-stack mounting invariants (web ADR 0006):
 * - Only the active top Cover mounts per Pane; buried Covers unmount at 0ms.
 * - Revealed Covers (`GoBack` / `LiftSheet`) and initial deep-linked Covers
 *   mount calmly settled (`skipEnter = true`) with their saved `scrollTop`.
 * - Any lingering exiting Cover flushes synchronously (`0ms`) when a new Cover
 *   pushes or another Cover exits so at most 1 exiting Cover exists and never
 *   z-fights an incoming Cover.
 * - Pre-Cover Ground focus is preserved across arbitrary Cover stack depths and
 *   restored once the Pane returns to zero Covers.
 */
export function useCoverStack<S>(shown: readonly PaneNode<S>[]) {
	const instantExitSheetIdsRef = useRef(new Set<string>());
	const instantRevealPanesRef = useRef(new Set<string>());
	const committedCoversRef = useRef<Map<string, readonly string[]> | null>(
		null,
	);
	const initialCoverIdsRef = useRef<Set<string> | null>(null);
	const exitingFlushersRef = useRef(
		new Map<string, Map<string, () => void>>(),
	);
	const coverScrollTopsRef = useRef(new Map<string, number>());
	const topPresentationBySheetRef = useRef(new Map<string, string>());
	const preCoverFocusRef = useRef(new Map<string, HTMLElement>());
	const hadCoversRef = useRef<Map<string, boolean> | null>(null);

	if (committedCoversRef.current === null) {
		const initialCovers = new Map<string, readonly string[]>();
		const initialIds = new Set<string>();
		const initialHadCovers = new Map<string, boolean>();
		for (const pane of shown) {
			const ids = pane.covers.map((cover) => cover.id);
			initialCovers.set(pane.id, ids);
			initialHadCovers.set(pane.id, ids.length > 0);
			const top = pane.covers.at(-1);
			if (top) {
				initialIds.add(top.id);
				topPresentationBySheetRef.current.set(
					top.id,
					top.presentation.id,
				);
			}
		}
		committedCoversRef.current = initialCovers;
		initialCoverIdsRef.current = initialIds;
		hadCoversRef.current = initialHadCovers;
	}

	const markInstantCoverExit = useCallback(
		(paneId: string, sheetId: string) => {
			instantExitSheetIdsRef.current.add(sheetId);
			instantRevealPanesRef.current.add(paneId);
		},
		[],
	);

	const markAnimatedCoverExit = useCallback((paneId: string) => {
		instantRevealPanesRef.current.delete(paneId);
	}, []);

	const setExitFlush = useCallback(
		(paneId: string, sheetId: string, flush: (() => void) | null) => {
			if (flush) {
				let paneMap = exitingFlushersRef.current.get(paneId);
				if (!paneMap) {
					paneMap = new Map();
					exitingFlushersRef.current.set(paneId, paneMap);
				}
				paneMap.set(sheetId, flush);
				return;
			}
			const paneMap = exitingFlushersRef.current.get(paneId);
			if (!paneMap) return;
			paneMap.delete(sheetId);
			if (paneMap.size === 0) exitingFlushersRef.current.delete(paneId);
		},
		[],
	);

	const flushExitingCovers = useCallback((paneId: string) => {
		const paneMap = exitingFlushersRef.current.get(paneId);
		if (!paneMap || paneMap.size === 0) return;
		const callbacks = [...paneMap.values()];
		paneMap.clear();
		exitingFlushersRef.current.delete(paneId);
		for (const flush of callbacks) flush();
	}, []);

	const shouldSkipEnter = (paneId: string, sheetId: string): boolean => {
		if (initialCoverIdsRef.current?.has(sheetId)) return true;
		const prevIds = committedCoversRef.current?.get(paneId) ?? [];
		const prevTop = prevIds.at(-1);
		return prevTop !== sheetId && prevIds.includes(sheetId);
	};

	const savedScrollTopOf = (paneId: string, sheetId: string): number => {
		if (!shouldSkipEnter(paneId, sheetId)) return 0;
		return coverScrollTopsRef.current.get(sheetId) ?? 0;
	};

	const recordCoverScroll = useCallback((event: UIEvent<HTMLElement>) => {
		const scroller = event.target;
		if (
			!(scroller instanceof HTMLElement) ||
			!scroller.matches("[data-scroller]")
		) {
			return;
		}
		const host = scroller.closest<HTMLElement>(
			'[data-presentation="cover"][data-sheet-id]',
		);
		if (!host || host.dataset.exiting === "true") return;
		const sheetId = host.dataset.sheetId;
		if (sheetId) {
			coverScrollTopsRef.current.set(sheetId, scroller.scrollTop);
		}
	}, []);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- tracks committed cover stack snapshots, captures pre-cover focus, and flushes superseded exiting covers before paint
	useLayoutEffect(() => {
		const committed = committedCoversRef.current;
		if (!committed) return;
		for (const pane of shown) {
			const prevIds = committed.get(pane.id) ?? [];
			const nextIds = pane.covers.map((cover) => cover.id);
			const prevTop = prevIds.at(-1);
			const nextTop = nextIds.at(-1);

			capturePreCoverFocus(
				pane.id,
				prevIds.length,
				nextIds.length,
				preCoverFocusRef.current,
			);
			if (prevTop !== nextTop) {
				if (prevTop) initialCoverIdsRef.current?.delete(prevTop);
				flushExitingCovers(pane.id);
			}
			trackTopPresentation(
				pane,
				topPresentationBySheetRef.current,
				coverScrollTopsRef.current,
			);
			committed.set(pane.id, nextIds);
		}
	});

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- restores Ground focus after all Covers dismiss and prunes scroll positions for closed Covers
	useEffect(() => {
		const hadCovers = hadCoversRef.current;
		const liveSheetIds = new Set<string>();
		for (const pane of shown) {
			for (const cover of pane.covers) liveSheetIds.add(cover.id);
			const wasCovered = hadCovers?.get(pane.id) ?? false;
			const isCovered = pane.covers.length > 0;
			hadCovers?.set(pane.id, isCovered);
			if (wasCovered && !isCovered) {
				const restoreTo = preCoverFocusRef.current.get(pane.id);
				preCoverFocusRef.current.delete(pane.id);
				if (restoreTo) restoreFocusIfEligible(restoreTo);
			}
		}
		for (const sheetId of coverScrollTopsRef.current.keys()) {
			if (!liveSheetIds.has(sheetId)) {
				coverScrollTopsRef.current.delete(sheetId);
			}
		}
		for (const sheetId of topPresentationBySheetRef.current.keys()) {
			if (!liveSheetIds.has(sheetId)) {
				topPresentationBySheetRef.current.delete(sheetId);
			}
		}
	});

	return {
		instantExitSheetIdsRef,
		instantRevealPanesRef,
		markInstantCoverExit,
		markAnimatedCoverExit,
		shouldSkipEnter,
		savedScrollTopOf,
		recordCoverScroll,
		setExitFlush,
	};
}
