import { CheckIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { PaneChapterMenu } from "./pane-header-atoms";

export type TrailCrumb = {
	readonly rungIndex: number;
	readonly node: ReactNode;
};

export function LocationPopoverBody({
	crumbs,
	chapterMenu,
	onJumpToRung,
	onClose,
}: {
	readonly crumbs: readonly TrailCrumb[];
	readonly chapterMenu: PaneChapterMenu | null;
	readonly onJumpToRung: (rungIndex: number) => void;
	readonly onClose: () => void;
}) {
	const hasParts = chapterMenu !== null && chapterMenu.parts.length > 1;
	// When the Parts list below already shows the current part, avoid repeating it in the trail above.
	const trailRows = hasParts ? crumbs.slice(0, -1) : crumbs;
	const hasTrailRows = trailRows.length > 0;
	return (
		<div className="flex flex-col gap-0.5">
			{hasTrailRows ? (
				<div className="flex flex-col gap-0.5">
					{trailRows.map((crumb, index) => {
						const isCurrent =
							!hasParts && index === trailRows.length - 1;
						return (
							<button
								key={crumb.rungIndex}
								type="button"
								aria-current={isCurrent ? "page" : undefined}
								disabled={isCurrent}
								onClick={() => {
									onJumpToRung(crumb.rungIndex);
									onClose();
								}}
								className={`flex min-h-9 w-full touch-manipulation select-none items-start gap-2 rounded-lg px-2.5 py-1.5 text-start text-[0.8125rem] leading-[1.3] transition-[background-color,color,scale] duration-150 ease-out [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:items-center ${
									isCurrent
										? "bg-raised/75 font-[550] text-ink"
										: "cursor-pointer text-ink-muted active:scale-[0.98] active:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
								}`}
							>
								<span
									className={`mt-1.5 size-1.5 shrink-0 rounded-full [@media(pointer:coarse)]:mt-0 ${
										isCurrent
											? "bg-link"
											: "bg-ink-faint/40"
									}`}
									aria-hidden="true"
								/>
								<span className="line-clamp-2 min-w-0 flex-1">
									<bdi>{crumb.node}</bdi>
								</span>
							</button>
						);
					})}
				</div>
			) : null}

			{hasParts ? (
				<>
					{hasTrailRows ? (
						<div className="-mx-0.5 my-1 h-px bg-hairline" />
					) : null}
					<div className="px-2.5 pt-1 pb-0.5 font-mono text-[0.625rem] font-semibold tracking-[0.1em] text-ink-faint uppercase select-none">
						Parts ({chapterMenu.parts.length})
					</div>
					<div className="flex max-h-60 flex-col gap-0.5 overflow-y-auto overscroll-contain">
						{chapterMenu.parts.map((part) => {
							const active =
								part.scrollId === chapterMenu.currentScrollId;
							return (
								<button
									key={part.scrollId}
									type="button"
									aria-current={active ? "page" : undefined}
									disabled={active}
									onClick={() => {
										chapterMenu.onSelectPart(part);
										onClose();
									}}
									className={`flex min-h-9 w-full touch-manipulation select-none items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-start text-[0.8125rem] leading-[1.3] tabular-nums transition-[background-color,color,scale] duration-150 ease-out [@media(pointer:coarse)]:min-h-11 ${
										active
											? "bg-raised/75 font-[550] text-ink"
											: "cursor-pointer text-ink-muted active:scale-[0.98] active:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
									}`}
								>
									<span className="min-w-0 truncate">
										<bdi>{part.title}</bdi>
									</span>
									{active ? (
										<CheckIcon
											className="size-3.5 shrink-0 text-link"
											aria-hidden="true"
										/>
									) : null}
								</button>
							);
						})}
					</div>
				</>
			) : null}
		</div>
	);
}
