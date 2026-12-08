import { convexQuery } from "@convex-dev/react-query";
import { useQuery } from "@tanstack/react-query";
import { useMutation } from "convex/react";
import { Button, Dialog, DialogTrigger, Skeleton } from "lego";
import { ChevronRightIcon, PlusIcon } from "lucide-react";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { useTextFileSubmission } from "@/hooks/use-text-file-submission";
import { useTextOrLinkSubmission } from "@/hooks/use-text-or-link-submission";
import { useOnlineStatus } from "@/lib/offline-reading-cache";
import { visitorErrorMessage } from "@/lib/visitor-error";
import { GROUND_COLUMN_STYLE } from "@/workspace/compass/pane-chrome";
import { useWorkspaceInteraction } from "@/workspace/workspace-controller";
import { api } from "../../convex/_generated/api";
import { scrollTitle } from "../../shared/scroll-title";
import {
	SCROLL_TARGET_LANGUAGE,
	SUPPORTED_TARGET_LANGUAGE_VALUES,
	type SupportedTargetLanguage,
} from "../../shared/supported-target-language";
import { type CodexEntry, CodexEntryList, entryTarget } from "./codex-entries";
import {
	AddTextDialogContent,
	LIBRARY_LANGUAGE_META,
	submissionKeyFor,
} from "./library-add-dialog";

/** Number of curated starter Shelf works seeded by `api.starterShelf.ensureStarterShelf`. */
export const STARTER_SHELF_COUNT = 4;

type ShelfLanguageFilter = "all" | SupportedTargetLanguage;

const SHELF_FILTER_OPTIONS: readonly {
	readonly value: ShelfLanguageFilter;
	readonly label: string;
}[] = [
	{ value: "all", label: "All" },
	...SUPPORTED_TARGET_LANGUAGE_VALUES.map((code) => ({
		value: code,
		label: LIBRARY_LANGUAGE_META[code].label,
	})),
];

function isEditableElement(target: EventTarget | null): boolean {
	if (!(target instanceof HTMLElement)) return false;
	if (target.isContentEditable) return true;
	return (
		target.closest("input, textarea, select, [contenteditable='true']") !==
		null
	);
}

function useFileDropOverlay(onDropFile: (file: File) => void): boolean {
	const [isDragOver, setIsDragOver] = useState(false);
	const onDropRef = useRef(onDropFile);
	onDropRef.current = onDropFile;

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- subscribes window drag/drop listeners for full-pane .txt/.epub import while Library is mounted
	useEffect(() => {
		let depth = 0;
		const onDragEnter = (event: globalThis.DragEvent) => {
			if (!event.dataTransfer?.types.includes("Files")) return;
			event.preventDefault();
			depth += 1;
			setIsDragOver(true);
		};
		const onDragOver = (event: globalThis.DragEvent) => {
			if (!event.dataTransfer?.types.includes("Files")) return;
			event.preventDefault();
		};
		const onDragLeave = (event: globalThis.DragEvent) => {
			if (!event.dataTransfer?.types.includes("Files")) return;
			depth = Math.max(0, depth - 1);
			if (depth === 0) setIsDragOver(false);
		};
		const onDrop = (event: globalThis.DragEvent) => {
			depth = 0;
			setIsDragOver(false);
			const file = event.dataTransfer?.files?.[0];
			if (!file) return;
			event.preventDefault();
			onDropRef.current(file);
		};
		window.addEventListener("dragenter", onDragEnter);
		window.addEventListener("dragover", onDragOver);
		window.addEventListener("dragleave", onDragLeave);
		window.addEventListener("drop", onDrop);
		return () => {
			window.removeEventListener("dragenter", onDragEnter);
			window.removeEventListener("dragover", onDragOver);
			window.removeEventListener("dragleave", onDragLeave);
			window.removeEventListener("drop", onDrop);
		};
	}, []);

	return isDragOver;
}

function LibraryListSection({
	id,
	label,
	entries,
	isLoading,
	skeletonCount,
	skeletonLabel,
	dated,
	showLanguage,
	className,
	onOpen,
}: {
	readonly id: string;
	readonly label: string;
	readonly entries: readonly CodexEntry[] | undefined;
	readonly isLoading: boolean;
	readonly skeletonCount: number;
	readonly skeletonLabel: string;
	readonly dated?: boolean;
	readonly showLanguage: boolean;
	readonly className: string;
	readonly onOpen: (entry: CodexEntry) => void;
}) {
	if (!isLoading && (!entries || entries.length === 0)) {
		return null;
	}
	return (
		<section className={className} aria-labelledby={id}>
			<SectionEyebrow
				id={id}
				label={label}
				count={isLoading ? undefined : entries?.length}
			/>
			{isLoading ? (
				<LibrarySkeleton count={skeletonCount} label={skeletonLabel} />
			) : entries ? (
				<CodexEntryList
					entries={entries}
					onOpen={onOpen}
					dated={dated}
					showLanguage={showLanguage}
				/>
			) : null}
		</section>
	);
}

function LibrarySections({
	isPending,
	showShelfSkeleton,
	shelfLanguage,
	visibleStored,
	visibleShelf,
	fixtureEntries,
	onResetLanguage,
	onOpen,
}: {
	readonly isPending: boolean;
	readonly showShelfSkeleton: boolean;
	readonly shelfLanguage: ShelfLanguageFilter;
	readonly visibleStored: readonly CodexEntry[] | undefined;
	readonly visibleShelf: readonly CodexEntry[] | undefined;
	readonly fixtureEntries: readonly CodexEntry[] | undefined;
	readonly onResetLanguage: () => void;
	readonly onOpen: (entry: CodexEntry) => void;
}) {
	const idPrefix = useId();
	const storedTitleId = `${idPrefix}-stored-title`;
	const shelfTitleId = `${idPrefix}-shelf-title`;
	const showLanguageBadges = shelfLanguage === "all";
	const hasStored = (visibleStored?.length ?? 0) > 0;
	const hasShelf = (visibleShelf?.length ?? 0) > 0;
	const showStoredSection = isPending || hasStored;

	if (
		!isPending &&
		!showShelfSkeleton &&
		!showLanguageBadges &&
		!hasStored &&
		!hasShelf
	) {
		return (
			<div className="mt-10 flex flex-col items-start gap-2.5">
				<p className="text-sm text-ink-muted">
					No {LIBRARY_LANGUAGE_META[shelfLanguage].label} texts in
					your library yet.
				</p>
				<Button
					type="button"
					variant="outline"
					size="sm"
					onClick={onResetLanguage}
				>
					Show all languages
				</Button>
			</div>
		);
	}

	return (
		<>
			<LibraryListSection
				id={storedTitleId}
				label="Your texts"
				entries={visibleStored}
				isLoading={isPending}
				skeletonCount={3}
				skeletonLabel="Loading your texts"
				dated
				showLanguage={showLanguageBadges}
				className="mt-6 flex flex-col sm:mt-7"
				onOpen={onOpen}
			/>

			<LibraryListSection
				id={shelfTitleId}
				label="Starter shelf"
				entries={visibleShelf}
				isLoading={showShelfSkeleton}
				skeletonCount={2}
				skeletonLabel="Loading starter shelf"
				showLanguage={showLanguageBadges}
				className={`${showStoredSection ? "mt-8 sm:mt-10" : "mt-6 sm:mt-7"} flex flex-col`}
				onOpen={onOpen}
			/>

			{import.meta.env.DEV &&
			fixtureEntries &&
			fixtureEntries.length > 0 ? (
				<details className="group/fixtures mt-8 border-t border-hairline pt-4">
					<summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-md py-1 text-xs font-medium text-ink-muted transition-colors duration-150 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink [&::-webkit-details-marker]:hidden">
						<ChevronRightIcon
							className="size-3.5 text-ink-faint transition-transform duration-150 ease-out group-open/fixtures:rotate-90 rtl:-scale-x-100 motion-reduce:transition-none"
							aria-hidden="true"
						/>
						<span>E2E fixtures</span>
						<span className="font-mono text-[0.6875rem] text-ink-faint tabular-nums">
							({fixtureEntries.length})
						</span>
					</summary>
					<div className="mt-2">
						<CodexEntryList
							entries={fixtureEntries}
							onOpen={onOpen}
							dated
							showLanguage={showLanguageBadges}
						/>
					</div>
				</details>
			) : null}
		</>
	);
}

export function LibraryView() {
	const visitorId = useAnonymousVisitorId();
	const online = useOnlineStatus();
	const filterRadioName = useId();
	const { follow } = useWorkspaceInteraction();

	const [isAddScrollOpen, setIsAddScrollOpen] = useState(false);
	const [shelfLanguage, setShelfLanguage] =
		useState<ShelfLanguageFilter>("all");
	const [isSeedingShelf, setIsSeedingShelf] = useState(false);
	const [language, setLanguage] = useState<SupportedTargetLanguage>(
		SCROLL_TARGET_LANGUAGE,
	);
	const [sourceText, setSourceText] = useState("");
	const [interactionError, setInteractionError] = useState<string | null>(
		null,
	);

	const libraryQuery = useQuery(convexQuery(api.library.list, { visitorId }));
	const ensureStarterShelf = useMutation(api.starterShelf.ensureStarterShelf);
	const submitText = useTextOrLinkSubmission();
	const textFile = useTextFileSubmission(visitorId);
	const starterShelfTriggeredRef = useRef(false);
	const isSubmitting = submitText.isPending || textFile.isPending;

	const shelfEntries = libraryQuery.data?.filter(
		(entry) => entry.shelf === true && !entry.fixture,
	);
	const storedEntries = libraryQuery.data?.filter(
		(entry) => !entry.shelf && !entry.fixture,
	);
	const fixtureEntries = libraryQuery.data?.filter(
		(entry) => entry.fixture === true,
	);
	const hasShelfEntries =
		shelfEntries !== undefined && shelfEntries.length > 0;
	const needsStarterShelf =
		online &&
		libraryQuery.data !== undefined &&
		shelfEntries !== undefined &&
		shelfEntries.length < STARTER_SHELF_COUNT;

	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- triggers idempotent server-side starter Shelf seeding at most once per mount when online and starter items are missing
	useEffect(() => {
		if (starterShelfTriggeredRef.current || !needsStarterShelf) {
			return;
		}
		starterShelfTriggeredRef.current = true;
		setIsSeedingShelf(true);
		void ensureStarterShelf({})
			.catch(() => {
				// One-shot per mount: never retry-loop on failure.
			})
			.finally(() => {
				setIsSeedingShelf(false);
			});
	}, [ensureStarterShelf, needsStarterShelf]);

	// Paste-anywhere convenience: pasting text or a YouTube URL in Library opens the Add dialog pre-filled.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- subscribes window paste listener while Library is mounted to open Add dialog with pasted URL/text
	useEffect(() => {
		const onPaste = (event: ClipboardEvent) => {
			if (isAddScrollOpen || isEditableElement(event.target)) return;
			const pasted = event.clipboardData?.getData("text/plain")?.trim();
			if (!pasted) return;
			event.preventDefault();
			setInteractionError(null);
			if (shelfLanguage !== "all") setLanguage(shelfLanguage);
			setSourceText(pasted);
			setIsAddScrollOpen(true);
		};
		window.addEventListener("paste", onPaste);
		return () => window.removeEventListener("paste", onPaste);
	}, [isAddScrollOpen, shelfLanguage]);

	function handleOpenAddDialog(open: boolean) {
		setIsAddScrollOpen(open);
		if (open) {
			setInteractionError(null);
			if (shelfLanguage !== "all") {
				setLanguage(shelfLanguage);
			}
		}
	}

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setInteractionError(null);
		const normalized = sourceText.trim().normalize("NFC");
		if (!normalized) return;

		try {
			const result = await submitText.run({
				visitorId,
				inspectionVisitorId: import.meta.env.DEV
					? visitorId
					: undefined,
				language,
				submissionKey: submissionKeyFor(normalized, language),
				sourceText: normalized,
			});
			if (result.status === "Rejected") {
				setInteractionError(result.message);
				return;
			}
			if ("sectionId" in result) {
				follow({
					kind: "Section",
					sectionId: result.sectionId,
					title: result.title,
				});
			} else {
				follow({
					kind: "Scroll",
					scrollId: result.scrollId,
					title:
						result.title ?? scrollTitle({ sourceText: normalized }),
				});
			}
			setSourceText("");
			setIsAddScrollOpen(false);
		} catch (cause) {
			setInteractionError(visitorErrorMessage(cause));
		}
	}

	async function submitBookFile(file: File) {
		setInteractionError(null);
		const targetLang = shelfLanguage !== "all" ? shelfLanguage : language;
		try {
			const result = await textFile.run(file, targetLang);
			if (result.status === "Rejected") {
				setInteractionError(result.message);
				setIsAddScrollOpen(true);
				return;
			}
			follow({
				kind: "Section",
				sectionId: result.sectionId,
				title: result.title,
			});
			setIsAddScrollOpen(false);
		} catch (cause) {
			setInteractionError(visitorErrorMessage(cause));
			setIsAddScrollOpen(true);
		}
	}

	const isDragOver = useFileDropOverlay((file) => void submitBookFile(file));

	const filterByLang = (list: readonly CodexEntry[] | undefined) =>
		list?.filter(
			(entry) =>
				shelfLanguage === "all" || entry.language === shelfLanguage,
		);

	const visibleStored = filterByLang(storedEntries);
	const visibleShelf = filterByLang(shelfEntries);
	const showShelfSkeleton =
		online &&
		(libraryQuery.isPending || (isSeedingShelf && !hasShelfEntries));
	const queryError = libraryQuery.error
		? visitorErrorMessage(libraryQuery.error)
		: null;
	const dialogError = interactionError ?? queryError;

	return (
		<div className="relative flex h-full min-h-0 flex-col bg-paper text-ink">
			<Dialog open={isAddScrollOpen} onOpenChange={handleOpenAddDialog}>
				<div
					data-scroller=""
					className="min-h-0 flex-1 overflow-y-auto overscroll-contain pt-4 sm:pt-10"
					style={{
						paddingBlockEnd:
							"calc(4rem + var(--safe-area-bottom, 0px))",
					}}
				>
					<div
						className="mx-auto flex w-full flex-col"
						style={GROUND_COLUMN_STYLE}
					>
						<header className="flex items-center justify-between gap-4">
							<h1 className="text-[1.625rem] leading-[1.15] font-semibold tracking-[-0.025em] text-ink text-balance sm:text-[1.75rem]">
								Library
							</h1>
							<DialogTrigger
								render={
									<Button
										variant="default"
										size="sm"
										className="relative h-8 rounded-lg px-3 text-[0.8125rem] font-medium shadow-xs [@media(pointer:coarse)]:before:absolute [@media(pointer:coarse)]:before:-inset-x-1 [@media(pointer:coarse)]:before:-inset-y-1.5 [@media(pointer:coarse)]:before:content-['']"
									/>
								}
							>
								<PlusIcon
									data-icon="inline-start"
									className="relative size-3.5 stroke-[2.25]"
									aria-hidden="true"
								/>
								<span className="relative">
									Add
									<span className="sr-only sm:not-sr-only">
										{" "}
										a text
									</span>
								</span>
							</DialogTrigger>
						</header>

						<LanguageFilterTabs
							name={filterRadioName}
							value={shelfLanguage}
							onChange={setShelfLanguage}
						/>

						{queryError ? (
							<p
								role="alert"
								className="mt-5 rounded-lg border border-destructive/25 bg-destructive/8 px-3.5 py-2.5 text-xs text-destructive"
							>
								{queryError}
							</p>
						) : null}

						<LibrarySections
							isPending={libraryQuery.isPending}
							showShelfSkeleton={showShelfSkeleton}
							shelfLanguage={shelfLanguage}
							visibleStored={visibleStored}
							visibleShelf={visibleShelf}
							fixtureEntries={fixtureEntries}
							onResetLanguage={() => setShelfLanguage("all")}
							onOpen={(entry) => follow(entryTarget(entry))}
						/>
					</div>
				</div>

				<AddTextDialogContent
					language={language}
					sourceText={sourceText}
					isSubmitting={isSubmitting}
					isTextPending={submitText.isPending}
					isFilePending={textFile.isPending}
					error={dialogError}
					onLanguageChange={setLanguage}
					onSourceTextChange={setSourceText}
					onSubmit={(event) => void handleSubmit(event)}
					onFileSelected={(file) => void submitBookFile(file)}
				/>
			</Dialog>

			{isDragOver ? (
				<div
					aria-hidden="true"
					className="pointer-events-none fixed inset-0 z-40 grid place-items-center bg-paper/80 backdrop-blur-xs"
				>
					<div className="rounded-xl border border-dashed border-link/50 bg-popover px-6 py-5 text-center shadow-[var(--shadow-gloss)]">
						<p className="text-sm font-medium text-ink">
							Drop .txt or .epub to add
						</p>
						<p className="mt-1 text-xs text-ink-muted">
							{
								LIBRARY_LANGUAGE_META[
									shelfLanguage !== "all"
										? shelfLanguage
										: language
								].label
							}
						</p>
					</div>
				</div>
			) : null}
		</div>
	);
}

function LanguageFilterTabs({
	name,
	value,
	onChange,
}: {
	readonly name: string;
	readonly value: ShelfLanguageFilter;
	readonly onChange: (next: ShelfLanguageFilter) => void;
}) {
	return (
		<fieldset className="mt-3 flex items-center gap-5 border-b border-hairline sm:mt-4">
			<legend className="sr-only">Filter Library by language</legend>
			{SHELF_FILTER_OPTIONS.map((option) => {
				const selected = value === option.value;
				return (
					<label
						key={option.value}
						className={`relative -mb-px inline-flex h-9 cursor-pointer touch-manipulation items-center border-b-[1.5px] text-[0.8125rem] transition-[color,border-color] duration-150 ease-out select-none before:absolute before:-inset-x-2 before:-inset-y-1 before:content-[''] has-[:focus-visible]:rounded-xs has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-link/50 motion-reduce:transition-none ${
							selected
								? "border-ink font-medium text-ink"
								: "border-transparent font-normal text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
						}`}
					>
						<input
							type="radio"
							name={name}
							value={option.value}
							checked={selected}
							onChange={() => onChange(option.value)}
							className="sr-only"
						/>
						<span className="relative">{option.label}</span>
					</label>
				);
			})}
		</fieldset>
	);
}

function SectionEyebrow({
	id,
	label,
	count,
}: {
	readonly id: string;
	readonly label: string;
	readonly count?: number;
}) {
	return (
		<div className="mb-1 flex items-baseline justify-between gap-3">
			<h2
				id={id}
				className="text-[0.6875rem] font-semibold tracking-[0.08em] text-ink-faint uppercase select-none"
			>
				{label}
			</h2>
			{count !== undefined ? (
				<span className="font-mono text-[0.6875rem] text-ink-faint tabular-nums">
					{count}
				</span>
			) : null}
		</div>
	);
}

function LibrarySkeleton({
	count = 4,
	label = "Loading texts",
}: {
	readonly count?: number;
	readonly label?: string;
}) {
	return (
		<div
			className="divide-y divide-hairline"
			role="status"
			aria-label={label}
		>
			{Array.from({ length: count }, (_, index) => (
				<div key={index} className="flex flex-col gap-2 py-3.5">
					<Skeleton className="h-4 w-3/5 rounded-xs" />
					<Skeleton className="h-3 w-2/5 rounded-xs" />
				</div>
			))}
		</div>
	);
}
