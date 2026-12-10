import type * as React from "react";

import { cn } from "../utils";

type RuleCalloutTone = "default" | "accent" | "contrast";

type RuleCalloutProps = {
	readonly tone?: RuleCalloutTone;
	readonly eyebrow?: React.ReactNode;
	readonly className?: string;
	readonly children: React.ReactNode;
	readonly id?: string;
	readonly "data-slot"?: string;
};

const TONE_CLASS: Record<RuleCalloutTone, string> = {
	default: "border-l-line-strong bg-transparent text-ink",
	accent: "border-l-guide-trigger-ink/80 bg-guide-trigger-bg/16 text-ink",
	contrast: "border-l-guide-contrast-ink/80 bg-guide-contrast-bg/16 text-ink",
};

/**
 * Editorial left-accent rule callout (ADR 0060). Replaces boxed gray cards
 * with a clean vertical accent rule so key grammar takeaways breathe alongside
 * diff tables and examples.
 */
export function RuleCallout({
	tone = "default",
	eyebrow,
	className,
	children,
	...props
}: RuleCalloutProps) {
	return (
		<div
			data-slot="rule-callout"
			data-tone={tone}
			className={cn(
				"rounded-r-md border-l-2 py-1.5 pl-3.5 pr-2 text-sm leading-relaxed",
				TONE_CLASS[tone],
				className,
			)}
			{...props}
		>
			{eyebrow ? (
				<div className="mb-1 text-[11px] font-medium tracking-[0.06em] text-ink-muted uppercase">
					{eyebrow}
				</div>
			) : null}
			<div className="text-ink-soft">{children}</div>
		</div>
	);
}
