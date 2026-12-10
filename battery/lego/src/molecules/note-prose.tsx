import type * as React from "react";

import { cn } from "../utils";

type ProseTag = "p" | "div" | "span";

interface NoteProseProps extends React.HTMLAttributes<HTMLElement> {
	readonly as?: ProseTag;
}

/**
 * Running prose inside a Note (such as a Definition), held to a comfortable
 * reading measure (~70 characters) with balanced wrapping in both Card and
 * Sheet forms.
 */
export function NoteProse({ as = "p", className, ...props }: NoteProseProps) {
	const Element = as;
	return (
		<Element
			data-slot="note-prose"
			className={cn(
				"max-w-[36rem] leading-[1.55] text-ink text-pretty",
				className,
			)}
			{...props}
		/>
	);
}

interface NoteAsideProps extends React.HTMLAttributes<HTMLElement> {
	readonly as?: ProseTag;
}

/**
 * Quiet secondary metadata or inline aside beside a Note item. Uses
 * `--note-aside-size` from the enclosing discrete `NoteSurface`.
 */
export function NoteAside({
	as = "span",
	className,
	...props
}: NoteAsideProps) {
	const Element = as;
	return (
		<Element
			data-slot="note-aside"
			className={cn("text-ink-muted", className)}
			{...props}
		/>
	);
}
