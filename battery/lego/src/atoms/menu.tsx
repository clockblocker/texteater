"use client";

import { Menu as MenuPrimitive } from "@base-ui/react/menu";

import { cn } from "../utils";

function NavMenu({ ...props }: MenuPrimitive.Root.Props) {
	return <MenuPrimitive.Root data-slot="nav-menu" {...props} />;
}

function NavMenuTrigger({ ...props }: MenuPrimitive.Trigger.Props) {
	return <MenuPrimitive.Trigger data-slot="nav-menu-trigger" {...props} />;
}

function NavMenuContent({
	className,
	side = "bottom",
	sideOffset = 6,
	align = "end",
	alignOffset = 0,
	collisionPadding = 8,
	children,
	...props
}: MenuPrimitive.Popup.Props &
	Pick<
		MenuPrimitive.Positioner.Props,
		"align" | "alignOffset" | "collisionPadding" | "side" | "sideOffset"
	>) {
	return (
		<MenuPrimitive.Portal>
			<MenuPrimitive.Positioner
				align={align}
				alignOffset={alignOffset}
				collisionPadding={collisionPadding}
				side={side}
				sideOffset={sideOffset}
				className="isolate z-50"
			>
				<MenuPrimitive.Popup
					data-slot="nav-menu-content"
					data-nav-popover=""
					className={cn(
						"z-50 min-w-[14rem] max-w-[min(20rem,calc(100vw-1rem))] origin-(--transform-origin) rounded-xl border border-line bg-popover/94 p-1.5 text-popover-foreground shadow-card-rest backdrop-blur-xl backdrop-saturate-150 outline-none transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] data-starting-style:scale-[0.96] data-starting-style:-translate-y-1 data-starting-style:opacity-0 data-ending-style:scale-[0.97] data-ending-style:opacity-0 data-ending-style:duration-100 [@media(prefers-reduced-transparency:reduce)]:bg-popover [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none",
						className,
					)}
					{...props}
				>
					{children}
				</MenuPrimitive.Popup>
			</MenuPrimitive.Positioner>
		</MenuPrimitive.Portal>
	);
}

function NavMenuItem({ className, ...props }: MenuPrimitive.Item.Props) {
	return (
		<MenuPrimitive.Item
			data-slot="nav-menu-item"
			className={cn(
				"flex min-h-9 w-full cursor-pointer touch-manipulation select-none items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-start text-[0.875rem] leading-[1.35] font-[450] text-ink outline-none transition-[background-color,color,scale] duration-120 ease-out active:scale-[0.98] data-highlighted:bg-raised data-disabled:pointer-events-none data-disabled:opacity-45 [@media(pointer:coarse)]:min-h-11",
				className,
			)}
			{...props}
		/>
	);
}

function NavMenuGroup({ ...props }: MenuPrimitive.Group.Props) {
	return <MenuPrimitive.Group data-slot="nav-menu-group" {...props} />;
}

function NavMenuGroupLabel({
	className,
	...props
}: MenuPrimitive.GroupLabel.Props) {
	return (
		<MenuPrimitive.GroupLabel
			data-slot="nav-menu-group-label"
			className={cn(
				"px-2.5 pt-1.5 pb-1 font-mono text-[0.625rem] font-semibold tracking-[0.1em] text-ink-faint uppercase select-none",
				className,
			)}
			{...props}
		/>
	);
}

function NavMenuSeparator({
	className,
	...props
}: MenuPrimitive.Separator.Props) {
	return (
		<MenuPrimitive.Separator
			data-slot="nav-menu-separator"
			className={cn("-mx-0.5 my-1 h-px bg-hairline", className)}
			{...props}
		/>
	);
}

export {
	NavMenu,
	NavMenuContent,
	NavMenuGroup,
	NavMenuGroupLabel,
	NavMenuItem,
	NavMenuSeparator,
	NavMenuTrigger,
};
