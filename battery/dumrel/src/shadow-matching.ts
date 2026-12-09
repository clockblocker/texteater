import { foldCase } from "dumling";
import type * as Dumling from "dumling/types";
import type { PendingCoreFeaturesFilter } from "./generated/types.js";
import { dumrelLanguagePacks } from "./languages/registry.js";

/**
 * Dispatches Step-2 Pending Shadow `displayFormHint` compatibility to
 * `language`'s registered pack hook (ADR 0059).
 */
export function isDisplayFormCompatible(
	language: Dumling.Language,
	hint: string,
	stored: string,
): boolean {
	const pack = dumrelLanguagePacks[language];
	if ("morphology" in pack && pack.morphology?.displayFormCompatible) {
		return pack.morphology.displayFormCompatible(hint, stored);
	}
	return (
		foldCase(
			hint.normalize("NFC").trim().replace(/\s+/gu, " "),
			language,
		) ===
		foldCase(stored.normalize("NFC").trim().replace(/\s+/gu, " "), language)
	);
}

/**
 * Step-2 `$0` deterministic filter matching a Lemma's `coreFeatures` against a
 * `PendingSemanticRelation.coreFeaturesFilter` (ADR 0011, ADR 0059).
 */
export function matchesCoreFeaturesFilter(
	lemma: Dumling.Lemma,
	filter: PendingCoreFeaturesFilter | undefined,
): boolean {
	if (!filter) return true;
	const core = lemma.coreFeatures as Readonly<Record<string, unknown>>;
	if (filter.gender !== undefined) {
		if (!Object.hasOwn(core, "gender") || core.gender !== filter.gender) {
			return false;
		}
	}
	if (filter.hasSepPrefix !== undefined) {
		const stored = Object.hasOwn(core, "hasSepPrefix")
			? core.hasSepPrefix
			: null;
		if (typeof filter.hasSepPrefix === "boolean") {
			const hasPrefix = typeof stored === "string" && stored.length > 0;
			if (hasPrefix !== filter.hasSepPrefix) return false;
		} else if (stored !== filter.hasSepPrefix) {
			return false;
		}
	}
	return true;
}

/**
 * Whether `language`'s pack opts into `ultimateRoot` indexing (`he`/`ru`/`fi`/`ar` ON;
 * `de`/`nl`/`en`/`ja` OFF) (ADR 0059).
 */
export function usesUltimateRoot(language: Dumling.Language): boolean {
	const pack = dumrelLanguagePacks[language];
	return "morphology" in pack && pack.morphology?.ultimateRootOptIn === true;
}
