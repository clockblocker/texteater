import { convexQuery } from "@convex-dev/react-query";
import { useQuery } from "@tanstack/react-query";
import { useAction } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import {
	Badge,
	Button,
	LinkButton,
	NoteFrame,
	NoteLinesSkeleton,
	NoteSection,
	NoteTitle,
	NoteTitleRow,
} from "lego";
import { BookOpenIcon, RefreshCwIcon, ScaleIcon } from "lucide-react";
import {
	type ReactNode,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { HeadingSkeleton, PlainTitle } from "@/presentation/heading";
import {
	PresentationLayout,
	usePresentationHost,
} from "@/presentation/presentation-content";
import { NotFoundBody } from "@/views/not-found-view";
import { useWorkspaceInteraction } from "@/workspace/workspace-controller";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import type { ContrastTarget } from "../../../shared/navigation";
import { genderToLinkTone, PragmaticPills } from "./lens-badges";

export type ContrastView = FunctionReturnType<
	typeof api.contrastExplanations.getCachedContrast
>;

function HighlightedSentence({
	sentence,
	highlight,
	language,
}: {
	readonly sentence: string;
	readonly highlight?: string;
	readonly language: string;
}) {
	if (!highlight || highlight.length === 0) {
		return (
			<p lang={language} className="text-sm leading-relaxed text-ink">
				<bdi>{sentence}</bdi>
			</p>
		);
	}
	const index = sentence.indexOf(highlight);
	if (index === -1) {
		return (
			<p lang={language} className="text-sm leading-relaxed text-ink">
				<bdi>{sentence}</bdi>
			</p>
		);
	}
	const before = sentence.slice(0, index);
	const after = sentence.slice(index + highlight.length);
	return (
		<p lang={language} className="text-sm leading-relaxed text-ink">
			<bdi>
				{before}
				<mark className="rounded bg-hl px-1 py-0.25 font-medium text-ink">
					{highlight}
				</mark>
				{after}
			</bdi>
		</p>
	);
}

type LinkedGuideView = Extract<ContrastView, { readonly kind: "LinkedGuide" }>;
type ContrastedView = Extract<ContrastView, { readonly kind: "Contrasted" }>;

function contrastTitleOf(view: ContrastView): string {
	switch (view.kind) {
		case "Contrasted":
			return view.headline;
		case "LinkedGuide":
			return view.guideTitle ?? "Curated contrast guide";
		case "Uncached":
			return view.readings.map((r) => r.canonicalForm).join(" vs ");
		case "Invalid":
			return "Compare readings";
	}
}

function ContrastLinkedGuideBody({
	view,
	onFollow,
}: {
	readonly view: LinkedGuideView;
	readonly onFollow: (target: WorkspaceTarget) => void;
}) {
	return (
		<>
			<div
				data-slot="contrast-linked-guide"
				className="flex flex-col gap-3 rounded-xl border border-hairline bg-raised/35 p-4"
			>
				<p className="text-sm leading-relaxed text-ink">
					{view.guideOneLiner ??
						"A curated contrast guide already covers these exact readings."}
				</p>
				<div>
					<Button
						type="button"
						variant="secondary"
						size="sm"
						onClick={() =>
							onFollow({
								kind: "Guide",
								guideId: view.guideId,
							})
						}
					>
						<BookOpenIcon
							className="me-1.5 size-3.5"
							aria-hidden="true"
						/>
						Open full guide
					</Button>
				</div>
			</div>
			<NoteSection label="Compared readings">
				<div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
					{view.readings.map((reading) => (
						<div
							key={reading.readingId}
							className="flex flex-col gap-1 rounded-xl border border-hairline bg-paper p-3"
						>
							<LinkButton
								tone={genderToLinkTone(reading.gender)}
								onClick={() =>
									onFollow({
										kind: "Reading",
										readingId: reading.readingId,
									})
								}
								className="font-medium"
							>
								{reading.emojiDescription ? (
									<span aria-hidden="true" className="me-1">
										{reading.emojiDescription}
									</span>
								) : null}
								<bdi>{reading.canonicalForm}</bdi>
							</LinkButton>
							{reading.gloss ? (
								<p className="text-xs text-ink-soft">
									{reading.gloss}
								</p>
							) : null}
							<PragmaticPills
								register={reading.pragmatics.register}
								attitude={reading.pragmatics.attitude}
								variety={reading.pragmatics.variety}
							/>
						</div>
					))}
				</div>
			</NoteSection>
		</>
	);
}

function ContrastReadingCard({
	item,
	onFollow,
}: {
	readonly item: ContrastedView["items"][number];
	readonly onFollow: (target: WorkspaceTarget) => void;
}) {
	return (
		<div
			data-slot="contrast-reading-card"
			className="flex flex-col gap-2 rounded-xl border border-hairline bg-paper p-3.5"
		>
			<div className="flex flex-wrap items-baseline justify-between gap-2">
				<LinkButton
					tone={genderToLinkTone(item.gender)}
					onClick={() =>
						onFollow({
							kind: "Reading",
							readingId: item.readingId,
						})
					}
					className="text-base font-semibold"
				>
					{item.emojiDescription ? (
						<span
							aria-hidden="true"
							className="me-1 text-[0.875em]"
						>
							{item.emojiDescription}
						</span>
					) : null}
					<bdi>{item.canonicalForm}</bdi>
				</LinkButton>
				<PragmaticPills
					register={item.pragmatics.register}
					attitude={item.pragmatics.attitude}
					variety={item.pragmatics.variety}
				/>
			</div>
			{item.gloss ? (
				<p className="text-xs font-medium text-ink-muted">
					{item.gloss}
				</p>
			) : null}
			<p className="text-sm leading-relaxed text-ink-soft">
				{item.coreDistinction}
			</p>
			{item.valencyNote ? (
				<p className="rounded-lg bg-raised/55 px-2.5 py-1.5 text-xs text-ink-soft">
					<span className="font-medium text-ink">Grammar: </span>
					{item.valencyNote}
				</p>
			) : null}
			{item.registerNote ? (
				<p className="text-xs text-ink-muted">
					<span className="font-medium text-ink-soft">Tone: </span>
					{item.registerNote}
				</p>
			) : null}
		</div>
	);
}

function ContrastResultBody({
	view,
	onFollow,
}: {
	readonly view: ContrastedView;
	readonly onFollow: (target: WorkspaceTarget) => void;
}) {
	const allVisitorQuotes = view.items.flatMap((item) =>
		item.visitorQuotes.map((quote) => ({
			readingId: item.readingId,
			canonicalForm: item.canonicalForm,
			emojiDescription: item.emojiDescription,
			quote,
		})),
	);
	return (
		<>
			<p
				data-slot="contrast-summary"
				className="rounded-xl border border-hairline bg-raised/35 px-3.5 py-2.5 text-sm leading-relaxed text-ink"
			>
				{view.summary}
			</p>
			<NoteSection label="Key distinctions">
				<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
					{view.items.map((item) => (
						<ContrastReadingCard
							key={item.readingId}
							item={item}
							onFollow={onFollow}
						/>
					))}
				</div>
			</NoteSection>
			{view.valencyComparison ? (
				<NoteSection label="Valency & structure">
					<p
						data-slot="contrast-valency-comparison"
						className="rounded-xl border border-hairline bg-raised/30 px-3.5 py-2.5 text-sm leading-relaxed text-ink-soft"
					>
						{view.valencyComparison}
					</p>
				</NoteSection>
			) : null}
			{view.minimalPairs.length > 0 ? (
				<NoteSection label="Contrasting examples">
					<ul className="flex flex-col gap-2.5">
						{view.minimalPairs.map((pair, index) => (
							<li
								key={`${index}:${pair.sentence}`}
								data-slot="contrast-minimal-pair"
								className="flex flex-col gap-1 rounded-xl border border-hairline bg-paper px-3.5 py-2.5"
							>
								<div className="flex items-start justify-between gap-2">
									<HighlightedSentence
										sentence={pair.sentence}
										highlight={pair.highlight}
										language={view.language}
									/>
									{pair.canonicalForm ? (
										<span className="shrink-0 text-[0.6875rem] font-medium text-ink-faint">
											{pair.canonicalForm}
										</span>
									) : null}
								</div>
								<p className="text-xs text-ink-muted">
									{pair.translation}
								</p>
							</li>
						))}
					</ul>
				</NoteSection>
			) : null}
			{allVisitorQuotes.length > 0 ? (
				<NoteSection label="Seen in">
					<ul className="flex flex-col gap-2">
						{allVisitorQuotes.map((entry, index) => (
							<li
								key={`${entry.readingId}:${entry.quote.scrollId}:${index}`}
								data-slot="contrast-visitor-quote"
							>
								<button
									type="button"
									onClick={() => onFollow(entry.quote.target)}
									className="flex w-full cursor-pointer flex-col gap-1 rounded-xl border border-hairline bg-paper px-3.5 py-2.5 text-start transition-colors hover-fine:hover:border-line-strong hover-fine:hover:bg-surface-hover/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50"
								>
									<span className="text-xs font-medium text-link">
										{entry.emojiDescription
											? `${entry.emojiDescription} `
											: ""}
										{entry.canonicalForm}
										{entry.quote.title
											? ` · ${entry.quote.title}`
											: ""}
									</span>
									<span
										lang={view.language}
										className="text-sm leading-relaxed text-ink-soft"
									>
										<bdi>{entry.quote.sentenceText}</bdi>
									</span>
								</button>
							</li>
						))}
					</ul>
				</NoteSection>
			) : null}
		</>
	);
}

function ContrastUncachedBody({
	isGenerating,
	error,
	onRetry,
}: {
	readonly isGenerating: boolean;
	readonly error: string | null;
	readonly onRetry?: () => void;
}) {
	if (error) {
		return (
			<div
				role="alert"
				className="flex flex-col gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-ink"
			>
				<p>{error}</p>
				{onRetry ? (
					<div>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={onRetry}
						>
							<RefreshCwIcon
								className="me-1.5 size-3.5"
								aria-hidden="true"
							/>
							Retry comparison
						</Button>
					</div>
				) : null}
			</div>
		);
	}
	return (
		<NoteSection
			label={
				isGenerating ? "Comparing readings…" : "Preparing comparison…"
			}
			aria-busy="true"
		>
			<NoteLinesSkeleton
				className="max-w-[38rem]"
				widths={["w-3/4", "w-full", "w-5/6"]}
			/>
		</NoteSection>
	);
}

function contrastSheetHeading(view: ContrastView) {
	const titleText = contrastTitleOf(view);
	return (
		<NoteTitleRow>
			<div className="flex flex-wrap items-center gap-2">
				<ScaleIcon
					className="size-4 shrink-0 text-ink-muted"
					aria-hidden="true"
				/>
				<NoteTitle>{titleText}</NoteTitle>
				{view.kind === "Contrasted" && view.cached ? (
					<Badge variant="outline">Cached</Badge>
				) : null}
				{view.kind === "LinkedGuide" ? (
					<Badge variant="secondary">Guide</Badge>
				) : null}
			</div>
		</NoteTitleRow>
	);
}

/** Pure presentational Contrast Sheet, exported for DOM testing. */
export function ContrastSheetContent({
	view,
	presentation = "Sheet",
	isGenerating = false,
	error = null,
	onRetry,
	onFollow,
}: {
	readonly view: ContrastView;
	readonly presentation?: "Card" | "Sheet";
	readonly isGenerating?: boolean;
	readonly error?: string | null;
	readonly onRetry?: () => void;
	readonly onFollow: (target: WorkspaceTarget) => void;
}) {
	const hosted = usePresentationHost() !== null;
	const titleText = contrastTitleOf(view);

	let body: ReactNode;
	switch (view.kind) {
		case "Invalid":
			body = <p className="text-sm text-ink-muted">{view.message}</p>;
			break;
		case "LinkedGuide":
			body = <ContrastLinkedGuideBody view={view} onFollow={onFollow} />;
			break;
		case "Uncached":
			body = (
				<ContrastUncachedBody
					isGenerating={isGenerating}
					error={error}
					onRetry={onRetry}
				/>
			);
			break;
		case "Contrasted":
			body = <ContrastResultBody view={view} onFollow={onFollow} />;
			break;
	}

	return (
		<NoteFrame
			form={presentation === "Card" ? "card" : "sheet"}
			underHeading={hosted}
			frameAs={hosted ? "div" : "article"}
			data-slot="contrast-sheet"
			frameLabel={hosted ? undefined : `${titleText} Contrast`}
		>
			{hosted ? null : contrastSheetHeading(view)}
			{body}
		</NoteFrame>
	);
}

/** Connected Lexicon Comparator Sheet (`explain.contrast`, ADR 0059). */
export function ContrastSheetView({
	target,
	presentation = "Sheet",
}: {
	readonly target: ContrastTarget;
	readonly presentation?: "Card" | "Sheet";
}) {
	const visitorId = useAnonymousVisitorId();
	const hosted = usePresentationHost() !== null;
	const { follow } = useWorkspaceInteraction();
	const readingIds = target.readingIds as Id<"readings">[];
	const scopeKey = `${visitorId}:${target.readingIds.join(",")}`;

	const cachedQuery = useQuery(
		convexQuery(api.contrastExplanations.getCachedContrast, {
			readingIds,
			visitorId,
		}),
	);
	const explainAction = useAction(
		api.contrastExplanationActions.explainContrast,
	);
	const [generatedView, setGeneratedView] = useState<ContrastView | null>(
		null,
	);
	const [isGenerating, setIsGenerating] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const triggeredScopeRef = useRef<string | null>(null);

	const runGeneration = useCallback(async () => {
		setIsGenerating(true);
		setError(null);
		try {
			const result = await explainAction({
				readingIds: target.readingIds as Id<"readings">[],
				visitorId,
			});
			setGeneratedView(result);
		} catch (caught) {
			setError(
				caught instanceof Error
					? caught.message
					: "Could not generate comparison right now.",
			);
		} finally {
			setIsGenerating(false);
		}
	}, [explainAction, target.readingIds, visitorId]);

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- fires one on-demand explain.contrast action when the user explicitly opens an uncached Contrast Sheet (ADR 0023, ADR 0059)
	useEffect(() => {
		if (cachedQuery.data?.kind !== "Uncached") return;
		if (triggeredScopeRef.current === scopeKey) return;
		triggeredScopeRef.current = scopeKey;
		void runGeneration();
	}, [cachedQuery.data?.kind, runGeneration, scopeKey]);

	const activeView = generatedView ?? cachedQuery.data;

	let heading: ReactNode = null;
	let body: ReactNode;

	if (cachedQuery.isPending && !activeView) {
		heading = hosted ? (
			<NoteTitleRow>
				<HeadingSkeleton />
			</NoteTitleRow>
		) : null;
		body = (
			<NoteFrame
				form={presentation === "Card" ? "card" : "sheet"}
				underHeading={hosted}
			>
				<NoteSection label="Compare" aria-busy="true">
					<NoteLinesSkeleton
						className="max-w-[38rem]"
						widths={["w-1/2", "w-full", "w-5/6"]}
					/>
				</NoteSection>
			</NoteFrame>
		);
	} else if (!activeView) {
		heading = hosted ? (
			<PlainTitle>Comparison unavailable</PlainTitle>
		) : null;
		body = (
			<NotFoundBody
				title="Comparison unavailable"
				description="This comparison could not be loaded."
			/>
		);
	} else {
		heading = hosted ? contrastSheetHeading(activeView) : null;
		body = (
			<ContrastSheetContent
				view={activeView}
				presentation={presentation}
				isGenerating={isGenerating}
				error={error}
				onRetry={() => void runGeneration()}
				onFollow={follow}
			/>
		);
	}

	return <PresentationLayout heading={heading}>{body}</PresentationLayout>;
}
