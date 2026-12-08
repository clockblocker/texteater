import {
	isSupportedTargetLanguage,
	type SupportedTargetLanguage,
} from "../supported-target-language";
import { germanSharedLanguageAdapter } from "./de";
import { dutchSharedLanguageAdapter } from "./nl";
import type { SharedLanguageAdapter } from "./types";

/**
 * Exhaustive registry of every supported target language's shared adapter.
 * Adding a new language to `SUPPORTED_TARGET_LANGUAGE_VALUES` fails to
 * type-check until an adapter is registered here.
 */
export const SHARED_LANGUAGE_ADAPTERS = {
	de: germanSharedLanguageAdapter,
	nl: dutchSharedLanguageAdapter,
} as const satisfies {
	readonly [L in SupportedTargetLanguage]: SharedLanguageAdapter<L>;
};

export function sharedLanguageAdapter(
	language: string,
): SharedLanguageAdapter | undefined {
	return isSupportedTargetLanguage(language)
		? SHARED_LANGUAGE_ADAPTERS[language]
		: undefined;
}

export function requireSharedLanguageAdapter<L extends SupportedTargetLanguage>(
	language: L,
): SharedLanguageAdapter<L> {
	const adapters: {
		readonly [K in SupportedTargetLanguage]: SharedLanguageAdapter<K>;
	} = SHARED_LANGUAGE_ADAPTERS;
	return adapters[language];
}
