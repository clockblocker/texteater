/** Text direction for target-language prose, quotes, headings, and breakdowns. */
export type TextDirection = "ltr" | "rtl";

/**
 * The inline direction of `language`: `"rtl"` for right-to-left scripts such as
 * Hebrew (and Arabic), `"ltr"` otherwise.
 */
export function dirOf(language: string | undefined): TextDirection {
	if (!language) return "ltr";
	const normalized = language.toLowerCase();
	if (
		normalized === "he" ||
		normalized.startsWith("he-") ||
		normalized === "ar" ||
		normalized.startsWith("ar-")
	)
		return "rtl";
	return "ltr";
}
