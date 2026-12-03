import { convexQuery } from "@convex-dev/react-query";
import { useQuery } from "@tanstack/react-query";
import { useMutation } from "convex/react";
import {
	Badge,
	Button,
	Card,
	CardContent,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
	Field,
	FieldError,
	FieldGroup,
	FieldLabel,
	FieldTitle,
	Skeleton,
	Textarea,
} from "lego";
import {
	BookOpenIcon,
	ChevronRightIcon,
	FileTextIcon,
	FolderIcon,
	LibraryIcon,
	PlusIcon,
} from "lucide-react";
import {
	type ChangeEvent,
	type FormEvent,
	type KeyboardEvent,
	useEffect,
	useId,
	useRef,
	useState,
} from "react";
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

const LANGUAGE_META: Readonly<
	Record<
		SupportedTargetLanguage,
		{ readonly label: string; readonly exampleText: string }
	>
> = {
	de: {
		label: "German",
		exampleText:
			"Die Banken sind geöffnet. Morgen bleiben sie geschlossen.",
	},
	nl: {
		label: "Dutch",
		exampleText:
			"Wij hebben op de trein gewacht. Zij herinnert zich het oude huis.",
	},
};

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
		label: LANGUAGE_META[code].label,
	})),
];

export function LibraryView() {
	const visitorId = useAnonymousVisitorId();
	const online = useOnlineStatus();
	const idPrefix = useId();
	const storedTitleId = `${idPrefix}-stored-title`;
	const formId = `${idPrefix}-text-submission`;
	const languageLabelId = `${idPrefix}-language-label`;
	const sourceTextId = `${idPrefix}-source-text`;
	const textFileId = `${idPrefix}-text-file`;
	const { follow } = useWorkspaceInteraction();
	const [isAddScrollOpen, setIsAddScrollOpen] = useState(false);
	const [shelfLanguage, setShelfLanguage] =
		useState<ShelfLanguageFilter>("all");
	const [isSeedingShelf, setIsSeedingShelf] = useState(false);
	const [language, setLanguage] = useState<SupportedTargetLanguage>(
		SCROLL_TARGET_LANGUAGE,
	);
	const [sourceText, setSourceText] = useState(
		LANGUAGE_META[SCROLL_TARGET_LANGUAGE].exampleText,
	);
	const [interactionError, setInteractionError] = useState<string | null>(
		null,
	);
	const libraryQuery = useQuery(convexQuery(api.library.list, { visitorId }));
	const ensureStarterShelf = useMutation(api.starterShelf.ensureStarterShelf);
	const submitText = useTextOrLinkSubmission();
	const textFile = useTextFileSubmission(visitorId);
	const fileInput = useRef<HTMLInputElement>(null);
	const starterShelfTriggeredRef = useRef(false);
	const languageRadioRefs = useRef<
		Partial<Record<SupportedTargetLanguage, HTMLButtonElement | null>>
	>({});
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

	function selectLanguage(next: SupportedTargetLanguage) {
		if (next === language) return;
		const previousExample = LANGUAGE_META[language].exampleText;
		setLanguage(next);
		if (sourceText.trim().length === 0 || sourceText === previousExample) {
			setSourceText(LANGUAGE_META[next].exampleText);
		}
	}

	function handleLanguageKeyDown(
		event: KeyboardEvent<HTMLButtonElement>,
		index: number,
	) {
		const count = SUPPORTED_TARGET_LANGUAGE_VALUES.length;
		let nextIndex: number | null = null;
		if (event.key === "ArrowRight" || event.key === "ArrowDown") {
			nextIndex = (index + 1) % count;
		} else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
			nextIndex = (index - 1 + count) % count;
		}
		if (nextIndex === null) return;
		const nextLanguage = SUPPORTED_TARGET_LANGUAGE_VALUES[nextIndex];
		if (!nextLanguage) return;
		event.preventDefault();
		selectLanguage(nextLanguage);
		languageRadioRefs.current[nextLanguage]?.focus();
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
			setIsAddScrollOpen(false);
		} catch (cause) {
			setInteractionError(visitorErrorMessage(cause));
		}
	}

	/* a .txt or .epub book opens its Codex once intake has written it */
	async function handleFile(event: ChangeEvent<HTMLInputElement>) {
		const file = event.target.files?.[0];
		event.target.value = "";
		if (!file) return;
		setInteractionError(null);
		try {
			const result = await textFile.run(file, language);
			if (result.status === "Rejected") {
				setInteractionError(result.message);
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
		}
	}

	const showShelfSkeleton =
		online &&
		(libraryQuery.isPending || (isSeedingShelf && !hasShelfEntries));

	/* a Section opens its Codex, a Scroll the reader */
	function openEntry(entry: CodexEntry) {
		follow(entryTarget(entry));
	}

	const error =
		interactionError ??
		(libraryQuery.error ? visitorErrorMessage(libraryQuery.error) : null);

	return (
		<div className="relative flex h-full min-h-0 flex-col bg-muted/30">
			<div className="min-h-0 flex-1 overflow-y-auto py-8 pb-24 sm:py-12 sm:pb-24">
				<div
					className="mx-auto flex w-full flex-col gap-6"
					style={GROUND_COLUMN_STYLE}
				>
					<header>
						<h1 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
							Library
						</h1>
					</header>

					<ShelfSection
						entries={shelfEntries}
						language={shelfLanguage}
						onLanguageChange={setShelfLanguage}
						loading={showShelfSkeleton}
						onOpen={openEntry}
					/>

					<section
						className="flex flex-col gap-3"
						aria-labelledby={storedTitleId}
					>
						<div className="flex items-center justify-between gap-4">
							<h2
								id={storedTitleId}
								className="text-lg font-semibold text-balance"
							>
								Stored texts
							</h2>
							{storedEntries ? (
								<Badge variant="secondary">
									{storedEntries.length}
								</Badge>
							) : null}
						</div>

						{libraryQuery.isPending ? (
							<LibrarySkeleton />
						) : storedEntries && storedEntries.length > 0 ? (
							<CodexEntryList
								entries={storedEntries}
								onOpen={openEntry}
								dated
							/>
						) : (
							<Card size="sm">
								<CardContent className="flex items-center gap-3 py-3 text-ink-muted">
									<LibraryIcon
										className="size-5"
										strokeWidth={1.5}
									/>
									<p className="text-pretty">
										No stored texts yet. Add one with the
										plus button.
									</p>
								</CardContent>
							</Card>
						)}
					</section>

					{fixtureEntries && fixtureEntries.length > 0 ? (
						<details className="group/fixtures">
							<summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-md select-none focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
								<span className="flex items-center gap-2">
									<ChevronRightIcon
										className="size-4 text-ink-muted transition-transform group-open/fixtures:rotate-90 rtl:-scale-x-100"
										aria-hidden="true"
									/>
									<FolderIcon
										className="size-4 text-ink-muted"
										aria-hidden="true"
									/>
									<span className="text-lg font-semibold text-balance">
										E2E fixtures
									</span>
								</span>
								<Badge variant="secondary">
									{fixtureEntries.length}
								</Badge>
							</summary>
							<div className="pt-3">
								<CodexEntryList
									entries={fixtureEntries}
									onOpen={openEntry}
									dated
								/>
							</div>
						</details>
					) : null}
				</div>
			</div>

			<Dialog open={isAddScrollOpen} onOpenChange={setIsAddScrollOpen}>
				<DialogTrigger
					render={
						<Button
							size="icon-lg"
							className="absolute end-4 bottom-6 z-10 size-14 rounded-full shadow-lg ring-1 ring-foreground/10 sm:end-6"
						/>
					}
				>
					<PlusIcon className="size-6" aria-hidden="true" />
					<span className="sr-only">Add a text</span>
				</DialogTrigger>
				<DialogContent className="sm:max-w-3xl">
					<DialogHeader>
						<DialogTitle>Add a text</DialogTitle>
						<DialogDescription>
							Paste {LANGUAGE_META[language].label} prose, lyrics,
							a book excerpt, or a link to an article, or add a
							whole book as a .txt or .epub file. Pasted text is
							split into sentences before analysis.
						</DialogDescription>
					</DialogHeader>
					<form
						id={formId}
						className="flex flex-col gap-4"
						aria-label="Add text to library"
						onSubmit={(event) => void handleSubmit(event)}
					>
						<FieldGroup>
							<Field data-disabled={isSubmitting || undefined}>
								<FieldTitle id={languageLabelId}>
									Language
								</FieldTitle>
								<div
									role="radiogroup"
									aria-labelledby={languageLabelId}
									className="inline-flex w-fit gap-1.5"
								>
									{SUPPORTED_TARGET_LANGUAGE_VALUES.map(
										(option, index) => {
											const selected =
												language === option;
											return (
												<Button
													key={option}
													ref={(node) => {
														languageRadioRefs.current[
															option
														] = node;
													}}
													type="button"
													role="radio"
													aria-checked={selected}
													tabIndex={selected ? 0 : -1}
													variant={
														selected
															? "default"
															: "outline"
													}
													size="sm"
													disabled={isSubmitting}
													onClick={() =>
														selectLanguage(option)
													}
													onKeyDown={(event) =>
														handleLanguageKeyDown(
															event,
															index,
														)
													}
												>
													{
														LANGUAGE_META[option]
															.label
													}
												</Button>
											);
										},
									)}
								</div>
							</Field>
							<Field data-disabled={isSubmitting || undefined}>
								<FieldLabel htmlFor={sourceTextId}>
									{LANGUAGE_META[language].label} text, or a
									link to an article
								</FieldLabel>
								<Textarea
									id={sourceTextId}
									name="text"
									dir="auto"
									className="min-h-36 max-h-[40vh] resize-y"
									value={sourceText}
									onChange={(event) =>
										setSourceText(event.target.value)
									}
									disabled={isSubmitting}
								/>
							</Field>
							<Field data-disabled={isSubmitting || undefined}>
								<FieldLabel htmlFor={textFileId}>
									Or a .txt (up to 16 MB) or .epub (up to 50
									MB) file
								</FieldLabel>
								<input
									ref={fileInput}
									id={textFileId}
									name="file"
									type="file"
									accept=".txt,.epub,text/plain,application/epub+zip"
									className="sr-only"
									disabled={isSubmitting}
									onChange={(event) => void handleFile(event)}
								/>
								<Button
									type="button"
									variant="outline"
									className="self-start"
									disabled={isSubmitting}
									onClick={() => fileInput.current?.click()}
								>
									<FileTextIcon data-icon="inline-start" />
									{textFile.isPending
										? "Adding the file…"
										: "Choose a file"}
								</Button>
							</Field>
						</FieldGroup>
						{error ? <FieldError>{error}</FieldError> : null}
						<DialogFooter>
							<Button
								type="submit"
								disabled={
									isSubmitting ||
									sourceText.trim().length === 0
								}
							>
								<BookOpenIcon data-icon="inline-start" />
								{submitText.isPending
									? "Analyzing…"
									: "Analyze text"}
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>
		</div>
	);
}

function ShelfSection({
	entries,
	language,
	onLanguageChange,
	loading,
	onOpen,
}: {
	readonly entries: readonly CodexEntry[] | undefined;
	readonly language: ShelfLanguageFilter;
	readonly onLanguageChange: (language: ShelfLanguageFilter) => void;
	readonly loading: boolean;
	readonly onOpen: (entry: CodexEntry) => void;
}) {
	const idPrefix = useId();
	const shelfTitleId = `${idPrefix}-shelf-title`;
	const shelfLanguageName = `${idPrefix}-shelf-language`;
	const visibleEntries = entries?.filter(
		(entry) => language === "all" || entry.language === language,
	);
	const hasAnyEntries = entries !== undefined && entries.length > 0;

	return (
		<section className="flex flex-col gap-3" aria-labelledby={shelfTitleId}>
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="flex items-center gap-2.5">
					<h2
						id={shelfTitleId}
						className="text-lg font-semibold text-balance"
					>
						Shelf
					</h2>
					{visibleEntries ? (
						<Badge variant="secondary">
							{visibleEntries.length}
						</Badge>
					) : null}
				</div>
				<fieldset className="inline-flex w-fit flex-wrap items-center gap-1 rounded-full border-0 bg-card p-1 ring-1 ring-foreground/10">
					<legend className="sr-only">
						Filter Shelf by language
					</legend>
					{SHELF_FILTER_OPTIONS.map((option) => {
						const selected = language === option.value;
						return (
							<label
								key={option.value}
								className={`inline-flex min-h-8 cursor-pointer touch-manipulation items-center rounded-full px-3 text-xs font-medium transition-[background-color,color,scale] duration-150 ease-out select-none has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50 active:scale-[0.97] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11 ${
									selected
										? "bg-primary text-primary-foreground shadow-xs"
										: "text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted/70 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
								}`}
							>
								<input
									type="radio"
									name={shelfLanguageName}
									value={option.value}
									checked={selected}
									onChange={() =>
										onLanguageChange(option.value)
									}
									className="sr-only"
								/>
								<span>{option.label}</span>
							</label>
						);
					})}
				</fieldset>
			</div>
			<p className="text-sm text-ink-muted text-pretty">
				Curated German and Dutch classics, ready to read.
			</p>

			{loading ? (
				<LibrarySkeleton count={2} label="Loading Shelf texts" />
			) : visibleEntries && visibleEntries.length > 0 ? (
				<CodexEntryList entries={visibleEntries} onOpen={onOpen} />
			) : (
				<Card size="sm">
					<CardContent className="flex items-center gap-3 py-3 text-ink-muted">
						<BookOpenIcon
							className="size-5 shrink-0"
							strokeWidth={1.5}
							aria-hidden="true"
						/>
						<p className="text-pretty">
							{hasAnyEntries
								? "No Shelf texts in this language yet."
								: "Starter texts will appear here once connected."}
						</p>
					</CardContent>
				</Card>
			)}
		</section>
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
		<div className="grid gap-3" role="status" aria-label={label}>
			{Array.from({ length: count }, (_, index) => (
				<Card key={index} size="sm">
					<CardContent className="flex flex-col gap-3">
						<Skeleton className="h-5 w-4/5" />
						<Skeleton className="h-4 w-2/5" />
					</CardContent>
				</Card>
			))}
		</div>
	);
}

function submissionKeyFor(
	sourceText: string,
	language: SupportedTargetLanguage = SCROLL_TARGET_LANGUAGE,
): string {
	const normalized = sourceText.trim().normalize("NFC");
	return language === SCROLL_TARGET_LANGUAGE
		? `text:v1:${normalized}`
		: `text:v1:${language}:${normalized}`;
}
