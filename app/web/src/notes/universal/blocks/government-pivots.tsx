import type * as Dumling from "dumling/types";
import { extractGovernmentFacets } from "dumrel";
import type * as Dumrel from "dumrel/types";
import { GrammarChip, NoteMorphReveal } from "lego";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import { isSupportedTargetLanguage } from "../../../../shared/supported-target-language";

/**
 * Clickable Government Lens pivot chips rendered below a Reading Sheet's
 * Valency patterns (ADR 0059), e.g. `auf + Acc`, `+ Dat`, `zu + Infinitiv`.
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
				className="mt-2 flex flex-wrap items-center gap-2"
			>
				{facets.map((facet) => (
					<GrammarChip
						key={facet.facetKey}
						kind="link"
						label={facet.label}
						onClick={() =>
							follow({
								kind: "Lens",
								lensKind: "faceted",
								language,
								lensId: "government",
								facetKey: facet.facetKey,
							})
						}
					/>
				))}
			</div>
		</NoteMorphReveal>
	);
}
