import { ExternalLink } from "lucide-react";
import type * as React from "react";

import { cn } from "../utils";

export type ExternalLinkRowProps = {
	readonly label: React.ReactNode;
	readonly href: string;
	readonly source: string;
	readonly language?: string;
	readonly className?: string;
};

/**
 * Curated external grammar reference row (ADR 0060). Displays a subtle source
 * badge, adult reference title, optional language tag, and external-link icon.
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
				"group flex items-center justify-between gap-3 rounded-lg border border-hairline px-3 py-2 text-sm transition-colors duration-150 hover:border-line-strong hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
				className,
			)}
		>
			<span className="flex min-w-0 items-center gap-2.5">
				<span className="shrink-0 rounded border border-border-pill px-1.5 py-0.5 text-[10px] font-medium tracking-[0.03em] text-ink-muted uppercase">
					{source}
				</span>
				<span className="truncate font-medium text-ink-soft group-hover:text-ink">
					{label}
				</span>
				{language ? (
					<span className="shrink-0 text-[10.5px] text-ink-faint uppercase">
						{language}
					</span>
				) : null}
			</span>
			<ExternalLink
				aria-hidden="true"
				className="size-3.5 shrink-0 text-ink-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink"
			/>
		</a>
	);
}
