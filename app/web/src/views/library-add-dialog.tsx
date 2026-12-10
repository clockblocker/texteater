import {
	Button,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	Field,
	FieldError,
	FieldGroup,
	FieldLabel,
	Textarea,
} from "lego";
import {
	BookOpenIcon,
	ExternalLinkIcon,
	FileTextIcon,
	GlobeIcon,
	UploadIcon,
} from "lucide-react";
import {
	type ChangeEvent,
	type DragEvent,
	type FormEvent,
	useId,
	useRef,
	useState,
} from "react";
import { submittedLink } from "../../shared/submitted-link";
import {
	SCROLL_TARGET_LANGUAGE,
	SUPPORTED_TARGET_LANGUAGE_VALUES,
	type SupportedTargetLanguage,
} from "../../shared/supported-target-language";
import {
	extractYoutubeVideoId,
	youtubeThumbnailUrl,
	youtubeWatchUrl,
} from "../../shared/youtube";

type AddInputMode = "text" | "file";

const INPUT_MODE_TABS: readonly {
	readonly value: AddInputMode;
	readonly label: string;
}[] = [
	{ value: "text", label: "Text or link" },
	{ value: "file", label: "Book file" },
];

export const LIBRARY_LANGUAGE_META: Readonly<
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

function linkHost(raw: string): string | null {
	const href = submittedLink(raw);
	if (!href) return null;
	try {
		return new URL(href).hostname.replace(/^www\./u, "") || null;
	} catch {
		return null;
	}
}

export function submissionKeyFor(
	sourceText: string,
	language: SupportedTargetLanguage = SCROLL_TARGET_LANGUAGE,
): string {
	const normalized = sourceText.trim().normalize("NFC");
	return language === SCROLL_TARGET_LANGUAGE
		? `text:${normalized}`
		: `text:${language}:${normalized}`;
}

function LanguageSegmentControl({
	name,
	language,
	disabled,
	onChange,
}: {
	readonly name: string;
	readonly language: SupportedTargetLanguage;
	readonly disabled: boolean;
	readonly onChange: (next: SupportedTargetLanguage) => void;
}) {
	return (
		<fieldset className="inline-flex items-center gap-0.5 rounded-lg bg-raised/60 p-0.5 ring-1 ring-hairline">
			<legend className="sr-only">Language</legend>
			{SUPPORTED_TARGET_LANGUAGE_VALUES.map((option) => {
				const selected = language === option;
				return (
					<label
						key={option}
						className={`inline-flex h-7 cursor-pointer touch-manipulation items-center rounded-[6px] px-2.5 text-xs transition-[background-color,color,box-shadow,scale] duration-150 ease-out select-none active:scale-[0.97] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-link/50 has-[:disabled]:opacity-50 ${
							selected
								? "bg-popover font-medium text-ink shadow-xs ring-1 ring-hairline"
								: "text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
						}`}
					>
						<input
							type="radio"
							name={name}
							value={option}
							checked={selected}
							disabled={disabled}
							onChange={() => onChange(option)}
							className="sr-only"
						/>
						<span>{LIBRARY_LANGUAGE_META[option].label}</span>
					</label>
				);
			})}
		</fieldset>
	);
}

function FileImportPanel({
	textFileId,
	isSubmitting,
	isFilePending,
	onChooseFile,
	onDropFile,
}: {
	readonly textFileId: string;
	readonly isSubmitting: boolean;
	readonly isFilePending: boolean;
	readonly onChooseFile: () => void;
	readonly onDropFile: (file: File) => void;
}) {
	const [isDropActive, setIsDropActive] = useState(false);

	function handleDragOver(event: DragEvent<HTMLFieldSetElement>) {
		if (!event.dataTransfer.types.includes("Files")) return;
		event.preventDefault();
		setIsDropActive(true);
	}

	function handleDrop(event: DragEvent<HTMLFieldSetElement>) {
		event.preventDefault();
		setIsDropActive(false);
		if (isSubmitting) return;
		const file = event.dataTransfer.files?.[0];
		if (file) onDropFile(file);
	}

	return (
		<Field data-disabled={isSubmitting || undefined}>
			<FieldLabel htmlFor={textFileId} className="sr-only">
				Upload a .txt or .epub book
			</FieldLabel>
			<fieldset
				disabled={isSubmitting}
				onDragOver={handleDragOver}
				onDragLeave={() => setIsDropActive(false)}
				onDrop={handleDrop}
				className={`flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-5 py-8 text-center transition-[background-color,border-color] duration-150 ease-out ${
					isDropActive
						? "border-primary/60 bg-surface-selected/40"
						: "border-line/85 bg-paper/55"
				}`}
			>
				<legend className="sr-only">Book file drop zone</legend>
				<span
					aria-hidden="true"
					className="grid size-9 place-items-center rounded-lg bg-raised/75 text-ink-muted ring-1 ring-hairline"
				>
					<UploadIcon className="size-4 stroke-[1.75]" />
				</span>
				<div className="space-y-1">
					<p className="text-sm font-medium text-ink">
						Drop a .txt or .epub book here
					</p>
					<p className="text-xs text-ink-muted">
						Supports plain text up to 16 MB and EPUB books up to 50
						MB.
					</p>
				</div>
				<Button
					type="button"
					variant="outline"
					size="sm"
					disabled={isSubmitting}
					onClick={onChooseFile}
					className="mt-1"
				>
					<FileTextIcon data-icon="inline-start" />
					{isFilePending ? "Adding…" : "Choose a file"}
				</Button>
			</fieldset>
		</Field>
	);
}

export function AddTextDialogContent({
	language,
	sourceText,
	isSubmitting,
	isTextPending,
	isFilePending,
	error,
	onLanguageChange,
	onSourceTextChange,
	onSubmit,
	onFileSelected,
}: {
	readonly language: SupportedTargetLanguage;
	readonly sourceText: string;
	readonly isSubmitting: boolean;
	readonly isTextPending: boolean;
	readonly isFilePending: boolean;
	readonly error: string | null;
	readonly onLanguageChange: (next: SupportedTargetLanguage) => void;
	readonly onSourceTextChange: (next: string) => void;
	readonly onSubmit: (event: FormEvent<HTMLFormElement>) => void;
	readonly onFileSelected: (file: File) => void;
}) {
	const idPrefix = useId();
	const formId = `${idPrefix}-text-submission`;
	const languageRadioName = `${idPrefix}-language-radio`;
	const sourceTextId = `${idPrefix}-source-text`;
	const textFileId = `${idPrefix}-text-file`;
	const fileInputRef = useRef<HTMLInputElement>(null);
	const [inputMode, setInputMode] = useState<AddInputMode>("text");

	const youtubeVideoId = extractYoutubeVideoId(sourceText);
	const articleHost = youtubeVideoId ? null : linkHost(sourceText);

	function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
		const file = event.target.files?.[0];
		event.target.value = "";
		if (file) onFileSelected(file);
	}

	return (
		<DialogContent className="gap-5 border border-hairline bg-popover p-5 shadow-[var(--shadow-popover)] ring-0 sm:max-w-xl">
			<DialogHeader className="gap-1.5">
				<DialogTitle className="text-base font-semibold tracking-[-0.015em] text-ink">
					Add a text
				</DialogTitle>
				<DialogDescription className="text-xs leading-relaxed text-ink-muted">
					Paste prose or an article link, or import a .txt or .epub
					book. Use Textfresser Clipper for YouTube videos.
				</DialogDescription>
			</DialogHeader>
			<form id={formId} className="grid gap-4" onSubmit={onSubmit}>
				<input
					ref={fileInputRef}
					id={textFileId}
					name="file"
					type="file"
					accept=".txt,.epub,text/plain,application/epub+zip"
					className="sr-only"
					disabled={isSubmitting}
					onChange={handleFileChange}
				/>

				<div className="flex flex-wrap items-center justify-between gap-2.5">
					<div
						role="tablist"
						aria-label="Input method"
						className="inline-flex items-center gap-0.5 rounded-lg bg-raised/60 p-0.5 ring-1 ring-hairline"
					>
						{INPUT_MODE_TABS.map((tab) => {
							const selected = inputMode === tab.value;
							return (
								<button
									key={tab.value}
									type="button"
									role="tab"
									aria-selected={selected}
									disabled={isSubmitting}
									onClick={() => setInputMode(tab.value)}
									className={`inline-flex h-7 cursor-pointer touch-manipulation items-center rounded-[6px] px-2.5 text-xs transition-[background-color,color,box-shadow,scale] duration-150 ease-out select-none active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 disabled:opacity-50 ${
										selected
											? "bg-popover font-medium text-ink shadow-xs ring-1 ring-hairline"
											: "text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
									}`}
								>
									{tab.label}
								</button>
							);
						})}
					</div>

					<LanguageSegmentControl
						name={languageRadioName}
						language={language}
						disabled={isSubmitting}
						onChange={onLanguageChange}
					/>
				</div>

				<FieldGroup className="gap-4">
					{inputMode === "text" ? (
						<Field data-disabled={isSubmitting || undefined}>
							<div className="flex items-baseline justify-between gap-2">
								<FieldLabel
									htmlFor={sourceTextId}
									className="text-xs font-medium text-ink-soft"
								>
									{LIBRARY_LANGUAGE_META[language].label} text
									or article link
								</FieldLabel>
								{sourceText.trim().length === 0 ? (
									<button
										type="button"
										disabled={isSubmitting}
										onClick={() =>
											onSourceTextChange(
												LIBRARY_LANGUAGE_META[language]
													.exampleText,
											)
										}
										className="shrink-0 cursor-pointer rounded-xs text-xs text-ink-muted transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link/50 disabled:opacity-50 [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
									>
										Use example
									</button>
								) : null}
							</div>
							<Textarea
								id={sourceTextId}
								name="text"
								dir="auto"
								autoFocus
								placeholder={
									LIBRARY_LANGUAGE_META[language].exampleText
								}
								className="min-h-36 max-h-[38vh] resize-y border-hairline bg-paper text-sm text-ink placeholder:text-ink-placeholder focus-visible:border-primary/50 focus-visible:ring-2 focus-visible:ring-link/40 dark:bg-paper"
								value={sourceText}
								onChange={(event) =>
									onSourceTextChange(event.target.value)
								}
								disabled={isSubmitting}
							/>
							{youtubeVideoId ? (
								<div className="mt-1 flex items-start gap-3 rounded-lg bg-paper p-2.5 ring-1 ring-hairline">
									<img
										src={youtubeThumbnailUrl(
											youtubeVideoId,
											"mq",
										)}
										alt=""
										className="aspect-video w-20 shrink-0 rounded object-cover ring-1 ring-black/10 dark:ring-white/10"
									/>
									<div className="min-w-0 text-xs">
										<p className="font-medium text-ink">
											Use Textfresser Clipper for YouTube
										</p>
										<p className="mt-0.5 text-ink-muted">
											Captions are read in your browser
											instead of fetched from the server.
											Open this video and send it with
											Textfresser Clipper.
										</p>
										<a
											href={youtubeWatchUrl(
												youtubeVideoId,
											)}
											target="_blank"
											rel="noopener noreferrer"
											className="mt-1.5 inline-flex items-center gap-1 font-medium text-link underline-offset-2 hover:underline"
										>
											<span>Open on YouTube</span>
											<ExternalLinkIcon
												className="size-3"
												aria-hidden="true"
											/>
										</a>
									</div>
								</div>
							) : articleHost ? (
								<p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-ink-muted">
									<GlobeIcon
										className="size-3.5 text-ink-faint"
										aria-hidden="true"
									/>
									<span>Article from {articleHost}</span>
								</p>
							) : null}
						</Field>
					) : (
						<FileImportPanel
							textFileId={textFileId}
							isSubmitting={isSubmitting}
							isFilePending={isFilePending}
							onChooseFile={() => fileInputRef.current?.click()}
							onDropFile={onFileSelected}
						/>
					)}
				</FieldGroup>

				{error ? <FieldError>{error}</FieldError> : null}

				<DialogFooter className="-mx-5 -mb-5 border-t border-hairline bg-paper/65 px-5 py-3.5">
					{inputMode === "text" ? (
						<Button
							type="submit"
							disabled={
								isSubmitting ||
								sourceText.trim().length === 0 ||
								youtubeVideoId !== null
							}
						>
							<BookOpenIcon data-icon="inline-start" />
							{isTextPending ? "Analyzing…" : "Analyze text"}
						</Button>
					) : (
						<Button
							type="button"
							disabled={isSubmitting}
							onClick={() => fileInputRef.current?.click()}
						>
							<FileTextIcon data-icon="inline-start" />
							{isFilePending ? "Adding…" : "Choose a file"}
						</Button>
					)}
				</DialogFooter>
			</form>
		</DialogContent>
	);
}
