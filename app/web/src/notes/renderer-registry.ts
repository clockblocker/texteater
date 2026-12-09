import {
	isSupportedTargetLanguage,
	type SupportedTargetLanguage,
} from "../../shared/supported-target-language";
import { germanCitation } from "./de/citation";
import { DE_RENDERER_OVERRIDES } from "./de/registry";
import { HE_RENDERER_OVERRIDES } from "./he/registry";
import { dutchCitation } from "./nl/citation";
import { NL_RENDERER_OVERRIDES } from "./nl/registry";
import {
	bareCitation,
	type CitationPresenter,
} from "./universal/blocks/citation";
import {
	type AnyBlockMap,
	type LanguageRendererOverrides,
	resolveLanguageBlockMap,
} from "./universal/blocks/renderer-registry";
import type { NoteCoordinates } from "./universal/note/data";

/**
 * Exhaustive registry of sparse per-language Note renderer overrides.
 * Universal defaults per NoteKind and Dumrel route capability are derived in
 * `resolveLanguageBlockMap` (#1386).
 */
export const LANGUAGE_RENDERER_OVERRIDES = {
	de: DE_RENDERER_OVERRIDES,
	he: HE_RENDERER_OVERRIDES,
	nl: NL_RENDERER_OVERRIDES,
} satisfies {
	readonly [L in SupportedTargetLanguage]: LanguageRendererOverrides<L>;
};

/** How each language prints a Reading's Citation (ADR 0052). */
const CITATION_PRESENTERS = {
	de: germanCitation,
	nl: dutchCitation,
	he: bareCitation,
} satisfies Record<SupportedTargetLanguage, CitationPresenter>;

export function citationFor(language: string): CitationPresenter {
	return isSupportedTargetLanguage(language)
		? CITATION_PRESENTERS[language]
		: bareCitation;
}

export type RegisteredBlockMap = AnyBlockMap;

export function registeredBlockMap(
	coordinates: NoteCoordinates,
): RegisteredBlockMap | null {
	const { language } = coordinates;
	if (!isSupportedTargetLanguage(language)) return null;
	return resolveLanguageBlockMap(
		{ ...coordinates, language },
		LANGUAGE_RENDERER_OVERRIDES[language] as LanguageRendererOverrides<
			typeof language
		>,
	);
}
