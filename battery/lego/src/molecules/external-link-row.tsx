import { ExternalLink } from "lucide-react";
import type * as React from "react";

import { cn } from "../utils";

type ExternalLinkRowProps = {
	readonly label: React.ReactNode;
	readonly href: string;
	readonly source: string;
	readonly language?: string;
	readonly className?: string;
};

/**
 * Curated external grammar reference row (ADR 0060). Calm borderless editorial
 * row (intended for hairline-divided lists) displaying a quiet small-caps
 * source label, title, optional language tag, and external-link icon.
 */
export function ExternalLinkRow({
	label,
	href,
	source,
	language,
	className,
}: ExternalLinkRowProps) {
	return (
		<a
			data-slot="external-link-row"
			href={href}
			target="_blank"
			rel="noopener noreferrer"
			className={cn(
				"group -mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-2 text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [@media(hover:hover)_and_(pointer:fine)]:hover:bg-surface-hover/55",
				className,
			)}
		>
			<span className="flex min-w-0 items-baseline gap-2.5">
				<span className="truncate font-medium text-ink-soft transition-colors group-hover:text-ink">
					{label}
				</span>
				<span className="shrink-0 text-[11px] font-normal tracking-[0.03em] text-ink-faint">
					{source}
					{language ? ` · ${language.toUpperCase()}` : ""}
				</span>
			</span>
			<ExternalLink
				aria-hidden="true"
				className="size-3.5 shrink-0 text-ink-faint transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink"
			/>
		</a>
	);
}
