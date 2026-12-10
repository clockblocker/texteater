import { ChevronRight } from "lucide-react";
import type * as React from "react";

import { cn } from "../utils";

type GrammarChipProps = {
	readonly label: React.ReactNode;
	readonly secondary?: React.ReactNode;
	readonly count?: number;
	readonly kind?: "link" | "toggle";
	readonly active?: boolean;
	readonly size?: "sm" | "md";
	readonly title?: string;
	readonly className?: string;
	readonly interactiveOnDeck?: boolean;
	readonly onClick?: () => void;
};

const RESTING_CHIP_CALM =
	"[[data-resting]_&:not([data-deck-interactive='true'])]:cursor-default [[data-resting]_&:not([data-deck-interactive='true'])]:bg-transparent [[data-resting]_&:not([data-deck-interactive='true'])]:text-ink-muted [[data-resting-controls='true']_&:not([data-deck-interactive='true'])]:cursor-default [[data-resting-controls='true']_&:not([data-deck-interactive='true'])]:bg-transparent [[data-resting-controls='true']_&:not([data-deck-interactive='true'])]:text-ink-muted [[data-note-resting='true']_&:not([data-deck-interactive='true'])]:cursor-default [[data-note-resting='true']_&:not([data-deck-interactive='true'])]:bg-transparent [[data-note-resting='true']_&:not([data-deck-interactive='true'])]:text-ink-muted";

/**
 * Whisper-Chrome grammar chip (Direction B / ADR 0060):
 * - `kind="link"` (navigation portal): borderless `rounded-[6px]` soft tonal
 *   well (`--control-rest`) with trailing `ChevronRight` affordance and no
 *   `aria-pressed`. Calms honestly to borderless text on resting Deck Cards.
 * - `kind="toggle"` (in-place filter): borderless `rounded-full` chip with
 *   `aria-pressed`, no chevron, and `--control-active` selected fill.
 * - Static (no `onClick`): flat borderless `text-ink-muted` inline readout with
 *   zero box chrome.
 */
export function GrammarChip({
	label,
	secondary,
	count,
	kind,
	active,
	size = "sm",
	title,
	className,
	interactiveOnDeck = false,
	onClick,
}: GrammarChipProps) {
	const resolvedKind = kind ?? (active !== undefined ? "toggle" : "link");
	const isActive = Boolean(active);

	const inner = (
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
			{onClick && resolvedKind === "link" ? (
				<ChevronRight
					aria-hidden="true"
					data-slot="grammar-chip-chevron"
					className="size-[11px] shrink-0 text-ink-faint transition-[transform,color,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none hover-fine:group-hover/chip:translate-x-[1.5px] hover-fine:group-hover/chip:text-ink-soft rtl:-scale-x-100 rtl:hover-fine:group-hover/chip:-translate-x-[1.5px]"
				/>
			) : null}
		</>
	);

	if (!onClick) {
		return (
			<span
				data-slot="grammar-chip"
				data-static="true"
				title={title}
				className={cn(
					"inline-flex cursor-default items-center gap-1 border-0 bg-transparent text-[11.5px] leading-4 font-normal text-ink-muted",
					className,
				)}
			>
				{inner}
			</span>
		);
	}

	const isToggle = resolvedKind === "toggle";
	const buttonClassName = cn(
		"group/chip relative inline-flex cursor-pointer touch-manipulation items-center gap-1 border-0 transition-[color,background-color,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] after:absolute after:-inset-x-1 after:-inset-y-1.5 after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-[0.96] active:bg-control-press motion-reduce:transition-none motion-reduce:active:scale-100",
		isToggle
			? cn(
					"rounded-full",
					size === "sm"
						? "min-h-[1.625rem] px-2.5 py-0.5 text-[11.5px] leading-4 [@media(pointer:coarse)]:min-h-9"
						: "min-h-7 px-3 py-1 text-xs leading-4 [@media(pointer:coarse)]:min-h-9",
					isActive
						? "bg-control-active font-medium text-ink"
						: "bg-control-rest font-[480] text-ink-soft hover-fine:hover:bg-control-hover hover-fine:hover:text-ink",
				)
			: cn(
					"rounded-[6px] bg-control-rest font-[480] text-ink-soft hover-fine:hover:bg-control-hover hover-fine:hover:text-ink",
					size === "sm"
						? "min-h-[1.625rem] ps-2.5 pe-2 py-0.5 text-[11.5px] leading-4 [@media(pointer:coarse)]:min-h-9"
						: "min-h-7 ps-3 pe-2.5 py-1 text-xs leading-4 [@media(pointer:coarse)]:min-h-9",
					RESTING_CHIP_CALM,
				),
		className,
	);

	return (
		<button
			type="button"
			data-slot="grammar-chip"
			data-chip-kind={resolvedKind}
			data-deck-interactive={interactiveOnDeck ? "true" : undefined}
			data-active={isToggle && isActive ? true : undefined}
			title={title}
			onPointerDown={
				interactiveOnDeck
					? (event) => {
							event.stopPropagation();
						}
					: undefined
			}
			onClick={
				interactiveOnDeck
					? (event) => {
							event.stopPropagation();
							onClick();
						}
					: onClick
			}
			aria-pressed={isToggle ? isActive : undefined}
			className={buttonClassName}
		>
			{inner}
		</button>
	);
}
