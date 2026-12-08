import { ChevronLeft, ChevronRight } from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { langAttrs } from "@/fixtures";
import { usePlaygroundEnv } from "@/shell";

export function ElasticSheet({
	title,
	onClose,
	children,
}: {
	readonly title: string;
	readonly onClose: () => void;
	readonly children: ReactNode;
}) {
	const { reducedMotion } = usePlaygroundEnv();
	return (
		<motion.section
			aria-label={`Sheet: ${title}`}
			initial={reducedMotion ? false : { opacity: 0, y: 14 }}
			animate={{ opacity: 1, y: 0 }}
			exit={{ opacity: 0, y: reducedMotion ? 0 : 14 }}
			transition={{ type: "spring", duration: 0.28, bounce: 0 }}
			className="absolute inset-0 z-20 flex flex-col bg-canvas text-ink"
		>
			<header className="flex min-h-11 shrink-0 items-center gap-1 border-b border-line px-2 py-1">
				<button
					type="button"
					title="Back"
					aria-label="Back"
					onClick={onClose}
					className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-md text-ink-soft transition-colors hover:bg-paper hover:text-ink active:scale-[0.96]"
				>
					<ChevronLeft className="size-4 rtl:-scale-x-100" />
				</button>
				<nav aria-label="Cover stack" className="min-w-0 flex-1">
					<ol className="flex items-center gap-1 text-sm whitespace-nowrap">
						<li>
							<button
								type="button"
								onClick={onClose}
								{...langAttrs("de")}
								className="cursor-pointer rounded px-1 py-0.5 text-ink-soft hover:bg-paper"
							>
								Am Bahnhof
							</button>
						</li>
						<li aria-hidden="true" className="text-ink-faint">
							<ChevronRight className="size-3 rtl:-scale-x-100" />
						</li>
						<li
							{...langAttrs("de")}
							aria-current="page"
							className="truncate font-semibold text-ink"
						>
							{title}
						</li>
					</ol>
				</nav>
			</header>
			<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
				<div className="mx-auto grid max-w-[38rem] gap-3 px-4 py-5 @min-[640px]/frame:px-6">
					{children}
				</div>
			</div>
		</motion.section>
	);
}
