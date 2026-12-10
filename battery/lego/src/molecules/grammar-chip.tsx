import type * as React from "react";

import { cn } from "../utils";

type GrammarChipProps = {
	readonly label: React.ReactNode;
	readonly secondary?: React.ReactNode;
	readonly count?: number;
	readonly active?: boolean;
	readonly size?: "sm" | "md";
	readonly title?: string;
	readonly className?: string;
	readonly onClick?: () => void;
};

/**
 * Quiet editorial chip representing a linkable grammar concept (ADR 0060).
 * Uses a soft tonal fill and hairline border so dense Notes and filter strips
 * stay calm and legible instead of shouting with heavy rounded-full bubbles.
 */
export function GrammarChip({
	label,
	secondary,
	count,
	active = false,
	size = "sm",
	title,
	className,
	onClick,
}: GrammarChipProps) {
	const sharedClassName = cn(
		"inline-flex items-center gap-1.5 rounded-md border font-medium transition-[color,background-color,border-color,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
		size === "sm"
			? "min-h-[1.375rem] px-2 py-0.5 text-[11.5px] leading-4"
			: "min-h-7 px-2.5 py-1 text-xs leading-4",
		active
			? "border-line bg-surface-selected text-ink"
			: "border-hairline bg-raised/50 text-ink-soft",
		onClick
			? "cursor-pointer touch-manipulation active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [@media(hover:hover)_and_(pointer:fine)]:hover:border-line-strong [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
			: "cursor-default",
		className,
	);

	const content = (
		<>
			<span className="truncate">{label}</span>
			{secondary ? (
				<span className="text-[10.5px] font-normal text-ink-muted">
					{secondary}
				</span>
			) : null}
			{count !== undefined && count > 0 ? (
				<span
					data-slot="grammar-chip-count"
					className="text-[10.5px] font-normal text-ink-muted tabular-nums"
				>
					{count}
				</span>
			) : null}
		</>
	);

	if (onClick) {
		return (
			<button
				type="button"
				data-slot="grammar-chip"
				data-active={active || undefined}
				title={title}
				onClick={onClick}
				aria-pressed={active || undefined}
				className={sharedClassName}
			>
				{content}
			</button>
		);
	}

	return (
		<span
			data-slot="grammar-chip"
			data-active={active || undefined}
			title={title}
			className={sharedClassName}
		>
			{content}
		</span>
	);
}
