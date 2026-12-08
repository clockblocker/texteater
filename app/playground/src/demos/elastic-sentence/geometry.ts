import type { CardKind, FusionSpec, TelescopeSpec } from "./model";

export type RectBox = {
	readonly left: number;
	readonly top: number;
	readonly width: number;
	readonly height: number;
};

export type ArcGeometry =
	| {
			readonly wrapped: false;
			readonly path: string;
			readonly labelX: number;
			readonly labelY: number;
	  }
	| {
			readonly wrapped: true;
			readonly fromX: number;
			readonly fromY: number;
			readonly toX: number;
			readonly toY: number;
	  };

/**
 * Computes a clean cubic Bézier pen-mark arc between two measured token boxes.
 * When the two words wrap onto different visual lines (e.g. on a 390px phone),
 * returns `wrapped: true` so the renderer draws paired anchor pins instead of
 * spaghetti crossing intervening prose lines.
 */
export function computeArcGeometry(
	from: RectBox,
	to: RectBox,
	placement: "above" | "below",
): ArcGeometry {
	const sameLine = Math.abs(from.top - to.top) <= 12;
	const fromCenterX = from.left + from.width / 2;
	const toCenterX = to.left + to.width / 2;

	if (!sameLine) {
		return {
			wrapped: true,
			fromX: fromCenterX,
			fromY:
				placement === "above"
					? from.top - 2
					: from.top + from.height + 2,
			toX: toCenterX,
			toY: placement === "above" ? to.top - 2 : to.top + to.height + 2,
		};
	}

	const anchorY =
		placement === "above" ? from.top - 2 : from.top + from.height + 2;
	const span = Math.abs(toCenterX - fromCenterX);
	const lift = Math.min(22, Math.max(12, Math.round(span * 0.14)));
	const controlY = placement === "above" ? anchorY - lift : anchorY + lift;
	const midX = (fromCenterX + toCenterX) / 2;
	const labelY =
		placement === "above" ? anchorY - lift * 0.85 : anchorY + lift * 0.85;

	return {
		wrapped: false,
		path: `M ${fromCenterX} ${anchorY} Q ${midX} ${controlY} ${toCenterX} ${anchorY}`,
		labelX: midX,
		labelY,
	};
}

/** Returns cracked fusion parts or the raw fused surface word. */
export function crackTokenDisplay(
	fusion: FusionSpec,
	cracked: boolean,
): readonly string[] {
	return cracked ? fusion.parts : [fusion.fused];
}

/**
 * Computes the base-order sequence when a discontinuous German Satzklammer is
 * telescoped shut (`fängt … an` → `an fängt`; `hatte … damit zu tun` → `damit zu tun hatte`).
 */
export function telescopeCollapsedWords(
	telescope: TelescopeSpec,
	collapsed: boolean,
): readonly string[] {
	return collapsed ? telescope.collapsedTokens : [];
}

/** Standard ADR 0011 deal order for elastic syntax cases. */
export function elasticDeckOrder(): readonly CardKind[] {
	return ["attestation", "surface", "lemma", "reading"];
}
