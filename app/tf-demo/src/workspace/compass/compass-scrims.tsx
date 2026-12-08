import {
	type Box,
	boxStyle,
	DECK_TOP_REM,
	type DeckPlacementOptions,
	deckSlots,
	dropRegions,
	type PaneNode,
	type PlacementStyle,
	type Presentation,
	paneAnchor,
	placementStyle,
	sheetZ,
	type WritingDirection,
	Z,
} from "compass";
import type { ReactNode, PointerEvent as ReactPointerEvent } from "react";
import { DropZones } from "./drop-zones";
import {
	type Destination,
	type Drag,
	type Fate,
	homeLabel,
	type NoteHandle,
} from "./gesture";
import { PresentationView, type SheetActions } from "./presentation-view";
import type { SheetView } from "./sheets";
import type { SubjectRenderer } from "./subject";
import type { DeckAnchorMeta } from "./use-deck-anchors";

/** Drop zone overlays rendered across shown Panes while a Card is held. */
export function renderDropZones<S>({
	shown,
	restBoxes,
	drag,
	renderer,
	rem,
	barRemOf,
	direction,
	splits,
	destination,
	zonesShown,
}: {
	readonly shown: readonly PaneNode<S>[];
	readonly restBoxes: Readonly<Record<string, Box>>;
	readonly drag: Drag<S>;
	readonly renderer: SubjectRenderer<S>;
	readonly rem: number;
	readonly barRemOf: (pane: PaneNode<S>) => number;
	readonly direction: WritingDirection;
	readonly splits: boolean;
	readonly destination: Destination | null;
	readonly zonesShown: boolean;
}): ReactNode[] {
	return shown.flatMap((pane) => {
		const box = restBoxes[pane.id];
		return box
			? [
					<DropZones
						key={`zones-${pane.id}`}
						paneId={pane.id}
						regions={dropRegions(
							box,
							renderer.columnRem(drag.card.subject),
							rem,
							{
								barRem: barRemOf(pane),
								direction,
								edges: splits,
							},
						)}
						destination={destination}
						homeLabel={homeLabel(drag)}
						shown={zonesShown}
						direction={direction}
					/>,
				]
			: [];
	});
}

/** Renders a Sheet's resting (or held-only) Deck Cards with depth hierarchy & contextual anchor motion. */
export function renderDeckCards<S>({
	sheet,
	heldOnly,
	openIds,
	openScale,
	direction,
	drag,
	returning,
	pastCommit,
	destination,
	fate,
	renderer,
	optionsFor,
	enterMetaFor,
	markCardEntered,
	register,
	cardActionsOf,
	onExpandCard,
	onLiftCard,
	onCardDown,
}: {
	readonly sheet: SheetView<S>;
	readonly heldOnly: boolean;
	readonly openIds: ReadonlySet<string>;
	readonly openScale: number;
	readonly direction: WritingDirection;
	readonly drag: Drag<S> | null;
	readonly returning: boolean;
	readonly pastCommit: boolean;
	readonly destination: Destination | null;
	readonly fate: Fate | null;
	readonly renderer: SubjectRenderer<S>;
	readonly optionsFor: (
		deckId: string,
		count: number,
	) => DeckPlacementOptions | undefined;
	readonly enterMetaFor: (
		deckId: string,
		cardId: string,
	) => DeckAnchorMeta | null;
	readonly markCardEntered: (deckId: string, cardId: string) => void;
	readonly register: (id: string, handle: NoteHandle | null) => void;
	readonly cardActionsOf: (presentationId: string) => SheetActions<S>;
	readonly onExpandCard: (sheetId: string, card: Presentation<S>) => void;
	readonly onLiftCard: (card: Presentation<S>, sheet: SheetView<S>) => void;
	readonly onCardDown: (
		event: ReactPointerEvent<HTMLElement>,
		card: Presentation<S>,
		sheet: SheetView<S>,
	) => void;
}): ReactNode[] {
	const deck = sheet.deck;
	if (!deck) return [];
	const anchor = paneAnchor(sheet.paneId);
	const resting = deck.cards.filter((card) => !openIds.has(card.id));
	const deckOptions = optionsFor(deck.id, resting.length);
	const slots = deckSlots(
		resting,
		deck.frontId,
		openScale,
		deckOptions ?? DECK_TOP_REM,
	);
	const swiping =
		drag?.phase === "swiping" && drag.deckSheet === sheet.sheetId;
	const sweeps =
		drag?.deckSheet === sheet.sheetId &&
		(swiping ? pastCommit : destination?.kind === "sweep");
	const openIsLast = slots.at(-1)?.place === "open";
	return slots.flatMap(({ card, place, depth, placement, z: restingZ }) => {
		const held =
			drag !== null &&
			drag.phase !== "pressed" &&
			drag.card.id === card.id;
		if (heldOnly && !held) return [];
		const z = held && !returning && !swiping ? Z.held : restingZ;
		const name = renderer.label(card.subject);
		return (
			<PresentationView
				key={card.id}
				renderer={renderer}
				card={card}
				form="card"
				place={place}
				depth={depth}
				growsFromTop={place === "open" && openIsLast}
				enterMeta={enterMetaFor(deck.id, card.id)}
				onEntered={() => markCardEntered(deck.id, card.id)}
				placement={
					held && !returning
						? boxStyle(drag.origin, direction)
						: placementStyle(placement, anchor)
				}
				z={z}
				held={held}
				lifted={held && !returning && drag.lifted}
				fate={held ? fate : null}
				swiping={swiping}
				pastCommit={sweeps}
				paneId={sheet.paneId}
				sheetId={null}
				ground={false}
				lit={null}
				register={register}
				keys={[
					{
						text: "Open",
						label: `Open ${name} as a Cover`,
						enabled: drag === null,
						onPress: () => onExpandCard(sheet.sheetId, card),
					},
					{
						text: "Lift",
						label: `Lift ${name}`,
						enabled: drag === null,
						onPress: () => onLiftCard(card, sheet),
					},
				]}
				actions={cardActionsOf(card.id)}
				onDown={(event) => onCardDown(event, card, sheet)}
			/>
		);
	});
}

/** Pane-scoped backdrop scrim dimmed beneath open modal Covers (never beneath inline Decks). */
export function CoverScrim({
	paneId,
	placement,
	visible,
	interactive,
}: {
	readonly paneId: string;
	readonly placement: PlacementStyle;
	readonly visible: boolean;
	readonly interactive: boolean;
}) {
	return (
		<div
			aria-hidden="true"
			data-scrim="cover"
			data-pane={paneId}
			style={{
				...placement,
				zIndex: visible ? sheetZ(1) : sheetZ(0),
			}}
			className={`absolute bg-[var(--scrim-cover)] transition-opacity duration-200 ease-out ${visible ? "opacity-100" : "opacity-0"} ${interactive ? "pointer-events-auto overflow-hidden overscroll-contain" : "pointer-events-none"}`}
		/>
	);
}
