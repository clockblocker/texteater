import { BAR_REM, groundOf, isRooted, type PaneNode } from "compass";
import { type UIEvent, useState } from "react";
import { coverHeadingRem, foldedAt } from "@/presentation/form";

const SCROLLED_THRESHOLD_PX = 4;

/**
 * Tracks Ground scroll state per Pane:
 * - Floating Panes fold their tall Heading bar down to `BAR_REM` on scroll.
 * - Rooted Panes record `scrolled` (scrollTop > 4px) so the unified top bar
 *   materializes its translucent glass + hairline only once content passes under it.
 */
export function useGroundFold() {
	/** Floating Panes whose Ground has scrolled far enough to fold its bar. */
	const [folded, setFolded] = useState<ReadonlySet<string>>(() => new Set());
	/** Panes whose Ground scroller is scrolled past top (keyed by `${paneId}:${groundId}`). */
	const [scrolledGrounds, setScrolledGrounds] = useState<ReadonlySet<string>>(
		() => new Set(),
	);
	return {
		/** A Pane bar's height, in rem. */
		barRemOf: <S>(pane: PaneNode<S> | null): number => {
			if (!pane || isRooted(pane) || groundOf(pane).kind !== "Sheet")
				return BAR_REM;
			return coverHeadingRem(folded.has(pane.id));
		},
		/** Whether a Pane's active Ground has scrolled past its top edge. */
		isScrolled: <S>(pane: PaneNode<S>): boolean => {
			const groundId = groundOf(pane).id;
			return scrolledGrounds.has(`${pane.id}:${groundId}`);
		},
		/** A Ground's scroller moved: update fold (Floating) and glass state (Rooted). */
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
			if (host?.matches('[data-form="ground"]')) {
				setFolded((current) => {
					const was = current.has(paneId);
					if (foldedAt(was, scroller.scrollTop) === was)
						return current;
					const next = new Set(current);
					if (was) next.delete(paneId);
					else next.add(paneId);
					return next;
				});
			}
		},
	};
}
