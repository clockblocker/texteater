import type { Cover } from "compass";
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
	prevCount: number,
	nextCount: number,
): HTMLElement | null {
	if (prevCount !== 0 || nextCount === 0 || typeof document === "undefined") {
		return null;
	}
	const active = document.activeElement;
	if (
		active instanceof HTMLElement &&
		active !== document.body &&
		!active.hasAttribute("data-deck-frame")
	) {
		return active;
	}
	return null;
}

/**
 * Coordinates Compass's bounded Cover-stack mounting invariants (web ADR 0006):
 * - Only the active top Cover mounts; buried Covers unmount at 0ms.
 * - Revealed Covers (`GoBack`) and initial deep-linked Covers mount calmly
 *   settled (`skipEnter = true`) with their saved `scrollTop`.
 * - Any lingering exiting Cover flushes synchronously (`0ms`) when a new Cover
 *   pushes or another Cover exits so at most 1 exiting Cover exists and never
 *   z-fights an incoming Cover.
 * - Pre-Cover Ground focus is preserved across arbitrary Cover stack depths and
 *   restored once the workspace returns to zero Covers.
 */
export function useCoverStack<S>(covers: readonly Cover<S>[]) {
	const instantExitSheetIdsRef = useRef(new Set<string>());
	const instantRevealRef = useRef(false);
	const committedCoversRef = useRef<readonly string[] | null>(null);
	const initialCoverIdsRef = useRef<Set<string> | null>(null);
	const exitingFlushersRef = useRef(new Map<string, () => void>());
	const coverScrollTopsRef = useRef(new Map<string, number>());
	const topPresentationBySheetRef = useRef(new Map<string, string>());
	const preCoverFocusRef = useRef<HTMLElement | null>(null);
	const hadCoversRef = useRef<boolean | null>(null);

	if (committedCoversRef.current === null) {
		const ids = covers.map((cover) => cover.id);
		const initialIds = new Set<string>();
		const top = covers.at(-1);
		if (top) {
			initialIds.add(top.id);
			topPresentationBySheetRef.current.set(top.id, top.presentation.id);
		}
		committedCoversRef.current = ids;
		initialCoverIdsRef.current = initialIds;
		hadCoversRef.current = ids.length > 0;
	}

	const markInstantCoverExit = useCallback((sheetId: string) => {
		instantExitSheetIdsRef.current.add(sheetId);
		instantRevealRef.current = true;
	}, []);

	const markAnimatedCoverExit = useCallback(() => {
		instantRevealRef.current = false;
	}, []);

	const setExitFlush = useCallback(
		(sheetId: string, flush: (() => void) | null) => {
			if (flush) exitingFlushersRef.current.set(sheetId, flush);
			else exitingFlushersRef.current.delete(sheetId);
		},
		[],
	);

	const flushExitingCovers = useCallback(() => {
		if (exitingFlushersRef.current.size === 0) return;
		const callbacks = [...exitingFlushersRef.current.values()];
		exitingFlushersRef.current.clear();
		for (const flush of callbacks) flush();
	}, []);

	const shouldSkipEnter = (sheetId: string): boolean => {
		if (initialCoverIdsRef.current?.has(sheetId)) return true;
		const prevIds = committedCoversRef.current ?? [];
		const prevTop = prevIds.at(-1);
		return prevTop !== sheetId && prevIds.includes(sheetId);
	};

	const savedScrollTopOf = (sheetId: string): number => {
		if (!shouldSkipEnter(sheetId)) return 0;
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
		const prevIds = committedCoversRef.current;
		if (!prevIds) return;
		const nextIds = covers.map((cover) => cover.id);
		const prevTop = prevIds.at(-1);
		const nextTop = nextIds.at(-1);

		const captured = capturePreCoverFocus(prevIds.length, nextIds.length);
		if (captured) preCoverFocusRef.current = captured;

		if (prevTop !== nextTop) {
			if (prevTop) initialCoverIdsRef.current?.delete(prevTop);
			flushExitingCovers();
		}
		const topCover = covers.at(-1);
		if (topCover) {
			const prevPresentationId = topPresentationBySheetRef.current.get(
				topCover.id,
			);
			if (
				prevPresentationId !== undefined &&
				prevPresentationId !== topCover.presentation.id
			) {
				coverScrollTopsRef.current.delete(topCover.id);
			}
			topPresentationBySheetRef.current.set(
				topCover.id,
				topCover.presentation.id,
			);
		}
		committedCoversRef.current = nextIds;
	});

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- restores Ground focus after all Covers dismiss and prunes scroll positions for closed Covers
	useEffect(() => {
		const liveSheetIds = new Set(covers.map((cover) => cover.id));
		const wasCovered = hadCoversRef.current ?? false;
		const isCovered = covers.length > 0;
		hadCoversRef.current = isCovered;
		if (wasCovered && !isCovered) {
			const restoreTo = preCoverFocusRef.current;
			preCoverFocusRef.current = null;
			if (restoreTo) restoreFocusIfEligible(restoreTo);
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
		instantRevealRef,
		markInstantCoverExit,
		markAnimatedCoverExit,
		shouldSkipEnter,
		savedScrollTopOf,
		recordCoverScroll,
		setExitFlush,
	};
}
