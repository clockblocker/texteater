import { CircularProgress, THEME_PRESETS, type ThemePreset } from "lego";
import {
	BookMarkedIcon,
	BookmarkIcon,
	BookOpenIcon,
	CheckIcon,
	FileTextIcon,
	GlobeIcon,
	Grid2x2Icon,
	HashIcon,
	LayersIcon,
	PanelLeftIcon,
	PanelRightIcon,
	PlayIcon,
	SettingsIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import {
	type CodexEntry,
	cleanChapterTitle,
	entryTarget,
	splitBookTitleByline,
	splitYoutubeBookHeading,
} from "@/views/codex-entries";
import { centerInScroller } from "@/views/scroll-prose-list";
import { formatTimeRangeMs } from "../../shared/youtube";
import { LENSES, LIBRARY, SETTINGS } from "./application-menu";
import type { PaneChapterMenu } from "./compass/pane-header-atoms";
import { THEME_PRESET_META } from "./reader-typography-popover";
import type { ActiveScrollInspectorMeta } from "./workspace-shell-atoms";
import {
	type WorkspaceSubject,
	workspaceSubjectFor,
	workspaceSubjectKey,
} from "./workspace-subject";

export type QuickFindItem = {
	readonly id: string;
	readonly label: string;
	readonly subtitle?: string;
	readonly icon: ReactNode;
	readonly trailing?: ReactNode;
	readonly onSelect: () => void;
};

export type QuickFindGroup = {
	readonly id: string;
	readonly label: string;
	readonly items: readonly QuickFindItem[];
};

export type IndexedGroup = {
	readonly id: string;
	readonly label: string;
	readonly items: readonly {
		readonly item: QuickFindItem;
		readonly flatIndex: number;
	}[];
};

function matchesQuery(
	normalized: string,
	fields: readonly (string | undefined)[],
): boolean {
	if (normalized.length === 0) return true;
	return fields.some((field) => field?.toLowerCase().includes(normalized));
}

function escapeSelectorValue(value: string): string {
	if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
		return CSS.escape(value);
	}
	return value.replaceAll('"', '\\"');
}

function scrollToSentence(sentenceId: string, preferHeading = false): void {
	const escaped = escapeSelectorValue(sentenceId);
	const element =
		(preferHeading
			? document.querySelector<HTMLElement>(
					`[data-form="ground"] [data-scroll-heading="${escaped}"]`,
				)
			: null) ??
		document.querySelector<HTMLElement>(
			`[data-form="ground"] [data-sentence="${escaped}"]`,
		) ??
		document.querySelector<HTMLElement>(`[data-sentence="${escaped}"]`);
	if (element) centerInScroller(element);
}

function entryDisplayMeta(entry: CodexEntry): {
	readonly title: string;
	readonly subtitle: string | undefined;
} {
	const rawTitle = entry.kind === "Section" ? entry.title : entry.preview;
	if (entry.shelf) {
		const split = splitBookTitleByline(rawTitle);
		return { title: split.primary, subtitle: split.byline ?? undefined };
	}
	if (entry.mediaKind === "youtube" && entry.channelTitle) {
		const split = splitYoutubeBookHeading(rawTitle, entry.channelTitle);
		return { title: split.heading, subtitle: split.byline };
	}
	if (entry.kind === "Scroll") {
		return { title: rawTitle, subtitle: entry.sourceHost };
	}
	const count = entry.scrollCount;
	const subtitle =
		count !== undefined && count > 0
			? `${count} ${count === 1 ? "chapter" : "chapters"}`
			: undefined;
	return { title: rawTitle, subtitle };
}

function libraryEntryIcon(entry: CodexEntry): ReactNode {
	if (entry.kind === "Section") {
		const total = entry.scrollCount ?? 0;
		const value =
			entry.status === "Done"
				? Math.max(1, total)
				: (entry.doneScrolls ??
					(entry.status === "InProgress" ? 12 : 0));
		const max =
			entry.status === "Done" || (entry.doneScrolls ?? 0) > 0
				? Math.max(1, total)
				: entry.status === "InProgress"
					? 100
					: 1;
		return <CircularProgress value={value} max={max} size={14} />;
	}
	if (entry.mediaKind === "youtube") {
		return (
			<PlayIcon
				className="size-3.5 shrink-0 translate-x-[0.04em] stroke-[1.75] text-ink-muted rtl:-translate-x-[0.04em] rtl:-scale-x-100"
				aria-hidden="true"
			/>
		);
	}
	if (entry.sourceHost) {
		return (
			<GlobeIcon
				className="size-3.5 shrink-0 stroke-[1.65] text-ink-muted"
				aria-hidden="true"
			/>
		);
	}
	return (
		<FileTextIcon
			className="size-3.5 shrink-0 stroke-[1.65] text-ink-muted"
			aria-hidden="true"
		/>
	);
}

export function buildContentsItems({
	chapterMenu,
	activeScroll,
	normalized,
	limit,
	onClose,
}: {
	readonly chapterMenu: PaneChapterMenu | null;
	readonly activeScroll: ActiveScrollInspectorMeta | null;
	readonly normalized: string;
	readonly limit: number;
	readonly onClose: () => void;
}): QuickFindItem[] {
	const items: QuickFindItem[] = [];
	if (chapterMenu && chapterMenu.parts.length > 1) {
		for (const part of chapterMenu.parts) {
			const label = cleanChapterTitle(part.title);
			if (!matchesQuery(normalized, [label, part.title])) continue;
			const isCurrent = part.scrollId === chapterMenu.currentScrollId;
			const timeSpan =
				part.endMs > part.startMs
					? formatTimeRangeMs(part.startMs, part.endMs)
					: undefined;
			items.push({
				id: `part:${part.scrollId}`,
				label,
				subtitle: timeSpan,
				icon: (
					<PlayIcon
						className="size-3.5 shrink-0 translate-x-[0.04em] stroke-[1.75] text-ink-muted rtl:-translate-x-[0.04em] rtl:-scale-x-100"
						aria-hidden="true"
					/>
				),
				trailing: isCurrent ? (
					<CheckIcon
						className="size-3.5 shrink-0 text-primary"
						aria-hidden="true"
					/>
				) : undefined,
				onSelect: () => {
					if (!isCurrent) chapterMenu.onSelectPart(part);
					onClose();
				},
			});
		}
	}

	for (const heading of activeScroll?.headings ?? []) {
		if (!matchesQuery(normalized, [heading.text])) continue;
		items.push({
			id: `heading:${heading.sentenceId}`,
			label: heading.text,
			icon: (
				<HashIcon
					className="size-3.5 shrink-0 stroke-[1.75] text-ink-faint"
					aria-hidden="true"
				/>
			),
			onSelect: () => {
				scrollToSentence(heading.sentenceId, true);
				onClose();
			},
		});
	}

	return items.slice(0, limit);
}

export function buildNotebookItems({
	activeScroll,
	normalized,
	limit,
	onClose,
}: {
	readonly activeScroll: ActiveScrollInspectorMeta | null;
	readonly normalized: string;
	readonly limit: number;
	readonly onClose: () => void;
}): QuickFindItem[] {
	const items: QuickFindItem[] = [];
	for (const word of activeScroll?.encounteredWords ?? []) {
		if (!matchesQuery(normalized, [word.text, word.sentenceText])) continue;
		items.push({
			id: `word:${word.sentenceId}:${word.attestationId}`,
			label: word.text,
			subtitle: word.sentenceText,
			icon: (
				<BookmarkIcon
					className="size-3.5 shrink-0 stroke-[1.65] text-ink-muted"
					aria-hidden="true"
				/>
			),
			onSelect: () => {
				scrollToSentence(word.sentenceId);
				onClose();
			},
		});
	}
	return items.slice(0, limit);
}

export function buildLibraryItems({
	entries,
	normalized,
	limit,
	onNavigate,
	onClose,
}: {
	readonly entries: readonly CodexEntry[] | undefined;
	readonly normalized: string;
	readonly limit: number;
	readonly onNavigate: (subject: WorkspaceSubject) => void;
	readonly onClose: () => void;
}): QuickFindItem[] {
	const nonFixtures = (entries ?? []).filter((entry) => !entry.fixture);
	const ordered =
		normalized.length === 0
			? [
					...nonFixtures.filter(
						(entry) => entry.status === "InProgress",
					),
					...nonFixtures.filter(
						(entry) => entry.status !== "InProgress",
					),
				]
			: nonFixtures;

	const items: QuickFindItem[] = [];
	for (const entry of ordered) {
		const { title, subtitle } = entryDisplayMeta(entry);
		const excerpt = entry.kind === "Scroll" ? entry.excerpt : undefined;
		const rawTitle = entry.kind === "Section" ? entry.title : entry.preview;
		if (!matchesQuery(normalized, [title, rawTitle, subtitle, excerpt])) {
			continue;
		}
		const subject = workspaceSubjectFor(entryTarget(entry));
		items.push({
			id: `library:${workspaceSubjectKey(subject)}`,
			label: title,
			subtitle,
			icon: (
				<span className="grid size-4 shrink-0 place-items-center">
					{libraryEntryIcon(entry)}
				</span>
			),
			trailing: entry.language ? (
				<span className="font-mono text-[0.625rem] tracking-[0.04em] text-ink-faint uppercase">
					{entry.language}
				</span>
			) : undefined,
			onSelect: () => {
				onNavigate(subject);
				onClose();
			},
		});
		if (items.length >= limit) break;
	}
	return items;
}

export type QuickFindGuideEntry = {
	readonly guideId: string;
	readonly title: string;
	readonly oneLiner?: string;
	readonly level?: string;
	readonly encounterCount: number;
	readonly taxonomy?: {
		readonly role: string;
		readonly nativeTerm?: string;
		readonly shortCode?: string;
	};
};

export function buildGrammarItems({
	guides,
	normalized,
	limit,
	onNavigate,
	onClose,
}: {
	readonly guides: readonly QuickFindGuideEntry[] | undefined;
	readonly normalized: string;
	readonly limit: number;
	readonly onNavigate: (subject: WorkspaceSubject) => void;
	readonly onClose: () => void;
}): QuickFindItem[] {
	if (!Array.isArray(guides)) return [];
	const valid = guides.filter(
		(entry): entry is QuickFindGuideEntry =>
			typeof entry?.guideId === "string" &&
			typeof entry?.title === "string",
	);
	const ordered =
		normalized.length === 0
			? [
					...valid.filter((g) => g.taxonomy?.role === "category"),
					...valid.filter((g) => g.taxonomy?.role !== "category"),
				]
			: valid;

	const items: QuickFindItem[] = [];
	for (const guide of ordered) {
		if (
			!matchesQuery(normalized, [
				guide.title,
				guide.taxonomy?.nativeTerm,
				guide.taxonomy?.shortCode,
				guide.oneLiner,
				guide.guideId,
			])
		) {
			continue;
		}
		const subject = workspaceSubjectFor({
			kind: "Guide",
			guideId: guide.guideId,
			title: guide.title,
		});
		const trailingParts = [
			guide.level,
			guide.encounterCount > 0 ? String(guide.encounterCount) : undefined,
		].filter(Boolean);
		items.push({
			id: `grammar:${guide.guideId}`,
			label: guide.title,
			subtitle: guide.oneLiner,
			icon: (
				<BookMarkedIcon
					className="size-3.5 shrink-0 stroke-[1.65] text-ink-muted"
					aria-hidden="true"
				/>
			),
			trailing:
				trailingParts.length > 0 ? (
					<span className="font-mono text-[0.625rem] tracking-[0.04em] text-ink-faint tabular-nums">
						{trailingParts.join(" · ")}
					</span>
				) : undefined,
			onSelect: () => {
				onNavigate(subject);
				onClose();
			},
		});
		if (items.length >= limit) break;
	}
	return items;
}

export function buildCommandItems({
	normalized,
	onSelectMenuItem,
	onToggleSidebar,
	onToggleInspector,
	onClose,
}: {
	readonly normalized: string;
	readonly onSelectMenuItem: (item: string) => void;
	readonly onToggleSidebar: () => void;
	readonly onToggleInspector: () => void;
	readonly onClose: () => void;
}): QuickFindItem[] {
	const specs: readonly {
		readonly id: string;
		readonly label: string;
		readonly keywords: string;
		readonly icon: ReactNode;
		readonly shortcut?: string;
		readonly run: () => void;
	}[] = [
		{
			id: "cmd:library",
			label: "Library",
			keywords: "library texts books shelf home",
			icon: (
				<BookOpenIcon
					className="size-4 shrink-0 stroke-[1.75] text-ink-muted"
					aria-hidden="true"
				/>
			),
			run: () => onSelectMenuItem(LIBRARY),
		},
		{
			id: "cmd:lenses",
			label: "Lenses",
			keywords:
				"lenses wordlists wortlisten grammar tables connectors particles valency",
			icon: (
				<LayersIcon
					className="size-4 shrink-0 stroke-[1.75] text-ink-muted"
					aria-hidden="true"
				/>
			),
			run: () => onSelectMenuItem(LENSES),
		},
		{
			id: "cmd:settings",
			label: "Settings",
			keywords: "settings preferences appearance audio account",
			icon: (
				<SettingsIcon
					className="size-4 shrink-0 stroke-[1.75] text-ink-muted"
					aria-hidden="true"
				/>
			),
			run: () => onSelectMenuItem(SETTINGS),
		},
		{
			id: "cmd:sidebar",
			label: "Toggle sidebar",
			keywords: "sidebar navigation rail panel left",
			icon: (
				<PanelLeftIcon
					className="size-4 shrink-0 stroke-[1.75] text-ink-muted"
					aria-hidden="true"
				/>
			),
			shortcut: "[",
			run: onToggleSidebar,
		},
		{
			id: "cmd:inspector",
			label: "Toggle inspector",
			keywords: "inspector note notebook info panel right",
			icon: (
				<PanelRightIcon
					className="size-4 shrink-0 stroke-[1.75] text-ink-muted"
					aria-hidden="true"
				/>
			),
			shortcut: "]",
			run: onToggleInspector,
		},
	];

	const items: QuickFindItem[] = [];
	for (const spec of specs) {
		if (!matchesQuery(normalized, [spec.label, spec.keywords])) continue;
		items.push({
			id: spec.id,
			label: spec.label,
			icon: spec.icon,
			trailing: spec.shortcut ? (
				<kbd className="rounded border border-hairline bg-paper px-1.5 py-0.5 font-mono text-[0.625rem] leading-none text-ink-faint">
					{spec.shortcut}
				</kbd>
			) : undefined,
			onSelect: () => {
				spec.run();
				onClose();
			},
		});
	}
	return items;
}

export function buildLensItems({
	normalized,
	onOpenCover,
	onClose,
}: {
	readonly normalized: string;
	readonly onOpenCover?: (subject: WorkspaceSubject) => void;
	readonly onClose: () => void;
}): QuickFindItem[] {
	if (!onOpenCover) return [];
	const specs: readonly {
		readonly id: string;
		readonly label: string;
		readonly subtitle: string;
		readonly keywords: string;
		readonly subject: WorkspaceSubject;
	}[] = [
		{
			id: "lens:de:konnektoren",
			label: "Konnektoren",
			subtitle: "Connectors by relation & clause order",
			keywords:
				"konnektoren connectors conjunctions weil obwohl deshalb trotzdem wortliste",
			subject: workspaceSubjectFor({
				kind: "Lens",
				lensKind: "faceted",
				language: "de",
				lensId: "konnektoren",
			}),
		},
		{
			id: "lens:de:modalpartikeln",
			label: "Modalpartikeln",
			subtitle: "Modal particles by clause type & attitude",
			keywords:
				"modalpartikeln particles doch mal eben halt ja wohl bloß wortliste",
			subject: workspaceSubjectFor({
				kind: "Lens",
				lensKind: "faceted",
				language: "de",
				lensId: "modalpartikeln",
			}),
		},
		{
			id: "lens:de:pronominaladverbien",
			label: "da- / hier- / wo- Matrix",
			subtitle: "Pronominal adverbs × prepositions",
			keywords:
				"da wo hier pronominaladverbien matrix darauf worauf damit womit",
			subject: workspaceSubjectFor({
				kind: "Lens",
				lensKind: "matrix",
				language: "de",
				lensId: "pronominaladverbien",
			}),
		},
		{
			id: "lens:de:posture-motion",
			label: "stellen · stehen · legen · liegen · sitzen",
			subtitle: "Posture & placement prefix matrix",
			keywords:
				"stellen stehen legen liegen sitzen verb prefix matrix trennbar",
			subject: workspaceSubjectFor({
				kind: "Lens",
				lensKind: "matrix",
				language: "de",
				lensId: "de-posture-motion",
			}),
		},
		{
			id: "lens:de:adpositions",
			label: "Präpositionen & Kasus",
			subtitle: "Adpositions by governed case",
			keywords:
				"präpositionen prepositions kasus akkusativ dativ genitiv wechselpräpositionen",
			subject: workspaceSubjectFor({
				kind: "Lens",
				lensKind: "faceted",
				language: "de",
				lensId: "adpositions",
			}),
		},
		{
			id: "lens:de:government",
			label: "Valency & Government (Rektio)",
			subtitle: "Verbs & adjectives by governed preposition + case",
			keywords:
				"valency rektio government preposition case auf dativ akkusativ",
			subject: workspaceSubjectFor({
				kind: "Lens",
				lensKind: "faceted",
				language: "de",
				lensId: "government",
			}),
		},
	];

	const items: QuickFindItem[] = [];
	for (const spec of specs) {
		if (
			normalized.length === 0 ||
			!matchesQuery(normalized, [
				spec.label,
				spec.subtitle,
				spec.keywords,
			])
		) {
			continue;
		}
		items.push({
			id: spec.id,
			label: spec.label,
			subtitle: spec.subtitle,
			icon: (
				<Grid2x2Icon
					className="size-3.5 shrink-0 stroke-[1.7] text-ink-muted"
					aria-hidden="true"
				/>
			),
			onSelect: () => {
				onOpenCover(spec.subject);
				onClose();
			},
		});
	}
	return items;
}

export function buildThemeItems({
	resolvedPreset,
	setPreset,
	normalized,
	onClose,
}: {
	readonly resolvedPreset: ThemePreset;
	readonly setPreset: (preset: ThemePreset) => void;
	readonly normalized: string;
	readonly onClose: () => void;
}): QuickFindItem[] {
	const items: QuickFindItem[] = [];
	for (const preset of THEME_PRESETS) {
		const meta = THEME_PRESET_META[preset];
		const label = `Theme: ${meta.label}`;
		const tone =
			preset === "crisp" || preset === "paper" ? "light" : "dark";
		const keywords = `theme appearance color ${preset} ${meta.label} ${tone}`;
		if (!matchesQuery(normalized, [label, keywords])) continue;
		const active = resolvedPreset === preset;
		items.push({
			id: `theme:${preset}`,
			label,
			icon: (
				<span
					aria-hidden="true"
					className="size-3.5 shrink-0 rounded-full"
					style={{
						backgroundColor: meta.paper,
						boxShadow: `inset 0 0 0 1px ${meta.ring}`,
					}}
				/>
			),
			trailing: active ? (
				<CheckIcon
					className="size-3.5 shrink-0 text-primary"
					aria-hidden="true"
				/>
			) : undefined,
			onSelect: () => {
				setPreset(preset);
				onClose();
			},
		});
	}
	return items;
}

export function indexGroups(groups: readonly QuickFindGroup[]): {
	readonly indexedGroups: readonly IndexedGroup[];
	readonly flatItems: readonly QuickFindItem[];
} {
	const indexedGroups: IndexedGroup[] = [];
	const flatItems: QuickFindItem[] = [];
	for (const group of groups) {
		if (group.items.length === 0) continue;
		const mapped = group.items.map((item) => {
			const flatIndex = flatItems.length;
			flatItems.push(item);
			return { item, flatIndex };
		});
		indexedGroups.push({
			id: group.id,
			label: group.label,
			items: mapped,
		});
	}
	return { indexedGroups, flatItems };
}
