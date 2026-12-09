/**
 * The language registry (#772): each language Dumgen runs, with its module.
 * Registering a language adds it to `segmentLanguages` and here. The
 * operations read the modules from `Languages`, the registry built with
 * dumcorpus's inventories unless the host provides others.
 */
import { isRecord } from "common-utils";
import * as Context from "effect/Context";
import { germanLanguage, germanLunaAheadStages } from "./de/language.js";
import { hebrewLanguage } from "./he/language.js";
import { isHebrewRoute } from "./he/routes.js";
import type { LanguageModule, LanguageModules } from "./language-module.js";
import { dutchLanguage, dutchLunaAheadStages } from "./nl/language.js";
import { markGermanTarget } from "./resolve/de/reading.js";
import { markHebrewTarget } from "./resolve/he/reading.js";
import { markDutchTarget } from "./resolve/nl/reading.js";
import type { MarkTargetSegment } from "./resolve/reading-helpers.js";
import type { GermanInventory } from "./segment/de/inventory.js";
import { isRoute as isGermanRoute } from "./segment/de/routes.js";
import { isDutchRoute } from "./segment/nl/routes.js";
import {
	isSegmentLanguage,
	type Route,
	type SegmentLanguage,
} from "./segment/segmented-sentence.js";

/** Static list of Luna-ahead stages across all registered languages (no module instantiation at import time). */
export const registeredLunaAheadStages: readonly string[] = [
	...new Set([...germanLunaAheadStages, ...dutchLunaAheadStages]),
];

const routeValidators: {
	readonly [L in SegmentLanguage]: (
		value: unknown,
	) => value is Extract<Route, { language: L }>;
} = {
	de: isGermanRoute,
	nl: isDutchRoute,
	he: isHebrewRoute,
};

/** Whether `value` is a valid click Route for any registered `SegmentLanguage`. */
export function isRegisteredRoute(value: unknown): value is Route {
	if (!isRecord(value) || typeof value.language !== "string") return false;
	if (!isSegmentLanguage(value.language)) return false;
	return routeValidators[value.language](value);
}

const targetMarkers: Readonly<
	Record<SegmentLanguage, LanguageModule["markTargetInSentence"]>
> = {
	de: markGermanTarget,
	nl: markDutchTarget,
	he: markHebrewTarget,
};

/** Marks a unit's Segments in a Sentence for `language` without instantiating inventories. */
export function markTargetInSentenceFor(
	language: SegmentLanguage,
	segments: readonly MarkTargetSegment[],
	targetSegments: readonly number[],
): string {
	if (!isSegmentLanguage(language)) {
		const registered = Object.keys(targetMarkers).map((code) =>
			JSON.stringify(code),
		);
		throw Error(
			`markTargetInSentenceFor supports ${registered.join(", ")} only, not ${JSON.stringify(language)}`,
		);
	}
	return targetMarkers[language](segments, targetSegments);
}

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
	return {
		de: germanLanguage(options),
		nl: dutchLanguage(),
		he: hebrewLanguage,
	};
}

/** The language modules the operations run: `languageModules({})` by default. */
export const Languages = Context.Reference<LanguageModules>(
	"dumgen/Languages",
	{ defaultValue: () => languageModules({}) },
);
