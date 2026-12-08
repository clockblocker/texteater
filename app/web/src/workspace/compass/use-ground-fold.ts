import { BAR_REM, groundOf, type PaneNode } from "compass";
import { type UIEvent, useState } from "react";

const SCROLLED_THRESHOLD_PX = 4;

/**
 * Tracks Ground scroll state for the Rooted Pane so the unified top bar
 * materializes its translucent glass + hairline once content passes under it.
 */
export function useGroundFold() {
	/** Grounds scrolled past top (keyed by `${paneId}:${groundId}`). */
	const [scrolledGrounds, setScrolledGrounds] = useState<ReadonlySet<string>>(
		() => new Set(),
	);
	return {
		/** The Rooted Pane bar's height, in rem. */
		barRemOf: <S>(_pane: PaneNode<S> | null): number => BAR_REM,
		/** Whether a Pane's active Ground has scrolled past its top edge. */
		isScrolled: <S>(pane: PaneNode<S>): boolean => {
			const groundId = groundOf(pane).id;
			return scrolledGrounds.has(`${pane.id}:${groundId}`);
		},
		/** A Ground's scroller moved: update glass state. */
		onScroll: (event: UIEvent<HTMLElement>) => {
			const scroller = event.target;
			if (
				!(scroller instanceof HTMLElement) ||
				!scroller.matches("[data-scroller]")
			)
				return;
			const host = scroller.closest<HTMLElement>(
				'[data-form="ground"], [data-deck-pane]',
			);
			const paneId = host?.dataset.pane ?? host?.dataset.deckPane;
			if (!paneId) return;
			const groundId =
				host?.dataset.sheetId ??
				scroller.closest<HTMLElement>("[data-ground-id]")?.dataset
					.groundId ??
				"";
			const key = `${paneId}:${groundId}`;
			const isPastTop = scroller.scrollTop > SCROLLED_THRESHOLD_PX;
			setScrolledGrounds((current) => {
				const was = current.has(key);
				if (was === isPastTop) return current;
				const next = new Set(current);
				if (isPastTop) next.add(key);
				else next.delete(key);
				return next;
			});
		},
	};
}
