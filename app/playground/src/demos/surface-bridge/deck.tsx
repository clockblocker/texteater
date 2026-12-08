import { cn } from "lego";
import { motion } from "motion/react";
import { useState } from "react";
import { usePlaygroundEnv } from "@/shell";
import { AttestationCardView, BridgeTail, ReadingCardView } from "./cards";
import { LemmaHubCardView } from "./lemma-hub-card";
import { type ConcreteApproach, dealDeck, metSiblingCount } from "./logic";
import type { BridgeEntry, CardKind, EncounterStage } from "./model";
import { SurfaceCardView } from "./surface-card";

const spring = { type: "spring", duration: 0.3, bounce: 0 } as const;

function inset(distance: number) {
	return { marginInline: `${Math.min(distance, 3) * 0.45}rem` };
}

/**
 * One Deck stack (Adaptive or Deterministic).
 * Reading sits open by default; selecting any underlying tail (or the Adaptive
 * hairline collar) brings that interim Card forward while folding Reading into
 * a clickable tail beneath it so you can always snap back in one tap.
 */
export function BridgeDeck({
	entry,
	approach,
	stage,
	metUnitIds,
	onJumpToUnit,
	onExpand,
}: {
	readonly entry: BridgeEntry;
	readonly approach: ConcreteApproach;
	readonly stage: EncounterStage;
	readonly metUnitIds: ReadonlySet<string>;
	readonly onJumpToUnit: (unitId: string) => void;
	readonly onExpand: (kind: CardKind) => void;
}) {
	const { reducedMotion } = usePlaygroundEnv();
	const dealt = dealDeck(entry, approach, stage, metUnitIds);
	const metCount = metSiblingCount(entry, metUnitIds);

	// Track which Card the learner selected; `surfaceFromCollar` opens Surface when compressed.
	const [selected, setSelected] = useState<{
		readonly unitId: string;
		readonly front: CardKind;
		readonly collarOpened: boolean;
	} | null>(null);

	const activeSelection =
		selected && selected.unitId === entry.unitId ? selected : null;
	const collarOpened =
		Boolean(activeSelection?.collarOpened) &&
		dealt.compressedCollar !== null;

	// If the user opened the compressed collar, temporarily materialize Surface in the pile.
	const effectiveCards: readonly CardKind[] = collarOpened
		? insertSurfaceBeforeLemma(dealt.cards)
		: dealt.cards;

	const frontKind: CardKind =
		activeSelection && effectiveCards.includes(activeSelection.front)
			? activeSelection.front
			: "reading";

	const frontIndex = effectiveCards.indexOf(frontKind);

	const selectCard = (kind: CardKind, viaCollar = false) => {
		setSelected({
			unitId: entry.unitId,
			front: kind,
			collarOpened: viaCollar || (collarOpened && kind !== "reading"),
		});
	};

	const renderFront = (kind: CardKind) => {
		switch (kind) {
			case "reading":
				return (
					<ReadingCardView
						entry={entry}
						collar={collarOpened ? null : dealt.compressedCollar}
						onOpenCollar={
							dealt.compressedCollar
								? () => selectCard("surface", true)
								: undefined
						}
						onExpand={() => onExpand("reading")}
					/>
				);
			case "attestation":
				return (
					<AttestationCardView
						entry={entry}
						onToSurface={
							entry.surface
								? () =>
										selectCard(
											"surface",
											dealt.compressedCollar !== null,
										)
								: undefined
						}
						onExpand={() => onExpand("attestation")}
					/>
				);
			case "surface":
				return (
					<SurfaceCardView
						entry={entry}
						stage={stage}
						onToLemma={
							effectiveCards.includes("lemma")
								? () => selectCard("lemma")
								: undefined
						}
						onExpand={() => onExpand("surface")}
					/>
				);
			case "lemma":
				return (
					<LemmaHubCardView
						entry={entry}
						metUnitIds={metUnitIds}
						onJumpToUnit={onJumpToUnit}
						onExpand={() => onExpand("lemma")}
					/>
				);
		}
	};

	return (
		<div className="flex flex-col">
			{effectiveCards.map((kind, index) => {
				const distance = Math.abs(frontIndex - index);
				const before = index < frontIndex;
				const isFront = index === frontIndex;
				return (
					<motion.div
						key={`${entry.unitId}:${kind}`}
						layout={reducedMotion ? false : "position"}
						initial={reducedMotion ? false : { opacity: 0, y: 8 }}
						animate={{ opacity: 1, y: 0 }}
						transition={spring}
						data-front={isFront ? "" : undefined}
						style={{
							...inset(distance),
							zIndex: before
								? index
								: effectiveCards.length - distance,
						}}
						className={cn(
							"relative",
							before && "-mb-1.5",
							index > frontIndex && "-mt-1.5",
						)}
					>
						{isFront ? (
							renderFront(kind)
						) : (
							<BridgeTail
								entry={entry}
								kind={kind}
								position={before ? "above" : "below"}
								metCount={metCount}
								onClick={() => selectCard(kind)}
							/>
						)}
					</motion.div>
				);
			})}
		</div>
	);
}

function insertSurfaceBeforeLemma(
	cards: readonly CardKind[],
): readonly CardKind[] {
	if (cards.includes("surface")) return cards;
	const out: CardKind[] = [];
	let inserted = false;
	for (const kind of cards) {
		if (!inserted && (kind === "lemma" || kind === "reading")) {
			out.push("surface");
			inserted = true;
		}
		out.push(kind);
	}
	if (!inserted) out.push("surface");
	return out;
}
