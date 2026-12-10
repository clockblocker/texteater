import { convexQuery } from "@convex-dev/react-query";
import { useQuery } from "@tanstack/react-query";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import {
	Button,
	NoteFrame,
	NoteLinesSkeleton,
	NoteSection,
	NoteTitle,
	NoteTitleRow,
	RuleCallout,
} from "lego";
import { ArrowLeft, ArrowRight, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { GuideExampleView, PersonalAnnotationEditor } from "@/notes";
import { NotFoundView } from "@/views/not-found-view";
import {
	HeadingSkeleton,
	useNotePart,
	useOwnsNoteEffects,
} from "@/workspace/note-part";
import { useWorkspaceInteraction } from "@/workspace/workspace-controller";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import { api } from "../../convex/_generated/api";
import type { GuideTarget } from "../../shared/navigation";
import {
	GuideCategoryChildrenSection,
	GuideEncountersSection,
	GuideExternalLinksSection,
	GuideReferenceTablesSection,
} from "./guide-sheet-sections";

export type GuideDetailData = NonNullable<
	FunctionReturnType<typeof api.guides.get>
>;

/**
 * Full 80/20 Authored Guide & Grammar Category Hub Sheet (ADR 0058 + ADR 0060),
 * split cleanly into Heading + Body via `useNotePart()`.
 *
 * Strictly enforces the Proactive vs. Passive boundary: `recordSeen` and
 * `"Got it ✓"` mastery controls run ONLY for anchored guides (`hasAnchors`).
 */
export function GuideSheetView({
	target,
	presentation = "Sheet",
}: {
	readonly target: GuideTarget;
	readonly presentation?: "Card" | "Sheet";
}) {
	const visitorId = useAnonymousVisitorId();
	const part = useNotePart();
	const ownsEffects = useOwnsNoteEffects();
	const { follow } = useWorkspaceInteraction();
	const [facetFilter, setFacetFilter] = useState<string | undefined>(
		undefined,
	);
	const guideQuery = useQuery(
		convexQuery(api.guides.get, {
			guideId: target.guideId,
			visitorId,
			...(facetFilter ? { facetFilter } : {}),
		}),
	);
	const recordSeen = useMutation(api.guides.recordSeen);
	const dismissGuide = useMutation(api.guides.dismiss);
	const reopenGuide = useMutation(api.guides.reopen);
	const updateConceptAnnotation = useMutation(api.conceptAnnotations.update);
	const recordedRef = useRef<string | null>(null);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- records one Same-Scroll-Burn-proof impression when an anchored Guide Sheet opens
	useEffect(() => {
		if (!ownsEffects || !guideQuery.data?.hasAnchors) {
			return;
		}
		const key = `${visitorId}:${guideQuery.data.guideId}`;
		if (recordedRef.current === key) return;
		recordedRef.current = key;
		void recordSeen({ guideId: guideQuery.data.guideId, visitorId });
	}, [guideQuery.data, ownsEffects, recordSeen, visitorId]);

	if (guideQuery.isPending) {
		if (part === "heading") {
			return (
				<NoteTitleRow>
					<HeadingSkeleton />
				</NoteTitleRow>
			);
		}
		return (
			<NoteFrame
				mode={presentation === "Card" ? "card" : "sheet"}
				underHeading={part === "body"}
			>
				<NoteSection label="Guide" aria-busy="true">
					<NoteLinesSkeleton
						className="max-w-[36rem]"
						widths={["w-3/4", "w-full", "w-5/6"]}
					/>
				</NoteSection>
			</NoteFrame>
		);
	}

	const guide = guideQuery.data;
	if (!guide) {
		if (part === "heading") {
			return (
				<NoteTitleRow>
					<NoteTitle className="text-ink">
						{target.title ?? "Guide"}
					</NoteTitle>
				</NoteTitleRow>
			);
		}
		return (
			<NotFoundView
				title="Guide not found"
				description="This grammar or usage guide does not exist in the current catalog."
			/>
		);
	}

	return (
		<GuideSheetContent
			guide={guide}
			part={part}
			presentation={presentation}
			activeFacetFilter={facetFilter}
			onFacetFilterChange={setFacetFilter}
			onFollowGuide={(guideId, title) =>
				follow({ kind: "Guide", guideId, ...(title ? { title } : {}) })
			}
			onFollowTarget={follow}
			onSaveAnnotation={async (text) => {
				await updateConceptAnnotation({
					visitorId,
					guideId: guide.guideId,
					text,
				});
			}}
			onDismiss={() =>
				void dismissGuide({
					guideId: guide.guideId,
					visitorId,
				})
			}
			onReopen={() =>
				void reopenGuide({
					guideId: guide.guideId,
					visitorId,
				})
			}
		/>
	);
}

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

function GuideSubHeader({
	guide,
	onFollowGuide,
}: {
	readonly guide: GuideDetailData;
	readonly onFollowGuide: (guideId: string, title?: string) => void;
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
				<GuideSiblingBar guide={guide} onFollowGuide={onFollowGuide} />
			) : null}
		</div>
	);
}

function GuideSiblingBar({
	guide,
	onFollowGuide,
}: {
	readonly guide: GuideDetailData;
	readonly onFollowGuide: (guideId: string, title?: string) => void;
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
							onFollowGuide(sibling.guideId, sibling.title)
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

function GuideSiblingFooter({
	guide,
	onFollowGuide,
}: {
	readonly guide: GuideDetailData;
	readonly onFollowGuide: (guideId: string, title?: string) => void;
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
						onClick={() => onFollowGuide(prev.guideId, prev.title)}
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
						onClick={() => onFollowGuide(next.guideId, next.title)}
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

function GuideBeatsSection({
	beats,
}: {
	readonly beats: GuideDetailData["beats"];
}) {
	if (beats.length === 0) return null;
	return (
		<NoteSection label="How it works">
			<ol className="flex flex-col gap-3.5">
				{beats.map((beat, index) => (
					<li key={`${index}:${beat.heading}`} className="flex gap-3">
						<span
							aria-hidden="true"
							className="w-4 shrink-0 pt-0.5 text-xs font-medium text-ink-faint tabular-nums"
						>
							{index + 1}.
						</span>
						<div className="min-w-0 flex-1 space-y-0.5">
							<h3 className="text-sm font-semibold text-ink">
								{beat.heading}
							</h3>
							<p className="text-sm leading-relaxed text-ink-soft text-pretty">
								{beat.body}
							</p>
						</div>
					</li>
				))}
			</ol>
		</NoteSection>
	);
}

function GuideRelatedSection({
	relatedGuides,
	onFollowGuide,
}: {
	readonly relatedGuides: GuideDetailData["relatedGuides"];
	readonly onFollowGuide: (guideId: string, title?: string) => void;
}) {
	if (relatedGuides.length === 0) return null;
	return (
		<NoteSection label="Related guides">
			<ul
				data-slot="guide-related-list"
				className="flex flex-col divide-y divide-hairline"
			>
				{relatedGuides.map((related) => (
					<li key={related.guideId}>
						<button
							type="button"
							onClick={() =>
								onFollowGuide(related.guideId, related.title)
							}
							className="group -mx-2 flex w-[calc(100%+1rem)] cursor-pointer items-start justify-between gap-2.5 rounded-md px-2 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring hover-fine:hover:bg-surface-hover/55"
						>
							<div className="min-w-0 flex-1">
								<div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
									<span className="text-sm font-medium text-ink hover-fine:group-hover:underline hover-fine:group-hover:decoration-line-strong hover-fine:group-hover:underline-offset-4">
										{related.title}
									</span>
									{related.level ? (
										<span className="text-[11px] text-ink-faint">
											{related.level}
										</span>
									) : null}
								</div>
								{related.oneLiner ? (
									<p className="mt-0.5 line-clamp-1 text-xs text-ink-muted">
										{related.oneLiner}
									</p>
								) : null}
							</div>
							<ChevronRight
								aria-hidden="true"
								className="mt-1 size-3.5 shrink-0 text-ink-faint transition-transform hover-fine:group-hover:translate-x-0.5 hover-fine:group-hover:text-ink"
							/>
						</button>
					</li>
				))}
			</ul>
		</NoteSection>
	);
}

function GuideMasteryFooter({
	hasAnchors,
	isDismissed,
	onDismiss,
	onReopen,
}: {
	readonly hasAnchors: boolean;
	readonly isDismissed: boolean;
	readonly onDismiss?: () => void;
	readonly onReopen?: () => void;
}) {
	if (!hasAnchors) return null;
	return (
		<div
			data-slot="guide-mastery-controls"
			className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3"
		>
			<span className="text-xs text-ink-faint">
				{isDismissed
					? "Marked as known — Card cues are tucked away."
					: "Keep showing subtle Card cues until this clicks."}
			</span>
			{isDismissed ? (
				<Button
					type="button"
					variant="outline"
					size="sm"
					onClick={onReopen}
				>
					Show cues again
				</Button>
			) : (
				<Button
					type="button"
					variant="secondary"
					size="sm"
					onClick={onDismiss}
				>
					Got it ✓
				</Button>
			)}
		</div>
	);
}

/** Pure presentational view of a loaded Guide Sheet, exported for DOM tests. */
export function GuideSheetContent({
	guide,
	part = null,
	presentation = "Sheet",
	activeFacetFilter,
	onFacetFilterChange,
	onFollowGuide,
	onFollowTarget,
	onSaveAnnotation,
	onDismiss,
	onReopen,
}: {
	readonly guide: GuideDetailData;
	readonly part?: "heading" | "body" | null;
	readonly presentation?: "Card" | "Sheet";
	readonly activeFacetFilter?: string;
	readonly onFacetFilterChange?: (facetKey: string | undefined) => void;
	readonly onFollowGuide: (guideId: string, title?: string) => void;
	readonly onFollowTarget?: (target: WorkspaceTarget) => void;
	readonly onSaveAnnotation?: (text: string) => Promise<void>;
	readonly onDismiss?: () => void;
	readonly onReopen?: () => void;
}) {
	const isCategory = guide.taxonomy?.role === "category";

	const heading = (
		<header>
			<NoteTitleRow>
				<NoteTitle className="text-ink">
					<span>{guide.title}</span>
				</NoteTitle>
			</NoteTitleRow>
		</header>
	);

	if (part === "heading") return heading;

	return (
		<NoteFrame
			mode={presentation === "Card" ? "card" : "sheet"}
			underHeading={part === "body"}
			frameAs={part === null ? "article" : "div"}
			data-slot="guide-sheet"
			data-guide-role={guide.taxonomy?.role ?? "guide"}
			frameLabel={part === null ? `${guide.title} Guide` : undefined}
		>
			{part === null ? heading : null}

			<GuideSubHeader guide={guide} onFollowGuide={onFollowGuide} />

			<p
				data-slot="guide-one-liner"
				className="mt-2.5 text-[0.9375rem] leading-[1.55] text-ink-soft text-pretty"
			>
				{guide.oneLiner}
			</p>

			{guide.tables && guide.tables.length > 0 ? (
				<GuideReferenceTablesSection
					tables={guide.tables}
					language={guide.language}
					onFollowGuide={onFollowGuide}
				/>
			) : null}

			<GuideBeatsSection beats={guide.beats} />

			<GuideCategoryChildrenSection
				childrenList={guide.children}
				onFollowGuide={onFollowGuide}
			/>

			{guide.examples.length > 0 ? (
				<NoteSection label="Examples">
					<div className="flex flex-col gap-2.5">
						{guide.examples.map((example, index) => (
							<GuideExampleView
								key={`${index}:${example.gloss}`}
								example={example}
								language={guide.language}
							/>
						))}
					</div>
				</NoteSection>
			) : null}

			{guide.l1Contrast ? (
				<NoteSection label="Compare with your language">
					<RuleCallout data-slot="guide-l1-contrast" tone="contrast">
						{guide.l1Contrast}
					</RuleCallout>
				</NoteSection>
			) : null}

			<GuideEncountersSection
				guide={guide}
				activeFacetFilter={activeFacetFilter}
				onFacetFilterChange={onFacetFilterChange}
				onFollowTarget={onFollowTarget}
			/>

			<GuideRelatedSection
				relatedGuides={guide.relatedGuides}
				onFollowGuide={onFollowGuide}
			/>

			<GuideExternalLinksSection links={guide.externalLinks} />

			<PersonalAnnotationEditor
				key={guide.guideId}
				value={guide.personalAnnotation}
				save={onSaveAnnotation ?? null}
				sectionLabel={isCategory ? "Your notes & mental model" : ""}
				ariaLabel={
					isCategory ? "Your notes & mental model" : "Margin note"
				}
				placeholder={
					isCategory
						? "Your mental model, memory hooks, or tricky exceptions across this category…"
						: "Margin note — your memory hook or own example…"
				}
				alwaysVisible={isCategory}
			/>

			<GuideSiblingFooter guide={guide} onFollowGuide={onFollowGuide} />

			<GuideMasteryFooter
				hasAnchors={guide.hasAnchors}
				isDismissed={guide.status === "Dismissed"}
				onDismiss={onDismiss}
				onReopen={onReopen}
			/>
		</NoteFrame>
	);
}
