import { GrammarChip } from "lego";
import type { ProjectedConceptChip } from "../../../../../../shared/guide-types";
import type { WorkspaceTarget } from "../../../../../workspace/workspace-subject";

/**
 * Quiet, clickable grammar concept chip row shared across Surface Notes,
 * Attestation Notes, and Reading SubHeaders (ADR 0060). Clicking any chip
 * opens the target Concept Guide Sheet directly.
 */
export function ConceptChipRow({
	concepts,
	follow,
	size = "sm",
	dataSlot = "concept-chips",
	className,
}: {
	readonly concepts: readonly ProjectedConceptChip[] | undefined;
	readonly follow: (target: WorkspaceTarget) => void;
	readonly size?: "sm" | "md";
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

	return (
		<div
			data-slot={dataSlot}
			className={
				className
					? `flex flex-wrap items-center gap-1.5 ${className}`
					: "flex flex-wrap items-center gap-1.5"
			}
		>
			{unique.map((chip) => (
				<GrammarChip
					key={chip.guideId}
					label={chip.shortLabel}
					size={size}
					title={chip.title}
					onClick={() =>
						follow({
							kind: "Guide",
							guideId: chip.guideId,
							title: chip.title,
						})
					}
				/>
			))}
		</div>
	);
}
