import * as Schema from "effect/Schema";
import type { CSSProperties } from "react";
import { localStorageAtom } from "./local-storage-atoms";

export const READER_TYPOGRAPHY_STORAGE_KEY = "textfresser:reader-typography:v1";

const READER_FONT_FAMILIES = ["serif", "sans"] as const;
type ReaderFontFamily = (typeof READER_FONT_FAMILIES)[number];

const READER_FONT_SIZES = ["sm", "md", "lg", "xl"] as const;
type ReaderFontSize = (typeof READER_FONT_SIZES)[number];

const READER_LINE_HEIGHTS = ["compact", "default", "relaxed"] as const;
type ReaderLineHeight = (typeof READER_LINE_HEIGHTS)[number];

const READER_MEASURES = ["narrow", "default", "wide"] as const;
export type ReaderMeasure = (typeof READER_MEASURES)[number];

const ReaderTypographySchema = Schema.Struct({
	fontFamily: Schema.Literals(READER_FONT_FAMILIES),
	fontSize: Schema.Literals(READER_FONT_SIZES),
	lineHeight: Schema.Literals(READER_LINE_HEIGHTS),
	measure: Schema.Literals(READER_MEASURES),
	hyphenate: Schema.Boolean,
});

export type ReaderTypography = typeof ReaderTypographySchema.Type;

export const DEFAULT_READER_TYPOGRAPHY: ReaderTypography = {
	fontFamily: "serif",
	fontSize: "md",
	lineHeight: "default",
	measure: "default",
	hyphenate: true,
};

/**
 * Persisted reading typography settings for reflow and transcript Scrolls
 * (ADR 0014): family, size, line height, column measure, and automatic
 * hyphenation.
 */
export const readerTypographyAtom = localStorageAtom({
	key: READER_TYPOGRAPHY_STORAGE_KEY,
	schema: ReaderTypographySchema,
	defaultValue: () => DEFAULT_READER_TYPOGRAPHY,
});

const FONT_FAMILY_CLASS: Readonly<Record<ReaderFontFamily, string>> = {
	serif: "font-serif font-[410] tracking-[-0.005em] [font-optical-sizing:auto]",
	sans: "font-sans font-[430] tracking-[-0.015em]",
};

/**
 * Container-aware font sizes that scale gently between narrow (<48rem) and
 * wide (>=48rem) panes while strictly preserving every chosen step (`sm..xl`)
 * on mobile without a flat `@max-md:text-base` override.
 */
const FONT_SIZE_CLASS: Readonly<Record<ReaderFontSize, string>> = {
	sm: "text-[0.9375rem] @min-[48rem]:text-[1rem]",
	md: "text-[1.0625rem] @min-[48rem]:text-[1.125rem]",
	lg: "text-[1.1875rem] @min-[48rem]:text-[1.25rem]",
	xl: "text-[1.3125rem] @min-[48rem]:text-[1.4375rem]",
};

const LINE_HEIGHT_CLASS: Readonly<Record<ReaderLineHeight, string>> = {
	compact: "leading-[1.48]",
	default: "leading-[1.64]",
	relaxed: "leading-[1.82]",
};

const MEASURE_MAX_WIDTH: Readonly<Record<ReaderMeasure, string>> = {
	narrow: "38rem",
	default: "var(--container-note)",
	wide: "50rem",
};

/** Tailwind typography classes applied to the reader `<article>`. */
export function readerProseClass(typography: ReaderTypography): string {
	return [
		FONT_FAMILY_CLASS[typography.fontFamily],
		FONT_SIZE_CLASS[typography.fontSize],
		LINE_HEIGHT_CLASS[typography.lineHeight],
		typography.hyphenate
			? "hyphens-auto [hyphenate-limit-chars:8_4_3]"
			: "hyphens-none",
	].join(" ");
}

/** Column max-width + responsive gutter style matching `GROUND_COLUMN_STYLE`. */
export function readerColumnStyle(measure: ReaderMeasure): CSSProperties {
	return {
		maxWidth: MEASURE_MAX_WIDTH[measure],
		paddingInline: "var(--pane-gutter, 1rem)",
	};
}
