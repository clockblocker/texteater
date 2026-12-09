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
	FieldTitle,
	Textarea,
} from "lego";
import {
	BookOpenIcon,
	ExternalLinkIcon,
	FileTextIcon,
	GlobeIcon,
} from "lucide-react";
import { type ChangeEvent, type FormEvent, useId, useRef } from "react";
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

export const LIBRARY_LANGUAGE_META: Readonly<
	Record<
		SupportedTargetLanguage,
		{ readonly label: string; readonly exampleText: string }
	>
> = {
	he: { label: "Hebrew", exampleText: "הילד קרא ספר בבית." },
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

	const youtubeVideoId = extractYoutubeVideoId(sourceText);
	const articleHost = youtubeVideoId ? null : linkHost(sourceText);

	function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
		const file = event.target.files?.[0];
		event.target.value = "";
		if (file) onFileSelected(file);
	}

	return (
		<DialogContent className="sm:max-w-xl">
			<DialogHeader>
				<DialogTitle>Add a text</DialogTitle>
				<DialogDescription>
					Paste prose or an article link — or drop a .txt or .epub
					book. Use Textfresser Clipper for YouTube videos.
				</DialogDescription>
			</DialogHeader>
			<form id={formId} className="grid gap-4" onSubmit={onSubmit}>
				<FieldGroup>
					<Field data-disabled={isSubmitting || undefined}>
						<FieldTitle>Language</FieldTitle>
						<div>
							<fieldset className="inline-flex items-center gap-0.5 rounded-lg bg-raised/60 p-0.5 ring-1 ring-hairline">
								<legend className="sr-only">Language</legend>
								{SUPPORTED_TARGET_LANGUAGE_VALUES.map(
									(option) => {
										const selected = language === option;
										return (
											<label
												key={option}
												className={`cursor-pointer touch-manipulation rounded-[6px] px-3 py-1 text-xs font-medium transition-[background-color,color,box-shadow] duration-150 select-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-link/50 has-[:disabled]:opacity-50 ${
													selected
														? "bg-popover text-ink shadow-xs ring-1 ring-hairline"
														: "text-ink-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
												}`}
											>
												<input
													type="radio"
													name={languageRadioName}
													value={option}
													checked={selected}
													disabled={isSubmitting}
													onChange={() =>
														onLanguageChange(option)
													}
													className="sr-only"
												/>
												<span>
													{
														LIBRARY_LANGUAGE_META[
															option
														].label
													}
												</span>
											</label>
										);
									},
								)}
							</fieldset>
						</div>
					</Field>

					<Field data-disabled={isSubmitting || undefined}>
						<div className="flex items-baseline justify-between gap-2">
							<FieldLabel htmlFor={sourceTextId}>
								{LIBRARY_LANGUAGE_META[language].label} text or
								article link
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
									className="shrink-0 cursor-pointer text-xs text-ink-muted transition-colors hover:text-ink disabled:opacity-50"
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
							className="min-h-32 max-h-[38vh] resize-y"
							value={sourceText}
							onChange={(event) =>
								onSourceTextChange(event.target.value)
							}
							disabled={isSubmitting}
						/>
						{youtubeVideoId ? (
							<div className="mt-1.5 flex items-start gap-3 rounded-lg bg-raised/50 p-2.5 ring-1 ring-hairline">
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
										instead of fetched from the server. Open
										this video and send it with Textfresser
										Clipper.
									</p>
									<a
										href={youtubeWatchUrl(youtubeVideoId)}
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
							<p className="mt-1 inline-flex items-center gap-1.5 text-xs text-ink-muted">
								<GlobeIcon
									className="size-3.5 text-ink-faint"
									aria-hidden="true"
								/>
								<span>Article from {articleHost}</span>
							</p>
						) : null}
					</Field>

					<Field data-disabled={isSubmitting || undefined}>
						<FieldLabel htmlFor={textFileId} className="sr-only">
							Upload a .txt or .epub book
						</FieldLabel>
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
						<div className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-line px-3 py-2.5">
							<span className="text-xs text-ink-muted">
								Or import a .txt (16 MB) or .epub (50 MB) book
							</span>
							<Button
								type="button"
								variant="outline"
								size="sm"
								disabled={isSubmitting}
								onClick={() => fileInputRef.current?.click()}
							>
								<FileTextIcon data-icon="inline-start" />
								{isFilePending ? "Adding…" : "Choose a file"}
							</Button>
						</div>
					</Field>
				</FieldGroup>
				{error ? <FieldError>{error}</FieldError> : null}
				<DialogFooter>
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
				</DialogFooter>
			</form>
		</DialogContent>
	);
}
