import type * as Dumling from "dumling/types";

/**
 * The inflectional feature bag of a Surface, or null when the route marks no
 * inflection or leaves the bag null.
 */
export function inflectionalBagOf(
	surface: Dumling.SurfaceHeader,
): Readonly<Record<string, unknown>> | null {
	return surface.inflectionalFeatures ?? null;
}
