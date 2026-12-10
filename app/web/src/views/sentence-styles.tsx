import { convexQuery } from "@convex-dev/react-query";
import { useQuery } from "@tanstack/react-query";
import { useMutation } from "convex/react";
import {
	createContext,
	type ReactNode,
	type RefObject,
	useCallback,
	useContext,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import {
	type CapturedSelection,
	captureReaderSelection,
	restoreReaderSelection,
} from "@/views/selection-gloss-geometry";
import { styleShortcutForEvent } from "@/views/selection-gloss-prose";
import { api } from "../../convex/_generated/api";
import {
	applyStyleToRange,
	isStyleActiveInRange,
	type SentenceStyleSpan,
	styleSpansDigest,
	type TextStyleKind,
} from "../../shared/sentence-decorations";

/** One resolved-word correspondence anchor between the Translation Popover and Scroll segments. */
export type TranslationAnchor = {
	readonly id: string;
	readonly sentenceId: string;
	readonly attestationId: string;
	readonly memberSegmentIndices: readonly number[];
	readonly lemma: string;
	readonly surface: string;
};

type OptimisticEntry = {
	readonly seq: number;
	readonly spans: readonly SentenceStyleSpan[];
	readonly settled: boolean;
};

type PendingRestore = {
	readonly startSentenceId: string;
	readonly startOffset: number;
	readonly endSentenceId: string;
	readonly endOffset: number;
};

export type ScrollSentenceStylesContextValue = {
	/** Normalized inline style spans for one Sentence (`bold` / `italic`). */
	readonly stylesForSentence: (
		sentenceId: string,
	) => readonly SentenceStyleSpan[];
	/** Whether every prose character across `selection` already carries `style`. */
	readonly isSelectionStyled: (
		selection: CapturedSelection,
		style: TextStyleKind,
	) => boolean;
	/** Optimistically toggles `bold` / `italic` on `selection`, keeps DOM selection intact, and persists to Convex. */
	readonly toggleSelectionStyle: (
		selection: CapturedSelection,
		style: TextStyleKind,
	) => void;
	/** Deterministic style digest for the given Sentence IDs (invalidates client translation cache). */
	readonly styleDigestFor: (sentenceIds: readonly string[]) => string;
	/** Active anchors for the currently open Translation Popover (empty when closed). */
	readonly openAnchors: readonly TranslationAnchor[];
	/** Publishes the open Translation Popover's resolved-word anchors for bidirectional hover linking. */
	readonly setOpenAnchors: (anchors: readonly TranslationAnchor[]) => void;
	/** Currently cross-highlighted anchor ID (driven by hovering/tapping either the popover or the Scroll). */
	readonly activeAnchorId: string | null;
	/** Sets the currently cross-highlighted anchor ID. */
	readonly setActiveAnchorId: (id: string | null) => void;
	/** Active anchor metadata matching `activeAnchorId`, if any. */
	readonly activeAnchor: TranslationAnchor | null;
};

const EMPTY_SPANS: readonly SentenceStyleSpan[] = [];
const EMPTY_ANCHORS: readonly TranslationAnchor[] = [];

const ScrollSentenceStylesContext =
	createContext<ScrollSentenceStylesContextValue | null>(null);

/** Reads the enclosing Scroll's inline styles & translation cross-highlight context (null outside a Scroll). */
export function useScrollSentenceStyles(): ScrollSentenceStylesContextValue | null {
	return useContext(ScrollSentenceStylesContext);
}

/**
 * Owns per-Visitor inline styling (`Cmd+B` / `Cmd+I`) for one Scroll:
 * - Loads persisted styles via `api.sentenceStyles.forScroll`
 * - Applies instant 0ms optimistic updates and preserves the DOM text selection
 * - Listens in capture phase for `Cmd+B` / `Cmd+I` (`Ctrl+B` / `Ctrl+I` off-Mac)
 * - Hosts bidirectional cross-highlight state between the Scroll and open Translation Popover
 */
export function ScrollSentenceStyles({
	scrollId,
	reader,
	children,
}: {
	readonly scrollId: string;
	readonly reader: RefObject<HTMLElement | null>;
	readonly children: ReactNode;
}) {
	const visitorId = useAnonymousVisitorId();
	const stylesQuery = useQuery(
		convexQuery(api.sentenceStyles.forScroll, { scrollId, visitorId }),
	);
	const saveMutation = useMutation(api.sentenceStyles.setForSentences);

	const [optimistic, setOptimistic] = useState<
		ReadonlyMap<string, OptimisticEntry>
	>(() => new Map());
	const [openAnchors, setOpenAnchorsState] = useState<
		readonly TranslationAnchor[]
	>(() => EMPTY_ANCHORS);
	const [activeAnchorId, setActiveAnchorId] = useState<string | null>(null);

	const seqRef = useRef(0);
	const pendingRestoreRef = useRef<PendingRestore | null>(null);

	// Reset scroll-local optimistic/highlight state when switching Scrolls.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- clears scroll-scoped optimistic styles and anchor highlights when switching Scrolls
	useEffect(() => {
		setOptimistic(new Map());
		setOpenAnchorsState(EMPTY_ANCHORS);
		setActiveAnchorId(null);
		pendingRestoreRef.current = null;
	}, [scrollId]);

	const persistedMap = useMemo(() => {
		const map = new Map<string, readonly SentenceStyleSpan[]>();
		for (const row of stylesQuery.data ?? []) {
			if (row.spans.length > 0) map.set(row.sentenceId, row.spans);
		}
		return map;
	}, [stylesQuery.data]);

	// Reconcile settled optimistic entries once a fresh server query snapshot arrives
	// so there is zero flash-back between mutation resolve and reactive query push.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- reconciles settled optimistic style entries against fresh reactive Convex query snapshots
	useEffect(() => {
		setOptimistic((previous) => {
			if (previous.size === 0) return previous;
			let changed = false;
			const next = new Map(previous);
			for (const [sentenceId, entry] of next) {
				if (entry.settled) {
					next.delete(sentenceId);
					changed = true;
				}
			}
			return changed ? next : previous;
		});
	}, [persistedMap]);

	const effectiveMap = useMemo(() => {
		if (optimistic.size === 0) return persistedMap;
		const merged = new Map(persistedMap);
		for (const [sentenceId, entry] of optimistic) {
			if (entry.spans.length === 0) merged.delete(sentenceId);
			else merged.set(sentenceId, entry.spans);
		}
		return merged;
	}, [optimistic, persistedMap]);

	const effectiveMapRef = useRef(effectiveMap);
	effectiveMapRef.current = effectiveMap;

	// Restore exact DOM selection synchronously after optimistic style re-render splits text nodes.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- restores browser Selection range immediately after DOM re-renders styled <strong>/<em> splits
	useLayoutEffect(() => {
		const pending = pendingRestoreRef.current;
		if (!pending) return;
		pendingRestoreRef.current = null;
		const root = reader.current;
		if (!root) return;
		restoreReaderSelection(
			root,
			pending.startSentenceId,
			pending.startOffset,
			pending.endSentenceId,
			pending.endOffset,
		);
	}, [effectiveMap, reader]);

	const stylesForSentence = useCallback(
		(sentenceId: string): readonly SentenceStyleSpan[] =>
			effectiveMap.get(sentenceId) ?? EMPTY_SPANS,
		[effectiveMap],
	);

	const isSelectionStyled = useCallback(
		(selection: CapturedSelection, style: TextStyleKind): boolean => {
			if (selection.sentenceSlices.length === 0) return false;
			let sawSlice = false;
			for (const slice of selection.sentenceSlices) {
				if (
					slice.text.slice(slice.startOffset, slice.endOffset).trim()
						.length === 0
				)
					continue;
				sawSlice = true;
				const spans = effectiveMap.get(slice.sentenceId) ?? EMPTY_SPANS;
				if (
					!isStyleActiveInRange(
						spans,
						slice.startOffset,
						slice.endOffset,
						style,
						slice.text,
						slice.language,
					)
				) {
					return false;
				}
			}
			return sawSlice;
		},
		[effectiveMap],
	);

	const toggleSelectionStyle = useCallback(
		(selection: CapturedSelection, style: TextStyleKind) => {
			const slices = selection.sentenceSlices.filter(
				(slice) =>
					slice.text.slice(slice.startOffset, slice.endOffset).trim()
						.length > 0,
			);
			if (slices.length === 0) return;

			const currentMap = effectiveMapRef.current;
			const allStyled = slices.every((slice) =>
				isStyleActiveInRange(
					currentMap.get(slice.sentenceId) ?? EMPTY_SPANS,
					slice.startOffset,
					slice.endOffset,
					style,
					slice.text,
					slice.language,
				),
			);
			const nextActive = !allStyled;
			const seq = ++seqRef.current;

			const updates: {
				readonly sentenceId: string;
				readonly spans: SentenceStyleSpan[];
			}[] = [];

			for (const slice of slices) {
				const existing =
					currentMap.get(slice.sentenceId) ?? EMPTY_SPANS;
				const nextSpans = applyStyleToRange(
					existing,
					slice.startOffset,
					slice.endOffset,
					style,
					nextActive,
					slice.text,
					slice.language,
				);
				updates.push({
					sentenceId: slice.sentenceId,
					spans: nextSpans.map((span) => ({
						start: span.start,
						end: span.end,
						style: span.style,
					})),
				});
			}

			pendingRestoreRef.current = {
				startSentenceId: selection.startSentenceId,
				startOffset: selection.startOffset,
				endSentenceId: selection.endSentenceId,
				endOffset: selection.endOffset,
			};

			setOptimistic((previous) => {
				const next = new Map(previous);
				for (const update of updates) {
					next.set(update.sentenceId, {
						seq,
						spans: update.spans,
						settled: false,
					});
				}
				return next;
			});

			void saveMutation({
				visitorId,
				updates,
			})
				.then(() => {
					setOptimistic((previous) => {
						let changed = false;
						const next = new Map(previous);
						for (const update of updates) {
							const existing = next.get(update.sentenceId);
							if (existing && existing.seq === seq) {
								next.set(update.sentenceId, {
									...existing,
									settled: true,
								});
								changed = true;
							}
						}
						return changed ? next : previous;
					});
				})
				.catch(() => {
					// Roll back optimistic state for any sentence that hasn't been superseded by a newer toggle.
					setOptimistic((previous) => {
						let changed = false;
						const next = new Map(previous);
						for (const update of updates) {
							if (next.get(update.sentenceId)?.seq === seq) {
								next.delete(update.sentenceId);
								changed = true;
							}
						}
						return changed ? next : previous;
					});
				});
		},
		[saveMutation, visitorId],
	);

	// Capture-phase listener for Cmd+B / Cmd+I (Ctrl+B / Ctrl+I off Apple platforms).
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- attaches window capture-phase keydown listener for Cmd+B / Cmd+I inline styling inside the Scroll reader
	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			const style = styleShortcutForEvent(event);
			if (!style) return;
			const root = reader.current;
			if (!root || root.closest("[inert]") !== null) return;
			const captured = captureReaderSelection(root);
			if (!captured) return;
			event.preventDefault();
			event.stopPropagation();
			toggleSelectionStyle(captured, style);
		};
		window.addEventListener("keydown", onKeyDown, { capture: true });
		return () =>
			window.removeEventListener("keydown", onKeyDown, { capture: true });
	}, [reader, toggleSelectionStyle]);

	const styleDigestFor = useCallback(
		(sentenceIds: readonly string[]): string =>
			styleSpansDigest(
				sentenceIds.map((sentenceId) => ({
					sentenceId,
					spans: effectiveMap.get(sentenceId) ?? EMPTY_SPANS,
				})),
			),
		[effectiveMap],
	);

	const setOpenAnchors = useCallback(
		(anchors: readonly TranslationAnchor[]) => {
			setOpenAnchorsState(anchors.length > 0 ? anchors : EMPTY_ANCHORS);
			setActiveAnchorId(null);
		},
		[],
	);

	const activeAnchor = useMemo(
		() =>
			activeAnchorId === null
				? null
				: (openAnchors.find((anchor) => anchor.id === activeAnchorId) ??
					null),
		[activeAnchorId, openAnchors],
	);

	const contextValue = useMemo<ScrollSentenceStylesContextValue>(
		() => ({
			stylesForSentence,
			isSelectionStyled,
			toggleSelectionStyle,
			styleDigestFor,
			openAnchors,
			setOpenAnchors,
			activeAnchorId,
			setActiveAnchorId,
			activeAnchor,
		}),
		[
			activeAnchor,
			activeAnchorId,
			isSelectionStyled,
			openAnchors,
			setOpenAnchors,
			styleDigestFor,
			stylesForSentence,
			toggleSelectionStyle,
		],
	);

	return (
		<ScrollSentenceStylesContext.Provider value={contextValue}>
			{children}
		</ScrollSentenceStylesContext.Provider>
	);
}
