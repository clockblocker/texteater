import { findSheet, restingCards, topSheetOf } from "compass";
import {
	type MouseEvent as ReactMouseEvent,
	type PointerEvent as ReactPointerEvent,
	type RefObject,
	useEffect,
	useRef,
} from "react";
import { useDeckMotion } from "@/workspace/motion/runtime-config";
import type { PagePress } from "./deck-gesture";
import type { CompassWorkspace } from "./use-compass-workspace";
import type { SweepMode } from "./use-workspace-commands";

/** A click on one of these is never a dismissive click. */
const DISMISS_EXEMPT_SELECTOR = [
	"button",
	"a",
	"input",
	"textarea",
	"select",
	"option",
	"summary",
	"[contenteditable]",
	"[role=button]",
	"[role=link]",
	"[data-word]",
	'[data-form="card"]',
	"[data-pane-bar]",
	"[data-nav-popover]",
	"[data-heading]",
].join(", ");

/**
 * The Sweep's click and key: a dismissive click on the top Sheet, away
 * from any Link or Segment, or Escape, ends that Sheet's Deck, in either
 * writing direction (web ADR 0008, 0016). A click in the backdrop around
 * Covers clears them, and Escape mid-swipe cancels the gesture.
 */
export function useDismiss<S>({
	root,
	workspace,
	press,
	dragging,
	sweep,
	coverBack,
	clearCovers,
	cancelDrag,
}: {
	readonly root: RefObject<HTMLElement | null>;
	readonly workspace: CompassWorkspace<S>;
	readonly press: RefObject<PagePress | null>;
	/** A Deck gesture is active. */
	readonly dragging: () => boolean;
	readonly sweep: (sheetId: string, mode?: SweepMode) => void;
	readonly coverBack: (
		sheetId: string,
		options?: { readonly instant?: boolean },
	) => void;
	readonly clearCovers: () => void;
	readonly cancelDrag: () => void;
}) {
	const { CLICK_SLOP } = useDeckMotion();
	const { current } = workspace;
	const dismissOnClick = useRef(false);

	/** Whether a Sheet's Deck has any Card resting on it. */
	function hasCards(sheetId: string): boolean {
		const state = current();
		const deck = findSheet(state, sheetId)?.deck;
		return deck ? restingCards(state, deck).length > 0 : false;
	}

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- subscribes to window Escape keydown for Compass dismissal
	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			if (event.key !== "Escape" || event.defaultPrevented) return;
			const active = document.activeElement;
			// Word clicks blur their button to `document.body` so pointer clicks
			// don't leave a focus ring; treat body/root focus as inside Compass,
			// while still yielding Escape to any focused control outside Compass.
			const focusInCompass =
				root.current?.contains(active) ||
				active === null ||
				active === document.body ||
				active === document.documentElement;
			if (!focusInCompass && !dragging()) return;
			if (dragging()) {
				cancelDrag();
				return;
			}
			const top = topSheetOf(current());
			if (top.deck && hasCards(top.sheetId)) {
				sweep(top.sheetId, "instant");
				return;
			}
			if (!top.ground) {
				coverBack(top.sheetId, { instant: true });
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	});

	function pageMove(event: ReactPointerEvent<HTMLElement>) {
		const pointer = press.current;
		if (!pointer || pointer.id !== event.pointerId) return;
		pointer.moved ||=
			Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) >
			CLICK_SLOP;
	}

	/**
	 * A click in the backdrop around Covers clears them. A Card lying over the
	 * backdrop is its own.
	 */
	function clearFromGap(target: HTMLElement): boolean {
		if (target.closest('[data-form="card"]')) return false;
		const at = target.closest<HTMLElement>(
			'[data-deck-pane], [data-form="ground"], [data-scrim="cover"]',
		);
		if (!at || current().covers.length === 0) return false;
		clearCovers();
		return true;
	}

	return {
		pageMove,
		pageDown: (event: ReactPointerEvent<HTMLElement>) => {
			dismissOnClick.current = false;
			if (event.button !== 0) return;
			press.current = {
				id: event.pointerId,
				x: event.clientX,
				y: event.clientY,
				moved: false,
				scrolled: false,
			};
		},
		pageUp: (event: ReactPointerEvent<HTMLElement>) => {
			const pointer = press.current;
			if (!pointer || pointer.id !== event.pointerId) return;
			pageMove(event);
			dismissOnClick.current =
				!pointer.moved &&
				!pointer.scrolled &&
				window.getSelection()?.isCollapsed !== false;
			press.current = null;
			window.setTimeout(() => {
				dismissOnClick.current = false;
			}, 0);
		},
		/** A press that scrolled something is no click. */
		pageScroll: () => {
			if (press.current) press.current.scrolled = true;
		},
		pageClick: (event: ReactMouseEvent<HTMLElement>) => {
			if (!dismissOnClick.current) return;
			const target = event.target as HTMLElement;
			if (clearFromGap(target)) return;
			if (target.closest(DISMISS_EXEMPT_SELECTOR)) return;
			const state = current();
			const top = topSheetOf(state);
			const sheetId =
				target.closest<HTMLElement>("[data-sheet-id]")?.dataset.sheetId;
			/* only a click on the top Sheet is a click on that Sheet */
			const sheet = sheetId ? findSheet(state, sheetId) : top;
			if (
				!sheet?.deck ||
				sheet.sheetId !== top.sheetId ||
				!hasCards(sheet.sheetId)
			) {
				return;
			}
			sweep(sheet.sheetId, "quiet");
		},
	};
}
