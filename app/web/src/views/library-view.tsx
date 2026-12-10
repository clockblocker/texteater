import { convexQuery } from "@convex-dev/react-query";
import { useAtomSet } from "@effect/atom-react";
import { useQuery } from "@tanstack/react-query";
import { useMutation } from "convex/react";
import { Button, Dialog, DialogTrigger } from "lego";
import { PlusIcon, SearchIcon } from "lucide-react";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { useAnonymousVisitorId } from "@/hooks/use-anonymous-visitor";
import { useTextFileSubmission } from "@/hooks/use-text-file-submission";
import { useTextOrLinkSubmission } from "@/hooks/use-text-or-link-submission";
import { useOnlineStatus } from "@/lib/offline-reading-cache";
import { visitorErrorMessage } from "@/lib/visitor-error";
import { GROUND_COLUMN_STYLE } from "@/workspace/compass/pane-chrome";
import { useWorkspaceInteraction } from "@/workspace/workspace-controller";
import { quickFindOpenAtom } from "@/workspace/workspace-shell-atoms";
import { api } from "../../convex/_generated/api";
import { scrollTitle } from "../../shared/scroll-title";
import {
	SCROLL_TARGET_LANGUAGE,
	type SupportedTargetLanguage,
} from "../../shared/supported-target-language";
import { entryTarget } from "./codex-entries";
import {
	AddTextDialogContent,
	LIBRARY_LANGUAGE_META,
	submissionKeyFor,
} from "./library-add-dialog";
import {
	LibraryFilterStrip,
	LibrarySections,
	matchesLibraryFilter,
	type ShelfLanguageFilter,
	type ShelfStatusFilter,
} from "./library-sections";

/** Number of curated starter Shelf works seeded by `api.starterShelf.ensureStarterShelf`. */
export const STARTER_SHELF_COUNT = 4;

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

export function LibraryView() {
	const visitorId = useAnonymousVisitorId();
	const online = useOnlineStatus();
	const filterRadioPrefix = useId();
	const { follow } = useWorkspaceInteraction();
	const setQuickFind = useAtomSet(quickFindOpenAtom);

	const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
	const [shelfLanguage, setShelfLanguage] =
		useState<ShelfLanguageFilter>("all");
	const [statusFilter, setStatusFilter] = useState<ShelfStatusFilter>("all");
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

	// Paste-anywhere convenience: pasting text or an article link in Library opens the Add dialog pre-filled.
	// oxlint-disable-next-line textfresser/no-unreasoned-state-sync -- subscribes window paste listener while Library is mounted to open Add dialog with pasted URL/text
	useEffect(() => {
		const onPaste = (event: ClipboardEvent) => {
			if (isAddDialogOpen || isEditableElement(event.target)) return;
			const pasted = event.clipboardData?.getData("text/plain")?.trim();
			if (!pasted) return;
			event.preventDefault();
			setInteractionError(null);
			if (shelfLanguage !== "all") setLanguage(shelfLanguage);
			setSourceText(pasted);
			setIsAddDialogOpen(true);
		};
		window.addEventListener("paste", onPaste);
		return () => window.removeEventListener("paste", onPaste);
	}, [isAddDialogOpen, shelfLanguage]);

	function handleOpenAddDialog(open: boolean) {
		setIsAddDialogOpen(open);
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
			follow({
				kind: "Scroll",
				scrollId: result.scrollId,
				title: result.title ?? scrollTitle({ sourceText: normalized }),
			});
			setSourceText("");
			setIsAddDialogOpen(false);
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
				setIsAddDialogOpen(true);
				return;
			}
			follow({
				kind: "Section",
				sectionId: result.sectionId,
				title: result.title,
			});
			setIsAddDialogOpen(false);
		} catch (cause) {
			setInteractionError(visitorErrorMessage(cause));
			setIsAddDialogOpen(true);
		}
	}

	const isDragOver = useFileDropOverlay((file) => void submitBookFile(file));

	const visibleStored = storedEntries?.filter((entry) =>
		matchesLibraryFilter(entry, shelfLanguage, statusFilter),
	);
	const visibleShelf = shelfEntries?.filter((entry) =>
		matchesLibraryFilter(entry, shelfLanguage, statusFilter),
	);
	const showShelfSkeleton =
		online &&
		(libraryQuery.isPending || (isSeedingShelf && !hasShelfEntries));
	const queryError = libraryQuery.error
		? visitorErrorMessage(libraryQuery.error)
		: null;
	const dialogError = interactionError ?? queryError;

	return (
		<div className="relative flex h-full min-h-0 flex-col bg-paper text-ink">
			<Dialog open={isAddDialogOpen} onOpenChange={handleOpenAddDialog}>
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
						<header className="flex items-center justify-between gap-3">
							<h1 className="text-[1.625rem] leading-[1.15] font-semibold tracking-[-0.025em] text-ink text-balance sm:text-[1.75rem]">
								Library
							</h1>
							<div className="flex items-center gap-2">
								<button
									type="button"
									aria-label="Quick find"
									title="Quick find (⌘K)"
									onClick={() => setQuickFind("global")}
									className="inline-flex h-8 cursor-pointer touch-manipulation items-center gap-1.5 rounded-lg border border-hairline bg-popover/70 px-2.5 text-xs font-medium text-ink-muted transition-[background-color,color,border-color,scale] duration-150 ease-out select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:border-line [@media(hover:hover)_and_(pointer:fine)]:hover:bg-surface-hover [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
								>
									<SearchIcon
										className="size-3.5 shrink-0 stroke-[1.75]"
										aria-hidden="true"
									/>
									<span className="hidden sm:inline">
										Find
									</span>
									<kbd className="hidden rounded border border-hairline bg-paper px-1 py-0.5 font-mono text-[0.625rem] leading-none text-ink-faint sm:inline-block">
										⌘K
									</kbd>
								</button>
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
							</div>
						</header>

						<LibraryFilterStrip
							languageName={`${filterRadioPrefix}-lang`}
							statusName={`${filterRadioPrefix}-status`}
							shelfLanguage={shelfLanguage}
							statusFilter={statusFilter}
							onLanguageChange={setShelfLanguage}
							onStatusChange={setStatusFilter}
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
							statusFilter={statusFilter}
							visibleStored={visibleStored}
							visibleShelf={visibleShelf}
							fixtureEntries={fixtureEntries}
							onResetFilters={() => {
								setShelfLanguage("all");
								setStatusFilter("all");
							}}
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
					className="pointer-events-none fixed inset-0 z-40 grid place-items-center bg-paper/80 opacity-100 backdrop-blur-xs transition-opacity duration-150 ease-out starting:opacity-0"
				>
					<div className="scale-100 rounded-xl border border-dashed border-link/50 bg-popover px-6 py-5 text-center opacity-100 shadow-[var(--shadow-popover)] transition-[opacity,scale] duration-150 ease-out starting:opacity-0 motion-safe:starting:scale-[0.96]">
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
