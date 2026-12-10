import { createContext, type ReactNode, useContext } from "react";

import type {
	NotePresentationContext,
	WorkspaceTarget,
} from "./workspace-subject";

export type WorkspaceCardTarget = {
	readonly key: string;
	readonly target: WorkspaceTarget;
	readonly presentationContext?: NotePresentationContext;
};

type PresentCardsOptions = {
	/** The clicked Segment: the Sheet it is in is dealt the Cards. */
	readonly anchor?: Element | null;
	/** The selection the Cards were dealt for, such as the clicked Segment's key. */
	readonly selection?: string;
};

/** Navigation options for `WorkspaceInteraction.follow`. */
type FollowTargetOptions = {
	/**
	 * Replace the active top Cover (or Inspector note) in place instead of
	 * pushing a new entry onto the stack.
	 */
	readonly replace?: boolean;
};

/**
 * What a view may ask of the workspace it is drawn in. `follow` pushes a
 * Link's destination as a Cover (or replaces the top Cover in place when
 * `options.replace` is set); `presentCards` deals a clicked Segment's
 * Cards to the Sheet it was clicked in, or, with no anchor, brings the Deck
 * holding this Presentation up to date by key as a Resolution progresses.
 */
export type WorkspaceInteraction = {
	readonly follow: (
		target: WorkspaceTarget,
		presentationContext?: NotePresentationContext,
		options?: FollowTargetOptions,
	) => void;
	readonly presentCards: (
		cards: readonly WorkspaceCardTarget[],
		options?: PresentCardsOptions,
	) => void;
};

/**
 * Where the drawing Sheet sits. On a Ground, a Scroll records its reading;
 * on a Rooted Ground, `line` holds the targets of its line's Sheet rungs,
 * bottom first, this one last, and `walk` walks it (`SubjectView.walk`).
 */
export type GroundPlace = {
	readonly ground: boolean;
	readonly covered: boolean;
	readonly line: readonly WorkspaceTarget[] | null;
	readonly walk: (keep: number, to: readonly WorkspaceTarget[]) => void;
};

const NOT_ON_A_GROUND: GroundPlace = {
	ground: false,
	covered: false,
	line: null,
	walk: () => {},
};

/** Workspace-wide commands for the application's settings. */
type WorkspaceController = {
	readonly canCloseAllSheets: boolean;
	/** Start over: one Rooted Pane at the Library. */
	readonly closeAllSheets: () => void;
};

const WorkspaceControllerContext = createContext<WorkspaceController | null>(
	null,
);
const WorkspaceInteractionContext = createContext<WorkspaceInteraction | null>(
	null,
);
/** The selection the drawing Sheet's Deck was dealt for; see `useDealtSelection`. */
const DealtSelectionContext = createContext<string | null>(null);
const GroundPlaceContext = createContext<GroundPlace>(NOT_ON_A_GROUND);

export function WorkspaceControllerProvider({
	controller,
	children,
}: {
	readonly controller: WorkspaceController;
	readonly children: ReactNode;
}) {
	return (
		<WorkspaceControllerContext.Provider value={controller}>
			{children}
		</WorkspaceControllerContext.Provider>
	);
}

export function WorkspaceInteractionProvider({
	interaction,
	dealtSelection = null,
	place = NOT_ON_A_GROUND,
	children,
}: {
	readonly interaction: WorkspaceInteraction;
	readonly dealtSelection?: string | null;
	readonly place?: GroundPlace;
	readonly children: ReactNode;
}) {
	return (
		<WorkspaceInteractionContext.Provider value={interaction}>
			<DealtSelectionContext.Provider value={dealtSelection}>
				<GroundPlaceContext.Provider value={place}>
					{children}
				</GroundPlaceContext.Provider>
			</DealtSelectionContext.Provider>
		</WorkspaceInteractionContext.Provider>
	);
}

/** Where the drawing Sheet sits; see `GroundPlace`. */
export function useGroundPlace(): GroundPlace {
	return useContext(GroundPlaceContext);
}

export function useWorkspaceInteraction(): WorkspaceInteraction {
	const interaction = useContext(WorkspaceInteractionContext);
	if (!interaction) {
		throw new Error(
			"useWorkspaceInteraction must be used inside a workspace presentation.",
		);
	}
	return interaction;
}

/**
 * The selection this Sheet's live Deck was dealt for, to light in its
 * Segments; `null` once the Deck is swept or while the Sheet is covered.
 */
export function useDealtSelection(): string | null {
	return useContext(DealtSelectionContext);
}

export function useWorkspaceController(): WorkspaceController {
	const controller = useContext(WorkspaceControllerContext);
	if (!controller) {
		throw new Error(
			"useWorkspaceController must be used inside an ApplicationWorkspace.",
		);
	}
	return controller;
}
