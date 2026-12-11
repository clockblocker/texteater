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
import { ChevronRight } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { GuideExampleView, PersonalAnnotationEditor } from "@/notes";
import { HeadingSkeleton } from "@/presentation/heading";
import {
	PresentationLayout,
	usePresentationHost,
} from "@/presentation/presentation-content";
import { NotFoundBody } from "@/views/not-found-view";
import { useWorkspaceInteraction } from "@/workspace/workspace-controller";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import { api } from "../../convex/_generated/api";
import type { GuideTarget } from "../../shared/navigation";
import {
	type GuideAccumulatorData,
	GuideAccumulatorSection,
} from "./guide-accumulator-section";
import { GuideSiblingFooter, GuideSubHeader } from "./guide-sheet-nav";
import {
	GuideCategoryChildrenSection,
	GuideEncountersSection,
	GuideExternalLinksSection,
	GuideReferenceTablesSection,
} from "./guide-sheet-sections";

export type GuideDetailData = NonNullable<
	FunctionReturnType<typeof api.guides.get>
>;

function guideTitleHeading(title: string) {
	return (
		<header>
			<NoteTitleRow>
				<NoteTitle className="text-ink">
					<span>{title}</span>
				</NoteTitle>
			</NoteTitleRow>
		</header>
	);
}

/**
 * Full 80/20 Authored Guide & Grammar Category Hub Sheet (ADR 0058 + ADR 0060),
 * rendered through a single `<PresentationLayout>` mount.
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
	const hosted = usePresentationHost() !== null;
	const { follow } = useWorkspaceInteraction();
	const [facetState, setFacetState] = useState<{
		readonly guideId: string;
		readonly filter: string | undefined;
	}>({ guideId: target.guideId, filter: undefined });
	const facetFilter =
		facetState.guideId === target.guideId ? facetState.filter : undefined;
	const setFacetFilter = (filter: string | undefined) => {
		setFacetState({ guideId: target.guideId, filter });
	};
	const guideQuery = useQuery(
		convexQuery(api.guides.get, {
			guideId: target.guideId,
			visitorId,
			...(facetFilter ? { facetFilter } : {}),
		}),
	);
	const accumulatorQuery = useQuery(
		convexQuery(api.guides.getMorphemeAccumulator, {
			guideId: target.guideId,
			visitorId,
		}),
	);
	const recordSeen = useMutation(api.guides.recordSeen);
	const dismissGuide = useMutation(api.guides.dismiss);
	const reopenGuide = useMutation(api.guides.reopen);
	const updateConceptAnnotation = useMutation(api.conceptAnnotations.update);
	const recordedRef = useRef<string | null>(null);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- records one Same-Scroll-Burn-proof impression when an anchored Guide Sheet opens
	useEffect(() => {
		if (!guideQuery.data?.hasAnchors) {
			return;
		}
		const key = `${visitorId}:${guideQuery.data.guideId}`;
		if (recordedRef.current === key) return;
		recordedRef.current = key;
		void recordSeen({ guideId: guideQuery.data.guideId, visitorId });
	}, [guideQuery.data, recordSeen, visitorId]);

	const guide = guideQuery.data;
	let heading: ReactNode = null;
	let body: ReactNode;

	if (guideQuery.isPending) {
		heading = hosted ? (
			target.title ? (
				guideTitleHeading(target.title)
			) : (
				<NoteTitleRow>
					<HeadingSkeleton />
				</NoteTitleRow>
			)
		) : null;
		body = (
			<NoteFrame
				form={presentation === "Card" ? "card" : "sheet"}
				underHeading={hosted}
			>
				<NoteSection label="Guide" aria-busy="true">
					<NoteLinesSkeleton
						className="max-w-[36rem]"
						widths={["w-3/4", "w-full", "w-5/6"]}
					/>
				</NoteSection>
			</NoteFrame>
		);
	} else if (!guide) {
		heading = hosted ? guideTitleHeading(target.title ?? "Guide") : null;
		body = (
			<NotFoundBody
				title="Guide not found"
				description="This grammar or usage guide does not exist in the current catalog."
			/>
		);
	} else {
		heading = hosted ? guideTitleHeading(guide.title) : null;
		body = (
			<GuideSheetContent
				guide={guide}
				accumulator={accumulatorQuery.data ?? null}
				focusBandId={target.bandId}
				presentation={presentation}
				activeFacetFilter={facetFilter}
				onFacetFilterChange={setFacetFilter}
				onFollowGuide={(guideId, title) =>
					follow({
						kind: "Guide",
						guideId,
						...(title ? { title } : {}),
					})
				}
				onReplaceGuide={(guideId, title) =>
					follow(
						{
							kind: "Guide",
							guideId,
							...(title ? { title } : {}),
						},
						undefined,
						{ replace: true },
					)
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

	return <PresentationLayout heading={heading}>{body}</PresentationLayout>;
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
	accumulator = null,
	focusBandId,
	presentation = "Sheet",
	activeFacetFilter,
	onFacetFilterChange,
	onFollowGuide,
	onReplaceGuide,
	onFollowTarget,
	onSaveAnnotation,
	onDismiss,
	onReopen,
}: {
	readonly guide: GuideDetailData;
	readonly accumulator?: GuideAccumulatorData | null;
	readonly focusBandId?: string;
	readonly presentation?: "Card" | "Sheet";
	readonly activeFacetFilter?: string;
	readonly onFacetFilterChange?: (facetKey: string | undefined) => void;
	readonly onFollowGuide: (guideId: string, title?: string) => void;
	readonly onReplaceGuide?: (guideId: string, title?: string) => void;
	readonly onFollowTarget?: (target: WorkspaceTarget) => void;
	readonly onSaveAnnotation?: (text: string) => Promise<void>;
	readonly onDismiss?: () => void;
	readonly onReopen?: () => void;
}) {
	const hosted = usePresentationHost() !== null;
	const isCategory = guide.taxonomy?.role === "category";
	const replaceGuide = onReplaceGuide ?? onFollowGuide;

	return (
		<NoteFrame
			form={presentation === "Card" ? "card" : "sheet"}
			underHeading={hosted}
			frameAs={hosted ? "div" : "article"}
			data-slot="guide-sheet"
			data-guide-role={guide.taxonomy?.role ?? "guide"}
			frameLabel={hosted ? undefined : `${guide.title} Guide`}
		>
			{hosted ? null : guideTitleHeading(guide.title)}

			<GuideSubHeader
				guide={guide}
				onFollowGuide={onFollowGuide}
				onReplaceGuide={replaceGuide}
			/>

			<p
				data-slot="guide-one-liner"
				className="mt-2.5 text-[0.9375rem] leading-[1.55] text-ink-soft text-pretty"
			>
				{guide.oneLiner}
			</p>

			{accumulator ? (
				<GuideAccumulatorSection
					accumulator={accumulator}
					focusBandId={focusBandId}
					onFollowTarget={onFollowTarget}
				/>
			) : null}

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

			<GuideSiblingFooter
				guide={guide}
				onFollowGuide={onFollowGuide}
				onReplaceGuide={replaceGuide}
			/>

			<GuideMasteryFooter
				hasAnchors={guide.hasAnchors}
				isDismissed={guide.status === "Dismissed"}
				onDismiss={onDismiss}
				onReopen={onReopen}
			/>
		</NoteFrame>
	);
}
