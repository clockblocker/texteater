import type * as Dumling from "dumling/types";
import { extractGovernmentFacets } from "dumrel";
import type * as Dumrel from "dumrel/types";
import { NoteMorphReveal } from "lego";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import { isSupportedTargetLanguage } from "../../../../shared/supported-target-language";

/**
 * Clickable Government Lens pivot chips rendered below a Reading Sheet's
 * Valency patterns (ADR 0059), e.g. `auf + Acc →`, `+ Dat →`, `zu + Infinitiv →`.
 */
export function ValencyGovernmentPivots({
	language,
	valency,
	follow,
}: {
	readonly language: string;
	readonly valency: readonly (readonly unknown[])[];
	readonly follow: (target: WorkspaceTarget) => void;
}) {
	if (!isSupportedTargetLanguage(language) || valency.length === 0) {
		return null;
	}
	const syntheticReading = {
		lemma: { language },
	} as unknown as Dumling.Reading;
	const facets = extractGovernmentFacets(
		syntheticReading,
		valency as unknown as Dumrel.ValencyFrame,
	);
	if (facets.length === 0) return null;

	return (
		<NoteMorphReveal visibility="sheet">
			<div
				data-slot="valency-government-pivots"
				className="mt-2 flex flex-wrap items-center gap-1.5"
			>
				{facets.map((facet) => (
					<button
						key={facet.facetKey}
						type="button"
						data-slot="government-pivot-chip"
						onClick={() =>
							follow({
								kind: "Lens",
								lensKind: "faceted",
								language,
								lensId: "government",
								facetKey: facet.facetKey,
							})
						}
						className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-hairline bg-raised/50 px-2 py-0.5 text-[0.6875rem] font-medium text-ink-muted transition-colors hover:border-line-strong hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50"
					>
						<span>{facet.label}</span>
						<span aria-hidden="true" className="text-ink-faint">
							→
						</span>
					</button>
				))}
			</div>
		</NoteMorphReveal>
	);
}
