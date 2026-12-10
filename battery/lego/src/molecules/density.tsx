import type * as React from "react";

import { NoteSurface } from "./note-surface";

export type Density = "comfortable" | "compact";

interface DensityScopeProps extends React.ComponentProps<"div"> {
	readonly density: Density;
}

/**
 * Compatibility wrapper over `NoteSurface` for consumers that declare density
 * as `"compact"` | `"comfortable"`. New code should prefer `NoteSurface` or
 * `NoteFrame` directly.
 */
export function DensityScope({ density, ...props }: DensityScopeProps) {
	return (
		<NoteSurface
			form={density === "compact" ? "card" : "sheet"}
			{...props}
		/>
	);
}
