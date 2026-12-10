import { ArrowLeft, ArrowRight, ChevronRight } from "lucide-react";
import type { GuideDetailData } from "./guide-sheet-view";

const SCOPE_LABELS: Readonly<Record<string, string>> = {
	Grammar: "Grammar",
	LexicalUsage: "Usage",
	Orthography: "Spelling",
	Pronunciation: "Pronunciation",
};

function compactSiblingLabel(sibling: {
	readonly shortCode?: string;
	readonly title: string;
}): string {
	if (sibling.shortCode) return sibling.shortCode;
	const stripped = sibling.title.replace(/\s*\([^)]*\)\s*$/u, "").trim();
	return stripped || sibling.title;
}

function shouldShowTopSiblingStrip(
	siblings: GuideDetailData["siblings"],
): boolean {
	if (siblings.length <= 1) return false;
	if (siblings.length <= 5) return true;
	return (
		siblings.length <= 6 &&
		siblings.every((sibling) => Boolean(sibling.shortCode))
	);
}

function guideEyebrowDetails(guide: GuideDetailData): {
	readonly nativeDisplay: string | null;
	readonly metaItems: readonly string[];
} {
	const isTaxonomy = guide.taxonomy !== undefined;
	const isCategory = guide.taxonomy?.role === "category";
	const nativeTerm = guide.taxonomy?.nativeTerm;
	const nativeDisplay =
		nativeTerm && nativeTerm !== guide.title
			? guide.taxonomy?.nativeTermTranslit
				? `${nativeTerm} (${guide.taxonomy.nativeTermTranslit})`
				: nativeTerm
			: null;
	const metaItems: string[] = [];
	if (guide.level) metaItems.push(guide.level);
	if (isCategory && guide.children.length > 0) {
		const noun = guide.children.length === 1 ? "topic" : "topics";
		metaItems.push(`${guide.children.length} ${noun}`);
	}
	if (!isTaxonomy) {
		metaItems.push(SCOPE_LABELS[guide.scope] ?? guide.scope);
	}
	return { nativeDisplay, metaItems };
}

/** Breadcrumb eyebrow plus compact top sibling strip (replaces peer Guide in place). */
export function GuideSubHeader({
	guide,
	onFollowGuide,
	onReplaceGuide,
}: {
	readonly guide: GuideDetailData;
	readonly onFollowGuide: (guideId: string, title?: string) => void;
	readonly onReplaceGuide: (guideId: string, title?: string) => void;
}) {
	const { nativeDisplay, metaItems } = guideEyebrowDetails(guide);
	const showSiblingStrip = shouldShowTopSiblingStrip(guide.siblings);
	const hasLead = guide.breadcrumb.length > 0 || nativeDisplay !== null;
	const hasEyebrow = hasLead || metaItems.length > 0;
	if (!hasEyebrow && !showSiblingStrip) return null;

	return (
		<div data-slot="guide-subheader" className="flex flex-col gap-2.5">
			{hasEyebrow ? (
				<nav
					aria-label="Grammar context"
					data-slot="guide-breadcrumb"
					className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs leading-5 text-ink-muted"
				>
					{guide.breadcrumb.map((crumb, index) => (
						<span
							key={crumb.guideId}
							className="inline-flex items-center gap-1.5"
						>
							{index > 0 ? (
								<ChevronRight
									aria-hidden="true"
									className="size-3 text-ink-faint"
								/>
							) : null}
							<button
								type="button"
								onClick={() =>
									onFollowGuide(crumb.guideId, crumb.title)
								}
								className="cursor-pointer rounded-sm text-ink-muted transition-colors hover-fine:hover:text-ink hover-fine:hover:underline hover-fine:hover:underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
							>
								{crumb.title}
							</button>
						</span>
					))}
					{nativeDisplay ? (
						<span className="inline-flex items-center gap-1.5">
							{guide.breadcrumb.length > 0 ? (
								<ChevronRight
									aria-hidden="true"
									className="size-3 text-ink-faint"
								/>
							) : null}
							<span
								data-slot="guide-native-term"
								className="text-ink-soft"
							>
								{nativeDisplay}
							</span>
						</span>
					) : null}
					{metaItems.map((item, index) => (
						<span
							key={item}
							className="inline-flex items-center gap-1.5 text-ink-faint tabular-nums"
						>
							{hasLead || index > 0 ? (
								<span aria-hidden="true">·</span>
							) : null}
							<span>{item}</span>
						</span>
					))}
				</nav>
			) : null}

			{showSiblingStrip ? (
				<GuideSiblingBar
					guide={guide}
					onReplaceGuide={onReplaceGuide}
				/>
			) : null}
		</div>
	);
}

function GuideSiblingBar({
	guide,
	onReplaceGuide,
}: {
	readonly guide: GuideDetailData;
	readonly onReplaceGuide: (guideId: string, title?: string) => void;
}) {
	if (guide.siblings.length <= 1) return null;
	return (
		<nav
			aria-label="Related topics in group"
			data-slot="guide-sibling-bar"
			className="inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-md bg-seg-track p-0.5"
		>
			{guide.siblings.map((sibling) => {
				const isCurrent =
					sibling.isCurrent || sibling.guideId === guide.guideId;
				const label = compactSiblingLabel(sibling);
				return isCurrent ? (
					<span
						key={sibling.guideId}
						aria-current="page"
						title={sibling.title}
						className="inline-flex shrink-0 cursor-default select-none items-center rounded-[6px] bg-seg-active px-2.5 py-1 text-xs font-medium whitespace-nowrap text-ink shadow-2xs"
					>
						{label}
					</span>
				) : (
					<button
						key={sibling.guideId}
						type="button"
						title={sibling.title}
						onClick={() =>
							onReplaceGuide(sibling.guideId, sibling.title)
						}
						className="inline-flex shrink-0 cursor-pointer touch-manipulation items-center rounded-[6px] px-2.5 py-1 text-xs whitespace-nowrap text-ink-muted transition-[color,background-color,scale] duration-150 ease-out active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none hover-fine:hover:text-ink"
					>
						{label}
					</button>
				);
			})}
		</nav>
	);
}

/** Prev/Next sibling footer for wide groups (peer-replaces active Guide in place). */
export function GuideSiblingFooter({
	guide,
	onFollowGuide,
	onReplaceGuide,
}: {
	readonly guide: GuideDetailData;
	readonly onFollowGuide: (guideId: string, title?: string) => void;
	readonly onReplaceGuide: (guideId: string, title?: string) => void;
}) {
	if (guide.siblings.length <= 1 || shouldShowTopSiblingStrip(guide.siblings))
		return null;
	const currentIndex = guide.siblings.findIndex(
		(sibling) => sibling.isCurrent || sibling.guideId === guide.guideId,
	);
	if (currentIndex < 0) return null;
	const prev = currentIndex > 0 ? guide.siblings[currentIndex - 1] : null;
	const next =
		currentIndex < guide.siblings.length - 1
			? guide.siblings[currentIndex + 1]
			: null;
	if (!prev && !next) return null;
	const parentCrumb = guide.breadcrumb[guide.breadcrumb.length - 1];

	return (
		<nav
			aria-label="Adjacent topics in group"
			data-slot="guide-sibling-footer"
			className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-4"
		>
			<div className="min-w-0">
				{prev ? (
					<button
						type="button"
						onClick={() => onReplaceGuide(prev.guideId, prev.title)}
						className="group inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-sm text-left text-xs text-ink-muted transition-colors hover-fine:hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
					>
						<ArrowLeft
							aria-hidden="true"
							className="size-3.5 shrink-0 text-ink-faint transition-transform hover-fine:group-hover:-translate-x-0.5 hover-fine:group-hover:text-ink"
						/>
						<span className="truncate font-medium">
							{compactSiblingLabel(prev)}
						</span>
					</button>
				) : parentCrumb ? (
					<button
						type="button"
						onClick={() =>
							onFollowGuide(
								parentCrumb.guideId,
								parentCrumb.title,
							)
						}
						className="cursor-pointer rounded-sm text-xs text-ink-faint transition-colors hover-fine:hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
					>
						All {parentCrumb.title}
					</button>
				) : null}
			</div>
			<div className="min-w-0 text-right">
				{next ? (
					<button
						type="button"
						onClick={() => onReplaceGuide(next.guideId, next.title)}
						className="group inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-sm text-right text-xs text-ink-muted transition-colors hover-fine:hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
					>
						<span className="truncate font-medium">
							{compactSiblingLabel(next)}
						</span>
						<ArrowRight
							aria-hidden="true"
							className="size-3.5 shrink-0 text-ink-faint transition-transform hover-fine:group-hover:translate-x-0.5 hover-fine:group-hover:text-ink"
						/>
					</button>
				) : null}
			</div>
		</nav>
	);
}
