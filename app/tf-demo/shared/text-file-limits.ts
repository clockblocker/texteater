/**
 * A `.txt` file's size (#1191): 16 MB of text holds the Bible or Worm
 * (about 10 MB) and keeps the Node action that reads it well inside its
 * memory. The browser checks it before uploading, and intake again.
 */
export const MAX_TEXT_FILE_BYTES = 16 * 1024 * 1024;

/** What a Learner reads when a `.txt` file is over `MAX_TEXT_FILE_BYTES`. */
export const TEXT_FILE_TOO_LARGE_MESSAGE = "A .txt file can be at most 16 MB.";

/**
 * An `.epub` file's size (#1182, #1197): images, fonts and layout sit beside
 * the text, so the archive may be up to 50 MB while its Extracted Text still
 * stays within `MAX_TEXT_FILE_BYTES`.
 */
export const MAX_EPUB_FILE_BYTES = 50 * 1024 * 1024;

/** What a Learner reads when an `.epub` file is over `MAX_EPUB_FILE_BYTES`. */
export const EPUB_FILE_TOO_LARGE_MESSAGE =
	"An .epub file can be at most 50 MB.";

/** Standard EPUB media type. */
export const EPUB_MIME_TYPE = "application/epub+zip";

/** Whether a submitted file is an EPUB by media type or `.epub` file name. */
export function isEpubSubmission(file: {
	readonly name?: string;
	readonly mimeType?: string;
}): boolean {
	const mime = file.mimeType?.split(";")[0]?.trim().toLowerCase();
	return (
		mime === EPUB_MIME_TYPE ||
		(file.name !== undefined && /\.epub$/iu.test(file.name.trim()))
	);
}

/**
 * The size-cap rejection for a submitted `.txt` or `.epub` file, or
 * `undefined` when it is within its format's limit.
 */
export function fileSizeLimitViolation(file: {
	readonly name?: string;
	readonly mimeType?: string;
	readonly size: number;
}): string | undefined {
	if (isEpubSubmission(file)) {
		return file.size > MAX_EPUB_FILE_BYTES
			? EPUB_FILE_TOO_LARGE_MESSAGE
			: undefined;
	}
	return file.size > MAX_TEXT_FILE_BYTES
		? TEXT_FILE_TOO_LARGE_MESSAGE
		: undefined;
}
