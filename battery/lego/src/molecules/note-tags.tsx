import type * as React from "react";

import { cn } from "../utils";

/**
 * A quiet closing row of Things 3-style hairline pills separated from the Note
 * body by a whisper-thin top hairline; top spacing expands smoothly via
 * `--note-morph`. Direct children stay unwrapped so semantic text and tests
 * remain untouched while each item wears a 20px hairline pill ring.
 */
export function NoteTags({
	className,
	...props
}: React.ComponentProps<"footer">) {
	return (
		<footer
			data-slot="note-tags"
			className={cn(
				"flex flex-wrap items-center gap-1.5 border-t border-hairline pt-3 text-[11px] leading-none font-medium tracking-[0.01em] text-ink-muted [&>*]:inline-flex [&>*]:h-5 [&>*]:items-center [&>*]:rounded-full [&>*]:px-2 [&>*]:ring-1 [&>*]:ring-inset [&>*]:ring-border-pill [&>*::after]:content-none",
				className,
			)}
			{...props}
		/>
	);
}
