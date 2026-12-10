import { groundOf, type WorkspaceState } from "compass";
import { type UIEvent, useState } from "react";

const SCROLLED_THRESHOLD_PX = 4;

export type GroundFold = {
	readonly isScrolled: <S>(state: WorkspaceState<S>) => boolean;
	readonly onScroll: (event: UIEvent<HTMLElement>) => void;
};

/**
 * Tracks Ground scroll state so the unified top bar materializes its
 * translucent glass + hairline once content passes under it.
 */
export function useGroundFold(): GroundFold {
	/** Grounds scrolled past top (keyed by `groundId`). */
	const [scrolledGrounds, setScrolledGrounds] = useState<ReadonlySet<string>>(
		() => new Set(),
	);
	return {
		/** Whether the active Ground has scrolled past its top edge. */
		isScrolled: <S>(state: WorkspaceState<S>): boolean =>
			scrolledGrounds.has(groundOf(state).id),
		/** A Ground's scroller moved: update glass state. */
		onScroll: (event: UIEvent<HTMLElement>) => {
			const scroller = event.target;
			if (
				!(scroller instanceof HTMLElement) ||
				!scroller.matches("[data-scroller]")
			) {
				return;
			}
			const host = scroller.closest<HTMLElement>(
				'[data-form="ground"], [data-ground-id]',
			);
			const groundId = host?.dataset.sheetId ?? host?.dataset.groundId;
			if (!groundId) return;
			const isPastTop = scroller.scrollTop > SCROLLED_THRESHOLD_PX;
			setScrolledGrounds((current) => {
				const was = current.has(groundId);
				if (was === isPastTop) return current;
				const next = new Set(current);
				if (isPastTop) next.add(groundId);
				else next.delete(groundId);
				return next;
			});
		},
	};
}
