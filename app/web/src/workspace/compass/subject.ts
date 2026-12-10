import type { DealtCard, KeyedCard, Place } from "compass";
import type { ReactNode } from "react";

/**
 * The seam between the Compass renderer and the application. The renderer
 * owns placement, form, gestures and motion for opaque Subjects; the
 * application says what a Subject is called, how wide it lays out, and
 * what its Heading and its Blocks look like in each form.
 */

/** A Presentation's form: a Card on a Deck, or a Sheet (Ground or Cover). */
export type Form = "card" | "sheet";

/** Where a Card sits in its Deck; the battery places it (`deckSlots`). */
export type { Place };

/**
 * The two parts of a Note the renderer places. `heading` is the Heading
 * Block's words; `body` is every other Block, which a Card clips and a Sheet scrolls.
 */
type SubjectPart = "heading" | "body";

/** Options for following a Link from a Sheet. */
export type FollowOptions = {
	/**
	 * Replace the active top Cover in place instead of pushing a new Cover onto
	 * the stack (e.g. switching peer tabs inside a Guide group).
	 */
	readonly replace?: boolean;
};

/** What a Subject's parts are told about where they are drawn, and what they may do. */
export type SubjectView<S> = {
	readonly form: Form;
	readonly place: Place;
	/** A Ground fills the frame beneath the top bar; its Heading folds shut. */
	readonly ground: boolean;
	/** Whether another Sheet (a Cover) sits on top of this Sheet. */
	readonly covered: boolean;
	/** The selection this Sheet's Deck was dealt for, to light in its Segments. */
	readonly lit: string | null;
	/**
	 * A Segment clicked in this Sheet deals it a Deck. `from` is the
	 * clicked element: the Sheet scrolls its Sentence clear of the Deck.
	 */
	readonly deal: (
		selection: string,
		cards: readonly DealtCard<S>[],
		from: HTMLElement,
	) => void;
	/**
	 * A Link clicked in this Sheet pushes its Subject as a Cover, or replaces
	 * the active top Cover in place when `options.replace` is set.
	 */
	readonly follow: (subject: S, options?: FollowOptions) => void;
	/**
	 * As a Resolution progresses, the live Deck that holds this
	 * Presentation's slot takes these Cards by key (`ReconcileDeck`): kept
	 * keys keep their slot, new ones join at the end, dropped ones leave.
	 */
	readonly reconcile: (cards: readonly KeyedCard<S>[]) => void;
	/**
	 * On the Ground, the Subjects of its line's Sheet rungs, bottom first,
	 * this one last; `null` on Covers and Cards where there is no line to walk.
	 */
	readonly line: readonly S[] | null;
	/**
	 * Walks this Ground's line (`WalkLine`): its first `keep` Sheet rungs
	 * stay, and the line steps up through `to`. A Codex pick keeps them
	 * all; next at a Scroll's end keeps the Sections it shares with the
	 * following Scroll. On a Cover or Card it does nothing.
	 */
	readonly walk: (keep: number, to: readonly S[]) => void;
};

export type SubjectRenderer<S> = {
	/** What a Subject is called: its aria-labels, and the trail unless `crumb` is given. */
	readonly label: (subject: S) => string;
	/**
	 * What the trail shows for a Subject on the Ground line, for a name that
	 * may have to load, such as a Scroll opened from its Address.
	 */
	readonly crumb?: (subject: S) => ReactNode;
	/** Whether `subject` is a reading text that exposes reading typography controls. */
	readonly isReading?: (subject: S) => boolean;
	/**
	 * Expected final Card count (`>= cards.length`) for a newly dealt Deck.
	 * Returning a higher count for in-flight resolving Decks locks the open
	 * Card's height up front so late `ReconcileDeck` tails never shrink it.
	 */
	readonly expectedDeckCount?: (cards: readonly DealtCard<S>[]) => number;
	/**
	 * The content column a Subject lays out in as a Sheet, in rem, a rem of
	 * air either side included. A Card's is `CARD_WIDTH_REM`.
	 */
	readonly columnRem: (subject: S) => number;
	readonly render: (
		subject: S,
		view: SubjectView<S>,
		part: SubjectPart,
	) => ReactNode;
};

/** One Menu Item: a rung after the Menu whose selection becomes the Ground. */
export type MenuItem = { readonly key: string; readonly label: string };

/** What a Menu Item's rung is given: how to put a selection on the Ground. */
export type MenuItemView<S> = {
	readonly select: (subject: S) => void;
};
