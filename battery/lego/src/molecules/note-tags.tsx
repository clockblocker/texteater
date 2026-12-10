import type * as React from "react";

import { cn } from "../utils";

/**
 * A quiet closing metadata colophon separated by screen-reader-silent `·`
 * marks (`note-surface.css`). Zero pill boxes or borders — only interactive
 * controls wear `--control-rest` surfaces.
 */
export function NoteTags({
	className,
	...props
}: React.ComponentProps<"footer">) {
	return (
		<footer
			data-slot="note-tags"
			className={cn(
				"flex flex-wrap items-center text-[11.5px] leading-normal font-normal text-ink-faint",
				className,
			)}
			{...props}
		/>
	);
}
