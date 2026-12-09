import { type Box, isNarrow, sameBoxes, type WritingDirection } from "compass";
import { type RefObject, useLayoutEffect, useState } from "react";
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
	/** What is laid out now; a change re-measures. */
	displayLayout: unknown,
	activePaneId: string,
) {
	const [paneBoxes, setPaneBoxes] = useState<Readonly<Record<string, Box>>>(
		{},
	);
	const [rem, setRem] = useState(16);
	/** The frame's writing direction: which physical side each logical edge is on. */
	const [direction, setDirection] = useState<WritingDirection>("ltr");
	/** Below `md` (effective width of viewport and frame): compact placement for Covers and Decks (ADR 0008, 0013). */
	const [narrow, setNarrow] = useState(false);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- observes DOM frame and Pane geometry via ResizeObserver to keep gesture boxes and narrow mode current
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
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(root);
		for (const element of root.querySelectorAll("[data-deck-pane]"))
			observer.observe(element);
		return () => observer.disconnect();
	}, [frame, displayLayout, narrow, activePaneId]);

	return { paneBoxes, restBoxes: paneBoxes, rem, direction, narrow };
}
