import {
	deckHolding,
	type Presentation,
	type SheetRef,
	type WorkspaceState,
} from "compass";
import type { RefObject } from "react";
import type { HeadingControl } from "@/presentation/heading";
import type { CompassWorkspace } from "./use-compass-workspace";

export type CoverSheetProps = {
	readonly shouldExitInstantly: (() => boolean) | undefined;
	readonly onExited: (() => void) | undefined;
	readonly back: HeadingControl | null;
	readonly clear: HeadingControl | null;
	readonly dock: HeadingControl | null;
};

const GROUND_SHEET_PROPS: CoverSheetProps = {
	shouldExitInstantly: undefined,
	onExited: undefined,
	back: null,
	clear: null,
	dock: null,
};

/**
 * Builds Heading controls and `<AnimatePresence>` exit callbacks for a Sheet
 * presentation. Grounds receive inert empty controls; modal Covers receive
 * Back, Clear, optional Dock, and instant unmount hooks for buried / Escape
 * transitions.
 */
export function buildCoverSheetProps<S>({
	sheet,
	card,
	isTop,
	state,
	workspace,
	instantExitSheetIdsRef,
	onCoverBack,
	onClearCovers,
	onDockCover,
	onAnimatedCoverExit,
}: {
	readonly sheet: SheetRef<S>;
	readonly card: Presentation<S>;
	readonly isTop: boolean;
	readonly state: WorkspaceState<S>;
	readonly workspace: CompassWorkspace<S>;
	readonly instantExitSheetIdsRef: RefObject<Set<string>>;
	readonly onCoverBack: (sheetId: string) => void;
	readonly onClearCovers: () => void;
	readonly onDockCover: ((sheetId: string, subject: S) => void) | undefined;
	readonly onAnimatedCoverExit: () => void;
}): CoverSheetProps {
	if (sheet.ground) return GROUND_SHEET_PROPS;
	return {
		shouldExitInstantly: () => {
			if (instantExitSheetIdsRef.current.has(sheet.sheetId)) return true;
			/* A Cover still present in `covers[]` was buried by a new Cover
			   pushed above it — unmount synchronously (0ms) rather than gliding
			   out over the incoming Cover. */
			return workspace
				.current()
				.covers.some((cover) => cover.id === sheet.sheetId);
		},
		onExited: () => {
			instantExitSheetIdsRef.current.delete(sheet.sheetId);
		},
		back: {
			label: deckHolding(state, card.id)
				? "Collapse back to card"
				: "Close cover",
			enabled: isTop,
			onPress: () => onCoverBack(sheet.sheetId),
		},
		clear: {
			label: "Close every Cover",
			enabled: isTop,
			onPress: onClearCovers,
		},
		dock: onDockCover
			? {
					label: "Dock to inspector",
					enabled: isTop,
					onPress: () => {
						onAnimatedCoverExit();
						onDockCover(sheet.sheetId, card.subject);
					},
				}
			: null,
	};
}
