import {
	deckHolding,
	findPane,
	type LayoutNode,
	type Presentation,
} from "compass";
import type { RefObject } from "react";
import type { HeadingControl } from "@/presentation/heading";
import type { SheetView } from "./sheets";
import type { CompassWorkspace } from "./use-compass-workspace";

type CoverKeyControl = {
	readonly text: string;
	readonly label: string;
	readonly enabled: boolean;
	readonly onPress: () => void;
};

export type CoverSheetProps = {
	readonly shouldExitInstantly: (() => boolean) | undefined;
	readonly onExited: (() => void) | undefined;
	readonly back: HeadingControl | null;
	readonly clear: HeadingControl | null;
	readonly dock: HeadingControl | null;
	readonly keys: readonly CoverKeyControl[];
};

const GROUND_SHEET_PROPS: CoverSheetProps = {
	shouldExitInstantly: undefined,
	onExited: undefined,
	back: null,
	clear: null,
	dock: null,
	keys: [],
};

/**
 * Builds Heading controls and `<AnimatePresence>` exit callbacks for a Sheet
 * presentation (`PresentationView`). Grounds receive inert empty controls;
 * modal Covers receive Back, Clear, optional Dock, keyboard Lift, and instant
 * unmount hooks for Escape / LiftSheet transitions.
 */
export function buildCoverSheetProps<S>({
	paneId,
	sheet,
	card,
	isTop,
	layout,
	workspace,
	label,
	instantExitSheetIdsRef,
	handleIn,
	onCoverBack,
	onClearCovers,
	onDockCover,
	onAnimatedCoverExit,
	onLiftSheet,
}: {
	readonly paneId: string;
	readonly sheet: SheetView<S>;
	readonly card: Presentation<S>;
	readonly isTop: boolean;
	readonly layout: LayoutNode<S>;
	readonly workspace: CompassWorkspace<S>;
	readonly label: (subject: S) => string;
	readonly instantExitSheetIdsRef: RefObject<Set<string>>;
	readonly handleIn: (selector: string) => HTMLElement | null;
	readonly onCoverBack: (paneId: string, sheetId: string) => void;
	readonly onClearCovers: (paneId: string) => void;
	readonly onDockCover:
		| ((paneId: string, sheetId: string, subject: S) => void)
		| undefined;
	readonly onAnimatedCoverExit: (paneId: string) => void;
	readonly onLiftSheet: (sheet: SheetView<S>, heading: HTMLElement) => void;
}): CoverSheetProps {
	if (sheet.ground) return GROUND_SHEET_PROPS;
	return {
		shouldExitInstantly: () => {
			if (instantExitSheetIdsRef.current.has(sheet.sheetId)) return true;
			const current = workspace.current();
			if (current.held?.presentation.id === card.id) return true;
			/* A Cover still present in `pane.covers[]` was buried by a new Cover
			   pushed above it — unmount synchronously (0ms) rather than gliding
			   out over the incoming Cover. */
			const livePane = findPane(current.layout, paneId);
			return Boolean(
				livePane?.covers.some((cover) => cover.id === sheet.sheetId),
			);
		},
		onExited: () => {
			instantExitSheetIdsRef.current.delete(sheet.sheetId);
		},
		back: {
			label: deckHolding(layout, card.id)
				? "Collapse back to card"
				: "Close cover",
			enabled: isTop,
			onPress: () => onCoverBack(paneId, sheet.sheetId),
		},
		clear: {
			label: "Close every Cover",
			enabled: isTop,
			onPress: () => onClearCovers(paneId),
		},
		dock: onDockCover
			? {
					label: "Dock to inspector",
					enabled: isTop,
					onPress: () => {
						onAnimatedCoverExit(paneId);
						onDockCover(paneId, sheet.sheetId, card.subject);
					},
				}
			: null,
		keys: isTop
			? [
					{
						text: "Lift",
						label: `Lift ${label(card.subject)}`,
						enabled: true,
						onPress: () => {
							const heading = handleIn(
								`[data-sheet-id="${sheet.sheetId}"] [data-heading]`,
							);
							if (heading) onLiftSheet(sheet, heading);
						},
					},
				]
			: [],
	};
}
