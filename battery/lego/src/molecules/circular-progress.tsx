import type * as React from "react";

import { cn } from "../utils";

const OUTER_RADIUS = 6.25;
const PIE_RADIUS = 2.2;
const PIE_CIRCUMFERENCE = 2 * Math.PI * PIE_RADIUS;

function clampFraction(value: number, max: number): number {
	if (!Number.isFinite(value) || !Number.isFinite(max) || max <= 0) return 0;
	return Math.min(1, Math.max(0, value / max));
}

export type CircularProgressProps = {
	/** Current progress value between `0` and `max`. */
	readonly value: number;
	/** Maximum progress value (defaults to `100`; pass `1` for fractional ratios). */
	readonly max?: number;
	/** Diameter in CSS pixels (defaults to `15`, matching Things 3 indicators). */
	readonly size?: number;
	/** Accessible label describing what the progress represents. */
	readonly label?: string;
	readonly id?: string;
	readonly className?: string;
	readonly style?: React.CSSProperties;
	readonly "aria-label"?: string;
	readonly "aria-labelledby"?: string;
};

/**
 * Things 3-style radial pie-chart progress ring: an architectural outer circle
 * with an inset clockwise pie fill that shifts to emerald on completion.
 */
export function CircularProgress({
	value,
	max = 100,
	size = 15,
	label,
	className,
	"aria-label": ariaLabel,
	"aria-labelledby": ariaLabelledBy,
	...props
}: CircularProgressProps) {
	const fraction = clampFraction(value, max);
	const percent = Math.round(fraction * 100);
	const isComplete = fraction >= 1;
	const hasProgress = fraction > 0;
	const accessibleLabel = label ?? ariaLabel;
	const isSemantic =
		accessibleLabel !== undefined || ariaLabelledBy !== undefined;

	const ringColorClass = isComplete
		? "text-accent-emerald"
		: hasProgress
			? "text-primary/65"
			: "text-ink-faint/60";

	const pieColorClass = isComplete ? "text-accent-emerald" : "text-primary";

	const svg = (
		<svg
			data-slot="circular-progress"
			data-complete={isComplete ? "true" : undefined}
			width={size}
			height={size}
			viewBox="0 0 16 16"
			fill="none"
			aria-hidden="true"
			className={cn(
				"inline-block shrink-0",
				isSemantic ? undefined : className,
			)}
			{...props}
		>
			<circle
				cx="8"
				cy="8"
				r={OUTER_RADIUS}
				stroke="currentColor"
				strokeWidth="1.35"
				className={cn(
					"transition-colors duration-200 ease-[var(--ease-calm)] motion-reduce:transition-none",
					ringColorClass,
				)}
			/>
			{hasProgress ? (
				<circle
					cx="8"
					cy="8"
					r={PIE_RADIUS}
					stroke="currentColor"
					strokeWidth={PIE_RADIUS * 2}
					strokeDasharray={PIE_CIRCUMFERENCE}
					strokeDashoffset={PIE_CIRCUMFERENCE * (1 - fraction)}
					transform="rotate(-90 8 8)"
					className={cn(
						"transition-[stroke-dashoffset,color] duration-200 ease-[var(--ease-calm)] motion-reduce:transition-none",
						pieColorClass,
					)}
				/>
			) : null}
		</svg>
	);

	if (!isSemantic) {
		return svg;
	}

	return (
		<span
			role="progressbar"
			aria-valuenow={percent}
			aria-valuemin={0}
			aria-valuemax={100}
			aria-label={accessibleLabel}
			aria-labelledby={ariaLabelledBy}
			className={cn("inline-flex shrink-0 items-center", className)}
		>
			{svg}
		</span>
	);
}
