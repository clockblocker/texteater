import { ChevronDownIcon, LoaderCircleIcon } from "lucide-react";
import type * as React from "react";
import { createElement, type ElementType } from "react";

import { cn } from "../utils";
import { IconSwap } from "./icon-swap";
import { NoteSurfaceOnly } from "./note-surface";

type NoteListTag = "ul" | "ol" | "div" | "dl" | "nav";

interface NoteListProps extends React.HTMLAttributes<HTMLElement> {
	readonly as?: NoteListTag;
	readonly gap?: "tight" | "default" | "loose";
	readonly layout?: "stack" | "wrap";
	readonly ref?: React.Ref<HTMLElement>;
}

/**
 * A vertical stack or wrapping row of items inside a Note block whose rhythm
 * follows the enclosing discrete `NoteSurface` (`"card"` or `"sheet"`).
 */
export function NoteList({
	as,
	gap = "default",
	layout = "stack",
	className,
	...props
}: NoteListProps): React.JSX.Element {
	return createElement((as ?? "ul") as ElementType, {
		"data-slot": "note-list",
		"data-gap": gap,
		"data-layout": layout,
		className: cn(
			layout === "wrap" ? "flex flex-wrap gap-x-5" : "grid",
			className,
		),
		...props,
	});
}

/**
 * Quiet pagination trigger closing an expandable Note list. Uses one consistent
 * surface-integrated style and omits itself in Card when `sheetOnly` is enabled.
 */
export function NoteLoadMore({
	label,
	isLoading,
	onLoadMore,
	sheetOnly = true,
	className,
}: {
	readonly label: string;
	readonly isLoading: boolean;
	readonly onLoadMore: (() => unknown) | null;
	readonly sheetOnly?: boolean;
	readonly className?: string;
}) {
	const disabled = isLoading || onLoadMore === null;
	const button = (
		<button
			type="button"
			data-slot="load-more"
			disabled={disabled}
			onClick={() => void onLoadMore?.()}
			className={cn(
				"-mx-2 mt-3 flex w-fit cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-sm text-ink-muted transition-[color,background-color] duration-150 ease-out enabled:[@media(hover:hover)_and_(pointer:fine)]:hover:bg-ink/[0.04] enabled:[@media(hover:hover)_and_(pointer:fine)]:hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 disabled:cursor-default disabled:opacity-60 [&_svg]:size-3.5",
				className,
			)}
		>
			<IconSwap
				data-icon="inline-start"
				active={isLoading}
				idle={<ChevronDownIcon />}
				busy={
					<LoaderCircleIcon
						data-slot="load-more-spinner"
						className="animate-spin"
					/>
				}
			/>
			{isLoading ? "Loading…" : label}
		</button>
	);
	if (!sheetOnly) return button;
	return <NoteSurfaceOnly surface="sheet">{button}</NoteSurfaceOnly>;
}
