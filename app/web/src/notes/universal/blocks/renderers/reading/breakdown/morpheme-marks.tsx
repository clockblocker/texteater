import type { CSSProperties } from "react";

import type { BreakdownData } from "./constituents-line";

export type Morpheme = NonNullable<BreakdownData["morphemes"]>[number];

/** Unified stroke width (px via non-scaling-stroke) across every school mark SVG. */
const MARK_STROKE_WIDTH = 1.45;

/** Quiet resting opacity so Sheet readers immediately perceive interactive school marks. */
const RESTING_MARK_OPACITY = 0.36;

const kindNames: Readonly<Record<string, string>> = {
	Prefix: "prefix",
	Root: "root",
	Suffix: "suffix",
	Suffixoid: "suffixoid",
	Postfix: "postfix",
	Transfix: "pattern",
	Merge: "merged morphemes",
	Interfix: "linking element",
	Ending: "ending",
	Chunk: "not split yet",
};

const kindBadgeLabels: Readonly<Record<string, string>> = {
	Prefix: "Prefix",
	Root: "Root",
	Suffix: "Suffix",
	Suffixoid: "Suffixoid",
	Postfix: "Postfix",
	Transfix: "Pattern",
	Merge: "Root + Pattern",
	Interfix: "Linking",
	Ending: "Ending",
	Chunk: "Part",
};

const legendByKind: Readonly<
	Record<string, { readonly glyph: string; readonly label: string }>
> = {
	Prefix: { glyph: "¬", label: "prefix" },
	Root: { glyph: "⌒", label: "root" },
	Suffix: { glyph: "^", label: "suffix" },
	Suffixoid: { glyph: "^", label: "suffix" },
	Postfix: { glyph: "⌜", label: "postfix" },
	Interfix: { glyph: "○", label: "linking" },
	Ending: { glyph: "□", label: "ending" },
	Transfix: { glyph: "∿", label: "pattern" },
	Merge: { glyph: "⌒···", label: "root + pattern" },
	Chunk: { glyph: "┄", label: "part" },
};

/** Canonical cross-highlighting key shared by `ConstituentsLine` and `MorphemesLine`. */
export function morphemeTargetKey(
	target:
		| {
				readonly family: string;
				readonly kind: string;
				readonly canonicalForm: string;
		  }
		| null
		| undefined,
): string | null {
	if (!target) return null;
	return `${target.family}:${target.kind}:${target.canonicalForm}`;
}

function kindName(kind: string): string {
	return kindNames[kind] ?? kind.toLowerCase();
}

/** Concise editorial badge label displayed inside the Inline Morpheme Inspector. */
export function kindBadgeLabel(kind: string): string {
	return kindBadgeLabels[kind] ?? kind;
}

/** Legend glyph and short label for a mark kind shown in the rest micro-legend. */
export function legendGlyphForKind(
	kind: string,
): { readonly glyph: string; readonly label: string } | null {
	return legendByKind[kind] ?? null;
}

/** What a screen reader hears for one morpheme: `ein, prefix`, or `ספר, root and pattern`. */
export function morphemeLabel(piece: Morpheme): string {
	if (piece.letters === "") return "zero ending";
	if (piece.kind === "Merge" && piece.parts && piece.parts.length > 0) {
		const partNames = piece.parts
			.map((part) => `${part.canonicalForm} (${kindName(part.kind)})`)
			.join(" and ");
		return `${piece.letters}, ${partNames}`;
	}
	return `${piece.letters}, ${kindName(piece.kind)}`;
}

export type RevealMotion = "Draw" | "Instant";

/**
 * How a mark responds to hover, focus, pin, or cross-highlight. At rest in
 * Sheet each school mark sits quietly at low opacity; on interaction it
 * brightens cleanly to full opacity. Keyboard focus reveals `Instant`ly.
 */
export function markMotionStyle(
	shown: boolean,
	motion: RevealMotion,
): CSSProperties {
	const opacity = shown ? 1 : RESTING_MARK_OPACITY;
	if (motion === "Instant") return { opacity, transition: "none" };
	return {
		opacity,
		transition: shown
			? "opacity var(--reveal-in) var(--reveal-ease)"
			: "opacity var(--reveal-out) ease-out",
	};
}

/**
 * 3-SVG shouldered Suffix caret (`^`): capped peak height with 0px baseline
 * seam mismatch so wide suffixes (`-schaft`, `-igkeit`) never turn into giant
 * stretched triangles.
 */
function SuffixRailMark({
	className,
	style,
}: {
	readonly className: string;
	readonly style?: CSSProperties;
}) {
	return (
		<span
			aria-hidden="true"
			data-mark-geometry="shouldered-caret"
			className={`flex h-[0.48em] w-full items-end motion-reduce:transition-none ${className}`}
			style={style}
		>
			<svg
				aria-hidden="true"
				viewBox="0 0 100 10"
				preserveAspectRatio="none"
				className="h-full min-w-0 flex-1 overflow-visible"
			>
				<path
					d="M1 9 H100"
					fill="none"
					stroke="currentColor"
					strokeWidth={MARK_STROKE_WIDTH}
					vectorEffect="non-scaling-stroke"
					strokeLinecap="round"
				/>
			</svg>
			<svg
				aria-hidden="true"
				viewBox="0 0 12 10"
				preserveAspectRatio="xMidYMid meet"
				className="h-full w-[0.62em] shrink-0 overflow-visible"
			>
				<path
					d="M0 9 L6 1.5 L12 9"
					fill="none"
					stroke="currentColor"
					strokeWidth={MARK_STROKE_WIDTH}
					vectorEffect="non-scaling-stroke"
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
			</svg>
			<svg
				aria-hidden="true"
				viewBox="0 0 100 10"
				preserveAspectRatio="none"
				className="h-full min-w-0 flex-1 overflow-visible"
			>
				<path
					d="M0 9 H99"
					fill="none"
					stroke="currentColor"
					strokeWidth={MARK_STROKE_WIDTH}
					vectorEffect="non-scaling-stroke"
					strokeLinecap="round"
				/>
			</svg>
		</span>
	);
}

/**
 * 2-layer composite Merge mark (`⌒···`): stretching root arc paired with a
 * centered non-stretching 3-dot SVG so dots stay perfectly circular at any width.
 */
function MergeRailMark({
	className,
	style,
}: {
	readonly className: string;
	readonly style?: CSSProperties;
}) {
	return (
		<span
			aria-hidden="true"
			data-mark-geometry="merge-composite"
			className={`relative flex h-[0.52em] w-full items-end justify-center motion-reduce:transition-none ${className}`}
			style={style}
		>
			<svg
				aria-hidden="true"
				viewBox="0 0 100 10"
				preserveAspectRatio="none"
				className="absolute inset-0 size-full overflow-visible"
			>
				<path
					d="M1 8.5 Q50 -2 99 8.5"
					fill="none"
					stroke="currentColor"
					strokeWidth={MARK_STROKE_WIDTH}
					vectorEffect="non-scaling-stroke"
					strokeLinecap="round"
				/>
			</svg>
			<svg
				aria-hidden="true"
				viewBox="0 0 24 10"
				preserveAspectRatio="xMidYMid meet"
				className="relative h-full w-[1.2em] shrink-0 overflow-visible"
			>
				<circle cx={6} cy={7.8} r={1.15} fill="currentColor" />
				<circle cx={12} cy={7.8} r={1.15} fill="currentColor" />
				<circle cx={18} cy={7.8} r={1.15} fill="currentColor" />
			</svg>
		</span>
	);
}

const SIMPLE_RAIL_PATHS: Readonly<Record<string, string>> = {
	Prefix: "M1 2 H99 V9",
	Postfix: "M1 9 V2 H99",
	Root: "M1 9 Q50 -2.5 99 9",
	Transfix: "M1 7 Q25 1 50 7 T99 7",
};

/**
 * School mark rendered inside the explicit top (or sub-linear for `ja`) rail
 * row of a 2-row flex morpheme piece. Every SVG uses unified `strokeWidth={1.45}`.
 */
export function MorphemeRailMark({
	kind,
	className,
	style,
}: {
	readonly kind: string;
	readonly className: string;
	readonly style?: CSSProperties;
}) {
	if (kind === "Suffix" || kind === "Suffixoid") {
		return <SuffixRailMark className={className} style={style} />;
	}
	if (kind === "Merge") {
		return <MergeRailMark className={className} style={style} />;
	}
	if (kind === "Interfix") {
		return (
			<span
				aria-hidden="true"
				data-mark-geometry="supralinear-ring"
				className={`flex h-[0.48em] w-full items-center justify-center motion-reduce:transition-none ${className}`}
				style={style}
			>
				<svg
					aria-hidden="true"
					viewBox="0 0 12 12"
					preserveAspectRatio="xMidYMid meet"
					className="size-[0.44em] shrink-0 overflow-visible"
				>
					<circle
						cx={6}
						cy={6}
						r={4.2}
						fill="none"
						stroke="currentColor"
						strokeWidth={MARK_STROKE_WIDTH}
						vectorEffect="non-scaling-stroke"
					/>
				</svg>
			</span>
		);
	}
	if (kind === "Chunk") {
		return (
			<span
				aria-hidden="true"
				data-mark-geometry="dashed-rail"
				className={`flex h-[0.48em] w-full items-end pb-[1px] motion-reduce:transition-none ${className}`}
				style={style}
			>
				<span className="block w-full border-t-[1.45px] border-dashed border-current" />
			</span>
		);
	}
	if (kind === "Ending") {
		// Overt Endings wear a pure-CSS enclosing box around the glyph row.
		return <span aria-hidden="true" className="block h-[0.48em] w-full" />;
	}
	const path = SIMPLE_RAIL_PATHS[kind];
	return (
		<span
			aria-hidden="true"
			className={`flex h-[0.48em] w-full items-end px-px motion-reduce:transition-none ${className}`}
			style={style}
		>
			{path ? (
				<svg
					aria-hidden="true"
					viewBox="0 0 100 10"
					preserveAspectRatio="none"
					className="size-full overflow-visible rtl:-scale-x-100"
				>
					<path
						d={path}
						fill="none"
						stroke="currentColor"
						strokeWidth={MARK_STROKE_WIDTH}
						vectorEffect="non-scaling-stroke"
						strokeLinejoin="round"
						strokeLinecap="round"
					/>
				</svg>
			) : null}
		</span>
	);
}
