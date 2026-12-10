import { convexQuery } from "@convex-dev/react-query";
import { useAtomValue } from "@effect/atom-react";
import { useQuery } from "@tanstack/react-query";
import type { FunctionReturnType } from "convex/server";
import { ChevronRightIcon } from "lucide-react";
import { useState } from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { api } from "../../convex/_generated/api";
import { activeScrollInspectorAtom } from "./workspace-shell-atoms";
import {
	type WorkspaceSubject,
	workspaceSubjectFor,
} from "./workspace-subject";

type GuideListRow = FunctionReturnType<
	typeof api.guides.listForLanguage
>[number];

const ROW_BASE =
	"flex min-h-7 w-full cursor-pointer touch-manipulation items-center gap-1.5 rounded-lg px-2 py-1 text-start text-[0.8125rem] leading-[1.3] text-ink-muted transition-[background-color,color] duration-150 ease-out select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--surface-hover)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink";

/**
 * Flat 2-level Grammar Reference browser inside the `236px` workspace sidebar
 * (ADR 0060). Lists Category Hubs with subtle encounter counts and expandable
 * Feature Guide children; clicking any row opens its Guide Sheet Cover.
 */
export function SidebarGrammarSection({
	onNavigate,
}: {
	readonly onNavigate: (subject: WorkspaceSubject) => void;
}) {
	const visitorId = useAnonymousVisitorId();
	const activeScroll = useAtomValue(activeScrollInspectorAtom);
	const language = activeScroll?.language ?? "de";
	const [expandedId, setExpandedId] = useState<string | null>(null);

	const guidesQuery = useQuery(
		convexQuery(api.guides.listForLanguage, {
			language,
			visitorId,
		}),
	);

	const rows = Array.isArray(guidesQuery.data)
		? guidesQuery.data.filter(
				(row): row is GuideListRow => typeof row?.guideId === "string",
			)
		: [];
	const categories = rows
		.filter((row) => row.taxonomy?.role === "category")
		.sort((a, b) => (a.taxonomy?.order ?? 0) - (b.taxonomy?.order ?? 0));

	if (categories.length === 0) return null;

	const childrenByParent = new Map<string, GuideListRow[]>();
	for (const row of rows) {
		const parentId = row.taxonomy?.parentId;
		if (!parentId || row.taxonomy?.role === "category") continue;
		const bucket = childrenByParent.get(parentId) ?? [];
		bucket.push(row);
		childrenByParent.set(parentId, bucket);
	}
	for (const bucket of childrenByParent.values()) {
		bucket.sort(
			(a, b) => (a.taxonomy?.order ?? 0) - (b.taxonomy?.order ?? 0),
		);
	}

	return (
		<section
			aria-label="Grammar reference"
			data-slot="sidebar-grammar-section"
			className="flex flex-col"
		>
			<h2 className="mb-1 px-2.5 text-[0.6875rem] font-medium tracking-[0.04em] text-ink-faint select-none">
				Grammar
			</h2>
			<ul className="flex flex-col gap-0.5">
				{categories.map((category) => {
					const children =
						childrenByParent.get(category.guideId) ?? [];
					const isOpen = expandedId === category.guideId;
					const totalEncounters = children.reduce(
						(sum, child) => sum + (child.encounterCount ?? 0),
						category.encounterCount ?? 0,
					);

					return (
						<li key={category.guideId} className="flex flex-col">
							<div className="flex items-center gap-0.5">
								{children.length > 0 ? (
									<button
										type="button"
										aria-expanded={isOpen}
										aria-label={`${isOpen ? "Collapse" : "Expand"} ${category.title}`}
										onClick={() =>
											setExpandedId((current) =>
												current === category.guideId
													? null
													: category.guideId,
											)
										}
										className="grid size-6 shrink-0 cursor-pointer place-items-center rounded-md text-ink-faint transition-colors hover:bg-[var(--surface-hover)] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50"
									>
										<ChevronRightIcon
											aria-hidden="true"
											className={`size-3 transition-transform duration-150 ${
												isOpen ? "rotate-90" : ""
											}`}
										/>
									</button>
								) : (
									<span className="size-6 shrink-0" />
								)}
								<button
									type="button"
									onClick={() =>
										onNavigate(
											workspaceSubjectFor({
												kind: "Guide",
												guideId: category.guideId,
												title: category.title,
											}),
										)
									}
									className={`${ROW_BASE} min-w-0 flex-1`}
								>
									<span className="min-w-0 flex-1 truncate font-medium text-ink-soft">
										{category.title}
									</span>
									{totalEncounters > 0 ? (
										<span className="shrink-0 text-[10.5px] text-ink-faint tabular-nums">
											{totalEncounters}
										</span>
									) : null}
								</button>
							</div>
							{isOpen && children.length > 0 ? (
								<ul
									data-slot="sidebar-grammar-children"
									className="mt-0.5 flex flex-col gap-0.5 pl-6"
								>
									{children.map((child) => (
										<li key={child.guideId}>
											<button
												type="button"
												onClick={() =>
													onNavigate(
														workspaceSubjectFor({
															kind: "Guide",
															guideId:
																child.guideId,
															title: child.title,
														}),
													)
												}
												className={ROW_BASE}
												title={child.title}
											>
												<span className="min-w-0 flex-1 truncate text-[0.78rem]">
													{child.title
														.replace(
															/\s*\([^)]*\)\s*$/u,
															"",
														)
														.trim() || child.title}
												</span>
												{child.encounterCount > 0 ? (
													<span className="shrink-0 text-[10px] text-ink-faint tabular-nums">
														{child.encounterCount}
													</span>
												) : null}
											</button>
										</li>
									))}
								</ul>
							) : null}
						</li>
					);
				})}
			</ul>
		</section>
	);
}
