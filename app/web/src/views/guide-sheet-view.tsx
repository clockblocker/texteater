import { convexQuery } from "@convex-dev/react-query";
import { useQuery } from "@tanstack/react-query";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import {
	Badge,
	Button,
	NoteFrame,
	NoteLinesSkeleton,
	NoteSection,
	NoteTags,
	NoteTitle,
	NoteTitleRow,
} from "lego";
import { useEffect, useRef } from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { GuideExampleView } from "@/notes";
import { NotFoundView } from "@/views/not-found-view";
import {
	HeadingSkeleton,
	useNotePart,
	useOwnsNoteEffects,
} from "@/workspace/note-part";
import { useWorkspaceInteraction } from "@/workspace/workspace-controller";
import { api } from "../../convex/_generated/api";
import type { GuideTarget } from "../../shared/navigation";

export type GuideDetailData = NonNullable<
	FunctionReturnType<typeof api.guides.get>
>;

/**
 * Full Authored Guide Sheet (ADR 0058), split cleanly into Heading + Body via
 * `useNotePart()` so Compass draws its title in the Cover handle and scrolls
 * the beats, script-safe examples, L1 contrast, related links, and mastery
 * toggle in the Body.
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
	const guideQuery = useQuery(
		convexQuery(api.guides.get, {
			guideId: target.guideId,
			visitorId,
		}),
	);
	const recordSeen = useMutation(api.guides.recordSeen);
	const dismissGuide = useMutation(api.guides.dismiss);
	const reopenGuide = useMutation(api.guides.reopen);
	const recordedRef = useRef<string | null>(null);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- records one Same-Scroll-Burn-proof impression when a Guide Sheet opens
	useEffect(() => {
		if (!ownsEffects || !guideQuery.data) return;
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
					<NoteTitle>Guide</NoteTitle>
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
			onFollowGuide={(guideId) => follow({ kind: "Guide", guideId })}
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

/** Pure presentational view of a loaded Guide Sheet, exported for DOM tests. */
export function GuideSheetContent({
	guide,
	part = null,
	presentation = "Sheet",
	onFollowGuide,
	onDismiss,
	onReopen,
}: {
	readonly guide: GuideDetailData;
	readonly part?: "heading" | "body" | null;
	readonly presentation?: "Card" | "Sheet";
	readonly onFollowGuide: (guideId: string) => void;
	readonly onDismiss?: () => void;
	readonly onReopen?: () => void;
}) {
	const heading = (
		<NoteTitleRow>
			<div className="flex flex-wrap items-center gap-2">
				<NoteTitle>{guide.title}</NoteTitle>
				<Badge variant="outline">{guide.level}</Badge>
				<Badge variant="secondary">{guide.scope}</Badge>
			</div>
		</NoteTitleRow>
	);

	if (part === "heading") return heading;

	const isDismissed = guide.status === "Dismissed";

	return (
		<NoteFrame
			mode={presentation === "Card" ? "card" : "sheet"}
			underHeading={part === "body"}
			frameAs={part === null ? "article" : "div"}
			data-slot="guide-sheet"
			frameLabel={part === null ? `${guide.title} Guide` : undefined}
		>
			{part === null ? heading : null}

			<div
				data-slot="guide-one-liner"
				className="rounded-lg border border-border/70 bg-muted/30 px-3.5 py-2.5 text-sm font-medium leading-relaxed text-ink"
			>
				{guide.oneLiner}
			</div>

			{guide.beats.length > 0 ? (
				<NoteSection label="How it works">
					<ol className="flex flex-col gap-3">
						{guide.beats.map((beat, index) => (
							<li
								key={`${index}:${beat.heading}`}
								className="flex flex-col gap-0.5"
							>
								<h3 className="text-sm font-semibold text-ink">
									{beat.heading}
								</h3>
								<p className="text-sm leading-relaxed text-ink-soft">
									{beat.body}
								</p>
							</li>
						))}
					</ol>
				</NoteSection>
			) : null}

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
					<p
						data-slot="guide-l1-contrast"
						className="rounded-lg border border-border/60 bg-muted/20 px-3.5 py-2.5 text-sm leading-relaxed text-ink-soft"
					>
						{guide.l1Contrast}
					</p>
				</NoteSection>
			) : null}

			{guide.relatedGuides.length > 0 ? (
				<NoteSection label="Related guides">
					<div className="flex flex-wrap gap-2">
						{guide.relatedGuides.map((related) => (
							<button
								key={related.guideId}
								type="button"
								onClick={() => onFollowGuide(related.guideId)}
								className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-muted/30 px-3 py-1 text-xs font-medium text-ink transition-colors hover:bg-muted"
							>
								<span>{related.title}</span>
								<span className="text-ink-faint">
									{related.level}
								</span>
							</button>
						))}
					</div>
				</NoteSection>
			) : null}

			<div
				data-slot="guide-mastery-controls"
				className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3"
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

			<NoteTags>
				<span>{guide.language.toUpperCase()}</span>
				<span>{guide.level}</span>
				<span>{guide.scope}</span>
			</NoteTags>
		</NoteFrame>
	);
}
