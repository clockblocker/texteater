import { ParsingError } from "common-utils/validation";
import { foldCase } from "dumling";
import type * as Dumling from "dumling/types";
import { compare, structuralKeys } from "./fingerprint.js";
import { parseProjectionInventory } from "./projection-inventory.js";
import type {
	ReadingWithKnowledge,
	ValencyComplement,
	ValencyFrame,
} from "./types.js";

/**
 * Axis category of a projected Government Facet (ADR 0059):
 * - `PrepositionCase`: composite `(language, governedAdposition + governedCase)` (`auf + Acc`)
 * - `Preposition`: caseless governed adposition (`en`, `nl`, `he`)
 * - `Case`: bare non-subject governed case (`Dat`, `Gen`, `Acc`)
 * - `Reflexive`: lexical reflexive government (`sich (Acc)`, `sich (Dat)`, `sich`)
 * - `Clause`: governed verbal/clausal complement (`ZuInfinitive`, `BareInfinitive`, `Dass`, `Ob`, `W`, etc.)
 */
export type GovernmentFacetKind =
	| "PrepositionCase"
	| "Preposition"
	| "Case"
	| "Reflexive"
	| "Clause";

/**
 * One canonical Government Facet extracted from a Reading's Valency Frame
 * (ADR 0059). The composite `facetKey` never drops `governedCase` on
 * case-governing prepositions (`auf + Acc` and `auf + Dat` remain distinct).
 */
export type GovernmentFacet = {
	readonly facetKey: string;
	readonly language: Dumling.Language;
	readonly facetKind: GovernmentFacetKind;
	readonly preposition?: Dumling.Lemma;
	readonly governedCase?: string | null;
	readonly clauseForm?: string;
	readonly label: string;
};

/** One governor Reading matched by a Government Facet. */
export type GovernmentFacetEntry = {
	readonly reading: Dumling.Reading;
	readonly patternCount: number;
};

/** Pivot 1: `Governor-facet → Readings` (`auf + Acc`, `Dat`, `ZuInfinitive`, etc.). */
export type GovernmentFacetGroup = {
	readonly facet: GovernmentFacet;
	readonly entries: readonly GovernmentFacetEntry[];
};

/** Pivot 2: `Governor Lemma → Preposition/Case-split Readings` (`bestehen`: `auf + Dat` vs `aus + Dat`). */
export type GovernmentLemmaGroup = {
	readonly lemma: Dumling.Lemma;
	readonly readings: readonly {
		readonly reading: Dumling.Reading;
		readonly facets: readonly GovernmentFacet[];
	}[];
};

/** One flat projected Government edge linking a governor Reading to its facet. */
export type GovernmentFacetEdge = {
	readonly source: Dumling.Reading;
	readonly facet: GovernmentFacet;
};

/**
 * Complete dual-pivot output of `projectGovernment` (ADR 0059).
 */
export type GovernmentProjectionResult = {
	readonly byFacet: readonly GovernmentFacetGroup[];
	readonly byLemma: readonly GovernmentLemmaGroup[];
	readonly edges: readonly GovernmentFacetEdge[];
};

function clauseFormLabel(form: string): string {
	switch (form) {
		case "ZuInfinitive":
			return "zu + Infinitiv";
		case "BareInfinitive":
			return "Infinitiv";
		case "TeInfinitive":
			return "te + infinitief";
		case "Dass":
			return "dass-Satz";
		case "Dat":
			return "dat-zin";
		case "Ob":
			return "ob-Satz";
		case "Of":
			return "of-zin";
		case "W":
			return "w-Frage";
		default:
			return form;
	}
}

function prepositionFacet(
	language: Dumling.Language,
	complement: Extract<ValencyComplement, { kind: "Preposition" }>,
): GovernmentFacet {
	const prepForm = complement.preposition.canonicalForm;
	const foldedPrep = foldCase(prepForm, language);
	const governedCase =
		"governedCase" in complement ? complement.governedCase : null;
	const facetKey =
		governedCase !== null
			? `${language}:prep:${foldedPrep}+${governedCase}`
			: `${language}:prep:${foldedPrep}`;
	return {
		facetKey,
		language,
		facetKind: governedCase !== null ? "PrepositionCase" : "Preposition",
		preposition: complement.preposition,
		governedCase,
		label:
			governedCase !== null ? `${prepForm} + ${governedCase}` : prepForm,
	};
}

function reflexiveFacet(
	language: Dumling.Language,
	complement: Extract<ValencyComplement, { kind: "Reflexive" }>,
): GovernmentFacet {
	const governedCase =
		"governedCase" in complement ? complement.governedCase : null;
	const preposition =
		"preposition" in complement ? complement.preposition : undefined;
	const prepSuffix = preposition
		? `+${foldCase(preposition.canonicalForm, language)}`
		: "";
	const facetKey = `${language}:refl:${governedCase ?? "none"}${prepSuffix}`;
	const label = preposition
		? `${preposition.canonicalForm} sich${governedCase ? ` (${governedCase})` : ""}`
		: governedCase
			? `sich (${governedCase})`
			: "reflexive";
	return {
		facetKey,
		language,
		facetKind: "Reflexive",
		...(preposition ? { preposition } : {}),
		governedCase,
		label,
	};
}

function clauseFacet(
	language: Dumling.Language,
	complement: Extract<ValencyComplement, { kind: "Clause" }>,
): GovernmentFacet {
	const preposition =
		"preposition" in complement ? complement.preposition : undefined;
	const prepSuffix = preposition
		? `+${foldCase(preposition.canonicalForm, language)}`
		: "";
	const baseLabel = clauseFormLabel(complement.form);
	return {
		facetKey: `${language}:clause:${complement.form}${prepSuffix}`,
		language,
		facetKind: "Clause",
		...(preposition ? { preposition } : {}),
		clauseForm: complement.form,
		label: preposition
			? `${preposition.canonicalForm} + ${baseLabel}`
			: baseLabel,
	};
}

function facetForComplement(
	language: Dumling.Language,
	complement: ValencyComplement,
): GovernmentFacet | undefined {
	switch (complement.kind) {
		case "Preposition":
			return prepositionFacet(language, complement);
		case "Case":
			if (complement.governedCase === "Nom") return undefined;
			return {
				facetKey: `${language}:case:${complement.governedCase}`,
				language,
				facetKind: "Case",
				governedCase: complement.governedCase,
				label: `+ ${complement.governedCase}`,
			};
		case "Reflexive":
			return reflexiveFacet(language, complement);
		case "Clause":
			return clauseFacet(language, complement);
		default:
			return undefined;
	}
}

/**
 * Extracts deduplicated canonical {@link GovernmentFacet}s from a single
 * Reading's Valency Frame in `$0` time. Used both by {@link projectGovernment}
 * and by Convex incremental indexing on Reading Knowledge updates (ADR 0059).
 */
export function extractGovernmentFacets(
	reading: Dumling.Reading,
	valency: ValencyFrame | undefined,
): readonly GovernmentFacet[] {
	if (!valency || valency.length === 0) return [];
	const language = reading.lemma.language;
	const seen = new Map<string, GovernmentFacet>();
	for (const pattern of valency) {
		for (const complement of pattern) {
			const facet = facetForComplement(language, complement);
			if (facet && !seen.has(facet.facetKey)) {
				seen.set(facet.facetKey, facet);
			}
		}
	}
	return [...seen.values()].sort((left, right) =>
		compare(left.facetKey, right.facetKey),
	);
}

/**
 * Projects full composite Government over a finite dictionary inventory
 * (ADR 0059), indexing `(language, governedAdposition + governedCase)`, bare
 * non-subject `Case`, `Reflexive`, and `Clause` (infinitive *rektio*) across
 * both `byFacet` (`auf + Acc` → Readings) and `byLemma` (`bestehen` →
 * case/preposition-split Readings) pivots.
 */
export function projectGovernment(
	entries: readonly ReadingWithKnowledge[],
):
	| { readonly success: true; readonly value: GovernmentProjectionResult }
	| { readonly success: false; readonly error: ParsingError } {
	const key = structuralKeys();
	const parsed = parseProjectionInventory(entries, key);
	if (parsed instanceof ParsingError)
		return { success: false, error: parsed };

	const facetMap = new Map<
		string,
		{
			facet: GovernmentFacet;
			entries: Map<
				string,
				{ reading: Dumling.Reading; patternCount: number }
			>;
		}
	>();
	const lemmaMap = new Map<
		string,
		{
			lemma: Dumling.Lemma;
			readings: Map<
				string,
				{ reading: Dumling.Reading; facets: readonly GovernmentFacet[] }
			>;
		}
	>();
	const edges: GovernmentFacetEdge[] = [];

	for (const { reading, knowledge } of parsed.inventory.values()) {
		const valency = knowledge.valency;
		if (!valency || valency.length === 0) continue;
		const facets = extractGovernmentFacets(reading, valency);
		if (facets.length === 0) continue;

		// Count how many distinct patterns realize each facet for this Reading.
		const patternCounts = new Map<string, number>();
		for (const pattern of valency) {
			for (const facet of extractGovernmentFacets(reading, [pattern])) {
				patternCounts.set(
					facet.facetKey,
					(patternCounts.get(facet.facetKey) ?? 0) + 1,
				);
			}
		}

		const readingKey = key(reading);
		const lemmaKey = key(reading.lemma);
		let lemmaBucket = lemmaMap.get(lemmaKey);
		if (!lemmaBucket) {
			lemmaBucket = { lemma: reading.lemma, readings: new Map() };
			lemmaMap.set(lemmaKey, lemmaBucket);
		}
		lemmaBucket.readings.set(readingKey, { reading, facets });

		for (const facet of facets) {
			edges.push({ source: reading, facet });
			let facetBucket = facetMap.get(facet.facetKey);
			if (!facetBucket) {
				facetBucket = { facet, entries: new Map() };
				facetMap.set(facet.facetKey, facetBucket);
			}
			facetBucket.entries.set(readingKey, {
				reading,
				patternCount: patternCounts.get(facet.facetKey) ?? 1,
			});
		}
	}

	const byFacet: GovernmentFacetGroup[] = [...facetMap.values()]
		.sort((left, right) =>
			compare(left.facet.facetKey, right.facet.facetKey),
		)
		.map(({ facet, entries: facetEntries }) => ({
			facet,
			entries: [...facetEntries.values()].sort((left, right) =>
				compare(key(left.reading), key(right.reading)),
			),
		}));

	const byLemma: GovernmentLemmaGroup[] = [...lemmaMap.values()]
		.sort((left, right) => compare(key(left.lemma), key(right.lemma)))
		.map(({ lemma, readings }) => ({
			lemma,
			readings: [...readings.values()].sort((left, right) =>
				compare(key(left.reading), key(right.reading)),
			),
		}));

	edges.sort(
		(left, right) =>
			compare(key(left.source), key(right.source)) ||
			compare(left.facet.facetKey, right.facet.facetKey),
	);

	return {
		success: true,
		value: { byFacet, byLemma, edges },
	};
}
