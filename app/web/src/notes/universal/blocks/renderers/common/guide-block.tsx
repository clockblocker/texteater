import { NoteSection } from "lego";
import { useState } from "react";
import type {
	ProjectedGuideCue,
	ProjectedUsageTip,
} from "../../../../../../shared/guide-types";
import type { WorkspaceTarget } from "../../../../../workspace/workspace-subject";
import type { GuideCueCapabilities } from "../../../note/capabilities";
import type {
	GrammaticalDefaultRenderer,
	ReadingDefaultRenderer,
	SurfaceDefaultRenderer,
} from "../../renderer";

export type CardGuideDisplayPlan =
	| { readonly kind: "None" }
	| {
			readonly kind: "GuideCue";
			readonly primary: ProjectedGuideCue;
			readonly overflow: readonly ProjectedGuideCue[];
	  }
	| {
			readonly kind: "UsageTip";
			readonly tip: ProjectedUsageTip;
	  }
	| {
			readonly kind: "DismissedIcon";
			readonly dismissed: readonly ProjectedGuideCue[];
	  };

/**
 * Pure Anti-Christmas-Tree selection rule for Card presentations (ADR 0058):
 * - On Reading Card (front): shows active guides marked `surfaceOnFront`, OR
 *   all active guides when `click-story.ts` dealt no Surface/Attestation Tail.
 * - Unified precedence: active `AuthoredGuide` always wins over closed-class
 *   `usageTip` (never stacks both on a Card).
 * - Max 1 cue line visible by default, with `+N` overflow toggle for any extras.
 * - Dismissed A1 `Orthography` guides hide completely on Cards (Sheet-only);
 *   other dismissed guides collapse to a muted zero-height `ⓘ` icon.
 */
export function selectCardGuideDisplay(input: {
	readonly noteKind: "Reading" | "Surface" | "Attestation" | "Lemma";
	readonly guides?: readonly ProjectedGuideCue[];
	readonly usageTip?: ProjectedUsageTip;
	readonly hasDeckTail?: boolean;
}): CardGuideDisplayPlan {
	const guides = input.guides ?? [];
	const eligible =
		input.noteKind === "Reading" && input.hasDeckTail
			? guides.filter((g) => g.surfaceOnFront)
			: guides;

	const active = eligible.filter((g) => g.status !== "Dismissed");
	const [primary, ...overflow] = active;
	if (primary) {
		return { kind: "GuideCue", primary, overflow };
	}

	if (input.noteKind === "Reading" && input.usageTip) {
		return { kind: "UsageTip", tip: input.usageTip };
	}

	const dismissedVisibleOnCard = eligible.filter(
		(g) =>
			g.status === "Dismissed" &&
			!(g.scope === "Orthography" && g.level === "A1"),
	);
	if (dismissedVisibleOnCard.length > 0) {
		return { kind: "DismissedIcon", dismissed: dismissedVisibleOnCard };
	}

	return { kind: "None" };
}

function GuideCardBlockView({
	noteKind,
	guides,
	usageTip,
	capabilities,
	follow,
}: {
	readonly noteKind: "Reading" | "Surface" | "Attestation" | "Lemma";
	readonly guides?: readonly ProjectedGuideCue[];
	readonly usageTip?: ProjectedUsageTip;
	readonly capabilities?: GuideCueCapabilities;
	readonly follow: (target: WorkspaceTarget) => void;
}) {
	const [overflowExpanded, setOverflowExpanded] = useState(false);
	const plan = selectCardGuideDisplay({
		noteKind,
		guides,
		usageTip,
		hasDeckTail: capabilities?.hasDeckTail,
	});
	if (plan.kind === "None") return null;

	if (plan.kind === "DismissedIcon") {
		const primaryDismissed = plan.dismissed[0];
		if (!primaryDismissed) return null;
		return (
			<div
				data-slot="guide-dismissed-cue"
				className="flex items-center justify-end"
			>
				<button
					type="button"
					onClick={() =>
						follow({
							kind: "Guide",
							guideId: primaryDismissed.guideId,
						})
					}
					aria-label={`Review dismissed guide: ${primaryDismissed.title}`}
					title={`Review guide: ${primaryDismissed.title}`}
					className="relative inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-xs text-ink-faint transition-colors after:absolute after:-inset-2 after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring hover-fine:hover:bg-muted hover-fine:hover:text-ink"
				>
					ⓘ
				</button>
			</div>
		);
	}

	if (plan.kind === "UsageTip") {
		return (
			<NoteSection label="Usage">
				<div
					data-slot="guide-usage-tip"
					className="flex items-baseline justify-between gap-2 text-sm text-ink-soft"
				>
					<span className="leading-snug">{plan.tip.tip}</span>
					{plan.tip.seeGuideId ? (
						<button
							type="button"
							onClick={() =>
								follow({
									kind: "Guide",
									guideId: plan.tip.seeGuideId as string,
								})
							}
							className="shrink-0 cursor-pointer rounded-sm text-xs font-medium text-ink underline decoration-border underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring hover-fine:hover:decoration-ink"
						>
							Guide →
						</button>
					) : null}
				</div>
			</NoteSection>
		);
	}

	const isTailPill = noteKind !== "Reading";
	return (
		<NoteSection label="Guide">
			<div
				data-slot="guide-card-cue"
				data-tail-pill={isTailPill ? "true" : undefined}
				className="flex flex-col gap-1.5"
			>
				<div className="flex items-center gap-1.5">
					<button
						type="button"
						onClick={() =>
							follow({
								kind: "Guide",
								guideId: plan.primary.guideId,
							})
						}
						className={
							isTailPill
								? "inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-md border border-hairline bg-raised/55 px-2 py-0.5 text-left text-xs text-ink transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:border-line [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised"
								: "group flex min-w-0 flex-1 cursor-pointer items-baseline justify-between gap-2 rounded-md bg-raised/50 px-2.5 py-1.5 text-left text-sm text-ink transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-raised"
						}
					>
						<span className="truncate">
							{isTailPill
								? plan.primary.title
								: plan.primary.oneLiner}
						</span>
						<span className="shrink-0 text-xs text-ink-faint hover-fine:group-hover:text-ink">
							→
						</span>
					</button>
					{plan.overflow.length > 0 ? (
						<button
							type="button"
							aria-expanded={overflowExpanded}
							onClick={() => setOverflowExpanded((v) => !v)}
							data-slot="guide-overflow-toggle"
							className="shrink-0 cursor-pointer rounded-md border border-hairline bg-raised/45 px-2 py-0.5 text-xs font-medium text-ink-soft transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring hover-fine:hover:bg-raised hover-fine:hover:text-ink"
						>
							+{plan.overflow.length}
						</button>
					) : null}
				</div>
				{overflowExpanded && plan.overflow.length > 0 ? (
					<ul
						data-slot="guide-overflow-list"
						className="flex flex-col gap-1 pl-1"
					>
						{plan.overflow.map((cue) => (
							<li key={cue.guideId}>
								<button
									type="button"
									onClick={() =>
										follow({
											kind: "Guide",
											guideId: cue.guideId,
										})
									}
									className="flex w-full cursor-pointer items-baseline justify-between gap-2 rounded px-2 py-1 text-left text-xs text-ink-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring hover-fine:hover:bg-muted/60 hover-fine:hover:text-ink"
								>
									<span className="truncate">
										{cue.oneLiner}
									</span>
									<span className="shrink-0 text-ink-faint">
										→
									</span>
								</button>
							</li>
						))}
					</ul>
				) : null}
			</div>
		</NoteSection>
	);
}

function GuideSheetBlockView({
	guides,
	usageTip,
	capabilities,
	follow,
}: {
	readonly guides?: readonly ProjectedGuideCue[];
	readonly usageTip?: ProjectedUsageTip;
	readonly capabilities?: GuideCueCapabilities;
	readonly follow: (target: WorkspaceTarget) => void;
}) {
	const allGuides = guides ?? [];
	const activeGuides = allGuides.filter((g) => g.status !== "Dismissed");
	const dismissedGuides = allGuides.filter((g) => g.status === "Dismissed");
	if (
		activeGuides.length === 0 &&
		dismissedGuides.length === 0 &&
		!usageTip
	) {
		return null;
	}

	return (
		<NoteSection label="Guide">
			<div
				data-slot="guide-sheet-section"
				className="flex flex-col gap-2"
			>
				{activeGuides.map((cue) => (
					<div
						key={cue.guideId}
						data-slot="guide-sheet-item"
						className="flex items-start justify-between gap-3 border-l-2 border-l-line-strong py-1 pl-3"
					>
						<button
							type="button"
							onClick={() =>
								follow({
									kind: "Guide",
									guideId: cue.guideId,
								})
							}
							className="group min-w-0 flex-1 cursor-pointer text-left"
						>
							<div className="flex items-baseline gap-2">
								<span className="text-sm font-medium text-ink hover-fine:group-hover:underline hover-fine:group-hover:decoration-line-strong hover-fine:group-hover:underline-offset-4">
									{cue.title}
								</span>
								<span className="text-[11px] text-ink-faint">
									{cue.level}
								</span>
							</div>
							<p className="mt-0.5 text-sm leading-relaxed text-ink-soft">
								{cue.oneLiner}
							</p>
						</button>
						{capabilities?.dismiss ? (
							<button
								type="button"
								onClick={() =>
									capabilities.dismiss?.(cue.guideId)
								}
								className="shrink-0 cursor-pointer rounded-md border border-hairline bg-raised/45 px-2 py-1 text-xs text-ink-muted transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring hover-fine:hover:border-line hover-fine:hover:bg-raised hover-fine:hover:text-ink"
							>
								Got it ✓
							</button>
						) : null}
					</div>
				))}

				{activeGuides.length === 0 && usageTip ? (
					<div
						data-slot="guide-usage-tip"
						className="flex items-baseline justify-between gap-3 border-l-2 border-l-line py-1 pl-3 text-sm text-ink-soft"
					>
						<span>{usageTip.tip}</span>
						{usageTip.seeGuideId ? (
							<button
								type="button"
								onClick={() =>
									follow({
										kind: "Guide",
										guideId: usageTip.seeGuideId as string,
									})
								}
								className="shrink-0 cursor-pointer rounded-sm text-xs font-medium text-ink underline decoration-line-strong underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring hover-fine:hover:decoration-ink"
							>
								Open guide →
							</button>
						) : null}
					</div>
				) : null}

				{dismissedGuides.length > 0 ? (
					<div
						data-slot="guide-dismissed-list"
						className="flex flex-wrap items-center gap-2 pt-0.5 text-xs text-ink-faint"
					>
						<span>Known:</span>
						{dismissedGuides.map((cue) => (
							<span
								key={cue.guideId}
								className="inline-flex items-center gap-1 rounded-md border border-hairline bg-raised/40 px-2 py-0.5"
							>
								<button
									type="button"
									onClick={() =>
										follow({
											kind: "Guide",
											guideId: cue.guideId,
										})
									}
									className="cursor-pointer rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring hover-fine:hover:text-ink"
								>
									{cue.title}
								</button>
								{capabilities?.reopen ? (
									<button
										type="button"
										aria-label={`Reopen guide ${cue.title}`}
										onClick={() =>
											capabilities.reopen?.(cue.guideId)
										}
										className="ml-0.5 cursor-pointer rounded-sm text-ink-faint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring hover-fine:hover:text-ink"
									>
										↺
									</button>
								) : null}
							</span>
						))}
					</div>
				) : null}
			</div>
		</NoteSection>
	);
}

function GuideCueBlockView({
	noteKind,
	presentation,
	guides,
	usageTip,
	capabilities,
	follow,
}: {
	readonly noteKind: "Reading" | "Surface" | "Attestation" | "Lemma";
	readonly presentation: "Card" | "Sheet";
	readonly guides?: readonly ProjectedGuideCue[];
	readonly usageTip?: ProjectedUsageTip;
	readonly capabilities?: GuideCueCapabilities;
	readonly follow: (target: WorkspaceTarget) => void;
}) {
	if (presentation === "Card") {
		return (
			<GuideCardBlockView
				noteKind={noteKind}
				guides={guides}
				usageTip={usageTip}
				capabilities={capabilities}
				follow={follow}
			/>
		);
	}
	return (
		<GuideSheetBlockView
			guides={guides}
			usageTip={usageTip}
			capabilities={capabilities}
			follow={follow}
		/>
	);
}

export const renderDefaultReadingGuide = (({
	noteData,
	PresentationCapabilities,
}) => (
	<GuideCueBlockView
		noteKind="Reading"
		presentation={PresentationCapabilities.presentation ?? "Sheet"}
		guides={noteData.guides}
		usageTip={noteData.usageTip}
		capabilities={PresentationCapabilities.guides}
		follow={PresentationCapabilities.follow}
	/>
)) satisfies ReadingDefaultRenderer;

export const renderDefaultSurfaceGuide = (({
	noteData,
	PresentationCapabilities,
}) => (
	<GuideCueBlockView
		noteKind="Surface"
		presentation={PresentationCapabilities.presentation ?? "Sheet"}
		guides={noteData.guides}
		capabilities={PresentationCapabilities.guides}
		follow={PresentationCapabilities.follow}
	/>
)) satisfies SurfaceDefaultRenderer;

export const renderDefaultAttestationGuide = (({
	noteData,
	PresentationCapabilities,
}) => (
	<GuideCueBlockView
		noteKind="Attestation"
		presentation={PresentationCapabilities.presentation ?? "Sheet"}
		guides={noteData.guides}
		capabilities={PresentationCapabilities.guides}
		follow={PresentationCapabilities.follow}
	/>
)) satisfies GrammaticalDefaultRenderer<"Attestation">;

export const renderDefaultLemmaGuide = (({
	noteData,
	PresentationCapabilities,
}) => (
	<GuideCueBlockView
		noteKind="Lemma"
		presentation={PresentationCapabilities.presentation ?? "Sheet"}
		guides={noteData.guides}
		capabilities={PresentationCapabilities.guides}
		follow={PresentationCapabilities.follow}
	/>
)) satisfies GrammaticalDefaultRenderer<"Lemma">;
