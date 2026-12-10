import { useAtom, useAtomValue } from "@effect/atom-react";
import { CircularProgress } from "lego";
import {
	ArrowLeftIcon,
	ArrowUpRightIcon,
	BookOpenIcon,
	ExternalLinkIcon,
	XIcon,
} from "lucide-react";
import { motion } from "motion/react";
import { useCallback, useMemo } from "react";
import { PresentationContent } from "@/presentation/presentation-content";
import { centerInScroller } from "@/views/scroll-prose-list";
import { useDeckReducedMotion } from "@/workspace/motion/reduced-motion";
import type { Id } from "../../convex/_generated/dataModel";
import { applicationRenderer } from "./application-renderer";
import type { SubjectView } from "./compass/subject";
import { motionOf, RAIL_CONTENT, RAIL_REDUCED } from "./motion/motion-spec";
import {
	activeScrollInspectorAtom,
	activeScrollProgressAtom,
	inspectorAutoDockAtom,
	inspectorOpenAtom,
	inspectorSubjectStackAtom,
	inspectorTabAtom,
} from "./workspace-shell-atoms";
import {
	type WorkspaceSubject,
	workspaceSubjectFor,
	workspaceSubjectKey,
	workspaceSubjectMountKey,
} from "./workspace-subject";

const DESKTOP_INSPECTOR_QUERY = "(min-width: 1200px)";

const INSPECTOR_TABS = [
	{ key: "note", label: "Note" },
	{ key: "notebook", label: "Notebook" },
	{ key: "info", label: "Info" },
] as const;

const LANGUAGE_LABELS: Readonly<Record<string, string>> = {
	de: "German",
	nl: "Dutch",
	he: "Hebrew",
	en: "English",
};

const ACTION_BUTTON_CLASS =
	"inline-flex h-7 cursor-pointer touch-manipulation items-center gap-1 rounded-md px-2 text-xs font-medium text-ink-muted transition-[background-color,color,scale] duration-150 ease-out select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 active:scale-[0.97] active:bg-[var(--surface-hover)] disabled:pointer-events-none disabled:opacity-45 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--surface-hover)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink";

/** Whether the viewport is wide enough (`>= 1200px`) for the Right Inspector. */
export function isDesktopInspectorViewport(): boolean {
	return (
		typeof window !== "undefined" &&
		window.matchMedia(DESKTOP_INSPECTOR_QUERY).matches
	);
}

/**
 * Pure transition for peer replacement in the Right Inspector stack (e.g.
 * Guide sibling tabs): replaces the top entry in place without piling entries.
 */
export function replaceInspectorSubject(
	stack: readonly WorkspaceSubject[],
	next: WorkspaceSubject,
	options: {
		readonly autoDock: boolean;
		readonly mirroredDeckSubject: WorkspaceSubject | null;
	},
): readonly WorkspaceSubject[] {
	const nextKey = workspaceSubjectKey(next);
	const currentTop = stack.at(-1);
	if (currentTop && workspaceSubjectKey(currentTop) === nextKey) {
		return stack;
	}
	if (stack.length === 0) {
		if (
			options.autoDock &&
			options.mirroredDeckSubject &&
			workspaceSubjectKey(options.mirroredDeckSubject) !== nextKey
		) {
			return [options.mirroredDeckSubject, next];
		}
		return [next];
	}
	return [...stack.slice(0, -1), next];
}

function escapeSelectorValue(value: string): string {
	if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
		return CSS.escape(value);
	}
	return value.replaceAll('"', '\\"');
}

function scrollToSentence(sentenceId: string): void {
	const escaped = escapeSelectorValue(sentenceId);
	const element =
		document.querySelector<HTMLElement>(
			`[data-form="ground"] [data-sentence="${escaped}"]`,
		) ??
		document.querySelector<HTMLElement>(`[data-sentence="${escaped}"]`);
	if (element) centerInScroller(element);
}

function hostOfUrl(rawUrl: string): string {
	try {
		return new URL(rawUrl).hostname.replace(/^www\./u, "") || rawUrl;
	} catch {
		return rawUrl;
	}
}

function InspectorHeader({
	tab,
	notebookCount,
	onSelectTab,
	onClose,
}: {
	readonly tab: (typeof INSPECTOR_TABS)[number]["key"];
	readonly notebookCount: number;
	readonly onSelectTab: (
		next: (typeof INSPECTOR_TABS)[number]["key"],
	) => void;
	readonly onClose: () => void;
}) {
	const activeIndex = Math.max(
		0,
		INSPECTOR_TABS.findIndex((item) => item.key === tab),
	);
	return (
		<div className="flex h-[2.75rem] shrink-0 items-center justify-between gap-2 border-b border-hairline px-2.5">
			<div
				role="tablist"
				aria-label="Inspector sections"
				className="relative grid flex-1 grid-cols-3 gap-0.5 rounded-lg bg-raised/60 p-0.5 ring-1 ring-hairline"
			>
				<span
					aria-hidden="true"
					style={{
						translate: `calc(${activeIndex} * var(--seg-dir, 1) * (100% + 0.125rem)) 0`,
					}}
					className="pointer-events-none absolute inset-y-0.5 start-0.5 w-[calc((100%-0.5rem)/3)] rounded-[6px] bg-[var(--paper-elevated)] shadow-xs ring-1 ring-hairline transition-[translate] duration-150 ease-out motion-reduce:transition-none rtl:[--seg-dir:-1]"
				/>
				{INSPECTOR_TABS.map((item) => {
					const selected = tab === item.key;
					return (
						<button
							key={item.key}
							type="button"
							role="tab"
							aria-selected={selected}
							onClick={() => onSelectTab(item.key)}
							className={`relative z-10 inline-flex h-6 cursor-pointer touch-manipulation items-center justify-center gap-1 rounded-[6px] px-2 text-xs transition-[color,scale] duration-150 ease-out select-none active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 ${
								selected
									? "font-medium text-ink"
									: "text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
							}`}
						>
							<span>{item.label}</span>
							{item.key === "notebook" && notebookCount > 0 ? (
								<span className="font-mono text-[0.625rem] text-ink-faint tabular-nums">
									{notebookCount}
								</span>
							) : null}
						</button>
					);
				})}
			</div>
			<button
				type="button"
				aria-label="Close inspector"
				title="Close inspector (])"
				onClick={onClose}
				className="grid size-7 shrink-0 cursor-pointer touch-manipulation place-items-center rounded-md text-ink-muted transition-[background-color,color,scale] duration-150 ease-out select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 active:scale-[0.95] active:bg-[var(--surface-hover)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--surface-hover)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink [&_svg]:size-4 [&_svg]:stroke-[1.75]"
			>
				<XIcon aria-hidden="true" />
			</button>
		</div>
	);
}

function InspectorNoteTab({
	activeSubject,
	previousSubject,
	canGoBack,
	autoDock,
	onBack,
	onToggleAutoDock,
	onPushSubject,
	onReplaceSubject,
	onOpenCover,
}: {
	readonly activeSubject: WorkspaceSubject | null;
	readonly previousSubject: WorkspaceSubject | null;
	readonly canGoBack: boolean;
	readonly autoDock: boolean;
	readonly onBack: () => void;
	readonly onToggleAutoDock: () => void;
	readonly onPushSubject: (subject: WorkspaceSubject) => void;
	readonly onReplaceSubject: (subject: WorkspaceSubject) => void;
	readonly onOpenCover: (subject: WorkspaceSubject) => void;
}) {
	const subjectView = useMemo<SubjectView<WorkspaceSubject>>(
		() => ({
			form: "sheet",
			place: "open",
			ground: false,
			covered: false,
			lit: null,
			deal: (_selection, cards) => {
				const first = cards[0]?.subject;
				if (first) onPushSubject(first);
			},
			follow: (nextSubject, options) => {
				if (
					nextSubject.kind === "Scroll" ||
					nextSubject.kind === "Section"
				) {
					onOpenCover(nextSubject);
					return;
				}
				if (options?.replace) {
					onReplaceSubject(nextSubject);
					return;
				}
				onPushSubject(nextSubject);
			},
			liftOnDrag: () => {},
			reconcile: () => {},
			line: null,
			walk: () => {},
		}),
		[onOpenCover, onPushSubject, onReplaceSubject],
	);

	return (
		<div className="flex min-h-0 flex-1 flex-col">
			<div className="flex shrink-0 items-center justify-between gap-2 border-b border-hairline px-2.5 py-1.5">
				<div className="flex items-center gap-1">
					{canGoBack ? (
						<button
							type="button"
							aria-label="Previous note"
							onClick={onBack}
							className={`${ACTION_BUTTON_CLASS} max-w-[10.5rem]`}
						>
							<ArrowLeftIcon
								className="size-3.5 shrink-0 rtl:-scale-x-100"
								aria-hidden="true"
							/>
							<span className="truncate">
								{previousSubject
									? (applicationRenderer.crumb?.(
											previousSubject,
										) ?? "Back")
									: "Back"}
							</span>
						</button>
					) : null}
					<button
						type="button"
						aria-pressed={autoDock}
						onClick={onToggleAutoDock}
						className={`inline-flex h-7 cursor-pointer touch-manipulation items-center gap-1.5 rounded-md px-2 text-xs transition-[background-color,color,scale] duration-150 ease-out select-none active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 ${
							autoDock
								? "bg-[var(--surface-selected)] font-medium text-ink"
								: "text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--surface-hover)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
						}`}
					>
						<span
							aria-hidden="true"
							className={`size-1.5 rounded-full ${
								autoDock ? "bg-primary" : "bg-ink-faint/50"
							}`}
						/>
						<span>Auto-follow</span>
					</button>
				</div>

				{activeSubject ? (
					<button
						type="button"
						onClick={() => onOpenCover(activeSubject)}
						className={ACTION_BUTTON_CLASS}
					>
						<span>Open full sheet</span>
						<ArrowUpRightIcon
							className="size-3.5 rtl:-scale-x-100"
							aria-hidden="true"
						/>
					</button>
				) : null}
			</div>

			{activeSubject ? (
				<div
					key={workspaceSubjectMountKey(activeSubject)}
					className="flex min-h-0 flex-1 flex-col [--note-bg:var(--sidebar)]"
				>
					<PresentationContent
						form="sheet"
						morph={1}
						columnRem={applicationRenderer.columnRem(activeSubject)}
						heading={null}
						body={
							<div className="[&_[data-slot='note-frame']]:px-5 [&_[data-slot='note-frame']]:pb-8">
								<div className="px-5 pt-4 pb-1">
									{applicationRenderer.render(
										activeSubject,
										subjectView,
										"heading",
									)}
								</div>
								{applicationRenderer.render(
									activeSubject,
									subjectView,
									"body",
								)}
							</div>
						}
					/>
				</div>
			) : (
				<div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
					<BookOpenIcon
						className="size-5 text-ink-faint"
						aria-hidden="true"
					/>
					<p className="text-[0.8125rem] font-medium text-ink-soft">
						Select a word to inspect
					</p>
					<p className="text-xs leading-relaxed text-ink-muted text-pretty">
						Dock an open sheet here or enable Auto-follow to mirror
						the active card alongside your reading.
					</p>
				</div>
			)}
		</div>
	);
}

function InspectorNotebookTab({
	onSelectWord,
}: {
	readonly onSelectWord: (word: {
		readonly attestationId: Id<"attestations">;
		readonly sentenceId: string;
	}) => void;
}) {
	const activeScroll = useAtomValue(activeScrollInspectorAtom);
	const words = activeScroll?.encounteredWords ?? [];

	if (words.length === 0) {
		return (
			<div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-6 text-center">
				<p className="text-[0.8125rem] font-medium text-ink-soft">
					No words collected yet
				</p>
				<p className="text-xs leading-relaxed text-ink-muted text-pretty">
					Words you look up in the active reading appear here for
					quick review.
				</p>
			</div>
		);
	}

	return (
		<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2.5">
			<ul className="flex flex-col gap-0.5">
				{words.map((word) => (
					<li key={`${word.sentenceId}:${word.attestationId}`}>
						<button
							type="button"
							onClick={() => onSelectWord(word)}
							className="flex w-full cursor-pointer touch-manipulation flex-col items-start gap-0.5 rounded-lg px-2.5 py-2 text-start transition-[background-color,scale] duration-150 ease-out select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 active:scale-[0.985] active:bg-[var(--surface-hover)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--surface-hover)]"
						>
							<span className="w-full truncate text-[0.8125rem] font-medium text-ink">
								<bdi>{word.text}</bdi>
							</span>
							{word.sentenceText ? (
								<span className="w-full truncate text-xs text-ink-muted">
									<bdi>{word.sentenceText}</bdi>
								</span>
							) : null}
						</button>
					</li>
				))}
			</ul>
		</div>
	);
}

function InspectorInfoTab() {
	const activeScroll = useAtomValue(activeScrollInspectorAtom);
	const scrollProgress = useAtomValue(activeScrollProgressAtom);

	if (!activeScroll) {
		return (
			<div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-6 text-center">
				<p className="text-[0.8125rem] font-medium text-ink-soft">
					No reading open
				</p>
				<p className="text-xs leading-relaxed text-ink-muted text-pretty">
					Open a text from your library to see its details and
					progress here.
				</p>
			</div>
		);
	}

	const languageLabel = activeScroll.language
		? (LANGUAGE_LABELS[activeScroll.language] ?? activeScroll.language)
		: null;
	const progressPct =
		scrollProgress !== null
			? Math.round(Math.min(1, Math.max(0, scrollProgress)) * 100)
			: null;

	return (
		<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
			<h2 className="text-base leading-snug font-semibold tracking-[-0.015em] text-ink text-balance">
				<bdi>{activeScroll.title}</bdi>
			</h2>

			<dl className="mt-4 flex flex-col gap-3 text-xs">
				{languageLabel ? (
					<div className="flex items-baseline justify-between gap-3">
						<dt className="text-ink-muted">Language</dt>
						<dd className="font-medium text-ink">
							{languageLabel}
						</dd>
					</div>
				) : null}

				<div className="flex items-baseline justify-between gap-3">
					<dt className="text-ink-muted">Length</dt>
					<dd className="font-medium text-ink tabular-nums">
						{activeScroll.sentenceCount}{" "}
						{activeScroll.sentenceCount === 1
							? "sentence"
							: "sentences"}
					</dd>
				</div>

				<div className="flex items-center justify-between gap-3">
					<dt className="text-ink-muted">Reading progress</dt>
					<dd className="inline-flex items-center gap-1.5 font-medium text-ink tabular-nums">
						{progressPct !== null ? (
							<>
								<CircularProgress
									value={progressPct}
									max={100}
									size={14}
									label="Reading progress"
								/>
								<span>{progressPct}%</span>
							</>
						) : (
							<span className="text-ink-muted">0%</span>
						)}
					</dd>
				</div>

				{activeScroll.originalUrl ? (
					<div className="flex items-baseline justify-between gap-3">
						<dt className="shrink-0 text-ink-muted">Source</dt>
						<dd className="min-w-0 truncate">
							<a
								href={activeScroll.originalUrl}
								target="_blank"
								rel="noopener noreferrer"
								className="inline-flex max-w-full items-center gap-1 font-medium text-link underline-offset-2 hover:underline focus-visible:rounded-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50"
							>
								<span className="truncate">
									{hostOfUrl(activeScroll.originalUrl)}
								</span>
								<ExternalLinkIcon
									className="size-3 shrink-0"
									aria-hidden="true"
								/>
							</a>
						</dd>
					</div>
				) : null}
			</dl>
		</div>
	);
}

/**
 * Optional Desktop Right Inspector (`>= 1200px`, `360px` wide) with three tabs:
 * `Note` (docked stack or auto-followed Deck card), `Notebook` (words met in
 * the active text), and `Info` (reading metadata and progress).
 */
export function WorkspaceInspector({
	mirroredDeckSubject,
	onOpenCover,
}: {
	readonly mirroredDeckSubject: WorkspaceSubject | null;
	readonly onOpenCover: (subject: WorkspaceSubject) => void;
}) {
	const [open, setOpen] = useAtom(inspectorOpenAtom);
	const [tab, setTab] = useAtom(inspectorTabAtom);
	const [autoDock, setAutoDock] = useAtom(inspectorAutoDockAtom);
	const [subjectStack, setSubjectStack] = useAtom(inspectorSubjectStackAtom);
	const activeScroll = useAtomValue(activeScrollInspectorAtom);
	const reduce = useDeckReducedMotion();

	const pinnedSubject = subjectStack.at(-1) ?? null;
	const previousSubject =
		subjectStack.length > 1
			? (subjectStack.at(-2) ?? null)
			: subjectStack.length === 1 && autoDock
				? mirroredDeckSubject
				: null;
	const activeSubject =
		pinnedSubject ?? (autoDock ? mirroredDeckSubject : null);
	const notebookCount = activeScroll?.encounteredWords.length ?? 0;

	const pushSubject = useCallback(
		(next: WorkspaceSubject) => {
			const nextKey = workspaceSubjectKey(next);
			const currentTop = subjectStack.at(-1);
			if (currentTop && workspaceSubjectKey(currentTop) === nextKey) {
				return;
			}
			if (
				subjectStack.length === 0 &&
				autoDock &&
				mirroredDeckSubject &&
				workspaceSubjectKey(mirroredDeckSubject) !== nextKey
			) {
				setSubjectStack([mirroredDeckSubject, next]);
				return;
			}
			setSubjectStack([...subjectStack, next]);
		},
		[autoDock, mirroredDeckSubject, setSubjectStack, subjectStack],
	);

	const replaceSubject = useCallback(
		(next: WorkspaceSubject) => {
			const updated = replaceInspectorSubject(subjectStack, next, {
				autoDock,
				mirroredDeckSubject,
			});
			if (updated !== subjectStack) setSubjectStack(updated);
		},
		[autoDock, mirroredDeckSubject, setSubjectStack, subjectStack],
	);

	const handleBack = useCallback(() => {
		setSubjectStack(subjectStack.slice(0, -1));
	}, [setSubjectStack, subjectStack]);

	const handleSelectNotebookWord = useCallback(
		(word: {
			readonly attestationId: Id<"attestations">;
			readonly sentenceId: string;
		}) => {
			const subject = workspaceSubjectFor({
				kind: "Attestation",
				attestationId: word.attestationId,
			});
			const top = subjectStack.at(-1);
			if (
				!top ||
				workspaceSubjectKey(top) !== workspaceSubjectKey(subject)
			) {
				setSubjectStack([...subjectStack, subject]);
			}
			setTab("note");
			scrollToSentence(word.sentenceId);
		},
		[setSubjectStack, setTab, subjectStack],
	);

	const isRtl =
		typeof document !== "undefined" &&
		document.documentElement.dir === "rtl";
	const railTransition = motionOf(reduce ? RAIL_REDUCED : RAIL_CONTENT);
	const railOpen = { transform: "translateX(0px)", opacity: 1 };
	const railClosed = reduce
		? { transform: "translateX(0px)", opacity: 0 }
		: {
				transform: isRtl ? "translateX(-6px)" : "translateX(6px)",
				opacity: 0,
			};

	return (
		<aside
			aria-label="Inspector"
			data-slot="workspace-inspector"
			inert={!open || undefined}
			aria-hidden={!open || undefined}
			className={`hidden h-full shrink-0 overflow-hidden bg-[var(--sidebar)] min-[75rem]:flex ${
				open ? "w-[360px] border-s border-hairline" : "w-0 border-s-0"
			}`}
		>
			<motion.div
				initial={false}
				animate={open ? railOpen : railClosed}
				transition={railTransition}
				className="flex h-full w-[360px] shrink-0 flex-col"
			>
				<InspectorHeader
					tab={tab}
					notebookCount={notebookCount}
					onSelectTab={setTab}
					onClose={() => setOpen(false)}
				/>
				{tab === "note" ? (
					<InspectorNoteTab
						activeSubject={activeSubject}
						previousSubject={previousSubject}
						canGoBack={subjectStack.length > 0}
						autoDock={autoDock}
						onBack={handleBack}
						onToggleAutoDock={() => setAutoDock(!autoDock)}
						onPushSubject={pushSubject}
						onReplaceSubject={replaceSubject}
						onOpenCover={onOpenCover}
					/>
				) : tab === "notebook" ? (
					<InspectorNotebookTab
						onSelectWord={handleSelectNotebookWord}
					/>
				) : (
					<InspectorInfoTab />
				)}
			</motion.div>
		</aside>
	);
}
