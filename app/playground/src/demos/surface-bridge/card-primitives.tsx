import { Maximize2 } from "lucide-react";
import type { ReactNode } from "react";
import { langAttrs } from "@/fixtures";

export const surfaceBox =
	"rounded-xl border border-line bg-paper text-ink shadow-[0_8px_24px_-12px_oklch(0%_0_0/0.5)]";

export const spring = { type: "spring", duration: 0.28, bounce: 0 } as const;

export function CardCornerExpand({
	onClick,
}: {
	readonly onClick: () => void;
}) {
	return (
		<button
			type="button"
			title="Open as Sheet"
			aria-label="Open as Sheet"
			onClick={onClick}
			className="grid size-7 cursor-pointer place-items-center rounded-md text-ink-faint transition-colors hover:bg-canvas hover:text-ink active:scale-[0.96]"
		>
			<Maximize2
				aria-hidden="true"
				className="size-3.5 rtl:-scale-x-100"
			/>
		</button>
	);
}

export function CardKindEyebrow({
	children,
}: {
	readonly children: ReactNode;
}) {
	return (
		<span
			{...langAttrs("en")}
			className="font-mono text-[0.62rem] font-bold tracking-[0.12em] text-ink-faint uppercase"
		>
			{children}
		</span>
	);
}
