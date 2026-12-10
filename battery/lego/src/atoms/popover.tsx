"use client";

import { Popover as PopoverPrimitive } from "@base-ui/react/popover";

import { cn } from "../utils";

function Popover({ ...props }: PopoverPrimitive.Root.Props) {
	return <PopoverPrimitive.Root data-slot="popover" {...props} />;
}

function PopoverTrigger({ ...props }: PopoverPrimitive.Trigger.Props) {
	return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

interface PopoverContentProps extends PopoverPrimitive.Popup.Props {
	align?: PopoverPrimitive.Positioner.Props["align"];
	alignOffset?: PopoverPrimitive.Positioner.Props["alignOffset"];
	collisionPadding?: PopoverPrimitive.Positioner.Props["collisionPadding"];
	side?: PopoverPrimitive.Positioner.Props["side"];
	sideOffset?: PopoverPrimitive.Positioner.Props["sideOffset"];
}

function PopoverContent({
	className,
	side = "bottom",
	sideOffset = 6,
	align = "center",
	alignOffset = 0,
	collisionPadding = 8,
	children,
	...props
}: PopoverContentProps) {
	return (
		<PopoverPrimitive.Portal>
			<PopoverPrimitive.Positioner
				align={align}
				alignOffset={alignOffset}
				collisionPadding={collisionPadding}
				side={side}
				sideOffset={sideOffset}
				className="isolate z-50"
			>
				<PopoverPrimitive.Popup
					data-slot="popover-content"
					data-nav-popover=""
					className={cn(
						"z-50 min-w-[15rem] max-w-[min(22rem,calc(100vw-1rem))] origin-(--transform-origin) rounded-xl border border-line bg-popover/94 p-1.5 text-popover-foreground shadow-card-rest backdrop-blur-xl backdrop-saturate-150 outline-none overscroll-contain transition-[translate,scale,opacity] duration-150 ease-out data-starting-style:scale-[0.96] data-starting-style:opacity-0 data-[side=bottom]:data-starting-style:-translate-y-1 data-[side=top]:data-starting-style:translate-y-1 data-[side=left]:data-starting-style:translate-x-1 data-[side=right]:data-starting-style:-translate-x-1 data-ending-style:scale-[0.97] data-ending-style:opacity-0 data-ending-style:duration-100 [@media(prefers-reduced-transparency:reduce)]:bg-popover [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none",
						className,
					)}
					{...props}
				>
					{children}
				</PopoverPrimitive.Popup>
			</PopoverPrimitive.Positioner>
		</PopoverPrimitive.Portal>
	);
}

export { Popover, PopoverContent, PopoverTrigger };
