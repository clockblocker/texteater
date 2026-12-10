import type * as Dumling from "dumling/types";
import { directRelationsFor } from "dumrel";
import type * as Dumrel from "dumrel/types";

export type LanguageSemanticRelations<L extends Dumling.Language> = NonNullable<
	Dumrel.LanguageReadingKnowledge<L>["semanticRelations"]
>;

export type ReadingTargetRelation = Exclude<
	Dumrel.DirectSemanticRelation,
	"endonym"
>;

export function isReadingTargetRelation(
	relation: Dumrel.DirectSemanticRelation,
): relation is ReadingTargetRelation {
	return relation !== "endonym";
}

export type FlattenedRelationEntry<L extends Dumling.Language> =
	| {
			readonly relation: Dumrel.DirectSemanticRelation;
			readonly targetKind: "lemma";
			readonly target: Dumling.Lemma<L>;
	  }
	| {
			readonly relation: ReadingTargetRelation;
			readonly targetKind: "reading";
			readonly target: Dumling.Reading<L>;
	  };

/**
 * Flattens Lemma-, Reading-, and Mixed-mode Semantic Relations into typed
 * `(relation, targetKind, target)` entries (system ADR 0011, ADR 0059).
 */
export function relationTargetsOf<L extends Dumling.Language>(
	relations: LanguageSemanticRelations<L> | undefined,
	language: L,
): FlattenedRelationEntry<L>[] {
	if (!relations) return [];
	const entries: FlattenedRelationEntry<L>[] = [];
	for (const relation of directRelationsFor(language)) {
		const bucket = relations[relation];
		if (!bucket) continue;
		for (const target of bucket) {
			if (target.unitKind === "Reading") {
				if (isReadingTargetRelation(relation)) {
					entries.push({ relation, targetKind: "reading", target });
				}
			} else {
				entries.push({ relation, targetKind: "lemma", target });
			}
		}
	}
	return entries;
}

/**
 * Extracts deterministic Step-2 `coreFeaturesFilter` fields (`gender`,
 * `hasSepPrefix`) from a Lemma for Pending Shadow downgrade preservation
 * (ADR 0011, ADR 0059).
 */
export function coreFeaturesFilterOf(
	lemma: Dumling.Lemma,
): Dumrel.PendingCoreFeaturesFilter | undefined {
	const core = lemma.coreFeatures as Readonly<Record<string, unknown>>;
	const gender = typeof core.gender === "string" ? core.gender : undefined;
	const hasSepPrefix =
		typeof core.hasSepPrefix === "string" ||
		typeof core.hasSepPrefix === "boolean"
			? core.hasSepPrefix
			: undefined;
	if (gender === undefined && hasSepPrefix === undefined) return undefined;
	return {
		...(gender !== undefined ? { gender } : {}),
		...(hasSepPrefix !== undefined ? { hasSepPrefix } : {}),
	};
}
