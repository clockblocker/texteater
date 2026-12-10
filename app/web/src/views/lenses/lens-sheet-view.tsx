import type { LensTarget } from "../../../shared/navigation";
import { CompactMatrixLensView } from "./compact-matrix-lens";
import { ComparativeTableLensView } from "./comparative-table-lens";
import { FacetedTableLensView } from "./faceted-table-lens";
import { HubSpokeLensView } from "./hub-spoke-lens";

/** Dispatches a `LensTarget` Cover to one of the four Polymorphic Lens Renderers (ADR 0059). */
export function LensSheetView({
	target,
	presentation = "Sheet",
}: {
	readonly target: LensTarget;
	readonly presentation?: "Card" | "Sheet";
}) {
	switch (target.lensKind) {
		case "faceted":
			return (
				<FacetedTableLensView
					target={target}
					presentation={presentation}
				/>
			);
		case "matrix":
			return (
				<CompactMatrixLensView
					target={target}
					presentation={presentation}
				/>
			);
		case "comparative":
			return (
				<ComparativeTableLensView
					target={target}
					presentation={presentation}
				/>
			);
		case "hub":
			return (
				<HubSpokeLensView target={target} presentation={presentation} />
			);
	}
}
