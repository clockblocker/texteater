import type * as React from "react";

import { cn } from "../utils";

export type GrammarChipProps = {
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
 * Calm, quiet interactive pill representing a linkable grammar concept
 * (ADR 0060). Uses a single whisper hairline ring and soft hover fill so dense
 * Surface Notes and sibling bars stay airy instead of shouting.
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
		"inline-flex items-center gap-1.5 rounded-full border font-medium transition-colors duration-150",
		size === "sm"
			? "min-h-6 px-2.5 py-0.5 text-[11.5px] leading-4"
			: "min-h-7 px-3 py-1 text-xs leading-4",
		active
			? "border-line-strong bg-surface-selected text-ink"
			: "border-border-pill bg-transparent text-ink-soft",
		onClick
			? "cursor-pointer hover:border-line-strong hover:bg-surface-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
