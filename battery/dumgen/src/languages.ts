/**
 * The language registry (#772): each language Dumgen runs, with its module.
 * Registering a language adds it to `segmentLanguages` and here. The
 * operations read the modules from `Languages`, the registry built with
 * dumcorpus's inventories unless the host provides others.
 */
import * as Context from "effect/Context";
import { germanLanguage, germanLunaAheadStages } from "./de/language.js";
import type { LanguageModules } from "./language-module.js";
import type { GermanInventory } from "./segment/de/inventory.js";

/** Static list of Luna-ahead stages across all registered languages (no module instantiation at import time). */
export const registeredLunaAheadStages: readonly string[] = [
	...germanLunaAheadStages,
];

/** Per-language authored inventory overrides. */
export type LanguageInventories = {
	/** The German Authored Inventories the unit stage reads; dumcorpus's by default. */
	readonly de?: GermanInventory;
};

/** The options language modules are built from. */
export type LanguageOptions = {
	/** Per-language Authored Inventory overrides; dumcorpus's by default. */
	readonly inventories?: LanguageInventories;
};

/** Every registered language's module, built from the instance's options. */
export function languageModules(options: LanguageOptions): LanguageModules {
	return { de: germanLanguage(options) };
}

/** The language modules the operations run: `languageModules({})` by default. */
export const Languages = Context.Reference<LanguageModules>(
	"dumgen/Languages",
	{ defaultValue: () => languageModules({}) },
);
