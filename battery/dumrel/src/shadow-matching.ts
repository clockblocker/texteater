import { foldCase } from "dumling";
import type * as Dumling from "dumling/types";
import type { PendingCoreFeaturesFilter } from "./generated/types.js";
import type { RootFamilyModel } from "./languages/pack.js";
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

/** Default compound headedness registered on `language`'s pack (`rightmost` | `leftmost` | `none`). */
export function defaultHeadednessFor(
	language: Dumling.Language,
): "rightmost" | "leftmost" | "none" {
	const pack = dumrelLanguagePacks[language];
	return "morphology" in pack
		? (pack.morphology?.defaultHeadedness ?? "none")
		: "none";
}

/** Root Hub organization model registered on `language`'s pack (defaults to `"concatenative"`). */
export function rootFamilyModelFor(
	language: Dumling.Language,
): RootFamilyModel {
	const pack = dumrelLanguagePacks[language];
	return "morphology" in pack
		? (pack.morphology?.rootFamilyModel ?? "concatenative")
		: "concatenative";
}

/**
 * Whether an unbound `UnitShadow` route carries Core-Feature homograph risk
 * (gender-splitting nouns like DE `See`/`Leiter` or NL `bal`/`stof`, dual-prefix
 * verbs like DE `übersetzen`/`umfahren`, or unpointed Semitic Lexemes), and
 * therefore must NOT auto-bind to a single stored Lemma without explicit
 * disambiguation (ADR 0050, ADR 0059).
 *
 * Dual-prefix verb checking is strictly scoped to `kind === "VERB"` so nouns
 * like `Unterricht` or `Überfall` are never false-flagged.
 */
export function isCoreHomographRisk(route: {
	readonly language: Dumling.Language;
	readonly family: Dumling.Family;
	readonly kind: string;
	readonly canonicalForm: string;
}): boolean {
	if (route.family !== "Lexeme") return false;
	const pack = dumrelLanguagePacks[route.language];
	const morphology = "morphology" in pack ? pack.morphology : undefined;
	const policy =
		morphology?.coreFeatureHomographPolicy ?? "safe-unless-multi-lemma";
	if (policy === "never-auto-bind-unpointed-lexemes") {
		return true;
	}
	if (policy !== "guarded-homographs") {
		return false;
	}
	const folded = foldCase(route.canonicalForm, route.language).trim();
	if (route.kind === "NOUN") {
		return morphology?.coreHomographNouns?.has(folded) === true;
	}
	if (route.kind === "VERB" && morphology?.dualVerbPrefixes) {
		for (const prefix of morphology.dualVerbPrefixes) {
			if (
				folded.startsWith(prefix) &&
				folded.length > prefix.length + 2
			) {
				return true;
			}
		}
	}
	return false;
}
