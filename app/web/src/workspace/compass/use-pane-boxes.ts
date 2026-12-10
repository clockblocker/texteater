import { type Box, isNarrow, sameBoxes, type WritingDirection } from "compass";
import { type RefObject, useLayoutEffect, useRef, useState } from "react";
import { remPx } from "@/presentation/deck-geometry";
import { directionOf, viewportWidth } from "./layout";

/**
 * The shown Pane's box, relative to the frame, kept fresh, with what else
 * only the page knows: the root font size, the frame's writing direction,
 * and whether the screen is narrow. A gesture reads these: it places the
 * Note in hand and reads where a drop lands from them. A resting Note is
 * not placed from them; the page places it against its Pane's element
 * (`placementStyle`), a render behind no measurement.
 */
export function usePaneBoxes(
	frame: RefObject<HTMLElement | null>,
	/** Stable identity of the shown Pane set (only changes when panes mount/unmount). */
	paneKey: string,
) {
	const [paneBoxes, setPaneBoxes] = useState<Readonly<Record<string, Box>>>(
		{},
	);
	const [rem, setRem] = useState(16);
	/** The frame's writing direction: which physical side each logical edge is on. */
	const [direction, setDirection] = useState<WritingDirection>("ltr");
	/** Below `md` (effective width of viewport and frame): compact placement for Covers and Decks (ADR 0008, 0013). */
	const [narrow, setNarrow] = useState(false);

	const observerRef = useRef<ResizeObserver | null>(null);
	const observedPanesRef = useRef<Set<Element>>(new Set());
	const measureRef = useRef<() => void>(() => {});

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- keeps one persistent ResizeObserver on the frame so Card/Cover/Deck updates never tear down or re-measure Panes
	useLayoutEffect(() => {
		const root = frame.current;
		if (!root) return;
		const measure = () => {
			const frameBox = root.getBoundingClientRect();
			const next: Record<string, Box> = {};
			for (const element of root.querySelectorAll<HTMLElement>(
				"[data-deck-pane]",
			)) {
				const r = element.getBoundingClientRect();
				next[element.dataset.deckPane ?? ""] = {
					left: r.left - frameBox.left,
					top: r.top - frameBox.top,
					width: r.width,
					height: r.height,
				};
			}
			const size = remPx();
			const effectiveWidth =
				frameBox.width > 0
					? Math.min(viewportWidth(), frameBox.width)
					: viewportWidth();
			setRem(size);
			setDirection(directionOf(root));
			setNarrow(isNarrow(effectiveWidth, size));
			setPaneBoxes((current) =>
				sameBoxes(current, next) ? current : next,
			);
		};
		measureRef.current = measure;
		const observer = new ResizeObserver(measure);
		observerRef.current = observer;
		observer.observe(root);
		const panes = new Set<Element>();
		for (const element of root.querySelectorAll("[data-deck-pane]")) {
			observer.observe(element);
			panes.add(element);
		}
		observedPanesRef.current = panes;
		measure();
		return () => {
			observer.disconnect();
			observerRef.current = null;
			observedPanesRef.current.clear();
		};
	}, [frame]);

	/* Reconcile observed `[data-deck-pane]` nodes ONLY when the shown Pane set changes. */
	useLayoutEffect(() => {
		const root = frame.current;
		const observer = observerRef.current;
		if (!root || !observer) return;
		const live = new Set<Element>(
			root.querySelectorAll("[data-deck-pane]"),
		);
		const prev = observedPanesRef.current;
		let changed = false;
		for (const element of prev) {
			if (!live.has(element)) {
				observer.unobserve(element);
				prev.delete(element);
				changed = true;
			}
		}
		for (const element of live) {
			if (!prev.has(element)) {
				observer.observe(element);
				prev.add(element);
				changed = true;
			}
		}
		if (changed) measureRef.current();
	}, [frame, paneKey]);

	return { paneBoxes, restBoxes: paneBoxes, rem, direction, narrow };
}
