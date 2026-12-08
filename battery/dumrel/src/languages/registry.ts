import type * as Dumling from "dumling/types";
import { germanLanguagePack } from "./de/pack.js";
import { englishLanguagePack } from "./en/pack.js";
import { hebrewLanguagePack } from "./he/pack.js";
import { dutchLanguagePack } from "./nl/pack.js";
import type { DumrelLanguagePack } from "./pack.js";

/**
 * Exhaustive Zod-free registry of every Dumling language's Dumrel pack.
 * Adding a new language to Dumling requires adding one entry here and its
 * authoring complement schema in `languages/schema-registry.ts`.
 */
export const dumrelLanguagePacks = {
	de: germanLanguagePack,
	en: englishLanguagePack,
	he: hebrewLanguagePack,
	nl: dutchLanguagePack,
} as const satisfies {
	readonly [L in Dumling.Language]: DumrelLanguagePack<L>;
};

type RegisteredDimensionId = {
	[L in keyof typeof dumrelLanguagePacks]: (typeof dumrelLanguagePacks)[L] extends {
		readonly paradigm?: { readonly dimensions: readonly (infer D)[] };
	}
		? D
		: never;
}[keyof typeof dumrelLanguagePacks];

function collectDimensionIds(): readonly [
	RegisteredDimensionId,
	...RegisteredDimensionId[],
] {
	const seen = new Set<string>();
	const result: RegisteredDimensionId[] = [];
	for (const pack of Object.values(dumrelLanguagePacks)) {
		if (!("paradigm" in pack) || !pack.paradigm) continue;
		for (const dim of pack.paradigm.dimensions) {
			if (seen.has(dim)) continue;
			seen.add(dim);
			result.push(dim);
		}
	}
	return result as unknown as readonly [
		RegisteredDimensionId,
		...RegisteredDimensionId[],
	];
}

/**
 * Every Variation Dimension registered across all language packs, in pack
 * registration order (ADR 0048).
 */
export const dimensionIdValues = collectDimensionIds();

type GovernedCasesByLanguage = {
	[L in keyof typeof dumrelLanguagePacks]: NonNullable<
		(typeof dumrelLanguagePacks)[L]["valency"]["governedCases"]
	>[number];
};

/** Preposition-governed cases for language `L` (`never` for caseless languages, #1397). */
export type LanguageGovernedCase<L extends Dumling.Language> =
	GovernedCasesByLanguage[L];

type RegisteredGovernedCase =
	GovernedCasesByLanguage[keyof typeof dumrelLanguagePacks];

function collectGovernedCases(): readonly [
	RegisteredGovernedCase,
	...RegisteredGovernedCase[],
] {
	const seen = new Set<string>();
	const result: RegisteredGovernedCase[] = [];
	for (const pack of Object.values(dumrelLanguagePacks)) {
		if (!("governedCases" in pack.valency) || !pack.valency.governedCases)
			continue;
		for (const governedCase of pack.valency.governedCases) {
			if (seen.has(governedCase)) continue;
			seen.add(governedCase);
			result.push(governedCase as RegisteredGovernedCase);
		}
	}
	return result as unknown as readonly [
		RegisteredGovernedCase,
		...RegisteredGovernedCase[],
	];
}

/** Every preposition-governed case registered across all language packs (#1397). */
export const governedCaseValues = collectGovernedCases();
