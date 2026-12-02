export type HeadingLevel = "Part" | "Chapter";

/**
 * Plain-text book structure rules owned by one language inside `dumtext`:
 * chapter/part heading keywords, ordinal forms, number words, and
 * illustration note markers.
 */
export type PlainTextLanguageRules = {
	readonly headingLevels: Readonly<Record<string, HeadingLevel>>;
	readonly headingAliases?: Readonly<Record<string, string>>;
	/** Optional article between heading keyword and number (`Book the First`). */
	readonly headingPreArticles?: readonly string[];
	/** Optional article before a leading ordinal (`The First Chapter`). */
	readonly ordinalArticles?: readonly string[];
	/** Regex source strings matching ordinal words for ordinal-first headings. */
	readonly ordinalWordPatterns?: readonly string[];
	/** Gutenberg-style `[Marker...]` words dropped from body paragraphs. */
	readonly illustrationMarkers?: readonly string[];
	readonly parseNumber?: (token: string) => number | undefined;
};

export function indexIn(
	list: readonly string[],
	token: string,
): number | undefined {
	const index = list.indexOf(token);
	return index < 0 ? undefined : index + 1;
}
