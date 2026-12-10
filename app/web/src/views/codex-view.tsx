import { convexQuery } from "@convex-dev/react-query";
import { useQuery } from "@tanstack/react-query";
import type { FunctionReturnType } from "convex/server";
import { Button, CircularProgress, Skeleton } from "lego";
import { ArrowUpRightIcon, BookOpenIcon, PlayIcon } from "lucide-react";
import { Fragment, type ReactNode, useId, useState } from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { visitorErrorMessage } from "@/lib/visitor-error";
import { HeadingSkeleton, PlainTitle } from "@/presentation/heading";
import { PresentationLayout } from "@/presentation/presentation-content";
import { NotFoundBody } from "@/views/not-found-view";
import { GROUND_COLUMN_STYLE } from "@/workspace/compass/pane-chrome";
import {
	useGroundPlace,
	useWorkspaceInteraction,
} from "@/workspace/workspace-controller";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import { api } from "../../convex/_generated/api";
import type { SectionTarget } from "../../shared/navigation";
import {
	formatDurationMs,
	youtubeThumbnailUrl,
	youtubeWatchUrl,
} from "../../shared/youtube";
import {
	cleanChapterTitle,
	entryTarget,
	formatBookLanguageLabel,
	splitBookTitleByline,
	splitYoutubeBookHeading,
} from "./codex-entries";
import { CodexTocList } from "./codex-toc-list";

type CodexData = NonNullable<FunctionReturnType<typeof api.library.codex>>;
type ScrollPlace = NonNullable<CodexData["lastRead"]>;

function placeTargets(place: ScrollPlace): WorkspaceTarget[] {
	return [
		...place.sections.map((section) => ({
			kind: "Section" as const,
			sectionId: section.sectionId,
			title: section.title,
		})),
		{
			kind: "Scroll" as const,
			scrollId: place.scrollId,
			title: place.title,
		},
	];
}

function VideoBookCover({ videoId }: { readonly videoId: string }) {
	const [failed, setFailed] = useState(false);
	return (
		<div className="relative aspect-video w-full overflow-hidden rounded-lg bg-raised/65 shadow-sm @min-[32rem]:rounded-xl">
			{failed ? (
				<div className="flex size-full items-center justify-center text-ink-faint">
					<PlayIcon
						className="size-6 translate-x-[0.06em] stroke-[1.5] rtl:-translate-x-[0.06em] rtl:-scale-x-100"
						aria-hidden="true"
					/>
				</div>
			) : (
				<img
					src={youtubeThumbnailUrl(videoId, "hq")}
					alt=""
					loading="eager"
					decoding="async"
					onError={() => setFailed(true)}
					className="size-full object-cover object-center"
				/>
			)}
			<span
				aria-hidden="true"
				className="pointer-events-none absolute inset-0 rounded-lg ring-1 ring-inset ring-black/10 dark:ring-white/10 @min-[32rem]:rounded-xl"
			/>
		</div>
	);
}

function HeroMetaLine({ items }: { readonly items: readonly string[] }) {
	if (items.length === 0) return null;
	return (
		<p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[0.8125rem] leading-snug text-ink-muted tabular-nums">
			{items.map((item, idx) => (
				<Fragment key={item}>
					{idx > 0 ? (
						<span aria-hidden="true" className="text-ink-faint">
							·
						</span>
					) : null}
					<span>{item}</span>
				</Fragment>
			))}
		</p>
	);
}

function HeroProgress({
	doneScrolls,
	scrollCount,
	status,
}: {
	readonly doneScrolls: number;
	readonly scrollCount: number;
	readonly status: CodexData["status"];
}) {
	if (scrollCount <= 0) return null;
	const isDone = status === "Done";
	const progressValue = isDone ? scrollCount : doneScrolls;
	const summary = isDone
		? `Completed · ${scrollCount} of ${scrollCount}`
		: `${doneScrolls} of ${scrollCount} done`;

	return (
		<div className="mt-2.5 flex items-center gap-2 text-xs text-ink-muted tabular-nums">
			<CircularProgress
				value={progressValue}
				max={scrollCount}
				size={16}
				label="Reading progress"
			/>
			<span className={isDone ? "font-medium text-ink-soft" : undefined}>
				{summary}
			</span>
		</div>
	);
}

function PrimaryReadButton({
	codex,
	isVideo,
	onOpen,
	className,
}: {
	readonly codex: CodexData;
	readonly isVideo: boolean;
	readonly onOpen: (to: readonly WorkspaceTarget[]) => void;
	readonly className: string;
}) {
	const icon = isVideo ? (
		<PlayIcon
			data-icon="inline-start"
			className="size-3.5 translate-x-[0.06em] fill-current rtl:-translate-x-[0.06em] rtl:-scale-x-100"
		/>
	) : (
		<BookOpenIcon data-icon="inline-start" className="size-4" />
	);

	if (codex.lastRead && codex.status !== "Done") {
		const resumePlace = codex.lastRead;
		const cleanTitle = cleanChapterTitle(resumePlace.title);
		return (
			<Button
				type="button"
				variant="default"
				aria-label={`Continue: ${cleanTitle}`}
				onClick={() => onOpen(placeTargets(resumePlace))}
				className={className}
			>
				{icon}
				<span>Continue</span>
				<span className="max-w-[16ch] truncate font-normal text-primary-foreground/75">
					· {cleanTitle}
				</span>
			</Button>
		);
	}

	const startPlace = codex.firstScroll;
	if (!startPlace) return null;
	const isDone = codex.status === "Done";
	return (
		<Button
			type="button"
			variant={isDone ? "secondary" : "default"}
			onClick={() => onOpen(placeTargets(startPlace))}
			className={className}
		>
			{icon}
			<span>{isDone ? "Read again" : "Start reading"}</span>
		</Button>
	);
}

function VideoBookHero({
	codex,
	media,
	onOpen,
}: {
	readonly codex: CodexData;
	readonly media: NonNullable<CodexData["media"]>;
	readonly onOpen: (to: readonly WorkspaceTarget[]) => void;
}) {
	const { heading, byline } = splitYoutubeBookHeading(
		codex.title,
		media.channelTitle,
	);
	const durationLabel =
		media.durationMs !== undefined
			? formatDurationMs(media.durationMs)
			: undefined;
	const partsLabel =
		codex.entries.length > 0
			? `${codex.entries.length} ${codex.entries.length === 1 ? "part" : "parts"}`
			: undefined;
	const languageLabel = formatBookLanguageLabel(
		media.captionTrack,
		codex.language,
	);
	const metaItems = [partsLabel, durationLabel, languageLabel].filter(
		(v): v is string => Boolean(v),
	);

	return (
		<header className="grid grid-cols-[8rem_minmax(0,1fr)] items-start gap-x-3.5 gap-y-4 @min-[32rem]:grid-cols-[13.5rem_minmax(0,1fr)] @min-[32rem]:gap-x-6 @min-[32rem]:gap-y-0">
			<div className="col-start-1 row-start-1 @min-[32rem]:row-span-2">
				<VideoBookCover key={media.videoId} videoId={media.videoId} />
			</div>

			<div className="col-start-2 row-start-1 flex min-w-0 flex-col">
				<h1 className="text-[1.25rem] leading-[1.2] font-semibold tracking-[-0.02em] text-ink text-balance @min-[32rem]:text-[1.625rem] @min-[32rem]:leading-[1.15] @min-[32rem]:tracking-[-0.025em]">
					<bdi>{heading}</bdi>
				</h1>
				{byline ? (
					<p className="mt-1 truncate text-sm leading-snug font-normal text-ink-soft">
						<bdi>{byline}</bdi>
					</p>
				) : null}
				<HeroMetaLine items={metaItems} />
				<HeroProgress
					doneScrolls={codex.doneScrolls}
					scrollCount={codex.scrollCount}
					status={codex.status}
				/>
			</div>

			<div className="col-span-2 row-start-2 flex flex-wrap items-center gap-2 @min-[32rem]:col-span-1 @min-[32rem]:col-start-2 @min-[32rem]:mt-4">
				<PrimaryReadButton
					codex={codex}
					isVideo
					onOpen={onOpen}
					className="h-10 flex-1 rounded-lg px-4 [@media(pointer:coarse)]:h-11 @min-[32rem]:h-9 @min-[32rem]:flex-initial @min-[32rem]:px-3.5"
				/>
				<a
					href={youtubeWatchUrl(media.videoId)}
					target="_blank"
					rel="noopener noreferrer"
					aria-label="Watch on YouTube"
					className="inline-flex h-10 shrink-0 cursor-pointer touch-manipulation select-none items-center justify-center gap-1.5 rounded-lg border border-hairline bg-transparent px-3.5 text-sm font-medium text-ink-muted transition-[background-color,color,border-color,scale] duration-150 ease-out active:scale-[0.96] active:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 [@media(pointer:coarse)]:h-11 @min-[32rem]:h-9 @min-[32rem]:px-3 [@media(hover:hover)_and_(pointer:fine)]:hover:border-line [@media(hover:hover)_and_(pointer:fine)]:hover:bg-surface-hover [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
				>
					<span>YouTube</span>
					<ArrowUpRightIcon
						className="size-3.5 text-ink-faint rtl:-scale-x-100"
						aria-hidden="true"
					/>
				</a>
			</div>
		</header>
	);
}

function TextBookHero({
	codex,
	onOpen,
}: {
	readonly codex: CodexData;
	readonly onOpen: (to: readonly WorkspaceTarget[]) => void;
}) {
	const { primary, byline } = splitBookTitleByline(codex.title);
	const chaptersLabel =
		codex.scrollCount > 0
			? `${codex.scrollCount} ${codex.scrollCount === 1 ? "chapter" : "chapters"}`
			: undefined;
	const languageLabel = formatBookLanguageLabel(undefined, codex.language);
	const metaItems = [chaptersLabel, languageLabel].filter((v): v is string =>
		Boolean(v),
	);

	return (
		<header className="flex flex-col gap-4">
			<div>
				<h1 className="text-[1.5rem] leading-[1.15] font-semibold tracking-[-0.025em] text-ink text-balance @min-[32rem]:text-[1.75rem]">
					<bdi>{primary}</bdi>
				</h1>
				{byline ? (
					<p className="mt-1 text-sm leading-snug font-normal text-ink-soft">
						<bdi>{byline}</bdi>
					</p>
				) : null}
				<HeroMetaLine items={metaItems} />
				<HeroProgress
					doneScrolls={codex.doneScrolls}
					scrollCount={codex.scrollCount}
					status={codex.status}
				/>
			</div>
			<PrimaryReadButton
				codex={codex}
				isVideo={false}
				onOpen={onOpen}
				className="h-10 self-start rounded-lg px-4 [@media(pointer:coarse)]:h-11 @min-[32rem]:h-9 @min-[32rem]:px-3.5"
			/>
		</header>
	);
}

/**
 * A Section's Codex: an editorial book hero with radial progress and a
 * hairline-divided Table of Contents. On a Rooted Ground a pick is the line's
 * next rung, so ← returns here; anywhere else it opens as a Cover.
 */
export function CodexView({ target }: { target: SectionTarget }) {
	const visitorId = useAnonymousVisitorId();
	const tocHeadingId = useId();
	const { follow } = useWorkspaceInteraction();
	const place = useGroundPlace();
	const codexQuery = useQuery(
		convexQuery(api.library.codex, {
			sectionId: target.sectionId,
			visitorId,
		}),
	);

	/** Up the line through `to` from this Section, or a Cover of its last. */
	function open(to: readonly WorkspaceTarget[]) {
		const last = to.at(-1);
		if (!last) return;
		if (place.line) place.walk(place.line.length, to);
		else follow(last);
	}

	const codex = codexQuery.data;
	const title = codex?.title ?? target.title;
	const heading = title ? (
		<PlainTitle>{title}</PlainTitle>
	) : codexQuery.isPending ? (
		<HeadingSkeleton />
	) : (
		<PlainTitle>Not found</PlainTitle>
	);

	let body: ReactNode;
	if (codexQuery.isPending) {
		body = <CodexSkeleton />;
	} else if (!codex) {
		body = (
			<NotFoundBody
				title="Not found"
				description={
					codexQuery.error
						? visitorErrorMessage(codexQuery.error)
						: "This does not exist, or it was removed."
				}
			/>
		);
	} else {
		const youtubeMedia =
			codex.media?.kind === "youtube" ? codex.media : undefined;
		const activeEntryId =
			codex.status === "Done"
				? null
				: (codex.lastRead?.sections[0]?.sectionId ??
					codex.lastRead?.scrollId ??
					null);

		body = (
			<CodexColumn>
				{youtubeMedia ? (
					<VideoBookHero
						codex={codex}
						media={youtubeMedia}
						onOpen={open}
					/>
				) : (
					<TextBookHero codex={codex} onOpen={open} />
				)}

				{codex.entries.length > 0 ? (
					<section
						aria-labelledby={tocHeadingId}
						className="flex flex-col border-t border-hairline pt-6"
					>
						<div className="mb-2 flex items-baseline justify-between gap-4">
							<h2
								id={tocHeadingId}
								className="text-[0.6875rem] leading-none font-semibold tracking-[0.08em] text-ink-faint uppercase select-none"
							>
								{youtubeMedia ? "Parts" : "Contents"}
							</h2>
							<span className="font-mono text-[0.6875rem] text-ink-faint tabular-nums">
								{codex.entries.length}
							</span>
						</div>
						<CodexTocList
							entries={codex.entries}
							activeEntryId={activeEntryId}
							onOpen={(entry) => open([entryTarget(entry)])}
						/>
					</section>
				) : (
					<p className="text-sm text-ink-muted text-pretty">
						Nothing in this section yet.
					</p>
				)}
			</CodexColumn>
		);
	}

	return <PresentationLayout heading={heading}>{body}</PresentationLayout>;
}

function CodexColumn({ children }: { children: ReactNode }) {
	return (
		<div
			data-slot="codex"
			className="w-full min-h-full flex-auto bg-paper text-ink"
		>
			<div
				className="@container mx-auto flex w-full flex-col gap-7 pt-4 pb-[calc(4rem+var(--safe-area-bottom,0px))] sm:pt-8"
				style={GROUND_COLUMN_STYLE}
			>
				{children}
			</div>
		</div>
	);
}

function CodexSkeleton() {
	return (
		<CodexColumn>
			<div
				className="flex flex-col gap-6"
				role="status"
				aria-label="Loading contents"
			>
				<div className="flex flex-col gap-3">
					<Skeleton className="h-7 w-2/3 rounded-sm" />
					<Skeleton className="h-4 w-2/5 rounded-sm" />
					<Skeleton className="mt-1 h-9 w-36 rounded-lg" />
				</div>
				<div className="divide-y divide-hairline">
					{[0, 1, 2, 3].map((index) => (
						<div
							key={index}
							className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-2.5 py-3.5"
						>
							<Skeleton className="mt-0.5 h-4 w-5 rounded-xs" />
							<div className="flex flex-col gap-2">
								<Skeleton className="h-4 w-3/5 rounded-xs" />
								<Skeleton className="h-3.5 w-4/5 rounded-xs" />
							</div>
						</div>
					))}
				</div>
			</div>
		</CodexColumn>
	);
}
