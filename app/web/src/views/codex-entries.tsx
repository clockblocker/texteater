import type { FunctionReturnType } from "convex/server";
import { CircularProgress } from "lego";
import {
	CheckIcon,
	ChevronRightIcon,
	FileTextIcon,
	GlobeIcon,
	PlayIcon,
} from "lucide-react";
import { Fragment, type ReactNode, useState } from "react";
import type { WorkspaceTarget } from "@/workspace/workspace-subject";
import type { api } from "../../convex/_generated/api";
import { dirOf } from "../../shared/text-direction";
import {
	formatDurationMs,
	formatTimeRangeMs,
	formatTimestampMs,
	youtubeThumbnailUrl,
} from "../../shared/youtube";

export type CodexEntry = FunctionReturnType<typeof api.library.list>[number];

const LANGUAGE_NAME: Readonly<Record<string, string>> = {
	de: "German",
	nl: "Dutch",
	he: "Hebrew",
};

const TRAILING_TIME_RANGE_RE =
	/\s*·\s*\d+:\d{2}(?::\d{2})?[–-]\d+:\d{2}(?::\d{2})?$/u;

const CAPTION_NOISE_SUFFIX_RE =
	/\s*\((?:auto-generated|automatisch erzeugt|automatisch gegenereerd|generated)\)\s*$/iu;

const sameYearDateFormatter = new Intl.DateTimeFormat(undefined, {
	month: "short",
	day: "numeric",
});

const otherYearDateFormatter = new Intl.DateTimeFormat(undefined, {
	month: "short",
	day: "numeric",
	year: "numeric",
});

function formatCompactDate(createdAt: number): string {
	const date = new Date(createdAt);
	const now = new Date();
	if (date.toDateString() === now.toDateString()) return "Today";
	const yesterday = new Date(now);
	yesterday.setDate(now.getDate() - 1);
	if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
	return date.getFullYear() === now.getFullYear()
		? sameYearDateFormatter.format(date)
		: otherYearDateFormatter.format(date);
}

/** Splits `"Work Title — Author"` into clean title + byline for Starter Shelf & text books. */
export function splitBookTitleByline(raw: string): {
	readonly primary: string;
	readonly byline: string | null;
} {
	const parts = raw.split(" — ");
	if (parts.length !== 2) return { primary: raw, byline: null };
	const [primary, byline] = parts;
	if (!primary?.trim() || !byline?.trim()) {
		return { primary: raw, byline: null };
	}
	return { primary, byline };
}

/** Strips trailing ` — ${channelTitle}` so YouTube headings read cleanly above a creator byline. */
export function splitYoutubeBookHeading(
	rawTitle: string,
	channelTitle?: string,
): { readonly heading: string; readonly byline?: string } {
	const trimmedTitle = rawTitle.trim();
	const trimmedChannel = channelTitle?.trim();
	if (!trimmedChannel) return { heading: trimmedTitle };
	const escaped = trimmedChannel.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
	const suffixRe = new RegExp(`\\s+[—–-]\\s+${escaped}$`, "iu");
	const stripped = trimmedTitle.replace(suffixRe, "").trim();
	return {
		heading: stripped.length > 0 ? stripped : trimmedTitle,
		byline: trimmedChannel,
	};
}

/** Strips redundant trailing ` · 0:00–13:31` from auto-split YouTube chapter titles. */
export function cleanChapterTitle(
	title: string,
	timeRange?: { readonly startMs: number; readonly endMs: number },
): string {
	const trimmed = title.trim();
	if (timeRange) {
		const exactSuffix = ` · ${formatTimeRangeMs(timeRange.startMs, timeRange.endMs)}`;
		if (
			trimmed.endsWith(exactSuffix) &&
			trimmed.length > exactSuffix.length
		) {
			return trimmed.slice(0, -exactSuffix.length).trimEnd();
		}
	}
	const stripped = trimmed.replace(TRAILING_TIME_RANGE_RE, "").trimEnd();
	return stripped.length > 0 ? stripped : trimmed;
}

/** Concise book language label (`Deutsch` / `German`) without auto-caption noise. */
export function formatBookLanguageLabel(
	captionTrack?: string,
	language?: string,
): string | undefined {
	if (captionTrack) {
		const cleaned = captionTrack
			.replace(CAPTION_NOISE_SUFFIX_RE, "")
			.trim();
		if (cleaned.length > 0) return cleaned;
	}
	return language ? (LANGUAGE_NAME[language] ?? language) : undefined;
}

export function entryKey(entry: CodexEntry): string {
	return entry.kind === "Section" ? entry.sectionId : entry.scrollId;
}

export function entryTarget(entry: CodexEntry): WorkspaceTarget {
	return entry.kind === "Section"
		? { kind: "Section", sectionId: entry.sectionId, title: entry.title }
		: { kind: "Scroll", scrollId: entry.scrollId, title: entry.title };
}

export function sectionProgressMetrics(entry: {
	readonly scrollCount?: number;
	readonly doneScrolls?: number;
	readonly status: CodexEntry["status"];
}): { readonly value: number; readonly max: number } {
	const total = entry.scrollCount ?? 0;
	if (entry.status === "Done") {
		return { value: Math.max(1, total), max: Math.max(1, total) };
	}
	const done = entry.doneScrolls ?? 0;
	if (total > 0 && done > 0) {
		return { value: done, max: total };
	}
	if (entry.status === "InProgress") {
		return { value: 12, max: 100 };
	}
	return { value: 0, max: Math.max(1, total) };
}

export function formatSectionCount(
	scrollCount: number,
	doneScrolls: number | undefined,
	status: CodexEntry["status"],
	singular: string,
	plural: string,
): string {
	const unit = scrollCount === 1 ? singular : plural;
	if (status !== "Done" && doneScrolls !== undefined && doneScrolls > 0) {
		return `${doneScrolls}/${scrollCount} ${unit}`;
	}
	return `${scrollCount} ${unit}`;
}

function LibraryEntryLeadingCue({ entry }: { readonly entry: CodexEntry }) {
	if (entry.kind === "Section") {
		const { value, max } = sectionProgressMetrics(entry);
		return (
			<span
				aria-hidden="true"
				className="mt-[0.1875rem] grid size-4 shrink-0 place-items-center"
			>
				<CircularProgress value={value} max={max} size={15} />
			</span>
		);
	}

	const isDone = entry.status === "Done";
	const isInProgress = entry.status === "InProgress";
	const toneClass = isInProgress ? "text-primary" : "text-ink-faint";

	return (
		<span
			aria-hidden="true"
			className="mt-[0.1875rem] grid size-4 shrink-0 place-items-center"
		>
			{isDone ? (
				<CheckIcon className="size-3.5 stroke-[2] text-accent-emerald" />
			) : entry.mediaKind === "youtube" ? (
				<PlayIcon
					className={`size-3.5 translate-x-[0.04em] stroke-[1.75] rtl:-translate-x-[0.04em] rtl:-scale-x-100 ${toneClass}`}
				/>
			) : entry.sourceHost ? (
				<GlobeIcon className={`size-3.5 stroke-[1.65] ${toneClass}`} />
			) : (
				<FileTextIcon
					className={`size-3.5 stroke-[1.65] ${toneClass}`}
				/>
			)}
		</span>
	);
}

function YoutubeListThumb({
	videoId,
	durationMs,
}: {
	readonly videoId: string;
	readonly durationMs?: number;
}) {
	const [failed, setFailed] = useState(false);
	return (
		<div className="relative aspect-video w-[6.5rem] shrink-0 overflow-hidden rounded-md bg-raised sm:w-32">
			{failed ? (
				<span className="grid size-full place-items-center text-ink-faint">
					<PlayIcon
						className="size-4 translate-x-[0.04em] fill-current opacity-60 rtl:-translate-x-[0.04em] rtl:-scale-x-100"
						aria-hidden="true"
					/>
				</span>
			) : (
				<img
					src={youtubeThumbnailUrl(videoId, "mq")}
					alt=""
					loading="lazy"
					decoding="async"
					onError={() => setFailed(true)}
					className="size-full object-cover transition-transform duration-200 ease-out motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.03]"
				/>
			)}
			{durationMs !== undefined ? (
				<span
					dir="ltr"
					aria-hidden="true"
					className="pointer-events-none absolute end-1.5 bottom-1.5 inline-flex items-center gap-1 rounded-[4px] bg-black/75 px-1.5 py-0.5 font-mono text-[0.625rem] leading-none font-medium tabular-nums text-white/95 backdrop-blur-[2px]"
				>
					<PlayIcon className="size-2 translate-x-[0.04em] fill-current rtl:-translate-x-[0.04em] rtl:-scale-x-100" />
					{formatTimestampMs(durationMs)}
				</span>
			) : null}
			<span
				aria-hidden="true"
				className="pointer-events-none absolute inset-0 rounded-md ring-1 ring-inset ring-black/10 dark:ring-white/10"
			/>
		</div>
	);
}

function InlineStatusCue({
	status,
}: {
	readonly status: CodexEntry["status"];
}) {
	if (status === "InProgress") {
		return (
			<span
				data-slot="reading-status"
				className="inline-flex items-center gap-1 font-medium text-primary"
			>
				<span
					className="size-1.5 rounded-full bg-primary"
					aria-hidden="true"
				/>
				<span>Reading</span>
			</span>
		);
	}
	if (status === "Done") {
		return (
			<span
				data-slot="reading-status"
				className="inline-flex items-center gap-1 text-ink-faint"
			>
				<CheckIcon
					className="size-3 stroke-[2] text-accent-emerald"
					aria-hidden="true"
				/>
				<span>Done</span>
			</span>
		);
	}
	return (
		<span data-slot="reading-status" className="sr-only">
			Not started
		</span>
	);
}

function sectionStructureTokens(
	entry: Extract<CodexEntry, { readonly kind: "Section" }>,
	hasThumbDuration: boolean,
): ReactNode[] {
	const tokens: ReactNode[] = [];
	if (entry.mediaKind === "youtube") {
		if (!hasThumbDuration && entry.durationMs !== undefined) {
			tokens.push(
				<span key="dur">{formatDurationMs(entry.durationMs)}</span>,
			);
		}
		if (entry.scrollCount !== undefined && entry.scrollCount > 0) {
			tokens.push(
				<span key="parts">
					{formatSectionCount(
						entry.scrollCount,
						entry.doneScrolls,
						entry.status,
						"part",
						"parts",
					)}
				</span>,
			);
		}
		return tokens;
	}
	if (entry.scrollCount !== undefined && entry.scrollCount > 0) {
		tokens.push(
			<span key="chapters">
				{formatSectionCount(
					entry.scrollCount,
					entry.doneScrolls,
					entry.status,
					"chapter",
					"chapters",
				)}
			</span>,
		);
	}
	return tokens;
}

function scrollStructureTokens(
	entry: Extract<CodexEntry, { readonly kind: "Scroll" }>,
	dated: boolean,
	hasThumbDuration: boolean,
): ReactNode[] {
	if (entry.timeRange) {
		return [
			<span key="range" dir="ltr" className="font-mono text-ink-faint">
				{formatTimeRangeMs(
					entry.timeRange.startMs,
					entry.timeRange.endMs,
				)}
			</span>,
		];
	}
	if (
		entry.mediaKind === "youtube" &&
		!hasThumbDuration &&
		entry.durationMs !== undefined
	) {
		return [<span key="dur">{formatDurationMs(entry.durationMs)}</span>];
	}
	if (dated) {
		return [<span key="date">{formatCompactDate(entry.createdAt)}</span>];
	}
	return [];
}

function buildLibraryMetaTokens({
	entry,
	byline,
	dated,
	showLanguage,
	hasThumbDuration,
}: {
	readonly entry: CodexEntry;
	readonly byline: string | null;
	readonly dated: boolean;
	readonly showLanguage: boolean;
	readonly hasThumbDuration: boolean;
}): ReactNode[] {
	const tokens: ReactNode[] = [];
	const sourceLabel =
		byline ??
		(entry.mediaKind === "youtube" ? entry.channelTitle : undefined) ??
		(entry.kind === "Scroll" ? entry.sourceHost : undefined);
	if (sourceLabel) {
		tokens.push(
			<span key="source" className="truncate">
				<bdi>{sourceLabel}</bdi>
			</span>,
		);
	}

	const structure =
		entry.kind === "Section"
			? sectionStructureTokens(entry, hasThumbDuration)
			: scrollStructureTokens(entry, dated, hasThumbDuration);
	tokens.push(...structure);

	if (showLanguage && entry.language) {
		tokens.push(
			<span
				key="lang"
				className="font-mono text-[0.6875rem] tracking-[0.04em] text-ink-faint"
			>
				<abbr
					data-slot="scroll-language"
					title={LANGUAGE_NAME[entry.language] ?? entry.language}
					aria-label={LANGUAGE_NAME[entry.language] ?? entry.language}
					className="uppercase no-underline"
				>
					{entry.language}
				</abbr>
			</span>,
		);
	}

	return tokens;
}

function LibraryEntryRow({
	entry,
	dated,
	showLanguage,
	onOpen,
}: {
	readonly entry: CodexEntry;
	readonly dated: boolean;
	readonly showLanguage: boolean;
	readonly onOpen: (entry: CodexEntry) => void;
}) {
	const isYoutubeThumb = Boolean(
		entry.mediaKind === "youtube" &&
			entry.videoId &&
			!(entry.kind === "Scroll" && entry.timeRange),
	);
	const isBookSection =
		entry.kind === "Section" && entry.mediaKind !== "youtube";
	const isDone = entry.status === "Done";
	const rawTitle = entry.kind === "Section" ? entry.title : entry.preview;

	let primaryTitle = rawTitle;
	let byline: string | null = null;
	if (entry.shelf) {
		const split = splitBookTitleByline(rawTitle);
		primaryTitle = split.primary;
		byline = split.byline;
	} else if (entry.mediaKind === "youtube" && entry.channelTitle) {
		const split = splitYoutubeBookHeading(rawTitle, entry.channelTitle);
		primaryTitle = split.heading;
		byline = split.byline ?? null;
	}

	const metaTokens = buildLibraryMetaTokens({
		entry,
		byline,
		dated,
		showLanguage,
		hasThumbDuration: Boolean(
			isYoutubeThumb && entry.durationMs !== undefined,
		),
	});

	return (
		<li className="py-0.5 first:pt-0">
			<button
				type="button"
				data-codex-entry={entry.kind}
				data-status={entry.status}
				data-media={
					entry.mediaKind === "youtube" ? "youtube" : undefined
				}
				onClick={() => onOpen(entry)}
				className="group -mx-3 flex min-h-14 w-[calc(100%+1.5rem)] cursor-pointer touch-manipulation items-center justify-between gap-4 rounded-xl px-3 py-3 text-start transition-[background-color,transform] duration-150 ease-out select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 active:scale-[0.99] active:bg-surface-hover motion-reduce:transition-none sm:gap-5 sm:py-3.5 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-surface-hover"
			>
				<div className="flex min-w-0 flex-1 items-start gap-3">
					<LibraryEntryLeadingCue entry={entry} />
					<div className="min-w-0 flex-1">
						<p
							className={`line-clamp-2 text-[0.9375rem] leading-[1.35] font-[500] tracking-[-0.01em] tabular-nums ${
								isDone ? "text-ink-soft" : "text-ink"
							}`}
						>
							<bdi>{primaryTitle}</bdi>
						</p>

						{entry.kind === "Scroll" && entry.excerpt ? (
							<p
								lang={entry.language}
								dir={dirOf(entry.language)}
								className="mt-1 line-clamp-2 text-[0.8125rem] leading-[1.45] text-ink-muted text-pretty"
							>
								{entry.excerpt}
							</p>
						) : null}

						<div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-ink-muted tabular-nums">
							{metaTokens.map((token, idx) => (
								<Fragment key={idx.toString()}>
									{idx > 0 ? (
										<span
											aria-hidden="true"
											className="text-ink-faint/60"
										>
											·
										</span>
									) : null}
									{token}
								</Fragment>
							))}
							{entry.status !== "NotStarted" &&
							metaTokens.length > 0 ? (
								<span
									aria-hidden="true"
									className="text-ink-faint/60"
								>
									·
								</span>
							) : null}
							<InlineStatusCue status={entry.status} />
						</div>
					</div>
				</div>

				{isYoutubeThumb && entry.videoId ? (
					<YoutubeListThumb
						videoId={entry.videoId}
						durationMs={entry.durationMs}
					/>
				) : isBookSection ? (
					<ChevronRightIcon
						className="size-4 shrink-0 stroke-[1.5] text-ink-faint transition-[transform,color] duration-150 ease-out rtl:-scale-x-100 motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:rtl:group-hover:-translate-x-0.5"
						aria-hidden="true"
					/>
				) : null}
			</button>
		</li>
	);
}

/**
 * Bare typographic Library list with Things 3 radial progress rings on books,
 * quiet source/type cues on standalone texts, crisp 16:9 thumbnails on YouTube
 * videos, and hairline dividers that fade around highlighted rows.
 */
export function CodexEntryList({
	entries,
	onOpen,
	dated = false,
	showLanguage = true,
}: {
	readonly entries: readonly CodexEntry[];
	readonly onOpen: (entry: CodexEntry) => void;
	readonly dated?: boolean;
	readonly showLanguage?: boolean;
}) {
	return (
		<ul data-slot="codex-list">
			{entries.map((entry) => (
				<LibraryEntryRow
					key={entryKey(entry)}
					entry={entry}
					dated={dated}
					showLanguage={showLanguage}
					onOpen={onOpen}
				/>
			))}
		</ul>
	);
}
