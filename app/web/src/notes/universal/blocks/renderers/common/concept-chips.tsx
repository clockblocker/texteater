import { GrammarChip, NoteMorphReveal } from "lego";
import type { ProjectedConceptChip } from "../../../../../../shared/guide-types";
import type { WorkspaceTarget } from "../../../../../workspace/workspace-subject";

/**
 * Quiet, clickable grammar concept chip row shared across Surface, Attestation,
 * Lemma, and Reading Notes (ADR 0060). Clicking any chip opens the target
 * Concept Guide Sheet directly. Optional `cardCap` keeps Cards to a single calm
 * row while unfolding overflow chips smoothly into Sheet via `NoteMorphReveal`.
 */
export function ConceptChipRow({
	concepts,
	follow,
	size = "sm",
	cardCap,
	interactiveOnDeck = false,
	dataSlot = "concept-chips",
	className,
}: {
	readonly concepts: readonly ProjectedConceptChip[] | undefined;
	readonly follow: (target: WorkspaceTarget) => void;
	readonly size?: "sm" | "md";
	readonly cardCap?: number;
	readonly interactiveOnDeck?: boolean;
	readonly dataSlot?: string;
	readonly className?: string;
}) {
	if (!concepts || concepts.length === 0) return null;
	const seen = new Set<string>();
	const unique: ProjectedConceptChip[] = [];
	for (const chip of concepts) {
		if (seen.has(chip.guideId)) continue;
		seen.add(chip.guideId);
		unique.push(chip);
	}
	if (unique.length === 0) return null;

	const primary = cardCap !== undefined ? unique.slice(0, cardCap) : unique;
	const overflow = cardCap !== undefined ? unique.slice(cardCap) : [];
	const renderChip = (chip: ProjectedConceptChip) => (
		<GrammarChip
			key={chip.guideId}
			kind="link"
			label={chip.shortLabel}
			size={size}
			title={chip.title}
			interactiveOnDeck={interactiveOnDeck}
			onClick={() =>
				follow({
					kind: "Guide",
					guideId: chip.guideId,
					title: chip.title,
				})
			}
		/>
	);

	if (overflow.length === 0) {
		return (
			<div
				data-slot={dataSlot}
				className={
					className
						? `flex flex-wrap items-center gap-2 ${className}`
						: "flex flex-wrap items-center gap-2"
				}
			>
				{primary.map(renderChip)}
			</div>
		);
	}

	return (
		<div
			data-slot={dataSlot}
			className={
				className
					? `flex flex-col gap-2 ${className}`
					: "flex flex-col gap-2"
			}
		>
			<div className="flex flex-wrap items-center gap-2">
				{primary.map(renderChip)}
			</div>
			<NoteMorphReveal visibility="sheet">
				<div className="flex flex-wrap items-center gap-2">
					{overflow.map(renderChip)}
				</div>
			</NoteMorphReveal>
		</div>
	);
}
