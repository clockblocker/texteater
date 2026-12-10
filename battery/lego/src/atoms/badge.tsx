import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn } from "../utils";

const badgeVariants = cva(
	"group/badge inline-flex w-fit shrink-0 items-center justify-center gap-1 text-[11px] leading-none font-medium tracking-[0.01em] whitespace-nowrap tabular-nums text-ink-muted transition-colors [&>svg]:pointer-events-none [&>svg]:size-3!",
	{
		variants: {
			variant: {
				default: "text-ink-muted",
				secondary: "text-ink-soft",
				destructive: "text-destructive",
				outline: "text-ink-muted",
				pill: "text-ink-muted",
				ghost: "text-ink-muted",
				link: "text-primary underline-offset-4 hover-fine:hover:underline",
			},
		},
		defaultVariants: {
			variant: "default",
		},
	},
);

interface BadgeProps
	extends React.ComponentProps<"span">,
		VariantProps<typeof badgeVariants> {}

function Badge({ className, variant = "default", ...props }: BadgeProps) {
	return (
		<span
			data-slot="badge"
			data-variant={variant}
			className={cn(badgeVariants({ variant }), className)}
			{...props}
		/>
	);
}

export { Badge };
